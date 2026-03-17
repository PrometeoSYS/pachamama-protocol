// DNA Mapper - Maps 64-byte Guardian DNA to Visual Traits
// Based on: guardian.move DNA structure, Pachamama Protocol spec

import type {
  RGB,
  RarityLevel,
  VisualTraits,
  DNAGeneMapping,
  LineageId,
  ElementId,
} from '../types'
import {
  LINEAGE_PALETTES,
  hexToRgb
} from '../config/palettes'
import {
  TRAIT_RARITIES,
  selectTraitByWeight,
  getRarityTier,
  calculateRarityScore,
  getCombinationBonus,
} from '../config/rarity'
import {
  isSpecialNumber,
  getGuaranteedTrait,
  getMinimumRarity,
} from '../config/special-numbers'

// ============================================================================
// DNA Byte Layout (from guardian.move)
// ============================================================================

/**
 * DNA Structure (64 bytes total):
 *
 * Bytes 0-7:   Core Identity (lineage, element, generation)
 * Bytes 8-15:  Visual Base (body, head, pattern)
 * Bytes 16-23: Features (eyes, mouth, ears)
 * Bytes 24-31: Accessories (headwear, accessory, effect)
 * Bytes 32-39: Colors (primary, secondary, accent)
 * Bytes 40-47: Hidden Traits (revealed at higher levels)
 * Bytes 48-55: Ancestral Markers (from breeding)
 * Bytes 56-63: Epigenetic Slots (activated traits)
 */

export const DNA_LAYOUT = {
  // Core Identity (bytes 0-7)
  LINEAGE: { byteIndex: 0, mask: 0xFF },
  ELEMENT: { byteIndex: 1, mask: 0xFF },
  GENERATION: { byteIndex: 2, mask: 0xFF },
  BIRTH_BLOCK: { byteIndex: 3, mask: 0xFFFFFFFF }, // 4 bytes

  // Visual Base (bytes 8-15)
  BODY_TYPE: { byteIndex: 8, mask: 0xFF },
  BODY_PATTERN: { byteIndex: 9, mask: 0xFF },
  HEAD_TYPE: { byteIndex: 10, mask: 0xFF },
  FACE_SHAPE: { byteIndex: 11, mask: 0xFF },

  // Features (bytes 16-23)
  EYE_TYPE: { byteIndex: 16, mask: 0xFF },
  EYE_COLOR: { byteIndex: 17, mask: 0xFF },
  MOUTH_TYPE: { byteIndex: 18, mask: 0xFF },
  EAR_TYPE: { byteIndex: 19, mask: 0xFF },

  // Accessories (bytes 24-31)
  HEADWEAR: { byteIndex: 24, mask: 0xFF },
  ACCESSORY: { byteIndex: 25, mask: 0xFF },
  EFFECT: { byteIndex: 26, mask: 0xFF },
  AURA: { byteIndex: 27, mask: 0xFF },

  // Colors (bytes 32-39)
  PRIMARY_HUE: { byteIndex: 32, mask: 0xFF },
  PRIMARY_SAT: { byteIndex: 33, mask: 0xFF },
  SECONDARY_HUE: { byteIndex: 34, mask: 0xFF },
  ACCENT_HUE: { byteIndex: 35, mask: 0xFF },

  // Hidden Traits (bytes 40-47)
  HIDDEN_1: { byteIndex: 40, mask: 0xFF },
  HIDDEN_2: { byteIndex: 41, mask: 0xFF },
  HIDDEN_3: { byteIndex: 42, mask: 0xFF },
  HIDDEN_4: { byteIndex: 43, mask: 0xFF },

  // Ancestral (bytes 48-55)
  ANCESTOR_1: { byteIndex: 48, mask: 0xFFFF },
  ANCESTOR_2: { byteIndex: 50, mask: 0xFFFF },
  ANCESTOR_3: { byteIndex: 52, mask: 0xFFFF },
  LINEAGE_MIX: { byteIndex: 54, mask: 0xFF },

  // Epigenetic (bytes 56-63)
  EPIGENETIC_1: { byteIndex: 56, mask: 0xFF },
  EPIGENETIC_2: { byteIndex: 57, mask: 0xFF },
  EPIGENETIC_3: { byteIndex: 58, mask: 0xFF },
  EPIGENETIC_4: { byteIndex: 59, mask: 0xFF },
  MUTATIONS: { byteIndex: 60, mask: 0xFF },
  CHECKSUM: { byteIndex: 63, mask: 0xFF },
}

// ============================================================================
// Lineage and Element Maps
// ============================================================================

const LINEAGE_MAP: Record<number, LineageId> = {
  0: 'ALTUS',
  1: 'UMBRA',
  2: 'IGNIS',
  3: 'LOTUS',
  4: 'AMARU',
}

