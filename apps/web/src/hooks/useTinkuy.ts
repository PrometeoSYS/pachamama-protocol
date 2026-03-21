'use client'

import { useState, useCallback, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useDAppKit, useCurrentAccount } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { CONTRACTS } from '@/config/contracts'
import { getTransactionBlock } from '@/lib/sui-client'

// Random object address on SUI (shared object 0x8)
const SUI_RANDOM_OBJECT = '0x0000000000000000000000000000000000000000000000000000000000000008'

export type TinkuyState = 'idle' | 'confirming' | 'signing' | 'pending' | 'success' | 'error'

// Ritual types (must match contract)
export const RITUAL_TYPES = {
  NONE: 0,
  PACHAMAMA: 1,
  INTI: 2,
  QUILLA: 3,
  VIRACOCHA: 4,
} as const

interface UseTinkuyOptions {
  onSuccess?: (digest: string) => void
  onError?: (error: Error) => void
}

interface TinkuyResult {
  digest: string | null
}

/**
 * Hook for initiating Tinkuy (breeding) between two Guardians
 */
export function useTinkuy(options: UseTinkuyOptions = {}) {
  const { onSuccess, onError } = options
  const queryClient = useQueryClient()
  const dAppKit = useDAppKit()
  const account = useCurrentAccount()
  const [state, setState] = useState<TinkuyState>('idle')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<TinkuyResult | null>(null)

  // Track in-flight operations to prevent race conditions
  const operationIdRef = useRef(0)

  // Helper to invalidate related queries after successful breeding
  const invalidateQueries = useCallback(() => {
    if (account?.address) {
      queryClient.invalidateQueries({ queryKey: ['my-guardians', account.address] })
      queryClient.invalidateQueries({ queryKey: ['breeding-pairs', account.address] })
    }
  }, [queryClient, account?.address])

  /**
   * Initiate Tinkuy breeding ritual
   * @param parent1Id - Object ID of first Guardian
   * @param parent2Id - Object ID of second Guardian
   * @param ritualType - Optional ritual offering (0-4)
   */
  const initiateTinkuy = useCallback(
    async (
      parent1Id: string,
      parent2Id: string,
      ritualType: number = RITUAL_TYPES.NONE
    ): Promise<boolean> => {
      // Validate wallet connection
      if (!account?.address) {
        const errorMsg = 'Wallet not connected'
        setState('error')
        setError(errorMsg)
        onError?.(new Error(errorMsg))
        return false
      }

      // Validate inputs
      if (!parent1Id || !parent2Id) {
        const errorMsg = 'Both parent Guardians are required'
        setState('error')
        setError(errorMsg)
        onError?.(new Error(errorMsg))
        return false
      }

      // Validate CalendarState is configured
      if (CONTRACTS.CALENDAR_STATE_ID === '0x0') {
        const errorMsg = 'Calendar not initialized. Please contact support.'
        setState('error')
        setError(errorMsg)
        onError?.(new Error(errorMsg))
        return false
      }

      // Increment operation ID to track this specific operation
      const currentOpId = ++operationIdRef.current

      setState('confirming')
      setError(null)
      setResult(null)

      try {
        setState('signing')

        const tx = new Transaction()

        // Validate ritual type range (0-4)
        const safeRitualType = Math.max(0, Math.min(4, ritualType))

        // Call initiate_tinkuy entry function
        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.GUARDIAN}::initiate_tinkuy`,
          arguments: [
            tx.object(parent1Id),          // parent1: &mut Guardian
            tx.object(parent2Id),          // parent2: &mut Guardian
            tx.object(CONTRACTS.CALENDAR_STATE_ID), // calendar_state: &CalendarState
            tx.object(SUI_RANDOM_OBJECT),  // r: &Random
            tx.pure.u8(safeRitualType),    // ritual_type: u8
          ],
        })

        setState('pending')

        const response = await dAppKit.signAndExecuteTransaction({ transaction: tx })

        // Check if this operation is still current
        if (operationIdRef.current !== currentOpId) {
          return false // Superseded by newer operation
        }

        const digest = response.$kind === 'Transaction'
          ? response.Transaction.digest
          : response.FailedTransaction?.digest

        if (!digest) throw new Error('Transaction failed')

        // Verify transaction status on-chain using the improved RPC client
        const txData = await getTransactionBlock(digest)
        const txStatus = txData.effects?.status?.status

        if (txStatus !== 'success') {
          const errorMsg = txData.effects?.status?.error || 'Transaction failed on-chain'
          throw new Error(errorMsg)
        }

        // Check again if still current operation
        if (operationIdRef.current !== currentOpId) {
          return false
        }

        setState('success')
        setResult({ digest })
        invalidateQueries()
        onSuccess?.(digest)
        return true
      } catch (err) {
        // Only update state if this is still the current operation
        if (operationIdRef.current !== currentOpId) {
          return false
        }
        const errorMessage = err instanceof Error ? err.message : 'Failed to initiate Tinkuy'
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
    initiateTinkuy,
    reset,
    isLoading: state === 'signing' || state === 'pending',
    isConfirming: state === 'confirming',
    isSuccess: state === 'success',
    isError: state === 'error',
  }
}
