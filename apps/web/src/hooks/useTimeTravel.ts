'use client'

import { useState, useCallback, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useDAppKit, useCurrentAccount } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { getObject } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'

// Time eras (must match contract)
export const TIME_ERAS = {
  PRIMORDIAL: 0,     // Before creation
  ANCIENT: 1,        // First civilizations
  CLASSICAL: 2,      // Inca golden age
  CONQUEST: 3,       // Colonial period
  MODERN: 4,         // Present day
  FUTURE: 5,         // Beyond time
  PACHAKUTI: 6,      // World reversal
} as const

export type TimeEra = typeof TIME_ERAS[keyof typeof TIME_ERAS]

// Era display info
export const ERA_INFO: Record<TimeEra, { name: string; icon: string; description: string; yearRange: string }> = {
  0: { name: 'Primordial', icon: '🌌', description: 'The void before creation', yearRange: '∞ BCE' },
  1: { name: 'Ancient', icon: '🏛️', description: 'First guardians emerged', yearRange: '3000 BCE' },
  2: { name: 'Classical', icon: '👑', description: 'Height of Inca power', yearRange: '1400 CE' },
  3: { name: 'Conquest', icon: '⚔️', description: 'The great upheaval', yearRange: '1500 CE' },
  4: { name: 'Modern', icon: '🌆', description: 'Present awakening', yearRange: '2024 CE' },
  5: { name: 'Future', icon: '🚀', description: 'Timeline yet to unfold', yearRange: '2100+ CE' },
  6: { name: 'Pachakuti', icon: '🔄', description: 'The world reversal', yearRange: 'Cyclical' },
}

export interface TimeTravelRecord {
  guardianId: string
  currentEra: TimeEra
  originEra: TimeEra
  travelCount: number
  lastTravel: number
  temporalStability: number
  erasVisited: TimeEra[]
  paradoxCount: number
}

export interface TemporalArtifact {
  artifactId: string
  originEra: TimeEra
  power: number
  isAnchored: boolean
}

export type TimeTravelState = 'idle' | 'confirming' | 'signing' | 'pending' | 'success' | 'error'

// Random object address on SUI
const SUI_RANDOM_OBJECT = '0x0000000000000000000000000000000000000000000000000000000000000008'

/**
 * Hook to fetch Guardian's time travel record
 */
export function useTimeTravelRecord(guardianId?: string) {
  return useQuery({
    queryKey: ['time-travel-record', guardianId],
    queryFn: async (): Promise<TimeTravelRecord | null> => {
      if (!guardianId) return null

      try {
        const response = await getObject(guardianId)
        const fields = response.data?.content?.fields as Record<string, unknown>
        if (!fields) return null

        const erasVisitedRaw = (fields.eras_visited as number[]) || []
        return {
          guardianId,
          currentEra: (Number(fields.current_era) || TIME_ERAS.MODERN) as TimeEra,
          originEra: (Number(fields.origin_era) || TIME_ERAS.MODERN) as TimeEra,
          travelCount: Number(fields.travel_count) || 0,
          lastTravel: Number(fields.last_travel_epoch) || 0,
          temporalStability: Number(fields.temporal_stability) || 100,
          erasVisited: erasVisitedRaw as TimeEra[],
          paradoxCount: Number(fields.paradox_count) || 0,
        }
      } catch (error) {
        console.error('Failed to fetch time travel record:', error)
        return null
      }
    },
    enabled: !!guardianId,
    staleTime: 30 * 1000,
  })
}

/**
 * Hook for time travel operations
 */
