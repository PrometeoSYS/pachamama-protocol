'use client'

import { useState, useCallback, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useDAppKit, useCurrentAccount } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { getObject } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'

// Disease types (must match contract)
export const DISEASE_TYPES = {
  COSMIC_ENTROPY: 0,
  SOUL_FRAGMENTATION: 1,
  TEMPORAL_DECAY: 2,
  LUNAR_MADNESS: 3,
  VOID_CORRUPTION: 4,
} as const

export type DiseaseType = typeof DISEASE_TYPES[keyof typeof DISEASE_TYPES]

// Disease severity levels
export const SEVERITY_LEVELS = {
  MILD: 0,
  MODERATE: 1,
  SEVERE: 2,
  CRITICAL: 3,
} as const

export type SeverityLevel = typeof SEVERITY_LEVELS[keyof typeof SEVERITY_LEVELS]

// Disease display info
export const DISEASE_INFO: Record<DiseaseType, { name: string; icon: string; description: string; curable: boolean }> = {
  0: { name: 'Cosmic Entropy', icon: '🌌', description: 'Slowly drains KAWSAY generation', curable: true },
  1: { name: 'Soul Fragmentation', icon: '💔', description: 'Reduces breeding success rate', curable: true },
  2: { name: 'Temporal Decay', icon: '⏳', description: 'Accelerates aging', curable: true },
  3: { name: 'Lunar Madness', icon: '🌙', description: 'Random stat fluctuations', curable: true },
  4: { name: 'Void Corruption', icon: '🕳️', description: 'Risk of permanent trait loss', curable: false },
}

// Severity display info
export const SEVERITY_INFO: Record<SeverityLevel, { name: string; color: string; penalty: number }> = {
  0: { name: 'Mild', color: '#22C55E', penalty: 10 },
  1: { name: 'Moderate', color: '#FACC15', penalty: 25 },
  2: { name: 'Severe', color: '#F97316', penalty: 50 },
  3: { name: 'Critical', color: '#EF4444', penalty: 75 },
}

export interface Disease {
  diseaseType: DiseaseType
  severity: SeverityLevel
  contractedEpoch: number
  progressionRate: number
  isChronic: boolean
}

export interface GuardianHealth {
  guardianId: string
  diseases: Disease[]
  immunityLevel: number
  lastCheckup: number
  healingInProgress: boolean
}

export type DiseaseState = 'idle' | 'confirming' | 'signing' | 'pending' | 'success' | 'error'

/**
 * Hook to fetch Guardian health status
 */
export function useGuardianHealth(guardianId?: string) {
  return useQuery({
    queryKey: ['guardian-health', guardianId],
    queryFn: async (): Promise<GuardianHealth | null> => {
      if (!guardianId) return null

      try {
        const response = await getObject(guardianId)
        const fields = response.data?.content?.fields as Record<string, unknown>
        if (!fields) return null

        // Parse diseases from Guardian object
        const diseasesRaw = (fields.diseases as unknown[]) || []
        const diseases: Disease[] = diseasesRaw.map((d: unknown) => {
          const disease = d as Record<string, unknown>
          return {
            diseaseType: (Number(disease.disease_type) || 0) as DiseaseType,
            severity: (Number(disease.severity) || 0) as SeverityLevel,
            contractedEpoch: Number(disease.contracted_epoch) || 0,
            progressionRate: Number(disease.progression_rate) || 0,
            isChronic: Boolean(disease.is_chronic),
          }
        })

        return {
          guardianId,
          diseases,
          immunityLevel: Number(fields.immunity_level) || 0,
          lastCheckup: Number(fields.last_checkup) || 0,
          healingInProgress: Boolean(fields.healing_in_progress),
        }
      } catch (error) {
        console.error('Failed to fetch guardian health:', error)
        return null
      }
    },
    enabled: !!guardianId,
    staleTime: 30 * 1000,
  })
}

/**
 * Hook for disease treatment operations
 */
export function useTreatment(options: { onSuccess?: () => void; onError?: (error: Error) => void } = {}) {
  const { onSuccess, onError } = options
  const queryClient = useQueryClient()
  const dAppKit = useDAppKit()
  const account = useCurrentAccount()
  const [state, setState] = useState<DiseaseState>('idle')
  const [error, setError] = useState<string | null>(null)
  const operationIdRef = useRef(0)

  const invalidateQueries = useCallback(() => {
    if (account?.address) {
      queryClient.invalidateQueries({ queryKey: ['guardian-health'] })
      queryClient.invalidateQueries({ queryKey: ['my-guardians', account.address] })
      queryClient.invalidateQueries({ queryKey: ['kawsay-balance', account.address] })
    }
  }, [queryClient, account?.address])

  /**
   * Treat a disease on a Guardian
   */
  const treatDisease = useCallback(
    async (guardianId: string, diseaseIndex: number, kawsayPayment: string): Promise<boolean> => {
      if (!account?.address) {
        setState('error')
        setError('Wallet not connected')
        return false
      }

      const currentOpId = ++operationIdRef.current
      setState('signing')

      try {
        const tx = new Transaction()
        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.DISEASES}::treat_disease`,
          arguments: [
            tx.object(guardianId),
            tx.pure.u64(diseaseIndex),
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
        onSuccess?.()
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to treat disease'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  /**
   * Perform immunity boost
   */
  const boostImmunity = useCallback(
    async (guardianId: string, kawsayPayment: string): Promise<boolean> => {
      if (!account?.address) {
        setState('error')
        setError('Wallet not connected')
        return false
      }

      const currentOpId = ++operationIdRef.current
      setState('signing')

      try {
        const tx = new Transaction()
        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.DISEASES}::boost_immunity`,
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
        onSuccess?.()
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to boost immunity'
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
    treatDisease,
    boostImmunity,
    reset,
    isLoading: state === 'signing' || state === 'pending',
  }
}

/**
 * Get disease info
 */
export function getDiseaseInfo(diseaseType: DiseaseType) {
  return DISEASE_INFO[diseaseType] || DISEASE_INFO[0]
}

/**
 * Get severity info
 */
export function getSeverityInfo(severity: SeverityLevel) {
  return SEVERITY_INFO[severity] || SEVERITY_INFO[0]
}

/**
 * Calculate treatment cost (5x increase for scarcity)
 */
export function calculateTreatmentCost(diseaseType: DiseaseType, severity: SeverityLevel): bigint {
  const baseCost = BigInt(100_000_000_000) // 100 KAWSAY (was 50)
  const typeCosts = [1, 2, 3, 2, 5] // Void Corruption most expensive
  const severityMultiplier = [1, 2, 4, 8]
  return baseCost * BigInt(typeCosts[diseaseType] || 1) * BigInt(severityMultiplier[severity] || 1)
}

/**
 * Check if disease is curable
 */
export function isDiseasesCurable(diseaseType: DiseaseType): boolean {
  return DISEASE_INFO[diseaseType]?.curable ?? true
}
