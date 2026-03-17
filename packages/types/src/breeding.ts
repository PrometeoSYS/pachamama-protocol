// Breeding (Tinkuy) Types - Synced with breeding.move

import type { LineageId } from './guardian'

// ============================================================================
// Offspring Types
// ============================================================================

export type OffspringType =
  // Standard (60%)
  | 'HEIR'           // 25% - Better version of one parent
  | 'MIXED'          // 20% - Perfect balance
  | 'RECESSIVE'      // 15% - Grandparent genes
  // Special (30%)
  | 'MINOR_MUTANT'   // 10% - 1 altered gene
  | 'MAJOR_MUTANT'   // 8% - 3+ altered genes
  | 'ALBINO'         // 5% - No pigment, fragile but immune to Supay
  | 'MELANISTIC'     // 4% - All dark, night power x2
  | 'GIANT'          // 2% - 2x size
  | 'DWARF'          // 1% - 0.5x size, evolution x2
  // Rare (8%)
  | 'CHIMERA'        // 3% - 3 fused lineages
  | 'ANCESTRAL'      // 2% - 7+ generation genes
  | 'MIRROR'         // 1.5% - Inverse reflection
  | 'PHASE'          // 1% - Between dimensions
  | 'VOID'           // 0.5% - No lineage, can adopt any
  // Cursed (2%)
  | 'DEFORMED'       // 1% - Ugly but legendary hidden genes
  | 'SHADOWED'       // 0.5% - Mark of Supay
  | 'INCOMPLETE'     // 0.3% - Completes with another Incomplete
  | 'SILENT'         // 0.2% - No initial affirmation
  // Legendary
  | 'VIRACOCHA'      // 0.001% - 5 lineages, immune, KAWSAY x10

export const OFFSPRING_PROBABILITIES: Record<OffspringType, number> = {
  // Standard
  HEIR: 2500,           // 25%
  MIXED: 2000,          // 20%
  RECESSIVE: 1500,      // 15%
  // Special
  MINOR_MUTANT: 1000,   // 10%
  MAJOR_MUTANT: 800,    // 8%
  ALBINO: 500,          // 5%
  MELANISTIC: 400,      // 4%
  GIANT: 200,           // 2%
  DWARF: 100,           // 1%
  // Rare
  CHIMERA: 300,         // 3%
  ANCESTRAL: 200,       // 2%
  MIRROR: 150,          // 1.5%
  PHASE: 100,           // 1%
  VOID: 50,             // 0.5%
  // Cursed
  DEFORMED: 100,        // 1%
  SHADOWED: 50,         // 0.5%
  INCOMPLETE: 30,       // 0.3%
  SILENT: 20,           // 0.2%
  // Legendary
  VIRACOCHA: 1,         // 0.001%
}

// ============================================================================
// Breeding Requirements
// ============================================================================

export const BREEDING_REQUIREMENTS = {
  MIN_LEVEL: 3,           // Flower stage
  MIN_AGE_DAYS: 30,
  MIN_KAWSAY_PERCENT: 50, // % of monthly generation
} as const

// ============================================================================
// Gestation Periods (days based on lunar phase)
// ============================================================================

export type LunarPhase =
  | 'NEW_MOON'
  | 'WAXING_CRESCENT'
  | 'FIRST_QUARTER'
  | 'WAXING_GIBBOUS'
  | 'FULL_MOON'
  | 'WANING_GIBBOUS'
  | 'LAST_QUARTER'
  | 'WANING_CRESCENT'
  | 'LUNAR_ECLIPSE'
  | 'SOLAR_ECLIPSE'

export const GESTATION_DAYS: Record<LunarPhase, number> = {
  NEW_MOON: 28,
  WAXING_CRESCENT: 24,
  FIRST_QUARTER: 21,
  WAXING_GIBBOUS: 18,
  FULL_MOON: 14,
  WANING_GIBBOUS: 18,
  LAST_QUARTER: 21,
  WANING_CRESCENT: 24,
  LUNAR_ECLIPSE: 7,
  SOLAR_ECLIPSE: 3,
}

export const GESTATION_CHARACTERISTICS: Record<LunarPhase, string> = {
  NEW_MOON: 'Potent hidden genes',
  WAXING_CRESCENT: 'Growth tendency',
  FIRST_QUARTER: 'Accelerated growth',
  WAXING_GIBBOUS: 'Strong stats',
  FULL_MOON: 'High mutation chance',
  WANING_GIBBOUS: 'Wisdom genes',
  LAST_QUARTER: 'Ancestral genes',
  WANING_CRESCENT: 'Mystery genes',
  LUNAR_ECLIPSE: 'Special birth',
  SOLAR_ECLIPSE: 'Legendary birth',
}

