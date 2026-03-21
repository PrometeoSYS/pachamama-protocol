'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { useNetworkStatus, type NetworkStatus } from '@/hooks/useNetworkStatus'

interface NetworkContextValue extends NetworkStatus {
  checkHealth: () => Promise<boolean>
}

const NetworkContext = createContext<NetworkContextValue | null>(null)

export function NetworkProvider({ children }: { children: ReactNode }) {
  const networkStatus = useNetworkStatus()

  return (
    <NetworkContext.Provider value={networkStatus}>
      {children}
    </NetworkContext.Provider>
  )
}

export function useNetwork(): NetworkContextValue {
  const context = useContext(NetworkContext)
  if (!context) {
    throw new Error('useNetwork must be used within NetworkProvider')
  }
  return context
}

/**
 * Safe version that doesn't throw if used outside provider
 */
export function useNetworkSafe(): NetworkContextValue | null {
  return useContext(NetworkContext)
}