const ELEMENT_MAP: Record<number, ElementId> = {
  0: 'AIR',
  1: 'EARTH',
  2: 'FIRE',
  3: 'ETHER',
  4: 'WATER',
}

// Trait variant maps for each category
const BODY_TYPES = ['standard', 'athletic', 'robust', 'elegant', 'ethereal']
const HEAD_TYPES = ['standard', 'rounded', 'angular', 'regal', 'mystic']

// ============================================================================
// DNA Parser Class
// ============================================================================

export class DNAMapper {
  private dna: Uint8Array

  constructor(dnaHex: string) {
    // Remove 0x prefix if present
    const cleanHex = dnaHex.startsWith('0x') ? dnaHex.slice(2) : dnaHex

    // Validate length (64 bytes = 128 hex chars)
    if (cleanHex.length !== 128) {
      throw new Error(`Invalid DNA length: expected 128 hex chars, got ${cleanHex.length}`)
    }

    // Parse hex to bytes
    this.dna = new Uint8Array(64)
    for (let i = 0; i < 64; i++) {
      this.dna[i] = parseInt(cleanHex.slice(i * 2, i * 2 + 2), 16)
    }
  }

  /**
   * Read a byte from DNA
   */
  private readByte(index: number): number {
    if (index < 0 || index >= 64) {
      throw new Error(`DNA byte index out of range: ${index}`)
    }
    return this.dna[index]
  }

  /**
   * Read multiple bytes as a number
   */
  private readBytes(startIndex: number, count: number): number {
    let value = 0
    for (let i = 0; i < count; i++) {
      value = (value << 8) | this.readByte(startIndex + i)
    }
    return value
  }

  /**
   * Get the lineage from DNA
   */
  getLineage(): LineageId {
    const lineageByte = this.readByte(DNA_LAYOUT.LINEAGE.byteIndex)
    const lineageIndex = lineageByte % 5
    return LINEAGE_MAP[lineageIndex]
  }

  /**
   * Get the element from DNA
   */
  getElement(): ElementId {
    const elementByte = this.readByte(DNA_LAYOUT.ELEMENT.byteIndex)
    const elementIndex = elementByte % 5
    return ELEMENT_MAP[elementIndex]
  }

  /**
   * Get generation number
   */
  getGeneration(): number {
    return this.readByte(DNA_LAYOUT.GENERATION.byteIndex)
  }

  /**
   * Get body type
   */
  getBodyType(): string {
    const byte = this.readByte(DNA_LAYOUT.BODY_TYPE.byteIndex)
    return BODY_TYPES[byte % BODY_TYPES.length]
  }

  /**
   * Get body pattern from weighted selection
   */
  getBodyPattern(): { name: string; rarity: RarityLevel } {
    const seed = this.readByte(DNA_LAYOUT.BODY_PATTERN.byteIndex)
    const result = selectTraitByWeight('body_pattern', seed)
    return { name: result.name, rarity: result.rarity }
  }

  /**
   * Get head type
   */
  getHeadType(): string {
    const byte = this.readByte(DNA_LAYOUT.HEAD_TYPE.byteIndex)
    return HEAD_TYPES[byte % HEAD_TYPES.length]
  }

  /**
   * Get eye type from weighted selection
   */
  getEyeType(): { name: string; rarity: RarityLevel } {
    const seed = this.readByte(DNA_LAYOUT.EYE_TYPE.byteIndex)
    const result = selectTraitByWeight('eyes', seed)
    return { name: result.name, rarity: result.rarity }
  }

  /**
   * Get mouth type from weighted selection
   */
  getMouthType(): { name: string; rarity: RarityLevel } {
    const seed = this.readByte(DNA_LAYOUT.MOUTH_TYPE.byteIndex)
    const result = selectTraitByWeight('mouth', seed)
    return { name: result.name, rarity: result.rarity }
  }

  /**
   * Get accessory from weighted selection
   */
  getAccessory(): { name: string; rarity: RarityLevel } | null {
    const seed = this.readByte(DNA_LAYOUT.ACCESSORY.byteIndex)
    const result = selectTraitByWeight('accessory', seed)
    if (result.name === 'none') return null
    return { name: result.name, rarity: result.rarity }
  }

  /**
   * Get headwear from weighted selection
   */
  getHeadwear(): { name: string; rarity: RarityLevel } | null {
    const seed = this.readByte(DNA_LAYOUT.HEADWEAR.byteIndex)
    const result = selectTraitByWeight('headwear', seed)
    if (result.name === 'none') return null
    return { name: result.name, rarity: result.rarity }
  }

