// SUI JSON-RPC Client - Direct fetch for reliability
import { RPC_URL } from '@/config'

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const response = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method,
      params,
    }),
  })

  const json = await response.json()
  if (json.error) {
    throw new Error(json.error.message)
  }
  return json.result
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
