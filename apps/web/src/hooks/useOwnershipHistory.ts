'use client'

import { useQuery } from '@tanstack/react-query'
import { queryEvents, getObject } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'

// ===== Constants from Contract =====
export const OWNERSHIP_HISTORY = {
  MAX_OWNERS_TRACKED: 10,
  WEIGHT_DECAY_PERCENT: 20,  // Each older owner gets 20% less
  CREATOR_SHARE_BPS: 2000,   // 20% to creator
  PREVIOUS_OWNERS_BPS: 3000, // 30% to previous owners
  SELLER_BPS: 5000,          // 50% to current seller
} as const

export interface RoyaltyShare {
  owner: string
  shareBps: number
  amount: bigint
}

export interface OwnershipRecord {
  guardianId: string
  currentOwner: string
  previousOwners: string[]
  totalSales: number
  totalVolume: bigint
}

export interface TransferEvent {
  guardianId: string
  from: string
  to: string
  price: bigint
  timestamp: number
}

// ===== Royalty Calculation Functions =====

/**
 * Calculate royalty distribution for a sale
 * Matches the Move contract logic
 */
export function calculateRoyaltyDistribution(
  salePrice: bigint,
  previousOwners: string[],
  creator: string,
  seller: string,
  totalRoyaltyBps: number = 200 // 2% default
): RoyaltyShare[] {
  const totalRoyalty = (salePrice * BigInt(totalRoyaltyBps)) / BigInt(10000)
  const shares: RoyaltyShare[] = []

  // Creator share (20% of royalty)
  const creatorAmount = (totalRoyalty * BigInt(OWNERSHIP_HISTORY.CREATOR_SHARE_BPS)) / BigInt(10000)
  shares.push({
    owner: creator,
    shareBps: OWNERSHIP_HISTORY.CREATOR_SHARE_BPS,
    amount: creatorAmount,
  })

  // Previous owners share (30% of royalty, weighted)
  if (previousOwners.length > 0) {
    const previousOwnersPool = (totalRoyalty * BigInt(OWNERSHIP_HISTORY.PREVIOUS_OWNERS_BPS)) / BigInt(10000)
    const ownerShares = calculateWeightedShares(previousOwners, previousOwnersPool)
    shares.push(...ownerShares)
  }

  // Seller share (50% of royalty)
  const sellerAmount = (totalRoyalty * BigInt(OWNERSHIP_HISTORY.SELLER_BPS)) / BigInt(10000)
  shares.push({
    owner: seller,
    shareBps: OWNERSHIP_HISTORY.SELLER_BPS,
    amount: sellerAmount,
  })

  return shares
}

/**
 * Calculate weighted shares for previous owners
 * More recent owners get larger shares
 */
export function calculateWeightedShares(
  owners: string[],
  totalPool: bigint
): RoyaltyShare[] {
  if (owners.length === 0) return []

  // Calculate weights (most recent = highest weight)
  // Each older owner gets WEIGHT_DECAY_PERCENT less
  const weights: number[] = []
  let weight = 100
  for (let i = 0; i < owners.length; i++) {
    weights.push(weight)
    weight = Math.max(1, weight - OWNERSHIP_HISTORY.WEIGHT_DECAY_PERCENT)
  }

  const totalWeight = weights.reduce((sum, w) => sum + w, 0)

  return owners.map((owner, i) => ({
    owner,
    shareBps: Math.floor((weights[i] * 10000) / totalWeight),
    amount: (totalPool * BigInt(weights[i])) / BigInt(totalWeight),
  }))
}

/**
 * Get the share an owner would receive based on their position
 */
export function getOwnerShareBps(position: number, totalOwners: number): number {
  if (position < 0 || position >= totalOwners) return 0

  let weight = 100
  for (let i = 0; i < position; i++) {
    weight = Math.max(1, weight - OWNERSHIP_HISTORY.WEIGHT_DECAY_PERCENT)
  }

  // Calculate total weight
  let totalWeight = 0
  let w = 100
  for (let i = 0; i < totalOwners; i++) {
    totalWeight += w
    w = Math.max(1, w - OWNERSHIP_HISTORY.WEIGHT_DECAY_PERCENT)
  }

  return Math.floor((weight * 10000) / totalWeight)
}

/**
 * Format royalty amount for display
 */
export function formatRoyaltyAmount(mist: bigint): string {
  const sui = Number(mist) / 1_000_000_000
  return sui.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 })
}

// ===== Hooks =====

/**
 * Hook to fetch transfer history for a Guardian
 */
export function useGuardianTransfers(guardianId: string | undefined) {
  return useQuery({
    queryKey: ['guardian-transfers', guardianId],
    queryFn: async (): Promise<TransferEvent[]> => {
      if (!guardianId) return []

      try {
        // Query transfer events for this Guardian
        const events = await queryEvents(
          CONTRACTS.PACKAGE_ID,
          'ownership_history::TransferRecorded',
          50 // Last 50 transfers
        )

        return events.data
          .map((event) => {
            const parsed = event.parsedJson as {
              guardian_id?: string
              from?: string
              to?: string
              price?: string
            }
            if (parsed?.guardian_id !== guardianId) return null

            const eventWithTime = event as typeof event & { timestampMs?: number | string }
            return {
              guardianId: parsed.guardian_id,
              from: parsed.from || '',
              to: parsed.to || '',
              price: BigInt(parsed.price || 0),
              timestamp: eventWithTime.timestampMs ? Number(eventWithTime.timestampMs) : 0,
            }
          })
          .filter((e): e is TransferEvent => e !== null)
          .sort((a, b) => b.timestamp - a.timestamp)
      } catch (error) {
        console.error('Failed to fetch transfers:', error)
        return []
      }
    },
    enabled: !!guardianId,
    staleTime: 60 * 1000, // 1 minute
  })
}

/**
 * Hook for ownership history utilities
 */
export function useOwnershipHistory() {
  return {
    // Constants
    maxOwnersTracked: OWNERSHIP_HISTORY.MAX_OWNERS_TRACKED,
    weightDecayPercent: OWNERSHIP_HISTORY.WEIGHT_DECAY_PERCENT,
    creatorShareBps: OWNERSHIP_HISTORY.CREATOR_SHARE_BPS,
    previousOwnersBps: OWNERSHIP_HISTORY.PREVIOUS_OWNERS_BPS,
    sellerBps: OWNERSHIP_HISTORY.SELLER_BPS,

    // Utilities
    calculateRoyaltyDistribution,
    calculateWeightedShares,
    getOwnerShareBps,
    formatRoyaltyAmount,
  }
}