  /**
   * Get effect from weighted selection
   */
  getEffect(): { name: string; rarity: RarityLevel } | null {
    const seed = this.readByte(DNA_LAYOUT.EFFECT.byteIndex)
    const result = selectTraitByWeight('effect', seed)
    if (result.name === 'none') return null
    return { name: result.name, rarity: result.rarity }
  }

  /**
   * Get aura from weighted selection
   */
  getAura(): { name: string; rarity: RarityLevel } | null {
    const seed = this.readByte(DNA_LAYOUT.AURA.byteIndex)
    const result = selectTraitByWeight('aura', seed)
    if (result.name === 'none') return null
    return { name: result.name, rarity: result.rarity }
  }

  /**
   * Get body color based on lineage palette and DNA
   */
  getBodyColor(): RGB {
    const lineage = this.getLineage()
    const palette = LINEAGE_PALETTES[lineage]
    const hueByte = this.readByte(DNA_LAYOUT.PRIMARY_HUE.byteIndex)

    // Use hue byte to select from palette
    const paletteIndex = hueByte % palette.palette.length
    return hexToRgb(palette.palette[paletteIndex])
  }

  /**
   * Get eye color based on DNA
   */
  getEyeColor(): RGB {
    const lineage = this.getLineage()
    const palette = LINEAGE_PALETTES[lineage]
    const eyeColorByte = this.readByte(DNA_LAYOUT.EYE_COLOR.byteIndex)

    // Eye color uses accent colors
    if (eyeColorByte % 3 === 0) {
      return palette.primary
    } else if (eyeColorByte % 3 === 1) {
      return palette.accent
    } else {
      return palette.highlight
    }
  }

  /**
   * Get hidden traits (only visible at higher evolution levels)
   */
  getHiddenTraits(): string[] {
    const hidden: string[] = []

    const h1 = this.readByte(DNA_LAYOUT.HIDDEN_1.byteIndex)
    const h2 = this.readByte(DNA_LAYOUT.HIDDEN_2.byteIndex)
    const h3 = this.readByte(DNA_LAYOUT.HIDDEN_3.byteIndex)
    const h4 = this.readByte(DNA_LAYOUT.HIDDEN_4.byteIndex)

    // Hidden traits are determined by specific byte patterns
    if (h1 > 200) hidden.push('ancient_wisdom')
    if (h2 > 220) hidden.push('cosmic_connection')
    if (h3 > 240) hidden.push('elemental_mastery')
    if (h4 > 250) hidden.push('divine_spark')

    return hidden
  }

  /**
   * Get ancestral markers (from breeding)
   */
  getAncestralMarkers(): string[] {
    const markers: string[] = []

    const lineageMix = this.readByte(DNA_LAYOUT.LINEAGE_MIX.byteIndex)

    // Mixed lineage markers
    if (lineageMix > 0 && lineageMix < 255) {
      const primaryLineage = this.getLineage()
      const secondaryIndex = (lineageMix >> 4) % 5
      const secondaryLineage = LINEAGE_MAP[secondaryIndex]

      if (primaryLineage !== secondaryLineage) {
        markers.push(`${primaryLineage}_${secondaryLineage}_hybrid`)
      }
    }

    return markers
  }

  /**
   * Get epigenetic traits (activated through gameplay)
   */
  getEpigeneticTraits(): string[] {
    const traits: string[] = []

    const e1 = this.readByte(DNA_LAYOUT.EPIGENETIC_1.byteIndex)
    const e2 = this.readByte(DNA_LAYOUT.EPIGENETIC_2.byteIndex)
    const e3 = this.readByte(DNA_LAYOUT.EPIGENETIC_3.byteIndex)
    const e4 = this.readByte(DNA_LAYOUT.EPIGENETIC_4.byteIndex)

    // Epigenetic traits are activated by non-zero values
    if (e1 > 0) traits.push('meditation_mastery')
    if (e2 > 0) traits.push('chakra_alignment')
    if (e3 > 0) traits.push('frequency_attunement')
    if (e4 > 0) traits.push('sacred_geometry')

    return traits
  }

  /**
   * Get background from weighted selection
   */
  getBackground(): { name: string; rarity: RarityLevel } {
    // Use a combination of bytes for more entropy
    const seed = this.readByte(DNA_LAYOUT.BODY_TYPE.byteIndex) ^
                 this.readByte(DNA_LAYOUT.EYE_TYPE.byteIndex)
    const result = selectTraitByWeight('background', seed)
    return { name: result.name, rarity: result.rarity }
  }

