// @pachamama/art-engine - Professional NFT Art Generation Engine
// Based on: CryptoPunks, Nouns, HashLips, industry best practices

// ============================================================================
// Types
// ============================================================================

export * from './types'

// ============================================================================
// Configuration
// ============================================================================

// Color Palettes
export {
  LINEAGE_PALETTES,
  COLOR_RAMPS,
  BACKGROUND_COLORS,
  hexToRgb,
  rgbToHex,
  rgbToHsb,
  hsbToRgb,
  shiftHue,
  createShadow,
  createHighlight,
  generateRamp,
  getLineagePalette,
  getBackgroundForRarity,
} from './config/palettes'

// Rarity System
export {
  RARITY_WEIGHTS,
  RARITY_MULTIPLIERS,
  TRAIT_RARITIES,
  LINEAGE_RARITY_MODIFIER,
  RARE_COMBINATIONS,
  getRarityWeight,
  getRarityMultiplier,
  getTotalWeight,
  selectTraitByWeight,
  calculateRarityScore,
  getCombinationBonus,
  getRarityTier,
  validateDistribution,
} from './config/rarity'

// Special Numbers
export {
  FIBONACCI_NUMBERS,
  PERFECT_NUMBERS,
  SACRED_NUMBERS,
  SPECIAL_GUARANTEES,
  SPECIAL_NUMBER_STATS,
  isFibonacci,
  isPerfect,
  isSacred,
  isSpecialNumber,
  getGuaranteedTrait,
  getMinimumRarity,
  getSpecialCategory,
  getSpecialNumbersInRange,
} from './config/special-numbers'

// ============================================================================
// Core Modules
// ============================================================================

// DNA Mapper
export {
  DNA_LAYOUT,
  DNAMapper,
  generateDNA,
  parseAndMapDNA,
} from './core/dna-mapper'

// Layer Compositor
export {
  LayerCompositor,
  composeAndExport,
  composeToBuffer,
  resolveLayerPath,
  buildLayerSelection,
  type CompositorOptions,
} from './core/layer-compositor'

// Guardian Generator
export {
  GuardianGenerator,
  generateSingleGuardian,
  generatePreviewBatch,
  generateFullCollection,
  type GeneratorOptions,
} from './core/guardian-generator'

// ============================================================================
// Procedural Art Generation
// ============================================================================

// Guardian Renderer (SVG generation)
export {
  renderSVG,
  renderPNG,
  renderDataURI,
  parseIdToTraits,
  getTraitNames,
  generateGuardian,
  LINEAGES as LINEAGE_CONFIGS,
  EVOLUTION_NAMES,
  type ProTraits,
  type LineageId as RendererLineageId,
  type Rarity as RendererRarity,
  type EvolutionLevel,
} from './procedural/guardian-renderer'

// Metadata generator
export {
  generateMetadataFromId,
  generateMetadataFromTraits,
  generateCollectionMetadata,
  generateCollectionInfo,
  generateSUIMetadata,
  calculateCollectionStats,
  type NFTMetadata,
  type NFTAttribute,
  type SUIDisplayMetadata,
} from './procedural/metadata'
