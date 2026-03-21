'use client'

import { useState, useCallback, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useDAppKit, useCurrentAccount } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { getOwnedObjects, getObject } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'

// Wisdom categories (must match contract)
export const WISDOM_CATEGORIES = {
  PACHAMAMA: 0,     // Earth wisdom
  INTI: 1,          // Solar wisdom
  QUILLA: 2,        // Lunar wisdom
  VIRACOCHA: 3,     // Creator wisdom
  APUS: 4,          // Mountain spirits
  YAKUMAMA: 5,      // Water spirits
} as const

export type WisdomCategory = typeof WISDOM_CATEGORIES[keyof typeof WISDOM_CATEGORIES]

// Category display info
export const CATEGORY_INFO: Record<WisdomCategory, { name: string; icon: string; element: string; description: string }> = {
  0: { name: 'Pachamama', icon: '🌍', element: 'Earth', description: 'Wisdom of the Earth Mother' },
  1: { name: 'Inti', icon: '☀️', element: 'Fire', description: 'Solar knowledge and power' },
  2: { name: 'Quilla', icon: '🌙', element: 'Water', description: 'Lunar mysteries and cycles' },
  3: { name: 'Viracocha', icon: '✨', element: 'Aether', description: 'Creator\'s divine wisdom' },
  4: { name: 'Apus', icon: '⛰️', element: 'Stone', description: 'Mountain spirit teachings' },
  5: { name: 'Yakumama', icon: '💧', element: 'Water', description: 'Serpent of the waters' },
}

export interface WisdomEntry {
  id: string
  category: WisdomCategory
  title: string
  content: string
  author: string
  epoch: number
  likes: number
  isApproved: boolean
}

export interface CodexProgress {
  guardianId: string
  entriesRead: number
  wisdomPoints: number
  categoriesUnlocked: WisdomCategory[]
  lastReadEpoch: number
  favoriteCategory: WisdomCategory | null
}

export type CodexState = 'idle' | 'confirming' | 'signing' | 'pending' | 'success' | 'error'

/**
 * Hook to fetch all Codex entries
 */
export function useCodexEntries(category?: WisdomCategory) {
  return useQuery({
    queryKey: ['codex-entries', category],
    queryFn: async (): Promise<WisdomEntry[]> => {
      // For now, return sample wisdom entries
      // In production, fetch from on-chain Codex
      const sampleEntries: WisdomEntry[] = [
        {
          id: '1',
          category: WISDOM_CATEGORIES.PACHAMAMA,
          title: 'The Sacred Balance',
          content: 'Pachamama teaches us that all life is interconnected...',
          author: 'Genesis Guardian',
          epoch: 1,
          likes: 42,
          isApproved: true,
        },
        {
          id: '2',
          category: WISDOM_CATEGORIES.INTI,
          title: 'Children of the Sun',
          content: 'Inti, the Sun Father, gives life to all beings...',
          author: 'Solar Priest',
          epoch: 7,
          likes: 89,
          isApproved: true,
        },
        {
          id: '3',
          category: WISDOM_CATEGORIES.QUILLA,
          title: 'Lunar Cycles',
          content: 'The phases of Quilla guide the rhythms of creation...',
          author: 'Moon Keeper',
          epoch: 14,
          likes: 67,
          isApproved: true,
        },
      ]

      if (category !== undefined) {
        return sampleEntries.filter(e => e.category === category)
      }
      return sampleEntries
    },
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Hook to fetch Guardian's Codex progress
 */
export function useCodexProgress(guardianId?: string) {
  return useQuery({
    queryKey: ['codex-progress', guardianId],
    queryFn: async (): Promise<CodexProgress | null> => {
      if (!guardianId) return null

      try {
        const response = await getObject(guardianId)
        const fields = response.data?.content?.fields as Record<string, unknown>
        if (!fields) return null

        const unlockedRaw = (fields.categories_unlocked as number[]) || []
        return {
          guardianId,
          entriesRead: Number(fields.entries_read) || 0,
          wisdomPoints: Number(fields.wisdom_points) || 0,
          categoriesUnlocked: unlockedRaw as WisdomCategory[],
          lastReadEpoch: Number(fields.last_read_epoch) || 0,
          favoriteCategory: fields.favorite_category !== undefined
            ? (Number(fields.favorite_category) as WisdomCategory)
            : null,
        }
      } catch (error) {
        console.error('Failed to fetch codex progress:', error)
        return null
      }
    },
    enabled: !!guardianId,
    staleTime: 60 * 1000,
  })
}

/**
 * Hook for Codex interactions
 */
export function useCodexInteraction(options: { onSuccess?: () => void; onError?: (error: Error) => void } = {}) {
  const { onSuccess, onError } = options
  const queryClient = useQueryClient()
  const dAppKit = useDAppKit()
  const account = useCurrentAccount()
  const [state, setState] = useState<CodexState>('idle')
  const [error, setError] = useState<string | null>(null)
  const operationIdRef = useRef(0)

  const invalidateQueries = useCallback(() => {
    if (account?.address) {
      queryClient.invalidateQueries({ queryKey: ['codex-progress'] })
      queryClient.invalidateQueries({ queryKey: ['codex-entries'] })
      queryClient.invalidateQueries({ queryKey: ['my-guardians', account.address] })
    }
  }, [queryClient, account?.address])

  /**
   * Submit a new wisdom entry to the Codex
   */
  const submitWisdom = useCallback(
    async (
      guardianId: string,
      category: WisdomCategory,
      title: string,
      content: string,
      kawsayPayment: string
    ): Promise<boolean> => {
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
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.CODEX}::submit_wisdom`,
          arguments: [
            tx.object(guardianId),
            tx.pure.u8(category),
            tx.pure.string(title),
            tx.pure.string(content),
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
        const errorMessage = err instanceof Error ? err.message : 'Failed to submit wisdom'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  /**
   * Like a wisdom entry
   */
  const likeEntry = useCallback(
    async (entryId: string): Promise<boolean> => {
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
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.CODEX}::like_entry`,
          arguments: [
            tx.pure.address(entryId),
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
        const errorMessage = err instanceof Error ? err.message : 'Failed to like entry'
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
    submitWisdom,
    likeEntry,
    reset,
    isLoading: state === 'signing' || state === 'pending',
  }
}

/**
 * Get category info
 */
export function getCategoryInfo(category: WisdomCategory) {
  return CATEGORY_INFO[category] || CATEGORY_INFO[0]
}

/**
 * Calculate wisdom submission cost
 */
export function calculateSubmissionCost(category: WisdomCategory): bigint {
  const baseCost = BigInt(10_000_000_000) // 10 KAWSAY
  const categoryMultiplier = [1, 2, 2, 5, 3, 3] // Viracocha most expensive
  return baseCost * BigInt(categoryMultiplier[category] || 1)
}

/**
 * Calculate wisdom points earned
 */
export function calculateWisdomPoints(entriesRead: number, likes: number): number {
  return entriesRead * 10 + likes * 5
}
