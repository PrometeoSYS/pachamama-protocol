// Rarity Configuration
// Professional 4-tier system based on NFT industry research

import type { RarityLevel, RarityWeights, TraitRarity } from '../types'

// ============================================================================
// Global Rarity Distribution
// ============================================================================

export const RARITY_WEIGHTS: RarityWeights = {
  common: 60,     // 60% of traits
  rare: 25,       // 25% of traits
  legendary: 12,  // 12% of traits
  mythic: 3,      // 3% of traits
}

// Rarity score multipliers for calculating overall NFT rarity
export const RARITY_MULTIPLIERS: Record<RarityLevel, number> = {
  common: 1,
  rare: 3,
  legendary: 10,
  mythic: 50,
}

// ============================================================================
// Trait Rarity by Category
// ============================================================================

export const TRAIT_RARITIES = {
  // Background
  background: {
    solid_dark: { rarity: 'common' as RarityLevel, weight: 35 },
    solid_color: { rarity: 'common' as RarityLevel, weight: 25 },
    gradient: { rarity: 'rare' as RarityLevel, weight: 20 },
    pattern: { rarity: 'rare' as RarityLevel, weight: 10 },
    cosmic: { rarity: 'legendary' as RarityLevel, weight: 7 },
    animated: { rarity: 'mythic' as RarityLevel, weight: 3 },
  },

  // Body patterns
  body_pattern: {
    plain: { rarity: 'common' as RarityLevel, weight: 35 },
    spotted: { rarity: 'common' as RarityLevel, weight: 25 },
    striped: { rarity: 'rare' as RarityLevel, weight: 18 },
    geometric: { rarity: 'rare' as RarityLevel, weight: 12 },
    iridescent: { rarity: 'legendary' as RarityLevel, weight: 7 },
    bioluminescent: { rarity: 'mythic' as RarityLevel, weight: 3 },
  },

  // Eyes
  eyes: {
    normal: { rarity: 'common' as RarityLevel, weight: 40 },
    bright: { rarity: 'common' as RarityLevel, weight: 20 },
    glowing: { rarity: 'rare' as RarityLevel, weight: 18 },
    heterochromatic: { rarity: 'rare' as RarityLevel, weight: 10 },
    third_eye: { rarity: 'legendary' as RarityLevel, weight: 8 },
    cosmic_eyes: { rarity: 'mythic' as RarityLevel, weight: 4 },
  },

  // Mouth
  mouth: {
    neutral: { rarity: 'common' as RarityLevel, weight: 40 },
    smile: { rarity: 'common' as RarityLevel, weight: 25 },
    fierce: { rarity: 'rare' as RarityLevel, weight: 15 },
    chanting: { rarity: 'rare' as RarityLevel, weight: 10 },
    fire_breath: { rarity: 'legendary' as RarityLevel, weight: 7 },
    sacred_speech: { rarity: 'mythic' as RarityLevel, weight: 3 },
  },

  // Accessories (optional)
  accessory: {
    none: { rarity: 'common' as RarityLevel, weight: 35 },
    simple: { rarity: 'common' as RarityLevel, weight: 25 },
    ornate: { rarity: 'rare' as RarityLevel, weight: 20 },
    sacred: { rarity: 'legendary' as RarityLevel, weight: 15 },
    artifact: { rarity: 'mythic' as RarityLevel, weight: 5 },
  },

  // Headwear (optional)
  headwear: {
    none: { rarity: 'common' as RarityLevel, weight: 40 },
    band: { rarity: 'common' as RarityLevel, weight: 20 },
    feathers: { rarity: 'rare' as RarityLevel, weight: 18 },
    crown: { rarity: 'legendary' as RarityLevel, weight: 15 },
    halo: { rarity: 'mythic' as RarityLevel, weight: 7 },
  },

  // Effects (optional)
  effect: {
    none: { rarity: 'common' as RarityLevel, weight: 40 },
    subtle_aura: { rarity: 'rare' as RarityLevel, weight: 25 },
    particles: { rarity: 'rare' as RarityLevel, weight: 15 },
    strong_aura: { rarity: 'legendary' as RarityLevel, weight: 12 },
    full_manifestation: { rarity: 'mythic' as RarityLevel, weight: 8 },
  },

  // Aura (optional, stacks with effect)
  aura: {
    none: { rarity: 'common' as RarityLevel, weight: 50 },
    faint: { rarity: 'rare' as RarityLevel, weight: 25 },
    medium: { rarity: 'legendary' as RarityLevel, weight: 18 },
    intense: { rarity: 'mythic' as RarityLevel, weight: 7 },
  },
}

// ============================================================================
// Lineage-Specific Rarity Modifiers
// ============================================================================

// AMARU is rarest, ALTUS is most common
export const LINEAGE_RARITY_MODIFIER: Record<string, number> = {
  ALTUS: 1.0,    // 1000 supply - baseline
  UMBRA: 1.25,   // 800 supply - slightly rarer
  IGNIS: 1.5,    // 666 supply - moderately rare
  LOTUS: 1.88,   // 534 supply - rare
  AMARU: 3.0,    // 333 supply - rarest
}

