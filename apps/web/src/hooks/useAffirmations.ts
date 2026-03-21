'use client'

import { useMemo } from 'react'
import { CONTRACTS } from '@/config/contracts'

// ===== Constants from Contract =====
export const AFFIRMATIONS = {
  MAX_LENGTH: 256,
  COOLDOWN_EPOCHS: 7,
  TRADITIONS: {
    MEDITATION: 0,
    CEREMONY: 1,
    HEALING: 2,
    PROTECTION: 3,
    ABUNDANCE: 4,
    WISDOM: 5,
    LOVE: 6,
    TRANSFORMATION: 7,
    GRATITUDE: 8,
    UNITY: 9,
  },
  CONTRIBUTION_TYPES: {
    ORIGINAL: 0,
    FUSION: 1,
    REVELATION: 2,
    COMMUNITY: 3,
  },
} as const

// ===== Lineage Base Affirmations =====
const LINEAGE_AFFIRMATIONS: Record<number, string> = {
  0: 'I soar with the wisdom of the skies',      // ALTUS
  1: 'I embrace the mysteries of shadow',         // UMBRA
  2: 'I transform through sacred fire',           // IGNIS
  3: 'I bloom with compassionate heart',          // LOTUS
  4: 'I flow with ancient serpent wisdom',        // AMARU
}

// ===== Tradition Affirmations =====
const TRADITION_AFFIRMATIONS: Record<number, string> = {
  0: 'In stillness, I find infinite wisdom',              // Meditation
  1: 'Through sacred ritual, I honor the ancestors',      // Ceremony
  2: 'I channel the healing light of Pachamama',          // Healing
  3: 'I am protected by the spirits of the mountains',    // Protection
  4: 'Abundance flows through me like sacred rivers',     // Abundance
  5: 'Ancient wisdom guides my every step',               // Wisdom
  6: 'Love radiates from my awakened heart',              // Love
  7: 'I embrace change as the sacred spiral',             // Transformation
  8: 'Gratitude fills my being with golden light',        // Gratitude
  9: 'We are one with all that exists',                   // Unity
}

// ===== Tradition Frequencies (epochs) =====
const TRADITION_FREQUENCIES: Record<number, number> = {
  0: 1,   // Meditation - daily
  1: 7,   // Ceremony - weekly
  2: 3,   // Healing - every 3 days
  3: 7,   // Protection - weekly
  4: 13,  // Abundance - every 13 days
  5: 21,  // Wisdom - every 21 days
  6: 1,   // Love - daily
  7: 7,   // Transformation - weekly
  8: 1,   // Gratitude - daily
  9: 13,  // Unity - every 13 days
}

// ===== Contribution Rewards (KAWSAY) =====
const CONTRIBUTION_REWARDS: Record<number, number> = {
  0: 100,  // Original - 100 KAWSAY
  1: 50,   // Fusion - 50 KAWSAY
  2: 200,  // Revelation - 200 KAWSAY
  3: 25,   // Community - 25 KAWSAY
}

export type TraditionId = keyof typeof AFFIRMATIONS.TRADITIONS
export type ContributionType = keyof typeof AFFIRMATIONS.CONTRIBUTION_TYPES

// ===== Utility Functions =====

/**
 * Get the base affirmation for a lineage
 */
export function getLineageAffirmation(lineageId: number): string {
  return LINEAGE_AFFIRMATIONS[lineageId] ?? 'I walk the path of the Guardian'
}

/**
 * Get the affirmation for a tradition
 */
export function getTraditionAffirmation(traditionId: number): string {
  return TRADITION_AFFIRMATIONS[traditionId] ?? 'I honor the sacred traditions'
}

/**
 * Get tradition frequency in epochs
 */
export function getTraditionFrequency(traditionId: number): number {
  return TRADITION_FREQUENCIES[traditionId] ?? 7
}

/**
 * Get KAWSAY reward for contribution type
 */
export function getContributionReward(contributionType: number): number {
  return CONTRIBUTION_REWARDS[contributionType] ?? 25
}

/**
 * Get tradition name from ID
 */
export function getTraditionName(traditionId: number): string {
  const names = [
    'Meditation', 'Ceremony', 'Healing', 'Protection', 'Abundance',
    'Wisdom', 'Love', 'Transformation', 'Gratitude', 'Unity',
  ]
  return names[traditionId] ?? 'Unknown'
}

/**
 * Get contribution type name from ID
 */
export function getContributionTypeName(contributionType: number): string {
  const names = ['Original', 'Fusion', 'Revelation', 'Community']
  return names[contributionType] ?? 'Unknown'
}

/**
 * Get all traditions as an array
 */
export function getAllTraditions() {
  return Object.entries(AFFIRMATIONS.TRADITIONS).map(([name, id]) => ({
    id,
    name,
    affirmation: getTraditionAffirmation(id),
    frequency: getTraditionFrequency(id),
  }))
}

// ===== Hook =====

interface UseAffirmationsOptions {
  lineageId?: number
}

/**
 * Hook for working with Guardian affirmations
 */
export function useAffirmations(options: UseAffirmationsOptions = {}) {
  const { lineageId } = options

  const traditions = useMemo(() => getAllTraditions(), [])

  const lineageAffirmation = useMemo(
    () => (lineageId !== undefined ? getLineageAffirmation(lineageId) : null),
    [lineageId]
  )

  return {
    // Constants
    maxLength: AFFIRMATIONS.MAX_LENGTH,
    cooldownEpochs: AFFIRMATIONS.COOLDOWN_EPOCHS,

    // Data
    traditions,
    lineageAffirmation,

    // Utilities
    getLineageAffirmation,
    getTraditionAffirmation,
    getTraditionFrequency,
    getContributionReward,
    getTraditionName,
    getContributionTypeName,
  }
}
