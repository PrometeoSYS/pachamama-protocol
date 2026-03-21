'use client'

import { useQuery } from '@tanstack/react-query'
import { getCoinBalance, getObject } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'
import type { LineageId } from '@/config'

// KAWSAY generation rates per epoch (with 9 decimals)
// REDUCED 90% - Extreme scarcity, players MUST buy KAWSAY
const BASE_RATES: Record<LineageId, number> = {
  ALTUS: 1_000_000_000,   // 1 KAWSAY/epoch
  UMBRA: 1_200_000_000,   // 1.2 KAWSAY/epoch
  IGNIS: 1_500_000_000,   // 1.5 KAWSAY/epoch
  LOTUS: 1_800_000_000,   // 1.8 KAWSAY/epoch
  AMARU: 2_500_000_000,   // 2.5 KAWSAY/epoch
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

// Generation multipliers (basis points) - bred Guardians earn less
const GENERATION_MULTIPLIERS: Record<number, { mult: number; label: string }> = {
  0: { mult: 10000, label: '100% (Genesis)' },
  1: { mult: 8500, label: '85%' },
  2: { mult: 7000, label: '70%' },
  3: { mult: 5500, label: '55%' },
  4: { mult: 4000, label: '40%' },
  5: { mult: 2500, label: '25% (min)' },
}

// Staking bonus tiers (basis points)
const STAKING_BONUSES: Record<number, { days: number; bonus: number; label: string }> = {
  0: { days: 0, bonus: 0, label: 'No Bonus' },
  1: { days: 7, bonus: 500, label: '+5% (7 days)' },
  2: { days: 30, bonus: 1500, label: '+15% (30 days)' },
  3: { days: 90, bonus: 3000, label: '+30% (90 days)' },
  4: { days: 365, bonus: 5000, label: '+50% (365 days)' },
}

// Streak bonuses (basis points)
const STREAK_BONUSES: Record<number, { days: number; bonus: number; label: string }> = {
  0: { days: 0, bonus: 0, label: 'No Streak' },
  1: { days: 7, bonus: 500, label: '+5% (7 days)' },
  2: { days: 14, bonus: 1000, label: '+10% (14 days)' },
  3: { days: 30, bonus: 1500, label: '+15% (30 days)' },
  4: { days: 60, bonus: 2000, label: '+20% (60 days)' },
  5: { days: 90, bonus: 2500, label: '+25% (90 days)' },
}

// Lucky day types
const LUCK_TYPES = {
  NORMAL: { mult: 10000, label: 'Normal Day', emoji: '' },
  GOOD: { mult: 12500, label: 'Good Day', emoji: '🌟' },
  GREAT: { mult: 15000, label: 'Great Day', emoji: '✨' },
  LUCKY: { mult: 20000, label: 'Lucky Day', emoji: '🍀' },
  BLESSED: { mult: 30000, label: 'Blessed Day', emoji: '🌈' },
} as const

// Action costs (with 9 decimals) - INCREASED 5x for scarcity
export const KAWSAY_COSTS = {
  BREEDING: {
    G0: 500_000_000_000,       // 500 KAWSAY
    G1: 1_500_000_000_000,     // 1,500 KAWSAY
    G2: 4_500_000_000_000,     // 4,500 KAWSAY
    G3: 13_500_000_000_000,    // 13,500 KAWSAY
    G4: 40_500_000_000_000,    // 40,500 KAWSAY
  },
  RITUALS: {
    PACHAMAMA: 250_000_000_000,     // 250 KAWSAY
    INTI: 500_000_000_000,          // 500 KAWSAY
    QUILLA: 1_000_000_000_000,      // 1,000 KAWSAY
    VIRACOCHA: 2_500_000_000_000,   // 2,500 KAWSAY
  },
  ACTIONS: {
    RENAME: 100_000_000_000,            // 100 KAWSAY
    EVOLUTION_LVL4: 250_000_000_000,    // 250 KAWSAY
    EVOLUTION_LVL5: 500_000_000_000,    // 500 KAWSAY
    EVOLUTION_LVL6: 1_250_000_000_000,  // 1,250 KAWSAY
    COSMETIC: 300_000_000_000,          // 300 KAWSAY
    BLESSING: 750_000_000_000,          // 750 KAWSAY
    WAKE_HIBERNATION: 300_000_000_000,  // 300 KAWSAY
    HEALING_MIN: 100_000_000_000,       // 100 KAWSAY
    HEALING_MAX: 500_000_000_000,       // 500 KAWSAY
    TIME_TRAVEL: 250_000_000_000,       // 250 KAWSAY
    ARTIFACT_BASIC: 250_000_000_000,    // 250 KAWSAY
    ARTIFACT_RARE: 1_000_000_000_000,   // 1,000 KAWSAY
    ARTIFACT_LEGENDARY: 5_000_000_000_000, // 5,000 KAWSAY
    RESCUE_SUPAY: 2_500_000_000_000,    // 2,500 KAWSAY
    REBIRTH: 1_250_000_000_000,         // 1,250 KAWSAY
    DNA_STABILIZE: 300_000_000_000,     // 300 KAWSAY
    IMMUNITY_BOOST: 250_000_000_000,    // 250 KAWSAY
  },
} as const

// SUI fees (in MIST, 1 SUI = 1_000_000_000 MIST)
// Standard 1 SUI fee for all major actions
export const SUI_FEES = {
  BREEDING: 1_000_000_000,      // 1 SUI
  EVOLUTION: 1_000_000_000,     // 1 SUI
  RITUAL: 1_000_000_000,        // 1 SUI
  RENAME: 1_000_000_000,        // 1 SUI
  ARTIFACT: 1_000_000_000,      // 1 SUI
  TIME_TRAVEL: 1_000_000_000,   // 1 SUI
  RESCUE_SUPAY: 1_000_000_000,  // 1 SUI
  COSMETIC: 1_000_000_000,      // 1 SUI
  HEALING: 1_000_000_000,       // 1 SUI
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
 * Get generation multiplier info
 */
export function getGenerationMultiplier(generation: number): typeof GENERATION_MULTIPLIERS[number] {
  if (generation >= 5) return GENERATION_MULTIPLIERS[5]
  return GENERATION_MULTIPLIERS[generation] ?? GENERATION_MULTIPLIERS[0]
}

/**
 * Get streak bonus info
 */
export function getStreakBonusInfo(streakDays: number): typeof STREAK_BONUSES[number] {
  if (streakDays >= 90) return STREAK_BONUSES[5]
  if (streakDays >= 60) return STREAK_BONUSES[4]
  if (streakDays >= 30) return STREAK_BONUSES[3]
  if (streakDays >= 14) return STREAK_BONUSES[2]
  if (streakDays >= 7) return STREAK_BONUSES[1]
  return STREAK_BONUSES[0]
}

/**
 * Calculate luck multiplier based on epoch and guardian ID (deterministic)
 */
export function getLuckMultiplier(epoch: number, guardianIdFirstByte: number): typeof LUCK_TYPES[keyof typeof LUCK_TYPES] {
  const seed = epoch + guardianIdFirstByte
  const roll = seed % 1000

  if (roll < 1) return LUCK_TYPES.BLESSED     // 0.1%
  if (roll < 20) return LUCK_TYPES.LUCKY      // 1.9%
  if (roll < 100) return LUCK_TYPES.GREAT     // 8%
  if (roll < 300) return LUCK_TYPES.GOOD      // 20%
  return LUCK_TYPES.NORMAL                     // 70%
}

/**
 * Calculate emission multiplier based on quarters since launch
 * Decreases by 3% each quarter, capped at 24% total reduction (lighter)
 */
export function getEmissionMultiplier(launchEpoch: number, currentEpoch: number): number {
  if (currentEpoch <= launchEpoch) return 10000

  const epochsSinceLaunch = currentEpoch - launchEpoch
  const quarters = Math.floor(epochsSinceLaunch / 90) // ~90 days per quarter
  const cappedQuarters = Math.min(quarters, 8) // Cap at 24% reduction

  let multiplier = 10000
  for (let i = 0; i < cappedQuarters; i++) {
    multiplier = Math.floor((multiplier * 9700) / 10000) // 3% reduction
  }
  return multiplier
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

export { STAKING_BONUSES, STREAK_BONUSES, GENERATION_MULTIPLIERS, LUCK_TYPES }
