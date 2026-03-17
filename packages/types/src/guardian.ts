// Guardian NFT Types - Synced with guardian.move

// ============================================================================
// Core Enums
// ============================================================================

export type LineageId = 'ALTUS' | 'UMBRA' | 'IGNIS' | 'LOTUS' | 'AMARU'

export type ElementId = 'AIR' | 'EARTH' | 'FIRE' | 'ETHER' | 'WATER'

export type EvolutionStage =
  | 'SEED'      // Level 1
  | 'SPROUT'    // Level 2
  | 'FLOWER'    // Level 3
  | 'FRUIT'     // Level 4
  | 'TREE'      // Level 5
  | 'FOREST'    // Level 6

export type HibernationState = 'ACTIVE' | 'HIBERNATING'

// ============================================================================
// Move Contract Constants
// ============================================================================

export const LINEAGE_IDS = {
  ALTUS: 0,
  UMBRA: 1,
  IGNIS: 2,
  LOTUS: 3,
  AMARU: 4,
} as const

export const ELEMENT_IDS = {
  AIR: 0,
  EARTH: 1,
  FIRE: 2,
  ETHER: 3,
  WATER: 4,
} as const

export const LINEAGE_SUPPLY = {
  ALTUS: 1000,
  UMBRA: 800,
  IGNIS: 666,
  LOTUS: 534,
  AMARU: 333,
} as const

export const TOTAL_SUPPLY = 3333

// Evolution days required
export const EVOLUTION_DAYS = {
  LEVEL_1: 0,
  LEVEL_2: 7,
  LEVEL_3: 30,
  LEVEL_4: 90,
  LEVEL_5: 180,
  LEVEL_6: 365,
} as const

// ============================================================================
// DNA Structure (64 bytes)
// ============================================================================

export interface GuardianDNA {
  // Byte 0: Lineage (4 bits) + Element (4 bits)
  lineage: LineageId
  element: ElementId
  // Bytes 1-4: Colors (RGB + dominance)
  colors: {
    primary: number    // RGB packed
    secondary: number  // RGB packed
    dominance: 'DOMINANT' | 'RECESSIVE' | 'CO_DOMINANT'
  }
  // Bytes 5-12: Visible genes
  visibleGenes: Uint8Array
  // Bytes 13-20: Hidden genes
  hiddenGenes: Uint8Array
  // Bytes 21-28: Ancestral genes
  ancestralGenes: Uint8Array
  // Bytes 29-44: Epigenetic markers
  epigenetics: EpigeneticMarkers
  // Bytes 45-63: Reserved
  reserved: Uint8Array
  // Last nibble: Generation
  generation: number
}

export interface EpigeneticMarkers {
  resilienceActivated: boolean     // Survived Pachakuti
  illuminationActivated: boolean   // Witnessed Viracocha birth
  wisdomActivated: boolean         // Hibernated 90+ days
  shadowActivated: boolean         // Survived Supay
  ancestralMemoryActivated: boolean // Completed time travel
  enlightenmentActivated: boolean  // 108+ affirmations
}

// ============================================================================
// Guardian Main Structure
// ============================================================================

export interface Guardian {
  id: string                    // SUI object ID
  number: number                // Guardian number (1-3333)
  name: string
  dna: GuardianDNA
  level: number                 // 1-6
  stage: EvolutionStage
  generation: number            // G0 = Genesis, G1+
  holdingDays: number           // Days since mint/last transfer
  birthTimestamp: number        // Unix timestamp (ms)
  hibernationState: HibernationState
  parentA?: string              // Parent A object ID
  parentB?: string              // Parent B object ID
  baseFrequency: number         // Hz
  affirmationCount: number
  owner: string                 // Current owner address
  metadata: GuardianMetadata
}

export interface GuardianMetadata {
  image: string                 // Walrus blob URL
  animation?: string            // Walrus blob URL
  externalUrl?: string
  description: string
  attributes: GuardianAttribute[]
}

export interface GuardianAttribute {
  trait_type: string
  value: string | number
  display_type?: 'number' | 'boost_number' | 'boost_percentage' | 'date'
}

// ============================================================================
// Events (matching Move events)
// ============================================================================

export interface GuardianMintedEvent {
  guardianId: string
  number: number
  lineage: number
  minter: string
}

export interface GuardianEvolvedEvent {
  guardianId: string
  newLevel: number
}

export interface GuardianHibernatedEvent {
  guardianId: string
  isHibernating: boolean
}

// ============================================================================
// Utility Types
// ============================================================================

export type FrequencyRange = {
  min: number
  max: number
  unit: 'Hz'
}

export interface GuardianTrait {
  category: string
  name: string
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic'
  value: string | number
}

// ============================================================================
// Collection State
// ============================================================================

export interface CollectionState {
  totalMinted: number
  mintedByLineage: Record<LineageId, number>
  isPaused: boolean
  baseUri: string
}
