// $KAWSAY Token Types - Synced with kawsay.move

import type { LineageId } from './guardian'

// ============================================================================
// Constants (from kawsay.move)
// ============================================================================

export const KAWSAY_DECIMALS = 9

// Max wallet balance: 100,000 KAWSAY
export const MAX_WALLET_BALANCE = 100_000n * 10n ** BigInt(KAWSAY_DECIMALS)

// Monthly pool: 10,000,000 KAWSAY
export const MONTHLY_POOL = 10_000_000n * 10n ** BigInt(KAWSAY_DECIMALS)

// Decay rate: 1% per day after inactivity
export const DECAY_RATE_BPS = 100 // basis points

// Days of inactivity before decay starts
export const INACTIVITY_THRESHOLD_DAYS = 30

// Minimum days between claims
export const MIN_CLAIM_INTERVAL_DAYS = 1

// ============================================================================
// Generation Rates (KAWSAY per day, with decimals)
// ============================================================================

export const BASE_GENERATION_RATES: Record<LineageId, bigint> = {
  ALTUS: 10n * 10n ** BigInt(KAWSAY_DECIMALS),  // 10 KAWSAY/day
  UMBRA: 12n * 10n ** BigInt(KAWSAY_DECIMALS),  // 12 KAWSAY/day
  IGNIS: 15n * 10n ** BigInt(KAWSAY_DECIMALS),  // 15 KAWSAY/day
  LOTUS: 18n * 10n ** BigInt(KAWSAY_DECIMALS),  // 18 KAWSAY/day
  AMARU: 25n * 10n ** BigInt(KAWSAY_DECIMALS),  // 25 KAWSAY/day
}

// Human-readable rates
export const GENERATION_RATES: Record<LineageId, number> = {
  ALTUS: 10,
  UMBRA: 12,
  IGNIS: 15,
  LOTUS: 18,
  AMARU: 25,
}

// ============================================================================
// Level Multipliers (in basis points, 10000 = 1.0x)
// ============================================================================

export const LEVEL_MULTIPLIERS_BPS: Record<number, number> = {
  1: 10_000,  // 1.0x
  2: 12_000,  // 1.2x
  3: 15_000,  // 1.5x
  4: 18_000,  // 1.8x
  5: 22_000,  // 2.2x
  6: 25_000,  // 2.5x
}

export const LEVEL_MULTIPLIERS: Record<number, number> = {
  1: 1.0,
  2: 1.2,
  3: 1.5,
  4: 1.8,
  5: 2.2,
  6: 2.5,
}

// ============================================================================
// Costs (in whole KAWSAY units)
// ============================================================================

export const KAWSAY_COSTS = {
  BREEDING_G0_TO_G1: 100,
  BREEDING_MULTIPLIER: 3, // Each generation costs 3x more
  SUPAY_RESCUE: 500,
  REVEAL_HIDDEN_GENE: 200,
  TIME_TRAVEL_PER_100_YEARS: 1000,
  CURE_DISEASE: 150,
  BASIC_ARTIFACT: 50,
} as const

// ============================================================================
// Structures
// ============================================================================

export interface KawsayTreasury {
  totalSupply: bigint
  totalBurned: bigint
  communityPool: bigint
  lastDistributionEpoch: number
}

export interface ClaimReceipt {
  guardianId: string
  lastClaimDay: number
  totalClaimed: bigint
}

export interface KawsayBalance {
  amount: bigint
  lastActivityDay: number
  isDecaying: boolean
}

// ============================================================================
// Events
// ============================================================================

export interface KawsayMintedEvent {
  amount: bigint
  recipient: string
}

export interface KawsayBurnedEvent {
  amount: bigint
  burner: string
}

export interface KawsayClaimedEvent {
  guardianId: string
  amount: bigint
  claimer: string
}

export interface KawsayDecayedEvent {
  amount: bigint
  wallet: string
}

export interface CommunityPoolDepositEvent {
  amount: bigint
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Convert KAWSAY amount from raw units to display units
 */
export function formatKawsay(raw: bigint): string {
  const divisor = 10n ** BigInt(KAWSAY_DECIMALS)
  const whole = raw / divisor
  const fraction = raw % divisor
  if (fraction === 0n) {
    return whole.toString()
  }
  const fractionStr = fraction.toString().padStart(KAWSAY_DECIMALS, '0').replace(/0+$/, '')
  return `${whole}.${fractionStr}`
}

/**
 * Convert KAWSAY amount from display units to raw units
 */
export function parseKawsay(display: string | number): bigint {
  const [whole, fraction = ''] = display.toString().split('.')
  const paddedFraction = fraction.padEnd(KAWSAY_DECIMALS, '0').slice(0, KAWSAY_DECIMALS)
  return BigInt(whole) * 10n ** BigInt(KAWSAY_DECIMALS) + BigInt(paddedFraction)
}

/**
 * Calculate daily generation for a guardian
 */
export function calculateDailyGeneration(lineage: LineageId, level: number): number {
  const base = GENERATION_RATES[lineage]
  const multiplier = LEVEL_MULTIPLIERS[level] ?? 1
  return base * multiplier
}

/**
 * Calculate breeding cost for a generation
 */
export function calculateBreedingCost(generation: number): number {
  const base = KAWSAY_COSTS.BREEDING_G0_TO_G1
  return base * Math.pow(KAWSAY_COSTS.BREEDING_MULTIPLIER, generation)
}