export function useTimeTravel(options: { onSuccess?: (targetEra: TimeEra) => void; onError?: (error: Error) => void } = {}) {
  const { onSuccess, onError } = options
  const queryClient = useQueryClient()
  const dAppKit = useDAppKit()
  const account = useCurrentAccount()
  const [state, setState] = useState<TimeTravelState>('idle')
  const [error, setError] = useState<string | null>(null)
  const operationIdRef = useRef(0)

  const invalidateQueries = useCallback(() => {
    if (account?.address) {
      queryClient.invalidateQueries({ queryKey: ['time-travel-record'] })
      queryClient.invalidateQueries({ queryKey: ['my-guardians', account.address] })
      queryClient.invalidateQueries({ queryKey: ['kawsay-balance', account.address] })
    }
  }, [queryClient, account?.address])

  /**
   * Travel to a different era
   */
  const travelToEra = useCallback(
    async (guardianId: string, targetEra: TimeEra, kawsayPayment: string): Promise<boolean> => {
      if (!account?.address) {
        setState('error')
        setError('Wallet not connected')
        return false
      }

      const currentOpId = ++operationIdRef.current
      setError(null)
      setState('confirming')

      try {
        setState('signing')

        const tx = new Transaction()
        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.TIME_TRAVEL}::travel_to_era`,
          arguments: [
            tx.object(guardianId),
            tx.pure.u8(targetEra),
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

        setState('success')
        invalidateQueries()
        onSuccess?.(targetEra)
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to travel through time'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  /**
   * Return to origin era
   */
  const returnToOrigin = useCallback(
    async (guardianId: string): Promise<boolean> => {
      if (!account?.address) {
        setState('error')
        setError('Wallet not connected')
        return false
      }

      const currentOpId = ++operationIdRef.current
      setError(null)
      setState('signing')

      try {
        const tx = new Transaction()
        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.TIME_TRAVEL}::return_to_origin`,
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
        invalidateQueries()
        onSuccess?.(TIME_ERAS.MODERN)
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to return to origin'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  /**
   * Stabilize temporal field
   */
  const stabilizeTemporal = useCallback(
    async (guardianId: string, kawsayPayment: string): Promise<boolean> => {
      if (!account?.address) {
        setState('error')
        setError('Wallet not connected')
        return false
      }

      const currentOpId = ++operationIdRef.current
      setError(null)
      setState('signing')

      try {
        const tx = new Transaction()
        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.TIME_TRAVEL}::stabilize_temporal_field`,
          arguments: [
            tx.object(guardianId),
            tx.object(kawsayPayment),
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
        invalidateQueries()
        onSuccess?.(TIME_ERAS.MODERN)
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to stabilize temporal field'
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
  }, [])

  return {
    state,
    error,
    travelToEra,
    returnToOrigin,
    stabilizeTemporal,
    reset,
    isLoading: state === 'signing' || state === 'pending',
    isConfirming: state === 'confirming',
  }
}

/**
 * Get era info
 */
export function getEraInfo(era: TimeEra) {
  return ERA_INFO[era] || ERA_INFO[TIME_ERAS.MODERN]
}

/**
 * Calculate travel cost based on distance between eras
 */
export function calculateTravelCost(currentEra: TimeEra, targetEra: TimeEra): bigint {
  const baseCost = BigInt(200_000_000_000) // 200 KAWSAY
  const distance = Math.abs(targetEra - currentEra)

  // Pachakuti is special - always most expensive
  if (targetEra === TIME_ERAS.PACHAKUTI) {
    return baseCost * BigInt(10)
  }

  // Cost increases with temporal distance
  return baseCost * BigInt(Math.pow(2, distance))
}

/**
 * Calculate paradox risk
 */
export function calculateParadoxRisk(travelCount: number, temporalStability: number): number {
  const baseRisk = Math.min(travelCount * 5, 50)
  const stabilityFactor = (100 - temporalStability) / 2
  return Math.min(baseRisk + stabilityFactor, 90)
}

/**
 * Check if era is accessible
 */
export function isEraAccessible(targetEra: TimeEra, erasVisited: TimeEra[], travelCount: number): boolean {
  // Pachakuti requires visiting all other eras first
  if (targetEra === TIME_ERAS.PACHAKUTI) {
    const requiredEras = [TIME_ERAS.PRIMORDIAL, TIME_ERAS.ANCIENT, TIME_ERAS.CLASSICAL, TIME_ERAS.CONQUEST, TIME_ERAS.MODERN, TIME_ERAS.FUTURE]
    return requiredEras.every(era => erasVisited.includes(era))
  }

  // Future requires at least 5 travels
  if (targetEra === TIME_ERAS.FUTURE && travelCount < 5) {
    return false
  }

  // Primordial requires high temporal mastery
  if (targetEra === TIME_ERAS.PRIMORDIAL && travelCount < 10) {
    return false
  }

  return true
}
