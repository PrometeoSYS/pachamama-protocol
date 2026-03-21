// SUI JSON-RPC Client - Production-ready with robust error handling
import { RPC_URL } from '@/config'

// RPC error codes for smart retry logic
export const RPC_ERROR_CODES = {
  RATE_LIMITED: -32005,
  INTERNAL_ERROR: -32603,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  OBJECT_NOT_FOUND: -32000,
} as const

// Error types for UI handling
export type RpcErrorType = 'offline' | 'timeout' | 'rpc' | 'unknown'

export class RpcError extends Error {
  public readonly errorType: RpcErrorType

  constructor(
    message: string,
    public code?: number,
    public isRetryable: boolean = false,
    errorType?: RpcErrorType
  ) {
    super(message)
    this.name = 'RpcError'
    this.errorType = errorType || this.detectErrorType(message)
  }

  private detectErrorType(message: string): RpcErrorType {
    const lowerMsg = message.toLowerCase()
    if (
      lowerMsg.includes('failed to fetch') ||
      lowerMsg.includes('networkerror') ||
      lowerMsg.includes('disconnected') ||
      lowerMsg.includes('connection_refused') ||
      lowerMsg.includes('network_changed')
    ) {
      return 'offline'
    }
    if (lowerMsg.includes('timeout') || lowerMsg.includes('abort')) {
      return 'timeout'
    }
    if (this.code !== undefined) {
      return 'rpc'
    }
    return 'unknown'
  }

  get userMessage(): string {
    switch (this.errorType) {
      case 'offline':
        return 'No internet connection. Please check your network and try again.'
      case 'timeout':
        return 'Request timed out. The network may be slow or the service unavailable.'
      case 'rpc':
        return `Blockchain error: ${this.message}`
      default:
        return this.message
    }
  }

  get isOffline(): boolean {
    return this.errorType === 'offline'
  }
}

// Default timeout for RPC calls (15 seconds for production)
const RPC_TIMEOUT_MS = 15000

// Retry configuration with exponential backoff
const MAX_RETRIES = 3
const INITIAL_RETRY_DELAY_MS = 1000
const MAX_RETRY_DELAY_MS = 8000

// Calculate delay with exponential backoff and jitter
function getRetryDelay(attempt: number): number {
  const baseDelay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt)
  const jitter = Math.random() * 500 // Add 0-500ms jitter
  return Math.min(baseDelay + jitter, MAX_RETRY_DELAY_MS)
}

// Check if browser reports offline
function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && !navigator.onLine
}

