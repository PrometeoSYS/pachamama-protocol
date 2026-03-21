'use client'

import { useState, useCallback, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useDAppKit, useCurrentAccount } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { CONTRACTS } from '@/config/contracts'
import { getTransactionBlock } from '@/lib/sui-client'

// Event type for KAWSAY claimed
const KAWSAY_CLAIMED_EVENT = `${CONTRACTS.PACKAGE_ID}::kawsay::KawsayClaimed`

interface KawsayClaimedEvent {
  guardian_id: string
  gross_amount: string
  protocol_fee: string
  net_amount: string
  staking_bonus: string
  lineage: number
  level: string
  epoch: string
}

/**
 * Safely parse KawsayClaimed event data with validation
 */
function parseClaimEvent(parsedJson: Record<string, unknown>): KawsayClaimedEvent | null {
  if (
    typeof parsedJson.net_amount === 'string' &&
    typeof parsedJson.gross_amount === 'string'
  ) {
    return parsedJson as unknown as KawsayClaimedEvent
  }
  return null
}

export type ClaimState = 'idle' | 'confirming' | 'signing' | 'pending' | 'success' | 'error'

interface UseKawsayClaimOptions {
  onSuccess?: (digest: string, amount: string) => void
  onError?: (error: Error) => void
}

interface ClaimResult {
  digest: string | null
  amount: string | null
}

/**
 * Hook for claiming KAWSAY rewards
 *
 * Note: Requires ClaimReceipt and StakingRecord objects to be initialized first.
 * Call initialize_guardian_kawsay() once per Guardian before claiming.
 */
