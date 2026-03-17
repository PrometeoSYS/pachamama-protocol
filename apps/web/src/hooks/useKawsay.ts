'use client'

import { useQuery } from '@tanstack/react-query'
import { getCoinBalance, getObject } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'
import type { LineageId } from '@/config'

// KAWSAY generation rates per epoch (with 9 decimals)
const BASE_RATES: Record<LineageId, number> = {
  ALTUS: 10_000_000_000,  // 10 KAWSAY/epoch
  UMBRA: 12_000_000_000,  // 12 KAWSAY/epoch
  IGNIS: 15_000_000_000,  // 15 KAWSAY/epoch
  LOTUS: 18_000_000_000,  // 18 KAWSAY/epoch
  AMARU: 25_000_000_000,  // 25 KAWSAY/epoch
}

// Level multipliers (basis points, 10000 = 1x)
const LEVEL_MULTIPLIERS: Record<number, number> = {
  1: 10000,  // 1.0x
  2: 12500,  // 1.25x
  3: 15000,  // 1.5x
  4: 17500,  // 1.75x
  5: 20000,  // 2.0x
  6: 25000,  // 2.5x
}

// Staking bonus tiers (basis points)
const STAKING_BONUSES: Record<number, { days: number; bonus: number; label: string }> = {
  0: { days: 0, bonus: 0, label: 'No Bonus' },
  1: { days: 7, bonus: 500, label: '+5% (7 days)' },
  2: { days: 30, bonus: 1500, label: '+15% (30 days)' },
  3: { days: 90, bonus: 3000, label: '+30% (90 days)' },
  4: { days: 365, bonus: 5000, label: '+50% (365 days)' },
}

// Action costs (with 9 decimals)
export const KAWSAY_COSTS = {
  BREEDING: {
    G0: 100_000_000_000,     // 100 KAWSAY
    G1: 300_000_000_000,     // 300 KAWSAY
    G2: 900_000_000_000,     // 900 KAWSAY
    G3: 2_700_000_000_000,   // 2,700 KAWSAY
    G4: 8_100_000_000_000,   // 8,100 KAWSAY
  },
  RITUALS: {
    PACHAMAMA: 50_000_000_000,   // 50 KAWSAY
    INTI: 100_000_000_000,       // 100 KAWSAY
    QUILLA: 200_000_000_000,     // 200 KAWSAY
    VIRACOCHA: 500_000_000_000,  // 500 KAWSAY
  },
  ACTIONS: {
    RENAME: 25_000_000_000,           // 25 KAWSAY
    EVOLUTION_LVL4: 50_000_000_000,   // 50 KAWSAY
    EVOLUTION_LVL5: 100_000_000_000,  // 100 KAWSAY
    EVOLUTION_LVL6: 250_000_000_000,  // 250 KAWSAY
    COSMETIC: 75_000_000_000,         // 75 KAWSAY
    BLESSING: 150_000_000_000,        // 150 KAWSAY
    WAKE_HIBERNATION: 75_000_000_000, // 75 KAWSAY
  },
} as const

export interface KawsayTreasuryStats {
  totalMinted: bigint
  totalBurned: bigint
  totalProtocolFees: bigint
  communityPoolBalance: bigint
  protocolPoolBalance: bigint
  monthlyPoolRemaining: bigint
  currentEpoch: number
}

export interface KawsayBalance {
  balance: bigint
  formatted: string
  coinObjectCount: number
}

/**
 * Calculate daily KAWSAY generation rate for a guardian
 */
export function calculateDailyRate(lineage: LineageId, evolutionStage: number): number {
  const baseRate = BASE_RATES[lineage] ?? BASE_RATES.ALTUS
  const multiplier = LEVEL_MULTIPLIERS[evolutionStage] ?? LEVEL_MULTIPLIERS[1]
  return (baseRate * multiplier) / 10000
}

/**
 * Calculate estimated KAWSAY earnings
 */
export function calculateEstimatedEarnings(
  lineage: LineageId,
  evolutionStage: number,
  epochsSinceLastClaim: number,
  stakingTier: number = 0
): bigint {
  const dailyRate = calculateDailyRate(lineage, evolutionStage)
  const baseAmount = BigInt(dailyRate) * BigInt(epochsSinceLastClaim)

  const stakingBonus = STAKING_BONUSES[stakingTier]?.bonus ?? 0
  const bonusAmount = (baseAmount * BigInt(stakingBonus)) / BigInt(10000)

  return baseAmount + bonusAmount
}

/**
 * Get staking tier info
 */
export function getStakingTierInfo(epochsStaked: number): typeof STAKING_BONUSES[number] {
  if (epochsStaked >= 365) return STAKING_BONUSES[4]
  if (epochsStaked >= 90) return STAKING_BONUSES[3]
  if (epochsStaked >= 30) return STAKING_BONUSES[2]
  if (epochsStaked >= 7) return STAKING_BONUSES[1]
  return STAKING_BONUSES[0]
}

/**
 * Get breeding cost for a generation
 */
export function getBreedingCost(generation: number): bigint {
  const costs = [
    KAWSAY_COSTS.BREEDING.G0,
    KAWSAY_COSTS.BREEDING.G1,
    KAWSAY_COSTS.BREEDING.G2,
    KAWSAY_COSTS.BREEDING.G3,
    KAWSAY_COSTS.BREEDING.G4,
  ]
  return BigInt(costs[Math.min(generation, 4)])
}

/**
 * Format KAWSAY amount (9 decimals to human readable)
 */
export function formatKawsay(amount: bigint | string | number): string {
  const value = BigInt(amount)
  const kawsay = Number(value) / 1_000_000_000
  return kawsay.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
}

/**
 * Hook to get user's KAWSAY balance
 */
export function useKawsayBalance(address: string | undefined) {
  return useQuery({
    queryKey: ['kawsay-balance', address],
    queryFn: async (): Promise<KawsayBalance> => {
      if (!address) {
        return { balance: BigInt(0), formatted: '0', coinObjectCount: 0 }
      }

      try {
        const result = await getCoinBalance(address, CONTRACTS.TYPES.KAWSAY)
        const balance = BigInt(result.totalBalance)
        return {
          balance,
          formatted: formatKawsay(balance),
          coinObjectCount: result.coinObjectCount,
        }
      } catch {
        // KAWSAY coin may not exist yet for this user
        return { balance: BigInt(0), formatted: '0', coinObjectCount: 0 }
      }
    },
    enabled: !!address,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  })
}

/**
 * Hook to get KAWSAY treasury stats
 */
export function useKawsayTreasury() {
  return useQuery({
    queryKey: ['kawsay-treasury'],
    queryFn: async (): Promise<KawsayTreasuryStats> => {
      const response = await getObject(CONTRACTS.KAWSAY_TREASURY_ID)
      const fields = response.data.content?.fields as Record<string, unknown>

      if (!fields) {
        throw new Error('Treasury not found')
      }

      return {
        totalMinted: BigInt(String(fields.total_minted ?? 0)),
        totalBurned: BigInt(String(fields.total_burned ?? 0)),
        totalProtocolFees: BigInt(String(fields.total_protocol_fees ?? 0)),
        communityPoolBalance: BigInt(String((fields.community_pool as { value?: string })?.value ?? 0)),
        protocolPoolBalance: BigInt(String((fields.protocol_pool as { value?: string })?.value ?? 0)),
        monthlyPoolRemaining: BigInt(String(fields.monthly_pool_remaining ?? 0)),
        currentEpoch: Number(fields.current_epoch ?? 0),
      }
    },
    staleTime: 60 * 1000,
    retry: 2,
  })
}

export { STAKING_BONUSES }
