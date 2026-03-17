// Guardian NFT Types
// Uses centralized lineage config from @/config

import type { LineageId } from '@/config'

export interface GuardianFields {
  id: { id: string }
  number: string
  name: string
  lineage: number
  dna: number[]
  birth_timestamp: string
  generation: number
  parent_a: string | null
  parent_b: string | null
  kawsay_generated: string
  last_claim_time: string
  is_staked: boolean
  evolution_stage: number
}

export interface Guardian {
  objectId: string
  number: number
  name: string
  lineage: LineageId
  dna: string
  birthTimestamp: number
  generation: number
  parentA: string | null
  parentB: string | null
  kawsayGenerated: bigint
  lastClaimTime: number
  isStaked: boolean
  evolutionStage: number
}

// Re-export LineageId for convenience
export type { LineageId }

// Map from contract lineage number to LineageId
export const LINEAGE_MAP: Record<number, LineageId> = {
  0: 'ALTUS',
  1: 'UMBRA',
  2: 'IGNIS',
  3: 'LOTUS',
  4: 'AMARU',
}

export interface CollectionFields {
  current_supply: string
  total_minted: string
  paused: boolean
}

export interface Collection {
  currentSupply: number
  totalMinted: number
  paused: boolean
}
