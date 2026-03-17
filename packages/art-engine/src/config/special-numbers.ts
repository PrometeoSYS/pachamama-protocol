// Special Numbers Configuration
// Sacred numbers that get guaranteed rare/legendary traits
// Based on: Fibonacci, sacred geometry, world traditions

import type { SpecialNumberConfig, RarityLevel } from '../types'

// ============================================================================
// Fibonacci Numbers (guaranteed at least RARE)
// ============================================================================

export const FIBONACCI_NUMBERS = [
  1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597, 2584
]

// ============================================================================
// Perfect Numbers (guaranteed LEGENDARY)
// ============================================================================

export const PERFECT_NUMBERS = [6, 28, 496]

// ============================================================================
// Sacred Numbers from World Traditions
// ============================================================================

export const SACRED_NUMBERS = [
  // Universal
  3,      // Trinity, balance
  7,      // Chakras, days of week
  9,      // Completion (3x3)
  12,     // Zodiac, months
  13,     // Moons per year

  // Spiritual
  21,     // Tarot major arcana
  27,     // Moon mansions (Nakshatras)
  33,     // Master number
  40,     // Transformation period

  // Maya/Aztec
  52,     // Calendar round
  260,    // Tzolkin cycle
  365,    // Haab solar year

  // Eastern
  72,     // Divine names
  108,    // Sacred mala beads

  // Physics/Universal
  137,    // Fine structure constant (alpha)

  // Frequencies
  432,    // Universal frequency (Hz)
  528,    // Love frequency (Hz)
  639,    // Connection frequency
  741,    // Awakening frequency
  852,    // Third eye frequency
  963,    // Crown chakra frequency

  // Angel Numbers
  111,
  222,
  333,
  444,
  555,
  666,    // Transformation (IGNIS)
  777,
  888,
  999,
  1111,

  // Golden Ratio approximation
  1618,

  // Maya
  584,    // Venus synodic period
  2012,   // End of Maya long count

  // Final
  3333,   // The Omega Guardian
]

// ============================================================================
// Guaranteed Traits for Specific Numbers
// ============================================================================

export const SPECIAL_GUARANTEES: SpecialNumberConfig[] = [
  // Physics constant - most special
  {
    number: 137,
    guarantee: {
      trait: 'cosmic_consciousness',
      category: 'aura',
      rarity: 'mythic',
    },
    description: 'Fine structure constant - the number that governs the universe',
  },

  // Tzolkin - Maya sacred calendar
  {
    number: 260,
    guarantee: {
      trait: 'tzolkin_crown',
      category: 'headwear',
      rarity: 'mythic',
    },
    description: 'Tzolkin sacred calendar cycle',
  },

  // Love frequency
  {
    number: 528,
    guarantee: {
      trait: 'love_frequency_heart',
      category: 'effect',
      rarity: 'mythic',
    },
    description: 'DNA repair frequency - the love vibration',
  },

  // Venus cycle
  {
    number: 584,
    guarantee: {
      trait: 'venus_morning_star',
      category: 'effect',
      rarity: 'legendary',
    },
    description: 'Venus synodic period - Quetzalcoatl returns',
  },

  // Transformation (IGNIS special)
  {
    number: 666,
    guarantee: {
      trait: 'phoenix_flame',
      category: 'effect',
      rarity: 'legendary',
    },
    description: 'Number of transformation and rebirth',
  },

  // Triple AMARU
  {
    number: 333,
    guarantee: {
      trait: 'triple_serpent',
      category: 'pattern',
      rarity: 'legendary',
    },
    description: 'Triple AMARU energy - kundalini awakened',
  },

  // Sacred mala
  {
    number: 108,
    guarantee: {
      trait: 'mala_beads',
      category: 'accessory',
      rarity: 'legendary',
    },
    description: 'Sacred number of prayer beads',
  },

  // Awakening gate
  {
    number: 1111,
    guarantee: {
      trait: 'awakening_portal',
      category: 'aura',
      rarity: 'legendary',
    },
    description: 'The awakening portal opens',
  },

  // Golden ratio
  {
    number: 1618,
    guarantee: {
      trait: 'golden_spiral',
      category: 'effect',
      rarity: 'legendary',
    },
    description: 'Phi - the golden ratio',
  },

  // The Final Guardian
  {
    number: 3333,
    guarantee: {
      trait: 'omega_guardian',
      category: 'full',
      rarity: 'mythic',
    },
    description: 'The Omega Guardian - unique 1/1 with all mythic traits',
  },
]

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Check if a number is a Fibonacci number
 */
export function isFibonacci(n: number): boolean {
  return FIBONACCI_NUMBERS.includes(n)
}

/**
 * Check if a number is a perfect number
 */
export function isPerfect(n: number): boolean {
  return PERFECT_NUMBERS.includes(n)
}

/**
 * Check if a number is sacred
 */
export function isSacred(n: number): boolean {
  return SACRED_NUMBERS.includes(n)
}

/**
 * Check if number has any special significance
 */
export function isSpecialNumber(n: number): boolean {
  return isFibonacci(n) || isPerfect(n) || isSacred(n)
}

/**
 * Get the guaranteed trait for a special number
 */
export function getGuaranteedTrait(n: number): SpecialNumberConfig | undefined {
  return SPECIAL_GUARANTEES.find(s => s.number === n)
}

/**
 * Get minimum rarity level for a number
 */
export function getMinimumRarity(n: number): RarityLevel {
  // Check for specific guarantees first
  const guarantee = getGuaranteedTrait(n)
  if (guarantee) {
    return guarantee.guarantee.rarity
  }

  // Perfect numbers get legendary
  if (isPerfect(n)) {
    return 'legendary'
  }

  // Sacred numbers get at least rare
  if (isSacred(n)) {
    return 'rare'
  }

  // Fibonacci numbers get at least rare
  if (isFibonacci(n)) {
    return 'rare'
  }

  // No minimum
  return 'common'
}

/**
 * Get special number category for display
 */
export function getSpecialCategory(n: number): string | null {
  if (getGuaranteedTrait(n)) return 'guaranteed'
  if (isPerfect(n)) return 'perfect'
  if (isFibonacci(n)) return 'fibonacci'
  if (isSacred(n)) return 'sacred'
  return null
}

/**
 * Get all special numbers in a range
 */
export function getSpecialNumbersInRange(start: number, end: number): number[] {
  const result: number[] = []

  for (let n = start; n <= end; n++) {
    if (isSpecialNumber(n)) {
      result.push(n)
    }
  }

  return result
}

// Count special numbers in our collection
export const SPECIAL_NUMBER_STATS = {
  fibonacci: FIBONACCI_NUMBERS.filter(n => n <= 3333).length,
  perfect: PERFECT_NUMBERS.filter(n => n <= 3333).length,
  sacred: SACRED_NUMBERS.filter(n => n <= 3333).length,
  guaranteed: SPECIAL_GUARANTEES.length,
  total: getSpecialNumbersInRange(1, 3333).length,
}