  /**
   * Map complete DNA to visual traits
   */
  mapToVisualTraits(guardianId: number): VisualTraits {
    const lineage = this.getLineage()
    const element = this.getElement()

    // Get all traits
    const bodyPattern = this.getBodyPattern()
    const eyeType = this.getEyeType()
    const mouthType = this.getMouthType()
    const accessory = this.getAccessory()
    const headwear = this.getHeadwear()
    const effect = this.getEffect()

    // Collect all trait rarities for score calculation
    const traitRarities: Array<{ rarity: RarityLevel }> = [
      bodyPattern,
      eyeType,
      mouthType,
    ]

    // Add optional traits
    if (accessory) traitRarities.push(accessory)
    if (headwear) traitRarities.push(headwear)
    if (effect) traitRarities.push(effect)

    // Collect trait names for combination bonus
    const traitNames = [
      bodyPattern.name,
      eyeType.name,
      mouthType.name,
      accessory?.name,
      headwear?.name,
      effect?.name,
    ].filter((n): n is string => n !== null && n !== undefined)

    // Calculate rarity score
    let rarityScore = calculateRarityScore(traitRarities, lineage)

    // Apply combination bonuses
    const comboBonus = getCombinationBonus(traitNames, lineage)
    rarityScore = Math.round(rarityScore * comboBonus * 10) / 10

    // Check for special number guarantees
    const minimumRarity = getMinimumRarity(guardianId)
    const guaranteedTrait = getGuaranteedTrait(guardianId)

    // Boost score if special number
    if (isSpecialNumber(guardianId)) {
      const minScores: Record<RarityLevel, number> = {
        common: 0,
        rare: 20,
        legendary: 50,
        mythic: 100,
      }
      if (rarityScore < minScores[minimumRarity]) {
        rarityScore = minScores[minimumRarity]
      }
    }

    // Determine overall rarity tier
    const rarityLevel = getRarityTier(rarityScore)

    return {
      lineage,
      element,

      // Body
      bodyType: this.getBodyType(),
      bodyPattern: bodyPattern.name,
      bodyColor: this.getBodyColor(),

      // Head/Face
      headType: this.getHeadType(),
      eyeType: eyeType.name,
      eyeColor: this.getEyeColor(),
      mouthType: mouthType.name,

      // Optional
      accessory: accessory?.name ?? null,
      headwear: headwear?.name ?? null,
      effect: effect?.name ?? null,

      // Rarity
      rarityLevel,
      rarityScore,

      // Hidden
      hiddenTraits: this.getHiddenTraits(),

      // Ancestral
      ancestralMarkers: this.getAncestralMarkers(),

      // Epigenetic
      epigeneticTraits: this.getEpigeneticTraits(),
    }
  }

  /**
   * Get raw DNA as hex string
   */
  toHex(): string {
    return Array.from(this.dna)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
  }

  /**
   * Validate DNA checksum
   */
  validateChecksum(): boolean {
    const storedChecksum = this.readByte(DNA_LAYOUT.CHECKSUM.byteIndex)

    // Calculate checksum (XOR of all other bytes)
    let calculated = 0
    for (let i = 0; i < 63; i++) {
      calculated ^= this.dna[i]
    }

    return storedChecksum === calculated
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Generate deterministic DNA from guardian ID and seed
 */
export function generateDNA(guardianId: number, seed: string): string {
  const dna = new Uint8Array(64)

  // Create a simple hash from seed + guardianId
  const hashInput = `${seed}-${guardianId}`
  let hash = 0
  for (let i = 0; i < hashInput.length; i++) {
    const char = hashInput.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32-bit integer
  }

  // Fill DNA bytes with pseudo-random values based on hash
  for (let i = 0; i < 64; i++) {
    // Use a simple LCG for deterministic generation
    hash = (hash * 1103515245 + 12345) & 0x7FFFFFFF
    dna[i] = hash & 0xFF
  }

  // Set lineage based on guardian ID range
  // ALTUS: 1-1000, UMBRA: 1001-1800, IGNIS: 1801-2466, LOTUS: 2467-3000, AMARU: 3001-3333
  if (guardianId <= 1000) {
    dna[0] = 0 // ALTUS
  } else if (guardianId <= 1800) {
    dna[0] = 1 // UMBRA
  } else if (guardianId <= 2466) {
    dna[0] = 2 // IGNIS
  } else if (guardianId <= 3000) {
    dna[0] = 3 // LOTUS
  } else {
    dna[0] = 4 // AMARU
  }

  // Calculate and set checksum
  let checksum = 0
  for (let i = 0; i < 63; i++) {
    checksum ^= dna[i]
  }
  dna[63] = checksum

  // Convert to hex
  return Array.from(dna)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Parse DNA from hex and extract visual traits
 */
export function parseAndMapDNA(dnaHex: string, guardianId: number): VisualTraits {
  const mapper = new DNAMapper(dnaHex)
  return mapper.mapToVisualTraits(guardianId)
}
