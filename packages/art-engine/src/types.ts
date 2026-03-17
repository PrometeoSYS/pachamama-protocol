// Art Engine Types - Professional NFT Generation
// Based on research: CryptoPunks, Nouns, industry best practices

// Re-export core types from @pachamama/types
// Using local definitions to avoid circular dependency issues

export type LineageId = 'ALTUS' | 'UMBRA' | 'IGNIS' | 'LOTUS' | 'AMARU'
export type ElementId = 'AIR' | 'EARTH' | 'FIRE' | 'ETHER' | 'WATER'

// ============================================================================
// Color System
// ============================================================================

export interface RGB {
  r: number  // 0-255
  g: number  // 0-255
  b: number  // 0-255
}

export interface HSB {
  h: number  // 0-360 (hue)
  s: number  // 0-100 (saturation)
  b: number  // 0-100 (brightness)
}

export interface ColorRamp {
  name: string
  colors: string[]  // Hex codes from shadow to highlight
  hueShift: number  // Degrees of hue shift per step
}

export interface LineagePalette {
  name: string
  primary: RGB
  secondary: RGB
  accent: RGB
  shadow: RGB
  highlight: RGB
  palette: string[]  // Full 8-16 color palette in hex
}

// ============================================================================
// Rarity System (4-tier professional)
// ============================================================================

export type RarityLevel = 'common' | 'rare' | 'legendary' | 'mythic'

export interface RarityWeights {
  common: number     // 60%
  rare: number       // 25%
  legendary: number  // 12%
  mythic: number     // 3%
}

export interface TraitRarity {
  name: string
  rarity: RarityLevel
  weight: number  // Relative weight within rarity tier
}

// ============================================================================
// Layer System
// ============================================================================

export type BlendMode = 'normal' | 'multiply' | 'screen' | 'overlay' | 'soft-light' | 'add'

export interface LayerDefinition {
  name: string
  directory: string
  required: boolean
  order: number           // Z-index (higher = front)
  blendMode: BlendMode
  opacity: number         // 0-1
  colorizable: boolean    // Can be tinted by DNA colors
  lineageSpecific: boolean  // Different assets per lineage
}

export interface LayerAsset {
  name: string
  filename: string
  path: string
  rarity: RarityLevel
  weight: number
  conflicts?: string[]    // Asset names that conflict
  requires?: string[]     // Asset names required
  tags?: string[]         // For filtering/selection
}

export interface SelectedLayer {
  layer: string
  asset: LayerAsset
  colorize?: RGB
  blendMode: BlendMode
  opacity: number
}

// ============================================================================
// DNA Mapping
// ============================================================================

export interface DNAGeneMapping {
  byteIndex: number
  bitMask: number
  bitShift: number
  traitType: string
  variants: string[]
}

export interface VisualTraits {
  lineage: LineageId
  element: ElementId

  // Body
  bodyType: string
  bodyPattern: string
  bodyColor: RGB

  // Head/Face
  headType: string
  eyeType: string
  eyeColor: RGB
  mouthType: string

  // Optional
  accessory: string | null
  headwear: string | null
  effect: string | null

  // Rarity
  rarityLevel: RarityLevel
  rarityScore: number

  // Hidden (revealed at higher levels)
  hiddenTraits: string[]

  // Ancestral (from breeding)
  ancestralMarkers: string[]

  // Epigenetic (activated)
  epigeneticTraits: string[]
}

// ============================================================================
// Generation
// ============================================================================

export interface GenerationConfig {
  // Canvas
  workingSize: number     // 64 or 128 (pixel art size)
  exportSize: number      // 2048 (final output)
  format: 'png' | 'webp'
  quality: number         // 1-100

  // Output
  outputDir: string
  thumbnailDir: string
  metadataDir: string

  // Generation
  totalSupply: number
  batchSize: number

  // Validation
  allowDuplicateDNA: boolean
  validateLayers: boolean
}

export interface GeneratedGuardian {
  id: number
  dna: string             // Hex string of 64-byte DNA
  lineage: LineageId

  // Visual
  layers: SelectedLayer[]

  // Files
  imagePath: string
  thumbnailPath: string
  metadataPath: string

  // Stats
  rarityScore: number
  rarityRank?: number     // Set after full generation

