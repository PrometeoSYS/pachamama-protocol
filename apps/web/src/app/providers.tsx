'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createDAppKit, DAppKitProvider } from '@mysten/dapp-kit-react'
import { SuiGrpcClient } from '@mysten/sui/grpc'
import { useState, type ReactNode } from 'react'
import { ErrorBoundary } from '@/components/layout'
import { NetworkProvider } from '@/contexts/NetworkContext'
import { OfflineBanner } from '@/components/ui/NetworkStatus'
import { NETWORK } from '@/config'

// gRPC endpoint URLs for SUI networks
const GRPC_URLS = {
  testnet: 'https://fullnode.testnet.sui.io:443',
  mainnet: 'https://fullnode.mainnet.sui.io:443',
} as const

// Create dApp Kit configuration with gRPC client (SDK v2.8.0)
const dAppKit = createDAppKit({
  networks: ['testnet', 'mainnet'] as const,
  defaultNetwork: NETWORK,
  createClient(network) {
    return new SuiGrpcClient({
      network,
      baseUrl: GRPC_URLS[network],
    })
  },
})

// Register types for TypeScript support
declare module '@mysten/dapp-kit-react' {
  interface Register {
    dAppKit: typeof dAppKit
  }
}

// Check if error is a network error
function isNetworkError(error: unknown): boolean {
  if (error instanceof Error) {
    const msg = error.message.toLowerCase()
    return (
      msg.includes('failed to fetch') ||
      msg.includes('networkerror') ||
      msg.includes('disconnected') ||
      msg.includes('timeout') ||
      msg.includes('network')
    )
  }
  return false
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            refetchOnWindowFocus: false, // Disabled to reduce RPC calls - data refreshes on user action
            retry: (failureCount, error) => {
              // Don't retry on network errors more than once
              if (isNetworkError(error)) {
                return failureCount < 1
              }
              // Standard retry for other errors
              return failureCount < 3
            },
            retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
          },
          mutations: {
            retry: false, // Don't auto-retry mutations
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <NetworkProvider>
        <DAppKitProvider dAppKit={dAppKit}>
          <ErrorBoundary>
            <OfflineBanner />
            {children}
          </ErrorBoundary>
        </DAppKitProvider>
      </NetworkProvider>
    </QueryClientProvider>
  )
}
