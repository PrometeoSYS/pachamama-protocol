// Affirmations Types - Synced with affirmations.move

import type { LineageId } from './guardian'

// ============================================================================
// Traditions
// ============================================================================

export type TraditionId =
  | 'ANDEAN'
  | 'MAYA'
  | 'HINDU'
  | 'BUDDHIST'
  | 'SUFI'
  | 'YORUBA'
  | 'NAVAJO'
  | 'CELTIC'
  | 'EGYPTIAN'
  | 'TAOIST'

export const TRADITION_IDS: Record<TraditionId, number> = {
  ANDEAN: 0,
  MAYA: 1,
  HINDU: 2,
  BUDDHIST: 3,
  SUFI: 4,
  YORUBA: 5,
  NAVAJO: 6,
  CELTIC: 7,
  EGYPTIAN: 8,
  TAOIST: 9,
}

export interface Tradition {
  id: TraditionId
  name: string
  nameEs: string
  region: string
  baseFrequency: number  // Hz
  sacredLanguage: string
}

export const TRADITIONS: Tradition[] = [
  { id: 'ANDEAN', name: 'Andean', nameEs: 'Andina', region: 'South America', baseFrequency: 741, sacredLanguage: 'Quechua' },
  { id: 'MAYA', name: 'Maya', nameEs: 'Maya', region: 'Mesoamerica', baseFrequency: 528, sacredLanguage: 'Yucatec Maya' },
  { id: 'HINDU', name: 'Hindu', nameEs: 'Hindú', region: 'India', baseFrequency: 136.1, sacredLanguage: 'Sanskrit' },
  { id: 'BUDDHIST', name: 'Buddhist', nameEs: 'Budista', region: 'Asia', baseFrequency: 528, sacredLanguage: 'Pali/Sanskrit' },
  { id: 'SUFI', name: 'Sufi', nameEs: 'Sufí', region: 'Middle East', baseFrequency: 396, sacredLanguage: 'Arabic/Persian' },
  { id: 'YORUBA', name: 'Yoruba', nameEs: 'Yoruba', region: 'West Africa', baseFrequency: 285, sacredLanguage: 'Yoruba' },
  { id: 'NAVAJO', name: 'Navajo', nameEs: 'Navajo', region: 'North America', baseFrequency: 639, sacredLanguage: 'Diné bizaad' },
  { id: 'CELTIC', name: 'Celtic', nameEs: 'Celta', region: 'Europe', baseFrequency: 417, sacredLanguage: 'Gaelic' },
  { id: 'EGYPTIAN', name: 'Egyptian', nameEs: 'Egipcia', region: 'North Africa', baseFrequency: 852, sacredLanguage: 'Ancient Egyptian' },
  { id: 'TAOIST', name: 'Taoist', nameEs: 'Taoísta', region: 'China', baseFrequency: 963, sacredLanguage: 'Classical Chinese' },
]

// ============================================================================
// Affirmation Structures
// ============================================================================

export interface Affirmation {
  id: string
  text: string
  textOriginal?: string        // In sacred language
  tradition: TraditionId
  lineage: LineageId
  level: number                // 1-6
  frequency: number            // Hz
  isFused: boolean
  parentAffirmations?: [string, string]
}

export interface AffirmationData {
  guardianId: string
  currentAffirmation: string
  affirmationHistory: string[]
  traditionExposure: TraditionId[]
  fusionCount: number
}

// ============================================================================
// Base Affirmations by Lineage
// ============================================================================

export interface BaseAffirmationSet {
  lineage: LineageId
  affirmations: Array<{
    level: number
    tradition: TraditionId
    text: string
    textOriginal?: string
  }>
}

