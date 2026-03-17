'use client'

import { useState, useCallback } from 'react'
import { useDAppKit } from '@mysten/dapp-kit-react'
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
  const dAppKit = useDAppKit()
  const [state, setState] = useState<StakingState>('idle')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<StakingResult | null>(null)

  /**
   * Start hibernation for a Guardian
   */
  const startHibernation = useCallback(
    async (guardianId: string): Promise<boolean> => {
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
            tx.object(CONTRACTS.KAWSAY_TREASURY_ID),
          ],
        })

        setState('pending')

        const response = await dAppKit.signAndExecuteTransaction({ transaction: tx })

        const digest = response.$kind === 'Transaction'
          ? response.Transaction.digest
          : response.FailedTransaction?.digest

        if (!digest) throw new Error('Transaction failed')

        setState('success')
        setResult({ digest })
        options.onSuccess?.()
        return true
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to start hibernation'
        setState('error')
        setError(errorMessage)
        options.onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [dAppKit, options]
  )

  /**
   * End hibernation for a Guardian
   */
  const endHibernation = useCallback(
    async (guardianId: string): Promise<boolean> => {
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
            tx.object(CONTRACTS.KAWSAY_TREASURY_ID),
          ],
        })

        setState('pending')

        const response = await dAppKit.signAndExecuteTransaction({ transaction: tx })

        const digest = response.$kind === 'Transaction'
          ? response.Transaction.digest
          : response.FailedTransaction?.digest

        if (!digest) throw new Error('Transaction failed')

        setState('success')
        setResult({ digest })
        options.onSuccess?.()
        return true
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to end hibernation'
        setState('error')
        setError(errorMessage)
        options.onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [dAppKit, options]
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
