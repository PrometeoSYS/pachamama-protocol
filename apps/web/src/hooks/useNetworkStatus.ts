'use client'

import { useState, useEffect, useCallback } from 'react'

export interface NetworkStatus {
  isOnline: boolean
  isSlowConnection: boolean
  connectionType: string | null
  lastChecked: Date | null
  rpcHealthy: boolean
}

const RPC_HEALTH_CHECK_URL = 'https://fullnode.testnet.sui.io/'
const HEALTH_CHECK_INTERVAL = 30000 // 30 seconds

/**
 * Hook to monitor network connectivity status
 * Provides real-time online/offline detection and RPC health checks
 */
export function useNetworkStatus(): NetworkStatus & { checkHealth: () => Promise<boolean> } {
  const [status, setStatus] = useState<NetworkStatus>({
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    isSlowConnection: false,
    connectionType: null,
    lastChecked: null,
    rpcHealthy: true,
  })

  // Check RPC health with a simple request
  const checkRpcHealth = useCallback(async (): Promise<boolean> => {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 5000)

      const response = await fetch(RPC_HEALTH_CHECK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'sui_getLatestCheckpointSequenceNumber',
          params: [],
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)
      return response.ok
    } catch {
      return false
    }
  }, [])

  // Full health check
  const checkHealth = useCallback(async (): Promise<boolean> => {
    const browserOnline = typeof navigator !== 'undefined' ? navigator.onLine : true

    if (!browserOnline) {
      setStatus(prev => ({
        ...prev,
        isOnline: false,
        rpcHealthy: false,
        lastChecked: new Date(),
      }))
      return false
    }

    const rpcHealthy = await checkRpcHealth()

    setStatus(prev => ({
      ...prev,
      isOnline: browserOnline,
      rpcHealthy,
      lastChecked: new Date(),
    }))

    return rpcHealthy
  }, [checkRpcHealth])

  useEffect(() => {
    // Initial check
    checkHealth()

    // Browser online/offline events
    const handleOnline = () => {
      setStatus(prev => ({ ...prev, isOnline: true }))
      checkHealth()
    }

    const handleOffline = () => {
      setStatus(prev => ({ ...prev, isOnline: false, rpcHealthy: false }))
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Periodic health checks
    const intervalId = setInterval(checkHealth, HEALTH_CHECK_INTERVAL)

    // Connection info (if available)
    let connectionChangeHandler: (() => void) | null = null
    let connection: NetworkInformation | null = null

    if ('connection' in navigator) {
      connection = (navigator as Navigator & { connection?: NetworkInformation }).connection || null
      if (connection) {
        connectionChangeHandler = () => {
          setStatus(prev => ({
            ...prev,
            connectionType: connection!.effectiveType || null,
            isSlowConnection: connection!.effectiveType === '2g' || connection!.effectiveType === 'slow-2g',
          }))
        }
        connectionChangeHandler()
        connection.addEventListener('change', connectionChangeHandler)
      }
    }

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      clearInterval(intervalId)
      if (connection && connectionChangeHandler) {
        connection.removeEventListener('change', connectionChangeHandler)
      }
    }
  }, [checkHealth])

  return { ...status, checkHealth }
}

// NetworkInformation API types
interface NetworkInformation extends EventTarget {
  effectiveType?: 'slow-2g' | '2g' | '3g' | '4g'
  downlink?: number
  rtt?: number
  saveData?: boolean
}

/**
 * Custom error class for network-related errors
 */
export class NetworkError extends Error {
  constructor(
    message: string,
    public isOffline: boolean = false,
    public isTimeout: boolean = false,
    public isRpcError: boolean = false
  ) {
    super(message)
    this.name = 'NetworkError'
  }

  static fromError(error: unknown): NetworkError {
    if (error instanceof NetworkError) return error

    const message = error instanceof Error ? error.message : 'Unknown network error'

    // Detect offline errors
    if (
      message.includes('Failed to fetch') ||
      message.includes('NetworkError') ||
      message.includes('ERR_INTERNET_DISCONNECTED') ||
      message.includes('ERR_NETWORK_CHANGED') ||
      message.includes('ERR_CONNECTION_REFUSED')
    ) {
      return new NetworkError('No internet connection. Please check your network.', true, false, false)
    }

    // Detect timeout errors
    if (message.includes('timeout') || message.includes('AbortError')) {
      return new NetworkError('Request timed out. The network may be slow.', false, true, false)
    }

    // Detect RPC errors
    if (message.includes('RPC') || message.includes('-32')) {
      return new NetworkError('Blockchain service unavailable. Please try again.', false, false, true)
    }

    return new NetworkError(message)
  }

  get userFriendlyMessage(): string {
    if (this.isOffline) {
      return 'You appear to be offline. Please check your internet connection and try again.'
    }
    if (this.isTimeout) {
      return 'The request is taking too long. Please check your connection or try again later.'
    }
    if (this.isRpcError) {
      return 'Unable to connect to the blockchain. The service may be temporarily unavailable.'
    }
    return this.message
  }
}
