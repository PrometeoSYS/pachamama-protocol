'use client'

import { useState, useCallback, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useDAppKit, useCurrentAccount } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { CONTRACTS } from '@/config/contracts'
import { getTransactionBlock } from '@/lib/sui-client'

// Rebirth outcomes (must match contract)
export const REBIRTH_OUTCOMES = {
  STANDARD: 0,
  EMPOWERED: 1,
  TRANSCENDENT: 2,
  PHOENIX: 3,
  ASCENDED: 4,
} as const

export type RebirthOutcome = typeof REBIRTH_OUTCOMES[keyof typeof REBIRTH_OUTCOMES]

// Outcome display info
export const OUTCOME_INFO: Record<RebirthOutcome, { name: string; icon: string; description: string; chance: string }> = {
  0: { name: 'Standard', icon: '🔄', description: 'Normal rebirth', chance: '60%' },
  1: { name: 'Empowered', icon: '⚡', description: '+1 evolution level', chance: '25%' },
  2: { name: 'Transcendent', icon: '✨', description: 'Rare trait unlock', chance: '10%' },
  3: { name: 'Phoenix', icon: '🔥', description: 'Full power restoration', chance: '4%' },
  4: { name: 'Ascended', icon: '👼', description: 'Ultimate form achieved', chance: '1%' },
}

export type RebirthState = 'idle' | 'confirming' | 'signing' | 'pending' | 'success' | 'error'

interface UseRebirthOptions {
  onSuccess?: (digest: string, outcome: RebirthOutcome) => void
  onError?: (error: Error) => void
}

interface RebirthResult {
  digest: string | null
  outcome: RebirthOutcome | null
}

// Random object address on SUI
const SUI_RANDOM_OBJECT = '0x0000000000000000000000000000000000000000000000000000000000000008'

/**
 * Hook for Guardian rebirth operations
 */
export function useRebirth(options: UseRebirthOptions = {}) {
  const { onSuccess, onError } = options
  const queryClient = useQueryClient()
  const dAppKit = useDAppKit()
  const account = useCurrentAccount()
  const [state, setState] = useState<RebirthState>('idle')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<RebirthResult | null>(null)
  const operationIdRef = useRef(0)

  const invalidateQueries = useCallback(() => {
    if (account?.address) {
      queryClient.invalidateQueries({ queryKey: ['my-guardians', account.address] })
      queryClient.invalidateQueries({ queryKey: ['population-state'] })
      queryClient.invalidateQueries({ queryKey: ['kawsay-balance', account.address] })
    }
  }, [queryClient, account?.address])

  /**
   * Initiate rebirth for a Guardian
   * Burns the current Guardian and creates a new one with potential bonuses
   */
  const initiateRebirth = useCallback(
    async (guardianId: string, kawsayPayment: string): Promise<boolean> => {
      if (!account?.address) {
        setState('error')
        setError('Wallet not connected')
        onError?.(new Error('Wallet not connected'))
        return false
      }

      if (!guardianId) {
        setState('error')
        setError('Guardian ID is required')
        onError?.(new Error('Guardian ID is required'))
        return false
      }

      const currentOpId = ++operationIdRef.current
      setState('confirming')
      setError(null)
      setResult(null)

      try {
        setState('signing')

        const tx = new Transaction()

        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.REBIRTH}::initiate_rebirth`,
          arguments: [
            tx.object(guardianId),
            tx.object(kawsayPayment),
            tx.object(SUI_RANDOM_OBJECT),
          ],
        })

        setState('pending')
        const response = await dAppKit.signAndExecuteTransaction({ transaction: tx })

        if (operationIdRef.current !== currentOpId) return false

        const digest = response.$kind === 'Transaction'
          ? response.Transaction.digest
          : response.FailedTransaction?.digest

        if (!digest) throw new Error('Transaction failed')

        // Parse outcome from events
        let outcome: RebirthOutcome = REBIRTH_OUTCOMES.STANDARD
        try {
          const txDetails = await getTransactionBlock(digest)
          const rebirthEvent = txDetails.events.find(e =>
            e.type.includes('RebirthCompleted')
          )
          if (rebirthEvent?.parsedJson) {
            const eventData = rebirthEvent.parsedJson as { outcome?: number }
            outcome = (eventData.outcome ?? 0) as RebirthOutcome
          }
        } catch (e) {
          console.warn('Failed to parse rebirth event:', e)
        }

        if (operationIdRef.current !== currentOpId) return false

        setState('success')
        setResult({ digest, outcome })
        invalidateQueries()
        onSuccess?.(digest, outcome)
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to initiate rebirth'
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
    initiateRebirth,
    reset,
    isLoading: state === 'signing' || state === 'pending',
    isConfirming: state === 'confirming',
    isSuccess: state === 'success',
    isError: state === 'error',
  }
}

/**
 * Get outcome info
 */
export function getOutcomeInfo(outcome: RebirthOutcome) {
  return OUTCOME_INFO[outcome] || OUTCOME_INFO[0]
}

/**
 * Calculate rebirth cost based on Guardian level and rebirth count (5x increase)
 */
export function calculateRebirthCost(level: number, rebirthCount: number): bigint {
  const baseCost = BigInt(1_250_000_000_000) // 1,250 KAWSAY (was 250)
  const levelMultiplier = BigInt(level)
  const rebirthMultiplier = BigInt(Math.pow(2, Math.min(rebirthCount, 5)))
  return baseCost * levelMultiplier * rebirthMultiplier
}

/**
 * Check if Guardian is eligible for rebirth
 */
export function isEligibleForRebirth(level: number, age: number, isHibernating: boolean): boolean {
  return level >= 3 && age >= 30 && !isHibernating
}
