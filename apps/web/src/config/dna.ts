/**
 * DNA Traits Configuration
 * Centralized trait definitions for Guardian DNA visualization
 */

export interface TraitConfig {
  name: string
  color: string
  description: string
}

export const DNA_TRAITS: Record<string, TraitConfig> = {
  power: {
    name: 'Power',
    color: '#e74c3c',
    description: 'Physical strength and combat ability',
  },
  wisdom: {
    name: 'Wisdom',
    color: '#3498db',
    description: 'Knowledge and spiritual insight',
  },
  harmony: {
    name: 'Harmony',
    color: '#2ecc71',
    description: 'Balance with nature and others',
  },
  spirit: {
    name: 'Spirit',
    color: '#9b59b6',
    description: 'Connection to the cosmic realm',
  },
  rarity: {
    name: 'Rarity',
    color: '#f1c40f',
    description: 'Overall uniqueness score',
  },
}

export const DNA_TRAITS_ARRAY = Object.entries(DNA_TRAITS).map(([key, value]) => ({
  key,
  ...value,
}))
