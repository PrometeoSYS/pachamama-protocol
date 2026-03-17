/**
 * DNA to ProTraits Converter
 * Converts on-chain Guardian DNA (64 bytes) to visual traits for rendering
 */

// Types matching guardian-renderer.ts
export type LineageId = 'ALTUS' | 'UMBRA' | 'IGNIS' | 'LOTUS' | 'AMARU'
export type SkinTone = 'pale' | 'warm' | 'tan' | 'deep' | 'mystic'
export type EyeColor = 'earth' | 'gold' | 'fire' | 'sky' | 'void' | 'hetero'
export type Expression = 'serene' | 'fierce' | 'wise' | 'joyful' | 'mystic'
export type Accessory = 'none' | 'earring_gold' | 'earring_gem' | 'necklace' | 'headband' | 'crown' | 'feathers' | 'mask' | 'third_eye'
export type BodyMarking = 'none' | 'tribal' | 'sacred_dots' | 'war_paint' | 'celestial' | 'serpent' | 'chakana'
export type Aura = 'none' | 'subtle' | 'radiant' | 'blazing' | 'divine'
export type Rarity = 'comun' | 'raro' | 'epico' | 'legendario' | 'mitico'
export type EvolutionLevel = 1 | 2 | 3 | 4 | 5 | 6

export interface ProTraits {
  id: number
  lineage: LineageId
  secondaryLineage: LineageId | null
  generation: number
  evolutionLevel: EvolutionLevel
  skinTone: SkinTone
  eyeColor: EyeColor
  expression: Expression
  accessory: Accessory
  bodyMarking: BodyMarking
  pose: number
  aura: Aura
  rarity: Rarity
  isMutant: boolean
  isAncient: boolean
  hasHalo: boolean
}

// Lineage map (matches contract)
const LINEAGE_MAP: Record<number, LineageId> = {
  0: 'ALTUS',
  1: 'UMBRA',
  2: 'IGNIS',
  3: 'LOTUS',
  4: 'AMARU',
}

// Trait arrays for DNA byte mapping
const SKIN_TONES: SkinTone[] = ['pale', 'warm', 'tan', 'deep', 'mystic']
const EYE_COLORS: EyeColor[] = ['earth', 'gold', 'fire', 'sky', 'void', 'hetero']
const EXPRESSIONS: Expression[] = ['serene', 'fierce', 'wise', 'joyful', 'mystic']
const ACCESSORIES: Accessory[] = ['none', 'earring_gold', 'earring_gem', 'necklace', 'headband', 'crown', 'feathers', 'mask', 'third_eye']
const MARKINGS: BodyMarking[] = ['none', 'tribal', 'sacred_dots', 'war_paint', 'celestial', 'serpent', 'chakana']
const AURAS: Aura[] = ['none', 'subtle', 'radiant', 'blazing', 'divine']

/**
 * DNA Byte Layout (from guardian.move):
 *
 * Byte 0:     Lineage (high nibble = lineage index)
 * Byte 1:     Element
 * Bytes 2-4:  Primary color RGB
 * Bytes 5-7:  Secondary color RGB
 * Bytes 8-15: Visible genes (RANDOM - used for visual traits)
 * Bytes 16-23: Hidden genes (RANDOM)
 * Bytes 24-31: Ancestral genes (empty for genesis)
 * Bytes 32-47: Epigenetic layer (RANDOM)
 * Bytes 48-51: Frequency
 * Bytes 52-55: Sacred number
 * Byte 56:    Mutation potential (0-100)
 * Bytes 57-63: Reserved
 */

/**
 * Convert DNA hex string or byte array to ProTraits
 */
export function dnaToTraits(
  dna: string | number[],
  guardianId: number,
  generation: number = 0,
  evolutionStage: number = 0
): ProTraits {
  // Parse DNA to bytes
  const bytes = typeof dna === 'string' ? hexToBytes(dna) : dna

  if (bytes.length !== 64) {
    throw new Error(`Invalid DNA length: expected 64 bytes, got ${bytes.length}`)
  }

  // Byte 0: Lineage
  const lineageByte = bytes[0]
  const lineageIndex = (lineageByte >> 4) % 5
  const lineage = LINEAGE_MAP[lineageIndex]

  // Bytes 8-15: Visible genes (random bytes for trait selection)
  const visibleGenes = bytes.slice(8, 16)

  // Byte 56: Mutation potential (affects rarity)
  const mutationPotential = bytes[56]

  // Calculate rarity from visible genes and mutation potential
  const rarityScore = calculateRarityScore(visibleGenes, mutationPotential)
  const rarity = scoreToRarity(rarityScore)

  // Map DNA bytes to traits using visible genes
  const skinTone = selectTrait(SKIN_TONES, visibleGenes[0], rarity)
  const eyeColor = selectTrait(EYE_COLORS, visibleGenes[1], rarity)
  const expression = selectTrait(EXPRESSIONS, visibleGenes[2], rarity)
  const accessory = selectAccessory(visibleGenes[3], rarity)
  const bodyMarking = selectMarking(visibleGenes[4], rarity)
  const aura = selectAura(visibleGenes[5], rarity)
  const pose = visibleGenes[6] % 3

  // Evolution level from on-chain data
  const evolutionLevel = Math.min(Math.max(evolutionStage + 1, 1), 6) as EvolutionLevel

  // Special flags
  const isMutant = mutationPotential > 90
  const isAncient = guardianId <= 100
  const hasHalo = rarity === 'mitico'

  // Secondary lineage (only for bred guardians)
  const lineageMix = bytes[54]
  let secondaryLineage: LineageId | null = null
  if (lineageMix > 0 && lineageMix < 255 && generation > 0) {
    const secondaryIndex = (lineageMix >> 4) % 5
    if (secondaryIndex !== lineageIndex) {
      secondaryLineage = LINEAGE_MAP[secondaryIndex]
    }
  }

  return {
    id: guardianId,
    lineage,
    secondaryLineage,
    generation,
    evolutionLevel,
    skinTone,
    eyeColor,
    expression,
    accessory,
    bodyMarking,
    pose,
    aura,
    rarity,
    isMutant,
    isAncient,
    hasHalo,
  }
}