// ============================================================================
// Breeding Costs (KAWSAY)
// ============================================================================

export const BREEDING_BASE_COST = 100

export const BREEDING_COOLDOWN_DAYS: Record<number, number> = {
  0: 7,   // G0 -> G1
  1: 14,  // G1 -> G2
  2: 21,  // G2 -> G3
  3: 28,  // G3 -> G4
  4: 35,  // G4 -> G5
  5: 42,  // G5 -> G6
  6: 49,  // G6 -> G7
}

/**
 * Calculate breeding cost for a generation (exponential: 3x per gen)
 */
export function getBreedingCost(generation: number): number {
  return BREEDING_BASE_COST * Math.pow(3, generation)
}

/**
 * Calculate cooldown days for a generation
 */
export function getCooldownDays(generation: number): number {
  return BREEDING_COOLDOWN_DAYS[generation] ?? 49 + (generation - 6) * 7
}

// ============================================================================
// Lineage Compatibility
// ============================================================================

export type CompatibilityLevel = 'EXCELLENT' | 'GOOD' | 'NORMAL' | 'SPECIAL'

export interface LineageCompatibility {
  level: CompatibilityLevel
  bonus: string
  requirement?: string
}

export const LINEAGE_COMPATIBILITY: Record<LineageId, Record<LineageId, LineageCompatibility>> = {
  ALTUS: {
    ALTUS: { level: 'GOOD', bonus: 'Pure sky lineage' },
    UMBRA: { level: 'NORMAL', bonus: 'Element balance' },
    IGNIS: { level: 'GOOD', bonus: 'Phoenix possible' },
    LOTUS: { level: 'EXCELLENT', bonus: 'Ethereal beings' },
    AMARU: { level: 'SPECIAL', bonus: 'Cosmic bridge', requirement: 'Eclipse required' },
  },
  UMBRA: {
    ALTUS: { level: 'NORMAL', bonus: 'Element balance' },
    UMBRA: { level: 'GOOD', bonus: 'Pure shadow lineage' },
    IGNIS: { level: 'SPECIAL', bonus: 'Volcanic power', requirement: 'Solstice required' },
    LOTUS: { level: 'NORMAL', bonus: 'Mystical beings' },
    AMARU: { level: 'EXCELLENT', bonus: 'Fertility blessing' },
  },
  IGNIS: {
    ALTUS: { level: 'GOOD', bonus: 'Phoenix possible' },
    UMBRA: { level: 'SPECIAL', bonus: 'Volcanic power', requirement: 'Solstice required' },
    IGNIS: { level: 'GOOD', bonus: 'Pure fire lineage' },
    LOTUS: { level: 'GOOD', bonus: 'Illumination' },
    AMARU: { level: 'NORMAL', bonus: 'Steam transformation' },
  },
  LOTUS: {
    ALTUS: { level: 'EXCELLENT', bonus: 'Ethereal beings' },
    UMBRA: { level: 'NORMAL', bonus: 'Spiritual grounding' },
    IGNIS: { level: 'GOOD', bonus: 'Illumination' },
    LOTUS: { level: 'GOOD', bonus: 'Pure ether lineage' },
    AMARU: { level: 'SPECIAL', bonus: 'Aquatic-spiritual', requirement: 'Full moon required' },
  },
  AMARU: {
    ALTUS: { level: 'SPECIAL', bonus: 'Cosmic bridge', requirement: 'Eclipse required' },
    UMBRA: { level: 'EXCELLENT', bonus: 'Fertility blessing' },
    IGNIS: { level: 'NORMAL', bonus: 'Steam transformation' },
    LOTUS: { level: 'SPECIAL', bonus: 'Aquatic-spiritual', requirement: 'Full moon required' },
    AMARU: { level: 'GOOD', bonus: 'Pure water lineage' },
  },
}

// ============================================================================
// Breeding State Structures
// ============================================================================

export type BreedingStatus = 'GESTATING' | 'READY' | 'CANCELLED'

export interface BreedingPair {
  parentA: string          // Guardian object ID
  parentB: string          // Guardian object ID
  startTimestamp: number   // Unix ms
  gestationDays: number
  expectedBirthTimestamp: number
  lunarPhaseAtConception: LunarPhase
  status: BreedingStatus
}

export interface BreedingStats {
  totalBreedings: number
  successfulBreedings: number
  legendaryBirths: number
  lastBreedingTimestamp: number
}

// ============================================================================
// Events
// ============================================================================

export interface TinkuyInitiatedEvent {
  parentA: string
  parentB: string
  expectedBirthDay: number
  gestationDays: number
}

export interface OffspringBornEvent {
  offspringId: string
  parentA: string
  parentB: string
  offspringType: number
}

export interface BreedingCancelledEvent {
  parentA: string
  parentB: string
}
