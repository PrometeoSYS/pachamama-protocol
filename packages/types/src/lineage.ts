// Lineage Types - Synced with guardian.move

import type { LineageId, ElementId, FrequencyRange } from './guardian'

// ============================================================================
// Lineage Configuration
// ============================================================================

export interface LineageColors {
  primary: string      // Hex color
  secondary: string
  accent: string
  dominantColor: string
  recessiveColor: string
}

export interface Lineage {
  id: LineageId
  name: string
  element: ElementId
  symbol: string
  symbolEmoji: string
  supply: number
  frequency: FrequencyRange
  chakra: string
  colors: LineageColors
  description: string
  descriptionEs: string
  cosmicAlignment: string
  optimalSeason: 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER' | 'EQUINOX'
  optimalLunarPhase: string
  traditionsUnited: string[]
}

export const LINEAGES: Record<LineageId, Lineage> = {
  ALTUS: {
    id: 'ALTUS',
    name: 'Altus',
    element: 'AIR',
    symbol: 'Cosmic Bird',
    symbolEmoji: '🦅',
    supply: 1000,
    frequency: { min: 852, max: 963, unit: 'Hz' },
    chakra: 'Third Eye / Crown',
    colors: {
      primary: '#FFD700',   // Gold
      secondary: '#FFFFFF', // White
      accent: '#87CEEB',    // Sky Blue
      dominantColor: 'Gold',
      recessiveColor: 'White',
    },
    description: 'Guardians of the sky and expanded vision',
    descriptionEs: 'Guardianes del cielo y la visión expandida',
    cosmicAlignment: 'Venus/Uranus',
    optimalSeason: 'SPRING',
    optimalLunarPhase: 'First Quarter',
    traditionsUnited: ['Kuntur (Andes)', 'Garuda (India)', 'Fenghuang (China)', 'Eagle (Lakota)', 'Horus (Egypt)', 'Thunderbird (Native American)', 'Simurgh (Persia)'],
  },
  UMBRA: {
    id: 'UMBRA',
    name: 'Umbra',
    element: 'EARTH',
    symbol: 'Night Feline',
    symbolEmoji: '🐆',
    supply: 800,
    frequency: { min: 174, max: 396, unit: 'Hz' },
    chakra: 'Root',
    colors: {
      primary: '#000000',   // Black
      secondary: '#228B22', // Jade Green
      accent: '#800080',    // Purple
      dominantColor: 'Black',
      recessiveColor: 'Purple',
    },
    description: 'Guardians of the underworld and mysteries',
    descriptionEs: 'Guardianes del inframundo y los misterios',
    cosmicAlignment: 'Pluto/Saturn',
    optimalSeason: 'AUTUMN',
    optimalLunarPhase: 'New Moon',
    traditionsUnited: ['Balam/Jaguar (Maya)', 'Tiger (Asia)', 'Puma (Andes)', 'Lion (Africa)', 'Bastet (Egypt)', 'Leopard (Yoruba-Shango)'],
  },
  IGNIS: {
    id: 'IGNIS',
    name: 'Ignis',
    element: 'FIRE',
    symbol: 'Dragon / Feathered Serpent',
    symbolEmoji: '🐉',
    supply: 666,
    frequency: { min: 417, max: 741, unit: 'Hz' },
    chakra: 'Solar Plexus',
    colors: {
      primary: '#FF0000',   // Red
      secondary: '#FFA500', // Orange
      accent: '#FFD700',    // Iridescent/Gold
      dominantColor: 'Red',
      recessiveColor: 'Scarlet',
    },
    description: 'Guardians of transforming fire',
    descriptionEs: 'Guardianes del fuego transformador',
    cosmicAlignment: 'Sun/Mars',
    optimalSeason: 'SUMMER',
    optimalLunarPhase: 'Full Moon',
    traditionsUnited: ['Long (China)', 'Quetzalcoatl (Mesoamerica)', 'Naga (India)', 'Ryujin (Japan)', 'Apep (Egypt)', 'Rainbow Serpent (Aboriginal)'],
  },
  LOTUS: {
    id: 'LOTUS',
    name: 'Lotus',
    element: 'ETHER',
    symbol: 'Flower of Awakening',
    symbolEmoji: '🪷',
    supply: 534,
    frequency: { min: 852, max: 963, unit: 'Hz' },
    chakra: 'Crown / All',
    colors: {
      primary: '#FFFFFF',   // White
      secondary: '#FFC0CB', // Pink
      accent: '#8B00FF',    // Violet
      dominantColor: 'White',
      recessiveColor: 'Indigo',
    },
    description: 'Guardians of ether and spiritual awakening',
    descriptionEs: 'Guardianes del éter y el despertar espiritual',
    cosmicAlignment: 'Neptune/Moon',
    optimalSeason: 'WINTER',
    optimalLunarPhase: 'Any Phase',
    traditionsUnited: ['Padma (India/Buddhism)', 'Blue Lotus (Egypt)', 'Water Lily (Maya)', 'Flower of Life (Universal)', 'Chrysanthemum (Japan)'],
  },
  AMARU: {
    id: 'AMARU',
    name: 'Amaru',
    element: 'WATER',
    symbol: 'Cosmic Serpent / Ouroboros',
    symbolEmoji: '🐍',
    supply: 333,
    frequency: { min: 7.83, max: 639, unit: 'Hz' },
    chakra: 'All (Kundalini)',
    colors: {
      primary: '#40E0D0',   // Turquoise
      secondary: '#C0C0C0', // Silver
      accent: '#50C878',    // Emerald
      dominantColor: 'Turquoise',
      recessiveColor: 'Rainbow',
    },
    description: 'Guardians of water, cycles and total transformation',
    descriptionEs: 'Guardianes del agua, los ciclos y la transformación total',
    cosmicAlignment: 'Earth/Jupiter',
    optimalSeason: 'EQUINOX',
    optimalLunarPhase: 'Eclipse',
    traditionsUnited: ['Amaru (Andes)', 'Ouroboros (Universal)', 'Rainbow Serpent (Australia)', 'Jörmungandr (Nordic)', 'Kundalini (India)', 'Damballah (Vodou)'],
  },
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get lineage by numeric ID (from Move contract)
 */
export function getLineageById(id: number): Lineage | undefined {
  const keys: LineageId[] = ['ALTUS', 'UMBRA', 'IGNIS', 'LOTUS', 'AMARU']
  const key = keys[id]
  return key ? LINEAGES[key] : undefined
}

/**
 * Get all lineages as array
 */
export function getAllLineages(): Lineage[] {
  return Object.values(LINEAGES)
}

/**
 * Get total supply
 */
export function getTotalSupply(): number {
  return Object.values(LINEAGES).reduce((sum, l) => sum + l.supply, 0)
}
