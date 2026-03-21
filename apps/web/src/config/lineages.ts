/**
 * Centralized Lineage Configuration
 * Single source of truth for all lineage data across the application
 */

export type LineageId = 'ALTUS' | 'UMBRA' | 'IGNIS' | 'LOTUS' | 'AMARU'

export interface LineageConfig {
  id: number
  name: LineageId
  color: string
  bgClass: string
  textClass: string
  icon: string
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Legendary'
  weight: number
  description: string
  shortDesc: string
}

export const LINEAGES: Record<LineageId, LineageConfig> = {
  ALTUS: {
    id: 0,
    name: 'ALTUS',
    color: '#87ceeb',
    bgClass: 'bg-sky-400',
    textClass: 'text-black',
    icon: '🌤️',
    rarity: 'Common',
    weight: 35,
    description: 'Guardians of the Sky - Masters of wind and celestial wisdom',
    shortDesc: 'Sky Guardians',
  },
  UMBRA: {
    id: 1,
    name: 'UMBRA',
    color: '#9b59b6',
    bgClass: 'bg-purple-500',
    textClass: 'text-white',
    icon: '🌙',
    rarity: 'Common',
    weight: 35,
    description: 'Shadow Keepers - Walkers between worlds and dreams',
    shortDesc: 'Shadow Keepers',
  },
  IGNIS: {
    id: 2,
    name: 'IGNIS',
    color: '#e74c3c',
    bgClass: 'bg-red-500',
    textClass: 'text-white',
    icon: '🔥',
    rarity: 'Uncommon',
    weight: 15,
    description: 'Flame Bearers - Keepers of sacred fire and transformation',
    shortDesc: 'Flame Bearers',
  },
  LOTUS: {
    id: 3,
    name: 'LOTUS',
    color: '#f1c40f',
    bgClass: 'bg-yellow-400',
    textClass: 'text-black',
    icon: '🌸',
    rarity: 'Rare',
    weight: 10,
    description: 'Heart Walkers - Healers and keepers of sacred medicine',
    shortDesc: 'Heart Walkers',
  },
  AMARU: {
    id: 4,
    name: 'AMARU',
    color: '#00ff88',
    bgClass: 'bg-emerald-400',
    textClass: 'text-black',
    icon: '🐍',
    rarity: 'Legendary',
    weight: 5,
    description: 'Serpent Lords - Ancient keepers of cosmic balance',
    shortDesc: 'Serpent Lords',
  },
}

// Derived utilities
export const LINEAGES_ARRAY = Object.values(LINEAGES)
export const LINEAGE_NAMES = Object.keys(LINEAGES) as LineageId[]
export const LINEAGE_FILTERS = ['ALL', ...LINEAGE_NAMES] as const

// Color map for quick lookup
export const LINEAGE_COLORS: Record<LineageId, string> = {
  ALTUS: LINEAGES.ALTUS.color,
  UMBRA: LINEAGES.UMBRA.color,
  IGNIS: LINEAGES.IGNIS.color,
  LOTUS: LINEAGES.LOTUS.color,
  AMARU: LINEAGES.AMARU.color,
}

// Lookup functions
export function getLineageById(id: number): LineageConfig | undefined {
  return LINEAGES_ARRAY.find(l => l.id === id)
}

export function getLineageByName(name: string): LineageConfig | undefined {
  return LINEAGES[name.toUpperCase() as LineageId]
}

export function getLineageColor(name: string): string {
  return getLineageByName(name)?.color ?? '#ffffff'
}

export function getLineageIcon(name: string): string {
  return getLineageByName(name)?.icon ?? '🦙'
}