export function useKawsayClaim(options: UseKawsayClaimOptions = {}) {
  const { onSuccess, onError } = options
  const queryClient = useQueryClient()
  const dAppKit = useDAppKit()
  const account = useCurrentAccount()
  const [state, setState] = useState<ClaimState>('idle')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ClaimResult | null>(null)

  // Track in-flight operations to prevent race conditions
  const operationIdRef = useRef(0)

  // Helper to invalidate related queries after successful claim
  const invalidateQueries = useCallback(() => {
    if (account?.address) {
      queryClient.invalidateQueries({ queryKey: ['kawsay-balance', account.address] })
      queryClient.invalidateQueries({ queryKey: ['claim-receipts', account.address] })
      queryClient.invalidateQueries({ queryKey: ['staking-records', account.address] })
      queryClient.invalidateQueries({ queryKey: ['my-guardians', account.address] })
    }
  }, [queryClient, account?.address])

  /**
   * Initialize KAWSAY tracking for a Guardian
   * Creates ClaimReceipt and StakingRecord objects
   * Call this once before claiming
   */
  const initializeKawsayTracking = useCallback(
    async (guardianId: string): Promise<boolean> => {
      // Validate wallet connection
      if (!account?.address) {
        const errorMsg = 'Wallet not connected'
        setState('error')
        setError(errorMsg)
        onError?.(new Error(errorMsg))
        return false
      }

      // Increment operation ID to track this specific operation
      const currentOpId = ++operationIdRef.current

      setState('confirming')
      setError(null)

      try {
        setState('signing')

        const tx = new Transaction()

        // Call initialize_guardian_kawsay entry function
        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.KAWSAY}::initialize_guardian_kawsay`,
          arguments: [
            tx.pure.address(guardianId), // guardian_id: ID
          ],
        })

        setState('pending')

        const response = await dAppKit.signAndExecuteTransaction({ transaction: tx })

        // Check if this operation is still current (no newer operation started)
        if (operationIdRef.current !== currentOpId) {
          return false // Superseded by newer operation
        }

        const digest = response.$kind === 'Transaction'
          ? response.Transaction.digest
          : response.FailedTransaction?.digest

        if (!digest) throw new Error('Transaction failed')

        setState('success')
        invalidateQueries()
        onSuccess?.(digest, '0')
        return true
      } catch (err) {
        // Only update state if this is still the current operation
        if (operationIdRef.current !== currentOpId) {
          return false
        }
        const errorMessage = err instanceof Error ? err.message : 'Failed to initialize KAWSAY tracking'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  /**
   * Claim KAWSAY for a Guardian
   * Requires ClaimReceipt and StakingRecord to be initialized
   *
   * @param claimReceiptId - Object ID of the ClaimReceipt
   * @param stakingRecordId - Object ID of the StakingRecord
   * @param lineage - Guardian lineage (0-4)
   * @param level - Guardian level (1-6)
   * @param isHibernating - Whether Guardian is hibernating
   */
  const claimKawsay = useCallback(
    async (
      claimReceiptId: string,
      stakingRecordId: string,
      lineage: number,
      level: number,
      isHibernating: boolean
    ): Promise<boolean> => {
      // Validate object IDs
      if (!claimReceiptId || !stakingRecordId) {
        const errorMsg = 'Missing claim receipt or staking record ID'
        setState('error')
        setError(errorMsg)
        onError?.(new Error(errorMsg))
        return false
      }

      // Validate wallet connection
      if (!account?.address) {
        const errorMsg = 'Wallet not connected'
        setState('error')
        setError(errorMsg)
        onError?.(new Error(errorMsg))
        return false
      }

      // Cannot claim while hibernating
      if (isHibernating) {
        const errorMsg = 'Cannot claim KAWSAY while Guardian is hibernating'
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

        // Validate lineage range (0-4)
        const safeLineage = Math.max(0, Math.min(4, lineage))
        // Validate level range (1-6)
        const safeLevel = Math.max(1, Math.min(6, level))

        // Call claim_kawsay_entry function
        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.KAWSAY}::claim_kawsay_entry`,
          arguments: [
            tx.object(CONTRACTS.KAWSAY_TREASURY_ID), // treasury: &mut KawsayTreasury
            tx.object(claimReceiptId),               // receipt: &mut ClaimReceipt
            tx.object(stakingRecordId),              // staking_record: &mut StakingRecord
            tx.pure.u8(safeLineage),                 // lineage: u8
            tx.pure.u64(safeLevel),                  // level: u64
            tx.pure.bool(false),                     // is_hibernating: always false (validated above)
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

        // Parse claimed amount from transaction events with proper validation
        let claimedAmount = '0'
        let parseError: string | null = null
        try {
          const txDetails = await getTransactionBlock(digest)
          const claimEvent = txDetails.events.find(e => e.type === KAWSAY_CLAIMED_EVENT)
          if (claimEvent) {
            const eventData = parseClaimEvent(claimEvent.parsedJson)
            if (eventData) {
              claimedAmount = eventData.net_amount
            } else {
              parseError = 'Invalid event data format'
            }
          } else {
            parseError = 'Claim event not found in transaction'
          }
        } catch (e) {
          parseError = e instanceof Error ? e.message : 'Failed to parse events'
        }

        // Check again if still current operation
        if (operationIdRef.current !== currentOpId) {
          return false
        }

        setState('success')
        setResult({ digest, amount: claimedAmount })
        invalidateQueries()
        // Log parse errors for debugging but still report success
        if (parseError) {
          console.warn('Event parsing warning:', parseError)
        }
        onSuccess?.(digest, claimedAmount)
        return true
      } catch (err) {
        // Only update state if this is still the current operation
        if (operationIdRef.current !== currentOpId) {
          return false
        }
        const errorMessage = err instanceof Error ? err.message : 'Failed to claim KAWSAY'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  /**
   * Batch claim KAWSAY for multiple Guardians in a single transaction
   * More gas-efficient than claiming one by one
   *
   * @param claims - Array of claim data
   */
  const claimAllKawsay = useCallback(
    async (
      claims: Array<{
        claimReceiptId: string
        stakingRecordId: string
        lineage: number
        level: number
        isHibernating: boolean
      }>
    ): Promise<boolean> => {
      // Validate wallet connection
      if (!account?.address) {
        const errorMsg = 'Wallet not connected'
        setState('error')
        setError(errorMsg)
        onError?.(new Error(errorMsg))
        return false
      }

      // Filter out hibernating guardians and validate IDs
      const validClaims = claims.filter(c =>
        !c.isHibernating &&
        c.claimReceiptId &&
        c.stakingRecordId
      )

      if (validClaims.length === 0) {
        const errorMsg = 'No valid Guardians to claim from'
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

        // Add claim call for each Guardian with validated parameters
        for (const claim of validClaims) {
          const safeLineage = Math.max(0, Math.min(4, claim.lineage))
          const safeLevel = Math.max(1, Math.min(6, claim.level))

          tx.moveCall({
            target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.KAWSAY}::claim_kawsay_entry`,
            arguments: [
              tx.object(CONTRACTS.KAWSAY_TREASURY_ID),
              tx.object(claim.claimReceiptId),
              tx.object(claim.stakingRecordId),
              tx.pure.u8(safeLineage),
              tx.pure.u64(safeLevel),
              tx.pure.bool(false), // Always false (validated above)
            ],
          })
        }

        setState('pending')

        const response = await dAppKit.signAndExecuteTransaction({ transaction: tx })

        // Check if this operation is still current
        if (operationIdRef.current !== currentOpId) {
          return false
        }

        const digest = response.$kind === 'Transaction'
          ? response.Transaction.digest
          : response.FailedTransaction?.digest

        if (!digest) throw new Error('Transaction failed')

        // Parse total claimed amount from all KawsayClaimed events with validation
        let totalClaimed = BigInt(0)
        let eventsFound = 0
        try {
          const txDetails = await getTransactionBlock(digest)
          const claimEvents = txDetails.events.filter(e => e.type === KAWSAY_CLAIMED_EVENT)
          for (const event of claimEvents) {
            const eventData = parseClaimEvent(event.parsedJson)
            if (eventData) {
              totalClaimed += BigInt(eventData.net_amount)
              eventsFound++
            }
          }
          if (eventsFound < validClaims.length) {
            console.warn(`Only found ${eventsFound}/${validClaims.length} claim events`)
          }
        } catch (e) {
          console.warn('Event parsing warning:', e instanceof Error ? e.message : 'Unknown error')
        }

        // Check again if still current operation
        if (operationIdRef.current !== currentOpId) {
          return false
        }

        setState('success')
        setResult({ digest, amount: totalClaimed.toString() })
        invalidateQueries()
        onSuccess?.(digest, totalClaimed.toString())
        return true
      } catch (err) {
        // Only update state if this is still the current operation
        if (operationIdRef.current !== currentOpId) {
          return false
        }
        const errorMessage = err instanceof Error ? err.message : 'Failed to batch claim KAWSAY'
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
    initializeKawsayTracking,
    claimKawsay,
    claimAllKawsay,
    reset,
    isLoading: state === 'signing' || state === 'pending',
    isConfirming: state === 'confirming',
    isSuccess: state === 'success',
    isError: state === 'error',
  }
}

/**
 * Lineage IDs (must match contract)
 */
export const LINEAGE_IDS = {
  ALTUS: 0,
  UMBRA: 1,
  IGNIS: 2,
  LOTUS: 3,
  AMARU: 4,
} as const

/**
 * Get lineage ID from name
 */
export function getLineageId(lineageName: string): number {
  const normalized = lineageName.toUpperCase()
  return LINEAGE_IDS[normalized as keyof typeof LINEAGE_IDS] ?? 0
}