export const BASE_AFFIRMATIONS: BaseAffirmationSet[] = [
  {
    lineage: 'ALTUS',
    affirmations: [
      { level: 1, tradition: 'ANDEAN', text: 'I look up, where the Kuntur flies' },
      { level: 1, tradition: 'HINDU', text: 'Om Hamsah - I am the cosmic swan', textOriginal: 'ॐ हंसः' },
      { level: 1, tradition: 'NAVAJO', text: 'I walk with beauty above me' },
      { level: 2, tradition: 'MAYA', text: 'I am the eagle seeing from the thirteenth heaven' },
      { level: 2, tradition: 'EGYPTIAN', text: 'The eye of Horus guides me' },
      { level: 3, tradition: 'TAOIST', text: 'Empty as the sky, I contain everything' },
      { level: 4, tradition: 'SUFI', text: 'My soul flies toward the Divine Light' },
      { level: 5, tradition: 'NAVAJO', text: 'Wakan Tanka gives me vision' },
      { level: 6, tradition: 'ANDEAN', text: 'I am the sky itself, infinite and present' },
    ],
  },
  {
    lineage: 'UMBRA',
    affirmations: [
      { level: 1, tradition: 'ANDEAN', text: 'I accept my shadow, she is my teacher' },
      { level: 1, tradition: 'YORUBA', text: 'Iba se - I honor my ancestors in the darkness' },
      { level: 1, tradition: 'TAOIST', text: 'In the shadow I find my truth' },
      { level: 2, tradition: 'MAYA', text: 'Balam roars within me' },
      { level: 2, tradition: 'TAOIST', text: 'Yin and Yang dance within me' },
      { level: 3, tradition: 'ANDEAN', text: 'The earth remembers, I remember with her' },
      { level: 4, tradition: 'YORUBA', text: 'Ubuntu - I am because we are' },
      { level: 5, tradition: 'CELTIC', text: 'In the mystery of night, I find power' },
      { level: 6, tradition: 'ANDEAN', text: 'I am the earth itself, fertile and eternal' },
    ],
  },
  {
    lineage: 'IGNIS',
    affirmations: [
      { level: 1, tradition: 'ANDEAN', text: 'The spark lives in me' },
      { level: 1, tradition: 'MAYA', text: 'I am Xiuhtecuhtli, the inner fire' },
      { level: 1, tradition: 'HINDU', text: 'Agni purifies all I touch' },
      { level: 2, tradition: 'MAYA', text: 'Kukulkan awakens in my spine' },
      { level: 2, tradition: 'TAOIST', text: 'The dragon Long flows through my veins' },
      { level: 3, tradition: 'SUFI', text: 'Ahura Mazda, light in darkness' },
      { level: 4, tradition: 'YORUBA', text: 'Shango thunders, I transform' },
      { level: 5, tradition: 'CELTIC', text: 'Like the phoenix, I rise from ashes' },
      { level: 6, tradition: 'ANDEAN', text: 'I am eternal transformation' },
    ],
  },
  {
    lineage: 'LOTUS',
    affirmations: [
      { level: 1, tradition: 'BUDDHIST', text: 'From mud beauty is born - Om Mani Padme Hum', textOriginal: 'ॐ मणि पद्मे हूँ' },
      { level: 1, tradition: 'EGYPTIAN', text: 'Like the blue lotus, I open to Ra' },
      { level: 1, tradition: 'HINDU', text: 'Om - The primordial sound fills me', textOriginal: 'ॐ' },
      { level: 2, tradition: 'BUDDHIST', text: 'Mu - In the void, everything exists' },
      { level: 2, tradition: 'TAOIST', text: 'Wu Wei - Action without effort' },
      { level: 3, tradition: 'SUFI', text: 'La ilaha illallah - Only the Divine exists' },
      { level: 4, tradition: 'BUDDHIST', text: 'Gate gate paragate - I go beyond' },
      { level: 5, tradition: 'HINDU', text: 'Gayatri illuminates my intellect' },
      { level: 6, tradition: 'BUDDHIST', text: 'I am the silence between thoughts' },
    ],
  },
  {
    lineage: 'AMARU',
    affirmations: [
      { level: 1, tradition: 'ANDEAN', text: 'I flow like the Amaru river' },
      { level: 1, tradition: 'HINDU', text: 'Kundalini awakens at my base' },
      { level: 1, tradition: 'MAYA', text: "In Lak'ech - I am another you" },
      { level: 2, tradition: 'ANDEAN', text: 'The Rainbow Serpent sings in me' },
      { level: 2, tradition: 'YORUBA', text: 'Damballah, father serpent, guides me' },
      { level: 3, tradition: 'CELTIC', text: 'Like Jörmungandr, I embrace the world' },
      { level: 4, tradition: 'EGYPTIAN', text: 'I am reborn as Osiris in the waters' },
      { level: 5, tradition: 'TAOIST', text: 'I am the water that conquers rock' },
      { level: 6, tradition: 'ANDEAN', text: 'I am the beginning and end, the eternal Ouroboros' },
    ],
  },
]

// ============================================================================
// Codex Kawsay
// ============================================================================

export interface CodexEntry {
  id: string
  contentHash: string          // SHA256 hash of content
  author: string               // Guardian ID
  lineage: LineageId
  tradition: TraditionId
  timestamp: number
  contributionType: 'AFFIRMATION' | 'FUSION' | 'LAST_WORDS' | 'COMMENT'
}

export interface CodexKawsay {
  totalEntries: number
  entriesByLineage: Record<LineageId, number>
  entriesByTradition: Record<TraditionId, number>
  lastUpdateTimestamp: number
}

// ============================================================================
// Events
// ============================================================================

export interface AffirmationChangedEvent {
  guardianId: string
  oldAffirmation: string
  newAffirmation: string
}

export interface CodexContributionEvent {
  guardianId: string
  contentHash: string
  tradition: number
}

export interface AffirmationFusedEvent {
  guardianId: string
  parent1: string
  parent2: string
  fusedAffirmation: string
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get base affirmation for a lineage at a specific level
 */
export function getBaseAffirmation(lineage: LineageId, level: number): Affirmation | undefined {
  const set = BASE_AFFIRMATIONS.find(s => s.lineage === lineage)
  if (!set) return undefined

  const aff = set.affirmations.find(a => a.level === level)
  if (!aff) return undefined

  return {
    id: `${lineage}-${level}-${aff.tradition}`,
    text: aff.text,
    textOriginal: aff.textOriginal,
    tradition: aff.tradition,
    lineage,
    level,
    frequency: TRADITIONS.find(t => t.id === aff.tradition)?.baseFrequency ?? 528,
    isFused: false,
  }
}

/**
 * Get all affirmations for a lineage
 */
export function getLineageAffirmations(lineage: LineageId): Affirmation[] {
  const set = BASE_AFFIRMATIONS.find(s => s.lineage === lineage)
  if (!set) return []

  return set.affirmations.map(aff => ({
    id: `${lineage}-${aff.level}-${aff.tradition}`,
    text: aff.text,
    textOriginal: aff.textOriginal,
    tradition: aff.tradition,
    lineage,
    level: aff.level,
    frequency: TRADITIONS.find(t => t.id === aff.tradition)?.baseFrequency ?? 528,
    isFused: false,
  }))
}
