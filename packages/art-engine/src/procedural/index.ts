// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║                    PACHAMAMA ART ENGINE - PROCEDURAL MODULE                ║
// ║                                                                            ║
// ║  Sistema oficial de generación NFT                                        ║
// ║  Generates Guardian NFT art algorithmically                                ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

// =============================================================================
// GUARDIAN RENDERER - Primary Export
// =============================================================================
export {
  // Types
  type LineageId,
  type SkinTone,
  type EyeColor,
  type Expression,
  type Accessory,
  type BodyMarking,
  type Aura,
  type Rarity,
  type EvolutionLevel,
  type ProTraits as GuardianTraits,
  // Constants
  LINEAGES,
  EVOLUTION_NAMES,
  // Functions
  parseIdToTraits,
  createOffspring,
  evolveGuardian,
  renderSVG,
  renderPNG,
  getTraitNames,
} from './guardian-renderer'

// =============================================================================
// METADATA GENERATOR
// =============================================================================
export {
  generateMetadataFromId,
  generateMetadataFromTraits,
  generateCollectionMetadata,
  generateCollectionInfo,
  generateSUIMetadata,
  calculateCollectionStats,
  type NFTMetadata,
  type NFTAttribute,
  type CollectionInfo,
  type SUIDisplayMetadata,
} from './metadata'

// =============================================================================
// ANDEAN DESIGN SYSTEM
// =============================================================================
export { ANDEAN_COLORS, LINEAGE_PALETTES, SKIN_TONES, type LineagePalette } from './andean-palette'
export { TOCAPU_PATTERNS } from './tocapu-patterns'
