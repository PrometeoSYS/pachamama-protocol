'use client'

import { useState, useCallback, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useDAppKit, useCurrentAccount } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { getObject } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'

// Mutation types (must match contract)
export const MUTATION_TYPES = {
  BENEFICIAL: 0,
  NEUTRAL: 1,
  HARMFUL: 2,
  COSMIC: 3,
} as const

export type MutationType = typeof MUTATION_TYPES[keyof typeof MUTATION_TYPES]

// DNA modification targets
export const DNA_TARGETS = {
  PHYSICAL: 0,
  MENTAL: 1,
  SPIRITUAL: 2,
  ELEMENTAL: 3,
  COSMIC: 4,
} as const

export type DnaTarget = typeof DNA_TARGETS[keyof typeof DNA_TARGETS]

// Mutation display info
export const MUTATION_INFO: Record<MutationType, { name: string; icon: string; effect: string }> = {
  0: { name: 'Beneficial', icon: '✨', effect: '+5-15% stat boost' },
  1: { name: 'Neutral', icon: '⚖️', effect: 'No stat change' },
  2: { name: 'Harmful', icon: '⚠️', effect: '-5-10% stat reduction' },
  3: { name: 'Cosmic', icon: '🌌', effect: 'Unique trait unlock' },
}

// DNA target display info
export const TARGET_INFO: Record<DnaTarget, { name: string; icon: string; affectedStats: string[] }> = {
  0: { name: 'Physical', icon: '💪', affectedStats: ['Strength', 'Endurance', 'Speed'] },
  1: { name: 'Mental', icon: '🧠', affectedStats: ['Intelligence', 'Wisdom', 'Focus'] },
  2: { name: 'Spiritual', icon: '🔮', affectedStats: ['Spirit', 'Harmony', 'Intuition'] },
  3: { name: 'Elemental', icon: '🔥', affectedStats: ['Fire', 'Water', 'Earth', 'Air'] },
  4: { name: 'Cosmic', icon: '⭐', affectedStats: ['Luck', 'Destiny', 'Transcendence'] },
}

export interface Mutation {
  mutationType: MutationType
  target: DnaTarget
  magnitude: number
  epoch: number
  isActive: boolean
}

export interface EpigeneticProfile {
  guardianId: string
  mutations: Mutation[]
  mutationCount: number
  stability: number
  lastMutation: number
  cosmicResonance: number
}

export type EpigeneticState = 'idle' | 'confirming' | 'signing' | 'pending' | 'success' | 'error'

// Random object address on SUI
const SUI_RANDOM_OBJECT = '0x0000000000000000000000000000000000000000000000000000000000000008'

/**
 * Hook to fetch Guardian's epigenetic profile
 */
export function useEpigeneticProfile(guardianId?: string) {
  return useQuery({
    queryKey: ['epigenetic-profile', guardianId],
    queryFn: async (): Promise<EpigeneticProfile | null> => {
      if (!guardianId) return null

      try {
        const response = await getObject(guardianId)
        const fields = response.data?.content?.fields as Record<string, unknown>
        if (!fields) return null

        // Parse mutations from Guardian DNA
        const mutationsRaw = (fields.mutations as unknown[]) || []
        const mutations: Mutation[] = mutationsRaw.map((m: unknown) => {
          const mutation = m as Record<string, unknown>
          return {
            mutationType: (Number(mutation.mutation_type) || 0) as MutationType,
            target: (Number(mutation.target) || 0) as DnaTarget,
            magnitude: Number(mutation.magnitude) || 0,
            epoch: Number(mutation.epoch) || 0,
            isActive: Boolean(mutation.is_active),
          }
        })

        return {
          guardianId,
          mutations,
          mutationCount: mutations.length,
          stability: Number(fields.dna_stability) || 100,
          lastMutation: Number(fields.last_mutation_epoch) || 0,
          cosmicResonance: Number(fields.cosmic_resonance) || 0,
        }
      } catch (error) {
        console.error('Failed to fetch epigenetic profile:', error)
        return null
      }
    },
    enabled: !!guardianId,
    staleTime: 30 * 1000,
  })
}

/**
 * Hook for epigenetic modification operations
 */
export function useEpigeneticModification(options: { onSuccess?: (mutation: MutationType) => void; onError?: (error: Error) => void } = {}) {
  const { onSuccess, onError } = options
  const queryClient = useQueryClient()
  const dAppKit = useDAppKit()
  const account = useCurrentAccount()
  const [state, setState] = useState<EpigeneticState>('idle')
  const [error, setError] = useState<string | null>(null)
  const operationIdRef = useRef(0)

  const invalidateQueries = useCallback(() => {
    if (account?.address) {
      queryClient.invalidateQueries({ queryKey: ['epigenetic-profile'] })
      queryClient.invalidateQueries({ queryKey: ['my-guardians', account.address] })
    }
  }, [queryClient, account?.address])

  /**
   * Trigger a mutation on a Guardian's DNA
   */
  const triggerMutation = useCallback(
    async (guardianId: string, target: DnaTarget, kawsayPayment: string): Promise<boolean> => {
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
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.EPIGENETICS}::trigger_mutation`,
          arguments: [
            tx.object(guardianId),
            tx.pure.u8(target),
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
        onSuccess?.(MUTATION_TYPES.NEUTRAL)
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to trigger mutation'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  /**
   * Stabilize Guardian DNA to prevent harmful mutations
   */
  const stabilizeDna = useCallback(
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
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.EPIGENETICS}::stabilize_dna`,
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
        onSuccess?.(MUTATION_TYPES.NEUTRAL)
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to stabilize DNA'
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
    triggerMutation,
    stabilizeDna,
    reset,
    isLoading: state === 'signing' || state === 'pending',
  }
}

/**
 * Get mutation info
 */
export function getMutationInfo(mutationType: MutationType) {
  return MUTATION_INFO[mutationType] || MUTATION_INFO[1]
}

/**
 * Get target info
 */
export function getTargetInfo(target: DnaTarget) {
  return TARGET_INFO[target] || TARGET_INFO[0]
}

/**
 * Calculate mutation cost (5x increase for scarcity)
 */
export function calculateMutationCost(target: DnaTarget, currentMutations: number): bigint {
  const baseCost = BigInt(500_000_000_000) // 500 KAWSAY (was 100)
  const targetMultiplier = [1, 1, 2, 2, 3] // Cosmic most expensive
  const mutationPenalty = BigInt(Math.pow(1.5, Math.min(currentMutations, 10)))
  return baseCost * BigInt(targetMultiplier[target] || 1) * mutationPenalty
}

/**
 * Calculate mutation success chance
 */
export function calculateMutationChance(stability: number, cosmicResonance: number): number {
  const baseChance = 50
  const stabilityBonus = Math.min(stability / 2, 25)
  const resonanceBonus = Math.min(cosmicResonance / 10, 15)
  return Math.min(baseChance + stabilityBonus + resonanceBonus, 95)
}