async function rpc<T>(method: string, params: unknown[], retries = 0): Promise<T> {
  // Early exit if browser reports offline
  if (isBrowserOffline()) {
    throw new RpcError(
      'No internet connection',
      undefined,
      true,
      'offline'
    )
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), RPC_TIMEOUT_MS)

  try {
    const response = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(), // Unique ID for each request
        method,
        params,
      }),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    // Check HTTP status
    if (!response.ok) {
      const isRetryable = response.status >= 500 || response.status === 429
      if (isRetryable && retries < MAX_RETRIES) {
        await new Promise(r => setTimeout(r, getRetryDelay(retries)))
        return rpc(method, params, retries + 1)
      }
      throw new RpcError(
        `HTTP ${response.status}: ${response.statusText}`,
        response.status,
        isRetryable,
        'rpc'
      )
    }

    const json = await response.json()

    // Check JSON-RPC error
    if (json.error) {
      const code = json.error.code
      const isRetryable = code === RPC_ERROR_CODES.RATE_LIMITED || code === RPC_ERROR_CODES.INTERNAL_ERROR
      if (isRetryable && retries < MAX_RETRIES) {
        await new Promise(r => setTimeout(r, getRetryDelay(retries)))
        return rpc(method, params, retries + 1)
      }
      throw new RpcError(json.error.message, code, isRetryable, 'rpc')
    }

    return json.result
  } catch (error) {
    clearTimeout(timeoutId)

    // Handle abort (timeout)
    if (error instanceof Error && error.name === 'AbortError') {
      if (retries < MAX_RETRIES) {
        await new Promise(r => setTimeout(r, getRetryDelay(retries)))
        return rpc(method, params, retries + 1)
      }
      throw new RpcError('Request timeout - network may be slow', undefined, true, 'timeout')
    }

    // Re-throw RpcError as-is
    if (error instanceof RpcError) {
      throw error
    }

    // Network/fetch errors - check if offline
    if (error instanceof TypeError) {
      const isOffline = isBrowserOffline() ||
        (error.message.includes('Failed to fetch') || error.message.includes('NetworkError'))

      if (isOffline) {
        // Don't retry indefinitely when offline
        if (retries >= 1) {
          throw new RpcError(
            'No internet connection. Please check your network.',
            undefined,
            true,
            'offline'
          )
        }
        // One retry in case it's a transient issue
        await new Promise(r => setTimeout(r, getRetryDelay(retries)))
        return rpc(method, params, retries + 1)
      }

      // Other TypeErrors - retry with backoff
      if (retries < MAX_RETRIES) {
        await new Promise(r => setTimeout(r, getRetryDelay(retries)))
        return rpc(method, params, retries + 1)
      }
    }

    throw new RpcError(
      error instanceof Error ? error.message : 'Unknown RPC error',
      undefined,
      true,
      'unknown'
    )
  }
}

export interface ObjectResponse {
  data: {
    objectId: string
    version: string
    digest: string
    content?: {
      dataType: string
      type: string
      fields: Record<string, unknown>
    }
  }
}

export interface OwnedObjectsResponse {
  data: Array<{
    data: {
      objectId: string
      version: string
      digest: string
      content?: {
        dataType: string
        type: string
        fields: Record<string, unknown>
      }
    }
  }>
  hasNextPage: boolean
  nextCursor: string | null
}

export async function getObject(objectId: string): Promise<ObjectResponse> {
  return rpc('sui_getObject', [objectId, { showContent: true }])
}

export async function getOwnedObjects(
  owner: string,
  structType: string
): Promise<OwnedObjectsResponse> {
  return rpc('suix_getOwnedObjects', [
    owner,
    { filter: { StructType: structType }, options: { showContent: true } },
    null,
    50,
  ])
}

export async function multiGetObjects(objectIds: string[]): Promise<ObjectResponse[]> {
  return rpc('sui_multiGetObjects', [objectIds, { showContent: true }])
}

export async function queryEvents(
  packageId: string,
  eventType: string,
  limit = 50
): Promise<{ data: Array<{ parsedJson: Record<string, unknown> }> }> {
  return rpc('suix_queryEvents', [
    { MoveEventType: `${packageId}::${eventType}` },
    null,
    limit,
    true, // descending
  ])
}

export interface CoinBalance {
  coinType: string
  totalBalance: string
  coinObjectCount: number
}

export async function getCoinBalance(owner: string, coinType: string): Promise<CoinBalance> {
  return rpc('suix_getBalance', [owner, coinType])
}

export async function getAllBalances(owner: string): Promise<CoinBalance[]> {
  return rpc('suix_getAllBalances', [owner])
}

export interface TransactionEvent {
  id: { txDigest: string; eventSeq: string }
  packageId: string
  transactionModule: string
  sender: string
  type: string
  parsedJson: Record<string, unknown>
  bcs: string
}

export interface TransactionBlockResponse {
  digest: string
  events: TransactionEvent[]
  effects: {
    status: { status: string; error?: string }
    gasUsed: { computationCost: string; storageCost: string; storageRebate: string }
  }
}

export async function getTransactionBlock(digest: string): Promise<TransactionBlockResponse> {
  return rpc('sui_getTransactionBlock', [digest, { showEvents: true, showEffects: true }])
}