  // Traits for metadata
  traits: Array<{
    trait_type: string
    value: string
    rarity?: RarityLevel
  }>
}

// ============================================================================
// Metadata (OpenSea/SUI Compatible)
// ============================================================================

export interface NFTMetadata {
  name: string
  description: string
  image: string           // URI (walrus:// or ipfs://)
  animation_url?: string  // For animated NFTs
  external_url?: string

  attributes: Array<{
    trait_type: string
    value: string | number
    display_type?: 'number' | 'boost_percentage' | 'boost_number' | 'date'
    max_value?: number
  }>

  // Pachamama-specific
  properties?: {
    dna: string
    lineage: string
    element: string
    frequency_hz: number
    chakra: string
    generation: number
    birth_moon?: string
    affirmation?: string
  }
}

// ============================================================================
// Special Numbers
// ============================================================================

export interface SpecialNumberConfig {
  number: number
  guarantee: {
    trait: string
    category: string
    rarity: RarityLevel
  }
  description?: string
}

// ============================================================================
// Validation
// ============================================================================

export interface ValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}

export interface LayerValidation extends ValidationResult {
  missingLayers: string[]
  emptyLayers: string[]
  invalidAssets: string[]
}

export interface DNAValidation extends ValidationResult {
  duplicates: number
  uniqueCount: number
}

export interface RarityValidation extends ValidationResult {
  distribution: Record<RarityLevel, number>
  expectedDistribution: Record<RarityLevel, number>
  deviation: Record<RarityLevel, number>
}

// ============================================================================
// Events/Progress
// ============================================================================

export interface GenerationProgress {
  current: number
  total: number
  phase: 'preparing' | 'generating' | 'exporting' | 'validating' | 'complete'
  currentLineage?: LineageId
  errors: string[]
}

export type ProgressCallback = (progress: GenerationProgress) => void

// ============================================================================
// Default Configuration
// ============================================================================

export const DEFAULT_RARITY_WEIGHTS: RarityWeights = {
  common: 60,
  rare: 25,
  legendary: 12,
  mythic: 3,
}

export const DEFAULT_GENERATION_CONFIG: GenerationConfig = {
  workingSize: 64,
  exportSize: 2048,
  format: 'png',
  quality: 100,
  outputDir: './output/images',
  thumbnailDir: './output/thumbnails',
  metadataDir: './output/metadata',
  totalSupply: 3333,
  batchSize: 100,
  allowDuplicateDNA: false,
  validateLayers: true,
}

export const LAYER_ORDER: LayerDefinition[] = [
  { name: 'background', directory: 'background', required: true, order: 0, blendMode: 'normal', opacity: 1, colorizable: false, lineageSpecific: false },
  { name: 'back_effect', directory: 'effects/back', required: false, order: 1, blendMode: 'screen', opacity: 0.7, colorizable: false, lineageSpecific: true },
  { name: 'body', directory: 'body', required: true, order: 2, blendMode: 'normal', opacity: 1, colorizable: true, lineageSpecific: true },
  { name: 'pattern', directory: 'patterns', required: false, order: 3, blendMode: 'multiply', opacity: 0.8, colorizable: true, lineageSpecific: true },
  { name: 'face', directory: 'face', required: true, order: 4, blendMode: 'normal', opacity: 1, colorizable: false, lineageSpecific: true },
  { name: 'eyes', directory: 'eyes', required: true, order: 5, blendMode: 'normal', opacity: 1, colorizable: true, lineageSpecific: true },
  { name: 'mouth', directory: 'mouth', required: true, order: 6, blendMode: 'normal', opacity: 1, colorizable: false, lineageSpecific: true },
  { name: 'accessory', directory: 'accessories', required: false, order: 7, blendMode: 'normal', opacity: 1, colorizable: false, lineageSpecific: false },
  { name: 'headwear', directory: 'headwear', required: false, order: 8, blendMode: 'normal', opacity: 1, colorizable: false, lineageSpecific: false },
  { name: 'front_effect', directory: 'effects/front', required: false, order: 9, blendMode: 'screen', opacity: 0.8, colorizable: false, lineageSpecific: true },
  { name: 'aura', directory: 'effects/aura', required: false, order: 10, blendMode: 'add', opacity: 0.6, colorizable: true, lineageSpecific: true },
]
