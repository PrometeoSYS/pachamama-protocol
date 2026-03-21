'use client'

import { useState, useCallback, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useDAppKit, useCurrentAccount } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { CONTRACTS } from '@/config/contracts'

export type StakingState = 'idle' | 'confirming' | 'signing' | 'pending' | 'success' | 'error'

interface UseStakingOptions {
  onSuccess?: () => void
  onError?: (error: Error) => void
}

interface StakingResult {
  digest: string | null
}

/**
 * Hook for managing Guardian hibernation (staking)
 */
export function useStaking(options: UseStakingOptions = {}) {
  const { onSuccess, onError } = options
  const queryClient = useQueryClient()
  const dAppKit = useDAppKit()
  const account = useCurrentAccount()
  const [state, setState] = useState<StakingState>('idle')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<StakingResult | null>(null)

  // Track in-flight operations to prevent race conditions
  const operationIdRef = useRef(0)

  // Helper to invalidate related queries after successful staking operation
  const invalidateQueries = useCallback(() => {
    if (account?.address) {
      queryClient.invalidateQueries({ queryKey: ['my-guardians', account.address] })
      queryClient.invalidateQueries({ queryKey: ['staking-records', account.address] })
    }
  }, [queryClient, account?.address])

  /**
   * Start hibernation for a Guardian
   */
  const startHibernation = useCallback(
    async (guardianId: string): Promise<boolean> => {
      // Validate wallet connection
      if (!account?.address) {
        const errorMsg = 'Wallet not connected'
        setState('error')
        setError(errorMsg)
        onError?.(new Error(errorMsg))
        return false
      }

      if (!guardianId) {
        const errorMsg = 'Guardian ID is required'
        setState('error')
        setError(errorMsg)
        onError?.(new Error(errorMsg))
        return false
      }

      const currentOpId = ++operationIdRef.current
      setState('confirming')
      setError(null)
      setResult(null)

      try {
        setState('signing')

        const tx = new Transaction()

        // Call the hibernate function on the guardian module
        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.GUARDIAN}::start_hibernation`,
          arguments: [
            tx.object(guardianId),
          ],
        })

        setState('pending')

        const response = await dAppKit.signAndExecuteTransaction({ transaction: tx })

        if (operationIdRef.current !== currentOpId) return false

        const digest = response.$kind === 'Transaction'
          ? response.Transaction.digest
          : response.FailedTransaction?.digest

        if (!digest) throw new Error('Transaction failed')

        setState('success')
        setResult({ digest })
        invalidateQueries()
        onSuccess?.()
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to start hibernation'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  /**
   * End hibernation for a Guardian
   */
  const endHibernation = useCallback(
    async (guardianId: string): Promise<boolean> => {
      // Validate wallet connection
      if (!account?.address) {
        const errorMsg = 'Wallet not connected'
        setState('error')
        setError(errorMsg)
        onError?.(new Error(errorMsg))
        return false
      }

      if (!guardianId) {
        const errorMsg = 'Guardian ID is required'
        setState('error')
        setError(errorMsg)
        onError?.(new Error(errorMsg))
        return false
      }

      const currentOpId = ++operationIdRef.current
      setState('confirming')
      setError(null)
      setResult(null)

      try {
        setState('signing')

        const tx = new Transaction()

        // Call the wake function on the guardian module
        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.GUARDIAN}::end_hibernation`,
          arguments: [
            tx.object(guardianId),
          ],
        })

        setState('pending')

        const response = await dAppKit.signAndExecuteTransaction({ transaction: tx })

        if (operationIdRef.current !== currentOpId) return false

        const digest = response.$kind === 'Transaction'
          ? response.Transaction.digest
          : response.FailedTransaction?.digest

        if (!digest) throw new Error('Transaction failed')

        setState('success')
        setResult({ digest })
        invalidateQueries()
        onSuccess?.()
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to end hibernation'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  const reset = useCallback(() => {
    setState('idle')
    setError(null)
    setResult(null)
  }, [])

  return {
    state,
    error,
    result,
    startHibernation,
    endHibernation,
    reset,
    isLoading: state === 'signing' || state === 'pending',
    isConfirming: state === 'confirming',
    isSuccess: state === 'success',
    isError: state === 'error',
  }
}

/**
 * Calculate hibernation bonus tier info
 */
export function getHibernationTierInfo(daysStaked: number) {
  if (daysStaked >= 365) {
    return { tier: 4, name: 'Diamond', bonus: 50, nextTier: null, daysToNext: 0 }
  }
  if (daysStaked >= 90) {
    return { tier: 3, name: 'Gold', bonus: 30, nextTier: 'Diamond', daysToNext: 365 - daysStaked }
  }
  if (daysStaked >= 30) {
    return { tier: 2, name: 'Silver', bonus: 15, nextTier: 'Gold', daysToNext: 90 - daysStaked }
  }
  if (daysStaked >= 7) {
    return { tier: 1, name: 'Bronze', bonus: 5, nextTier: 'Silver', daysToNext: 30 - daysStaked }
  }
  return { tier: 0, name: 'None', bonus: 0, nextTier: 'Bronze', daysToNext: 7 - daysStaked }
}

/**
 * Get tier color
 */
export function getTierColor(tier: number): string {
  switch (tier) {
    case 4:
      return '#60a5fa' // Diamond - blue
    case 3:
      return '#fbbf24' // Gold - yellow
    case 2:
      return '#9ca3af' // Silver - gray
    case 1:
      return '#d97706' // Bronze - amber
    default:
      return '#6b7280' // None - gray
  }
}
