'use client'

import { useState, useCallback, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useDAppKit, useCurrentAccount } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { getOwnedObjects, getObject } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'

// Artifact rarity tiers (must match contract)
export const ARTIFACT_RARITY = {
  COMMON: 0,
  UNCOMMON: 1,
  RARE: 2,
  EPIC: 3,
  LEGENDARY: 4,
  MYTHIC: 5,
} as const

export type ArtifactRarity = typeof ARTIFACT_RARITY[keyof typeof ARTIFACT_RARITY]

// Rarity display info
export const RARITY_INFO: Record<ArtifactRarity, { name: string; color: string; chance: string }> = {
  0: { name: 'Common', color: '#9CA3AF', chance: '50%' },
  1: { name: 'Uncommon', color: '#22C55E', chance: '25%' },
  2: { name: 'Rare', color: '#3B82F6', chance: '15%' },
  3: { name: 'Epic', color: '#A855F7', chance: '7%' },
  4: { name: 'Legendary', color: '#F59E0B', chance: '2.5%' },
  5: { name: 'Mythic', color: '#EF4444', chance: '0.5%' },
}

export interface Artifact {
  objectId: string
  name: string
  description: string
  artifactType: number
  rarity: ArtifactRarity
  power: number
  createdEpoch: number
  creatorId: string
  isEquipped: boolean
  equippedTo: string | null
}

export type ArtifactState = 'idle' | 'confirming' | 'signing' | 'pending' | 'success' | 'error'

/**
 * Parse Artifact from on-chain object fields
 */
function parseArtifact(objectId: string, fields: Record<string, unknown>): Artifact {
  return {
    objectId,
    name: String(fields.name || 'Unknown Artifact'),
    description: String(fields.description || ''),
    artifactType: Number(fields.artifact_type) || 0,
    rarity: (Number(fields.rarity) || 0) as ArtifactRarity,
    power: Number(fields.power) || 0,
    createdEpoch: Number(fields.created_epoch) || 0,
    creatorId: String(fields.creator_id || ''),
    isEquipped: Boolean(fields.is_equipped),
    equippedTo: fields.equipped_to ? String(fields.equipped_to) : null,
  }
}

/**
 * Hook to fetch user's artifacts
 */
export function useArtifacts(ownerAddress?: string) {
  return useQuery({
    queryKey: ['artifacts', ownerAddress],
    queryFn: async (): Promise<Artifact[]> => {
      if (!ownerAddress) return []

      const response = await getOwnedObjects(
        ownerAddress,
        `${CONTRACTS.PACKAGE_ID}::artifacts::Artifact`
      )

      return response.data
        .filter((obj): obj is typeof obj & { data: { objectId: string; content: { fields: Record<string, unknown> } } } =>
          obj.data?.content?.fields !== undefined
        )
        .map(obj => parseArtifact(obj.data.objectId, obj.data.content.fields))
    },
    enabled: !!ownerAddress,
    staleTime: 30 * 1000,
  })
}

/**
 * Hook for artifact operations
 */
export function useArtifactActions(options: { onSuccess?: () => void; onError?: (error: Error) => void } = {}) {
  const { onSuccess, onError } = options
  const queryClient = useQueryClient()
  const dAppKit = useDAppKit()
  const account = useCurrentAccount()
  const [state, setState] = useState<ArtifactState>('idle')
  const [error, setError] = useState<string | null>(null)
  const operationIdRef = useRef(0)

  const invalidateQueries = useCallback(() => {
    if (account?.address) {
      queryClient.invalidateQueries({ queryKey: ['artifacts', account.address] })
      queryClient.invalidateQueries({ queryKey: ['my-guardians', account.address] })
    }
  }, [queryClient, account?.address])

  /**
   * Equip artifact to a Guardian
   */
  const equipArtifact = useCallback(
    async (artifactId: string, guardianId: string): Promise<boolean> => {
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
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.ARTIFACTS}::equip_artifact`,
          arguments: [
            tx.object(artifactId),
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
        onSuccess?.()
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to equip artifact'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  /**
   * Unequip artifact from a Guardian
   */
  const unequipArtifact = useCallback(
    async (artifactId: string, guardianId: string): Promise<boolean> => {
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
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.ARTIFACTS}::unequip_artifact`,
          arguments: [
            tx.object(artifactId),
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
        onSuccess?.()
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to unequip artifact'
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
    equipArtifact,
    unequipArtifact,
    reset,
    isLoading: state === 'signing' || state === 'pending',
  }
}

/**
 * Get rarity info
 */
export function getRarityInfo(rarity: ArtifactRarity) {
  return RARITY_INFO[rarity] || RARITY_INFO[0]
}

/**
 * Calculate artifact power bonus
 */
export function calculatePowerBonus(rarity: ArtifactRarity, basePower: number): number {
  const multipliers = [1, 1.25, 1.5, 2, 3, 5]
  return Math.floor(basePower * (multipliers[rarity] || 1))
}
