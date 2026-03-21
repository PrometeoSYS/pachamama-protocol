'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCurrentAccount } from '@mysten/dapp-kit-react'
import { useCallback, useMemo } from 'react'
import { getCoinBalance } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'

// ============================================================================
// Constants
// ============================================================================

const DECIMALS = 9
const REFRESH_INTERVAL = 30_000 // 30 seconds
const STALE_TIME = 10_000 // 10 seconds

const SUI_COIN_TYPE = '0x2::sui::SUI'
const KAWSAY_COIN_TYPE = `${CONTRACTS.PACKAGE_ID}::kawsay::KAWSAY`

// ============================================================================
// Formatting Utilities
// ============================================================================

/**
 * Format a token amount with decimals
 */
export function formatTokenAmount(
  amount: bigint | string | number,
  options: {
    decimals?: number
    maxDecimals?: number
    compact?: boolean
  } = {}
): string {
  const { decimals = DECIMALS, maxDecimals = 2, compact = false } = options

  const value = typeof amount === 'bigint'
    ? amount
    : BigInt(amount.toString())

  const divisor = BigInt(10 ** decimals)
  const wholePart = value / divisor
  const fractionalPart = value % divisor

  const wholeNum = Number(wholePart)
  const fractionalNum = Number(fractionalPart) / Number(divisor)
  const total = wholeNum + fractionalNum

  if (compact) {
    if (total >= 1_000_000) {
      return `${(total / 1_000_000).toFixed(1)}M`
    }
    if (total >= 1_000) {
      return `${(total / 1_000).toFixed(1)}K`
    }
  }

  if (total >= 1) {
    return total.toFixed(Math.min(maxDecimals, 2))
  }

  return total.toFixed(Math.min(maxDecimals, 4))
}

/**
 * Format SUI amount
 */
export function formatSui(amount: bigint | string): string {
  return formatTokenAmount(amount, { compact: true, maxDecimals: 2 })
}

/**
 * Format KAWSAY amount
 */
export function formatKawsayCompact(amount: bigint | string): string {
  return formatTokenAmount(amount, { compact: true, maxDecimals: 1 })
}

// ============================================================================
// Types
// ============================================================================

export interface TokenBalance {
  raw: bigint
  formatted: string
  coinType: string
}

export interface WalletBalances {
  sui: TokenBalance | null
  kawsay: TokenBalance | null
  isLoading: boolean
  isConnected: boolean
  refetch: () => void
}

// ============================================================================
// Hook: useWalletBalances
// ============================================================================

/**
 * Hook to get all wallet balances (SUI + KAWSAY)
 * Centralized, efficient, with auto-refresh
 */
export function useWalletBalances(): WalletBalances {
  const account = useCurrentAccount()
  const queryClient = useQueryClient()
  const address = account?.address

  // SUI Balance Query
  const {
    data: suiData,
    isLoading: suiLoading
  } = useQuery({
    queryKey: ['balance', 'sui', address],
    queryFn: async () => {
      if (!address) return null
      const result = await getCoinBalance(address, SUI_COIN_TYPE)
      return {
        raw: BigInt(result.totalBalance),
        formatted: formatSui(result.totalBalance),
        coinType: SUI_COIN_TYPE,
      }
    },
    enabled: !!address,
    staleTime: STALE_TIME,
    refetchInterval: REFRESH_INTERVAL,
  })

  // KAWSAY Balance Query
  const {
    data: kawsayData,
    isLoading: kawsayLoading
  } = useQuery({
    queryKey: ['balance', 'kawsay', address],
    queryFn: async () => {
      if (!address) return null
      try {
        const result = await getCoinBalance(address, KAWSAY_COIN_TYPE)
        return {
          raw: BigInt(result.totalBalance),
          formatted: formatKawsayCompact(result.totalBalance),
          coinType: KAWSAY_COIN_TYPE,
        }
      } catch {
        // KAWSAY might not exist yet for this user
        return {
          raw: BigInt(0),
          formatted: '0',
          coinType: KAWSAY_COIN_TYPE,
        }
      }
    },
    enabled: !!address,
    staleTime: STALE_TIME,
    refetchInterval: REFRESH_INTERVAL,
  })

  // Refetch function
  const refetch = useCallback(() => {
    if (address) {
      queryClient.invalidateQueries({ queryKey: ['balance', 'sui', address] })
      queryClient.invalidateQueries({ queryKey: ['balance', 'kawsay', address] })
    }
  }, [queryClient, address])

  return useMemo(() => ({
    sui: suiData ?? null,
    kawsay: kawsayData ?? null,
    isLoading: suiLoading || kawsayLoading,
    isConnected: !!account,
    refetch,
  }), [suiData, kawsayData, suiLoading, kawsayLoading, account, refetch])
}

// ============================================================================
// Hook: useSuiBalance (standalone)
// ============================================================================

export function useSuiBalance(address?: string) {
  return useQuery({
    queryKey: ['balance', 'sui', address],
    queryFn: async () => {
      if (!address) return null
      const result = await getCoinBalance(address, SUI_COIN_TYPE)
      return {
        raw: BigInt(result.totalBalance),
        formatted: formatSui(result.totalBalance),
      }
    },
    enabled: !!address,
    staleTime: STALE_TIME,
    refetchInterval: REFRESH_INTERVAL,
  })
}
