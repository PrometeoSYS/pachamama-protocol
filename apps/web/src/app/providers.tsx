'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createDAppKit, DAppKitProvider } from '@mysten/dapp-kit-react'
import { SuiGrpcClient } from '@mysten/sui/grpc'
import { useState, type ReactNode } from 'react'
import { ErrorBoundary } from '@/components/layout'
import { NETWORK, NETWORK_URLS, type NetworkType } from '@/config'

// Create dApp Kit configuration
const dAppKit = createDAppKit({
  networks: ['testnet', 'mainnet'] as const,
  defaultNetwork: NETWORK,
  createClient(network) {
    return new SuiGrpcClient({
      network,
      baseUrl: NETWORK_URLS[network as NetworkType],
    })
  },
})

// Register types for TypeScript support
declare module '@mysten/dapp-kit-react' {
  interface Register {
    dAppKit: typeof dAppKit
  }
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            refetchOnWindowFocus: false,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <DAppKitProvider dAppKit={dAppKit}>
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </DAppKitProvider>
    </QueryClientProvider>
  )
}