// ============================================================================
// Combination Bonuses
// ============================================================================

// Rare trait combinations that boost rarity score
export const RARE_COMBINATIONS = [
  {
    name: 'Full Cosmic',
    traits: ['cosmic_eyes', 'cosmic', 'full_manifestation'],
    bonus: 2.5,
  },
  {
    name: 'Sacred Warrior',
    traits: ['fierce', 'crown', 'artifact'],
    bonus: 2.0,
  },
  {
    name: 'Enlightened One',
    traits: ['third_eye', 'halo', 'chanting'],
    bonus: 2.0,
  },
  {
    name: 'Bioluminescent Beast',
    traits: ['bioluminescent', 'glowing', 'strong_aura'],
    bonus: 1.8,
  },
  {
    name: 'Fire Master',
    traits: ['fire_breath', 'iridescent', 'full_manifestation'],
    bonus: 2.2,
    lineage: 'IGNIS',
  },
  {
    name: 'Shadow Walker',
    traits: ['heterochromatic', 'geometric', 'faint'],
    bonus: 1.5,
    lineage: 'UMBRA',
  },
]

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get weight for a rarity level
 */
export function getRarityWeight(rarity: RarityLevel): number {
  return RARITY_WEIGHTS[rarity]
}

/**
 * Get rarity multiplier for score calculation
 */
export function getRarityMultiplier(rarity: RarityLevel): number {
  return RARITY_MULTIPLIERS[rarity]
}

/**
 * Calculate total weight for a category
 */
export function getTotalWeight(category: keyof typeof TRAIT_RARITIES): number {
  const traits = TRAIT_RARITIES[category]
  return Object.values(traits).reduce((sum, t) => sum + t.weight, 0)
}

/**
 * Select a trait based on weighted random
 */
export function selectTraitByWeight(
  category: keyof typeof TRAIT_RARITIES,
  seed: number
): { name: string; rarity: RarityLevel; weight: number } {
  const traits = TRAIT_RARITIES[category]
  const totalWeight = getTotalWeight(category)

  let random = (seed % 1000) / 1000 * totalWeight

  for (const [name, config] of Object.entries(traits)) {
    random -= config.weight
    if (random <= 0) {
      return {
        name,
        rarity: config.rarity,
        weight: config.weight,
      }
    }
  }

  // Fallback to first trait - should never reach here but TypeScript needs it
  const entries = Object.entries(traits) as Array<[string, { rarity: RarityLevel; weight: number }]>
  const [firstName, firstConfig] = entries[0]
  return {
    name: firstName,
    rarity: firstConfig.rarity,
    weight: firstConfig.weight,
  }
}

/**
 * Calculate rarity score for a set of traits
 */
export function calculateRarityScore(
  traits: Array<{ rarity: RarityLevel }>,
  lineage: string
): number {
  // Base score from traits
  const traitScore = traits.reduce((sum, t) => {
    return sum + RARITY_MULTIPLIERS[t.rarity]
  }, 0)

  // Apply lineage modifier
  const lineageModifier = LINEAGE_RARITY_MODIFIER[lineage] || 1.0

  return Math.round(traitScore * lineageModifier * 10) / 10
}

/**
 * Check for combination bonuses
 */
export function getCombinationBonus(
  traitNames: string[],
  lineage: string
): number {
  let totalBonus = 1.0

  for (const combo of RARE_COMBINATIONS) {
    // Check lineage restriction
    if (combo.lineage && combo.lineage !== lineage) continue

    // Check if all traits present
    const hasAll = combo.traits.every(t => traitNames.includes(t))
    if (hasAll) {
      totalBonus *= combo.bonus
    }
  }

  return totalBonus
}

/**
 * Get rarity tier based on score
 */
export function getRarityTier(score: number): RarityLevel {
  if (score >= 100) return 'mythic'
  if (score >= 50) return 'legendary'
  if (score >= 20) return 'rare'
  return 'common'
}

/**
 * Validate rarity distribution
 */
export function validateDistribution(
  distribution: Record<RarityLevel, number>,
  tolerance = 0.05
): { valid: boolean; deviations: Record<RarityLevel, number> } {
  const total = Object.values(distribution).reduce((a, b) => a + b, 0)
  const deviations: Record<RarityLevel, number> = {
    common: 0,
    rare: 0,
    legendary: 0,
    mythic: 0,
  }

  let valid = true

  for (const rarity of Object.keys(RARITY_WEIGHTS) as RarityLevel[]) {
    const expected = RARITY_WEIGHTS[rarity] / 100
    const actual = distribution[rarity] / total
    deviations[rarity] = Math.abs(actual - expected)

    if (deviations[rarity] > tolerance) {
      valid = false
    }
  }

  return { valid, deviations }
}
