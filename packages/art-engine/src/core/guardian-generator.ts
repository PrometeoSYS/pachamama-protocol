// Guardian Generator - Main generation orchestrator
// Generates complete Guardian NFTs from DNA

import { mkdir, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import { join, dirname } from 'path'

import type {
  GenerationConfig,
  GeneratedGuardian,
  NFTMetadata,
  ProgressCallback,
  GenerationProgress,
  RarityLevel,
  SelectedLayer,
  ValidationResult,
} from '../types'
import { DEFAULT_GENERATION_CONFIG, LAYER_ORDER } from '../types'
import { DNAMapper, generateDNA, parseAndMapDNA } from './dna-mapper'
import {
  LayerCompositor,
  buildLayerSelection,
  CompositorOptions,
} from './layer-compositor'
import { getBackgroundForRarity } from '../config/palettes'
import {
  getGuaranteedTrait,
  isSpecialNumber,
  getSpecialCategory,
} from '../config/special-numbers'
import { getRarityTier, validateDistribution } from '../config/rarity'

// ============================================================================
// Guardian Generator Class
// ============================================================================

export interface GeneratorOptions extends Partial<GenerationConfig> {
  seed?: string
  assetsPath?: string
  onProgress?: ProgressCallback
}

export class GuardianGenerator {
  private config: GenerationConfig
  private seed: string
  private assetsPath: string
  private onProgress?: ProgressCallback
  private generatedDNAs: Set<string> = new Set()
  private compositor: LayerCompositor

  constructor(options: GeneratorOptions = {}) {
    this.config = {
      ...DEFAULT_GENERATION_CONFIG,
      ...options,
    }
    this.seed = options.seed ?? `pachamama-${Date.now()}`
    this.assetsPath = options.assetsPath ?? './assets'
    this.onProgress = options.onProgress

    this.compositor = new LayerCompositor({
      workingSize: this.config.workingSize,
      exportSize: this.config.exportSize,
      format: this.config.format,
      quality: this.config.quality,
      assetsPath: this.assetsPath,
    })
  }

  /**
   * Report progress to callback
   */
  private reportProgress(progress: Partial<GenerationProgress>): void {
    if (this.onProgress) {
      this.onProgress({
        current: progress.current ?? 0,
        total: progress.total ?? this.config.totalSupply,
        phase: progress.phase ?? 'generating',
        currentLineage: progress.currentLineage,
        errors: progress.errors ?? [],
      })
    }
  }

  /**
   * Ensure output directories exist
   */
  private async ensureDirectories(): Promise<void> {
    const dirs = [
      this.config.outputDir,
      this.config.thumbnailDir,
      this.config.metadataDir,
    ]

    for (const dir of dirs) {
      if (!existsSync(dir)) {
        await mkdir(dir, { recursive: true })
      }
    }
  }

  /**
   * Generate DNA ensuring uniqueness
   */
  private generateUniqueDNA(guardianId: number): string {
    let dna = generateDNA(guardianId, this.seed)
    let attempts = 0
    const maxAttempts = 100

    while (this.generatedDNAs.has(dna) && attempts < maxAttempts) {
      // Modify seed slightly for uniqueness
      dna = generateDNA(guardianId, `${this.seed}-retry-${attempts}`)
      attempts++
    }

    if (this.generatedDNAs.has(dna) && !this.config.allowDuplicateDNA) {
      throw new Error(`Could not generate unique DNA for guardian ${guardianId}`)
    }

    this.generatedDNAs.add(dna)
    return dna
  }

  /**
   * Generate a single guardian
   */
  async generateGuardian(guardianId: number): Promise<GeneratedGuardian> {
    // Generate DNA
    const dna = this.generateUniqueDNA(guardianId)

    // Map DNA to visual traits
    const traits = parseAndMapDNA(dna, guardianId)

    // Get background based on rarity
    const bgColor = getBackgroundForRarity(traits.rarityLevel)

    // Build layer selection
    const layers = buildLayerSelection(
      {
        bodyType: traits.bodyType,
        bodyPattern: traits.bodyPattern,
        bodyColor: traits.bodyColor,
        eyeType: traits.eyeType,
        eyeColor: traits.eyeColor,
        mouthType: traits.mouthType,
        accessory: traits.accessory,
        headwear: traits.headwear,
        effect: traits.effect,
      },
      traits.lineage,
      traits.rarityLevel
    )

    // Set file paths
    const imagePath = join(this.config.outputDir, `guardian_${guardianId}.${this.config.format}`)
    const thumbnailPath = join(this.config.thumbnailDir, `guardian_${guardianId}_thumb.png`)
    const metadataPath = join(this.config.metadataDir, `${guardianId}.json`)

    // Compose image
    await this.compositor.initCanvas(bgColor)
    await this.compositor.compositeLayers(layers)
    await this.compositor.export(imagePath)
    await this.compositor.exportThumbnail(thumbnailPath, 256)
    this.compositor.reset()

    // Build trait list for metadata
    const metadataTraits = this.buildTraitList(traits, guardianId)

    // Generate metadata
    const metadata = this.generateMetadata(guardianId, traits, metadataTraits, imagePath)
    await writeFile(metadataPath, JSON.stringify(metadata, null, 2))

    return {
      id: guardianId,
      dna,
      lineage: traits.lineage,
      layers,
      imagePath,
      thumbnailPath,
      metadataPath,
      rarityScore: traits.rarityScore,
      traits: metadataTraits,
    }
  }

  /**
   * Build trait list for metadata
   */
  private buildTraitList(
    traits: ReturnType<typeof parseAndMapDNA>,
    guardianId: number
  ): Array<{ trait_type: string; value: string; rarity?: RarityLevel }> {
    const list: Array<{ trait_type: string; value: string; rarity?: RarityLevel }> = []

    // Core traits
    list.push({ trait_type: 'Lineage', value: traits.lineage })
    list.push({ trait_type: 'Element', value: traits.element })

    // Body
    list.push({ trait_type: 'Body Type', value: traits.bodyType })
    list.push({ trait_type: 'Body Pattern', value: traits.bodyPattern })

    // Face
    list.push({ trait_type: 'Head Type', value: traits.headType })
    list.push({ trait_type: 'Eyes', value: traits.eyeType })
    list.push({ trait_type: 'Mouth', value: traits.mouthType })

    // Optional
    if (traits.accessory) {
      list.push({ trait_type: 'Accessory', value: traits.accessory })
    }
    if (traits.headwear) {
      list.push({ trait_type: 'Headwear', value: traits.headwear })
    }
    if (traits.effect) {
      list.push({ trait_type: 'Effect', value: traits.effect })
    }

    // Special number traits
    const guaranteedTrait = getGuaranteedTrait(guardianId)
    if (guaranteedTrait) {
      list.push({
        trait_type: 'Special Trait',
        value: guaranteedTrait.guarantee.trait,
        rarity: guaranteedTrait.guarantee.rarity,
      })
    }

    // Special number category
    const specialCategory = getSpecialCategory(guardianId)
    if (specialCategory) {
      list.push({ trait_type: 'Number Category', value: specialCategory })
    }

    // Rarity
    list.push({ trait_type: 'Rarity Tier', value: traits.rarityLevel })

    return list
  }

  /**
   * Generate NFT metadata (OpenSea/SUI compatible)
   */
  private generateMetadata(
    guardianId: number,
    traits: ReturnType<typeof parseAndMapDNA>,
    traitList: Array<{ trait_type: string; value: string; rarity?: RarityLevel }>,
    imagePath: string
  ): NFTMetadata {
    // Element to chakra mapping
    const chakraMap: Record<string, string> = {
      AIR: 'Throat',
      EARTH: 'Root',
      FIRE: 'Solar Plexus',
      WATER: 'Sacral',
      SPIRIT: 'Crown',
    }

    // Element to frequency mapping
    const frequencyMap: Record<string, number> = {
      AIR: 741,   // Awakening
      EARTH: 396, // Liberation
      FIRE: 528,  // Transformation
      WATER: 639, // Connection
      SPIRIT: 963, // Pineal activation
    }

    // Lineage affirmations
    const affirmationMap: Record<string, string> = {
      ALTUS: 'I rise above all limitations',
      UMBRA: 'I embrace the shadows as teachers',
      IGNIS: 'I transform through sacred fire',
      LOTUS: 'I bloom in divine perfection',
      AMARU: 'I flow with the cosmic current',
    }

    const metadata: NFTMetadata = {
      name: `Guardian #${guardianId}`,
      description: `A ${traits.lineage} Guardian of the Pachamama Protocol. ${affirmationMap[traits.lineage]}`,
      image: `walrus://<placeholder>/${guardianId}.${this.config.format}`, // Will be replaced after upload
      external_url: `https://pachamama.xyz/guardian/${guardianId}`,

      attributes: traitList.map(t => ({
        trait_type: t.trait_type,
        value: t.value,
      })),

      properties: {
        dna: traits.lineage, // Full DNA in separate field
        lineage: traits.lineage,
        element: traits.element,
        frequency_hz: frequencyMap[traits.element],
        chakra: chakraMap[traits.element],
        generation: 0, // Genesis collection
        affirmation: affirmationMap[traits.lineage],
      },
    }

    // Add rarity score as numeric attribute
    metadata.attributes.push({
      trait_type: 'Rarity Score',
      value: traits.rarityScore,
      display_type: 'number',
    })

    // Add special number if applicable
    if (isSpecialNumber(guardianId)) {
      metadata.attributes.push({
        trait_type: 'Guardian Number',
        value: guardianId,
        display_type: 'number',
      })
    }

    return metadata
  }

  /**
   * Generate all guardians in batches
   */
  async generateAll(): Promise<GeneratedGuardian[]> {
    await this.ensureDirectories()

    this.reportProgress({ phase: 'preparing', current: 0 })

    const guardians: GeneratedGuardian[] = []
    const errors: string[] = []
    const totalSupply = this.config.totalSupply
    const batchSize = this.config.batchSize

    for (let batch = 0; batch < Math.ceil(totalSupply / batchSize); batch++) {
      const start = batch * batchSize + 1
      const end = Math.min((batch + 1) * batchSize, totalSupply)

      for (let id = start; id <= end; id++) {
        try {
          const guardian = await this.generateGuardian(id)
          guardians.push(guardian)

          this.reportProgress({
            phase: 'generating',
            current: id,
            currentLineage: guardian.lineage,
          })
        } catch (error) {
          const errorMsg = `Failed to generate guardian ${id}: ${error}`
          errors.push(errorMsg)
          console.error(errorMsg)
        }
      }
    }

    // Calculate rarity ranks
    this.reportProgress({ phase: 'validating', current: totalSupply })
    this.calculateRarityRanks(guardians)

    this.reportProgress({ phase: 'complete', current: totalSupply, errors })

    return guardians
  }

  /**
   * Calculate rarity ranks for all guardians
   */
  private calculateRarityRanks(guardians: GeneratedGuardian[]): void {
    // Sort by rarity score descending
    const sorted = [...guardians].sort((a, b) => b.rarityScore - a.rarityScore)

    // Assign ranks
    sorted.forEach((guardian, index) => {
      guardian.rarityRank = index + 1
    })
  }

  /**
   * Generate a preview batch (for testing)
   */
  async generatePreview(count: number = 10): Promise<GeneratedGuardian[]> {
    await this.ensureDirectories()

    const guardians: GeneratedGuardian[] = []

    // Generate diverse sample across lineages
    const sampleIds = [
      1,      // ALTUS start
      500,    // ALTUS mid
      1001,   // UMBRA start
      1400,   // UMBRA mid
      1801,   // IGNIS start
      2100,   // IGNIS mid
      2467,   // LOTUS start
      2750,   // LOTUS mid
      3001,   // AMARU start
      3333,   // Final guardian
    ].slice(0, count)

    for (const id of sampleIds) {
      try {
        const guardian = await this.generateGuardian(id)
        guardians.push(guardian)
        console.log(`Generated preview: Guardian #${id} (${guardian.lineage})`)
      } catch (error) {
        console.error(`Failed to generate guardian ${id}:`, error)
      }
    }

    return guardians
  }

  /**
   * Validate generation configuration
   */
  validateConfig(): ValidationResult {
    const errors: string[] = []
    const warnings: string[] = []

    // Check directories
    if (!this.config.outputDir) {
      errors.push('Output directory not specified')
    }

    // Check supply
    if (this.config.totalSupply !== 3333) {
      warnings.push(`Total supply is ${this.config.totalSupply}, expected 3333`)
    }

    // Check working size
    if (![32, 64, 128].includes(this.config.workingSize)) {
      warnings.push(`Working size ${this.config.workingSize} is unusual for pixel art`)
    }

    // Check export size
    if (this.config.exportSize < 1024) {
      warnings.push(`Export size ${this.config.exportSize} may be too small for marketplaces`)
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    }
  }

  /**
   * Get generation statistics
   */
  getStats(): {
    totalGenerated: number
    uniqueDNAs: number
    byLineage: Record<string, number>
  } {
    return {
      totalGenerated: this.generatedDNAs.size,
      uniqueDNAs: this.generatedDNAs.size,
      byLineage: {
        ALTUS: Math.min(1000, this.generatedDNAs.size),
        UMBRA: Math.max(0, Math.min(800, this.generatedDNAs.size - 1000)),
        IGNIS: Math.max(0, Math.min(666, this.generatedDNAs.size - 1800)),
        LOTUS: Math.max(0, Math.min(534, this.generatedDNAs.size - 2466)),
        AMARU: Math.max(0, Math.min(333, this.generatedDNAs.size - 3000)),
      },
    }
  }

  /**
   * Reset generator state
   */
  reset(): void {
    this.generatedDNAs.clear()
    this.compositor.reset()
  }
}

// ============================================================================
// Convenience Functions
// ============================================================================

/**
 * Generate a single guardian with default settings
 */
export async function generateSingleGuardian(
  guardianId: number,
  options?: GeneratorOptions
): Promise<GeneratedGuardian> {
  const generator = new GuardianGenerator(options)
  return generator.generateGuardian(guardianId)
}

/**
 * Generate preview batch
 */
export async function generatePreviewBatch(
  count: number = 10,
  options?: GeneratorOptions
): Promise<GeneratedGuardian[]> {
  const generator = new GuardianGenerator(options)
  return generator.generatePreview(count)
}

/**
 * Generate full collection
 */
export async function generateFullCollection(
  options?: GeneratorOptions
): Promise<GeneratedGuardian[]> {
  const generator = new GuardianGenerator(options)
  return generator.generateAll()
}