/**
 * Convert hex string to byte array
 */
function hexToBytes(hex: string): number[] {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex
  const bytes: number[] = []
  for (let i = 0; i < clean.length; i += 2) {
    bytes.push(parseInt(clean.slice(i, i + 2), 16))
  }
  return bytes
}

/**
 * Calculate rarity score from DNA genes
 */
function calculateRarityScore(visibleGenes: number[], mutationPotential: number): number {
  // Sum of visible genes (0-2040 range)
  const geneSum = visibleGenes.reduce((a, b) => a + b, 0)

  // Normalize to 0-100 and factor in mutation potential
  const baseScore = (geneSum / 2040) * 70
  const mutationBonus = (mutationPotential / 100) * 30

  return baseScore + mutationBonus
}

/**
 * Convert score to rarity level
 */
function scoreToRarity(score: number): Rarity {
  if (score >= 95) return 'mitico'
  if (score >= 80) return 'legendario'
  if (score >= 60) return 'epico'
  if (score >= 35) return 'raro'
  return 'comun'
}

/**
 * Select trait based on byte value and rarity
 */
function selectTrait<T>(options: T[], byte: number, rarity: Rarity): T {
  // Higher rarities unlock more options
  const availableCount = rarity === 'mitico' ? options.length
    : rarity === 'legendario' ? Math.min(options.length, 6)
    : rarity === 'epico' ? Math.min(options.length, 5)
    : rarity === 'raro' ? Math.min(options.length, 4)
    : Math.min(options.length, 4)

  const index = byte % availableCount
  return options[index]
}

/**
 * Select accessory with rarity-based restrictions
 */
function selectAccessory(byte: number, rarity: Rarity): Accessory {
  // Common: mostly none, basic items
  // Rare: includes gem, headband
  // Epic: includes feathers, mask
  // Legendary+: includes crown, third_eye

  if (rarity === 'comun') {
    if (byte < 150) return 'none'
    if (byte < 200) return 'earring_gold'
    return 'necklace'
  }

  if (rarity === 'raro') {
    if (byte < 100) return 'none'
    const options: Accessory[] = ['earring_gold', 'earring_gem', 'necklace', 'headband']
    return options[(byte - 100) % options.length]
  }

  if (rarity === 'epico') {
    if (byte < 50) return 'none'
    const options: Accessory[] = ['earring_gem', 'necklace', 'headband', 'feathers', 'mask']
    return options[(byte - 50) % options.length]
  }

  // Legendario / Mitico
  const options: Accessory[] = ['earring_gem', 'headband', 'crown', 'feathers', 'mask', 'third_eye']
  return options[byte % options.length]
}

/**
 * Select body marking with rarity-based restrictions
 */
function selectMarking(byte: number, rarity: Rarity): BodyMarking {
  if (rarity === 'comun') {
    if (byte < 180) return 'none'
    return byte % 2 === 0 ? 'tribal' : 'sacred_dots'
  }

  if (rarity === 'raro') {
    if (byte < 100) return 'none'
    const options: BodyMarking[] = ['tribal', 'sacred_dots', 'war_paint']
    return options[(byte - 100) % options.length]
  }

  // Epic+
  if (byte < 50) return 'none'
  return MARKINGS[(byte - 50) % MARKINGS.length]
}

/**
 * Select aura with rarity-based restrictions
 */
function selectAura(byte: number, rarity: Rarity): Aura {
  if (rarity === 'comun') {
    return byte > 230 ? 'subtle' : 'none'
  }

  if (rarity === 'raro') {
    if (byte < 150) return 'none'
    return byte > 220 ? 'radiant' : 'subtle'
  }

  if (rarity === 'epico') {
    if (byte < 100) return 'subtle'
    return byte > 200 ? 'blazing' : 'radiant'
  }

  // Legendario / Mitico
  if (rarity === 'mitico') return 'divine'
  return byte > 128 ? 'blazing' : 'radiant'
}
