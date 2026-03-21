// Layer Compositor - Combines layers using Sharp
// Supports: blend modes, colorization, opacity, scaling

import sharp from 'sharp'
import type { Sharp } from 'sharp'
import type {
  RGB,
  BlendMode,
  SelectedLayer,
  LayerDefinition,
  GenerationConfig,
  RarityLevel,
} from '../types'
import { LAYER_ORDER, DEFAULT_GENERATION_CONFIG } from '../types'

// ============================================================================
// Blend Mode Mapping
// ============================================================================

/**
 * Sharp blend mode mapping
 * Note: Sharp supports limited blend modes natively
 * Complex modes implemented via manual pixel operations
 */
const SHARP_BLEND_MAP: Record<BlendMode, string> = {
  normal: 'over',
  multiply: 'multiply',
  screen: 'screen',
  overlay: 'overlay',
  'soft-light': 'soft-light',
  add: 'add',
}

// ============================================================================
// Layer Compositor Class
// ============================================================================

export interface CompositorOptions {
  workingSize: number
  exportSize: number
  format: 'png' | 'webp'
  quality: number
  assetsPath: string
}

export class LayerCompositor {
  private options: CompositorOptions
  private canvas: Sharp | null = null

  constructor(options: Partial<CompositorOptions> = {}) {
    this.options = {
      workingSize: options.workingSize ?? DEFAULT_GENERATION_CONFIG.workingSize,
      exportSize: options.exportSize ?? DEFAULT_GENERATION_CONFIG.exportSize,
      format: options.format ?? DEFAULT_GENERATION_CONFIG.format,
      quality: options.quality ?? DEFAULT_GENERATION_CONFIG.quality,
      assetsPath: options.assetsPath ?? './assets',
    }
  }

  /**
   * Initialize canvas with background color
   */
  async initCanvas(backgroundColor?: string): Promise<void> {
    const size = this.options.workingSize
    const bg = backgroundColor ?? '#1A1A2E'

    // Create solid color background
    this.canvas = sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: this.hexToSharpColor(bg),
      },
    })
  }

  /**
   * Convert hex color to Sharp color object
   */
  private hexToSharpColor(hex: string): { r: number; g: number; b: number; alpha: number } {
    const cleanHex = hex.replace('#', '')
    return {
      r: parseInt(cleanHex.slice(0, 2), 16),
      g: parseInt(cleanHex.slice(2, 4), 16),
      b: parseInt(cleanHex.slice(4, 6), 16),
      alpha: 1,
    }
  }

  /**
   * Colorize a layer with a tint color
   */
  async colorizeLayer(layerBuffer: Buffer, tint: RGB): Promise<Buffer> {
    // Extract alpha channel and apply tint
    // Using modulate for hue shift would be more accurate but
    // for pixel art we use a simple tint approach

    const image = sharp(layerBuffer)
    const { width, height, channels } = await image.metadata()

    if (!width || !height) {
      throw new Error('Invalid layer image metadata')
    }

    // Get raw pixel data
    const { data, info } = await image
      .raw()
      .toBuffer({ resolveWithObject: true })

    const pixels = new Uint8Array(data)
    const result = new Uint8Array(pixels.length)

    // Apply tint while preserving luminance and alpha
    for (let i = 0; i < pixels.length; i += info.channels) {
      const r = pixels[i]
      const g = pixels[i + 1]
      const b = pixels[i + 2]
      const a = info.channels === 4 ? pixels[i + 3] : 255

      // Calculate luminance
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255

      // Apply tint based on luminance
      result[i] = Math.round(tint.r * lum)
      result[i + 1] = Math.round(tint.g * lum)
      result[i + 2] = Math.round(tint.b * lum)
      if (info.channels === 4) {
        result[i + 3] = a
      }
    }

    return sharp(Buffer.from(result), {
      raw: {
        width: info.width,
        height: info.height,
        channels: info.channels as 1 | 2 | 3 | 4,
      },
    })
      .png()
      .toBuffer()
  }

  /**
   * Apply opacity to a layer
   */
  async applyOpacity(layerBuffer: Buffer, opacity: number): Promise<Buffer> {
    if (opacity >= 1) return layerBuffer

    const image = sharp(layerBuffer)
    const { info, data } = await image
      .raw()
      .toBuffer({ resolveWithObject: true })

    const pixels = new Uint8Array(data)

    // Modify alpha channel
    if (info.channels === 4) {
      for (let i = 3; i < pixels.length; i += 4) {
        pixels[i] = Math.round(pixels[i] * opacity)
      }
    }

    return sharp(Buffer.from(pixels), {
      raw: {
        width: info.width,
        height: info.height,
        channels: info.channels as 1 | 2 | 3 | 4,
      },
    })
      .png()
      .toBuffer()
  }

  /**
   * Load and prepare a layer
   */
  async loadLayer(
    path: string,
    colorize?: RGB,
    opacity?: number
  ): Promise<Buffer> {
    let layerBuffer = await sharp(path)
      .resize(this.options.workingSize, this.options.workingSize, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer()

    // Apply colorization if needed
    if (colorize) {
      layerBuffer = await this.colorizeLayer(layerBuffer, colorize)
    }

    // Apply opacity if needed
    if (opacity !== undefined && opacity < 1) {
      layerBuffer = await this.applyOpacity(layerBuffer, opacity)
    }

    return layerBuffer
  }

  /**
   * Composite a layer onto the canvas
   */
  async compositeLayer(
    layerBuffer: Buffer,
    blendMode: BlendMode = 'normal'
  ): Promise<void> {
    if (!this.canvas) {
      throw new Error('Canvas not initialized. Call initCanvas() first.')
    }

    const sharpBlend = SHARP_BLEND_MAP[blendMode]

    // Get current canvas as buffer
    const canvasBuffer = await this.canvas.png().toBuffer()

    // Composite the layer
    this.canvas = sharp(canvasBuffer).composite([
      {
        input: layerBuffer,
        blend: sharpBlend as 'over' | 'multiply' | 'screen' | 'overlay' | 'soft-light' | 'add',
      },
    ])
  }

  /**
   * Composite multiple layers in order
   */
  async compositeLayers(layers: SelectedLayer[]): Promise<void> {
    // Sort layers by order (using LAYER_ORDER definitions)
    const sortedLayers = [...layers].sort((a, b) => {
      const orderA = LAYER_ORDER.find(l => l.name === a.layer)?.order ?? 0
      const orderB = LAYER_ORDER.find(l => l.name === b.layer)?.order ?? 0
      return orderA - orderB
    })

    for (const layer of sortedLayers) {
      const layerPath = `${this.options.assetsPath}/${layer.asset.path}`

      try {
        const layerBuffer = await this.loadLayer(
          layerPath,
          layer.colorize,
          layer.opacity
        )

        await this.compositeLayer(layerBuffer, layer.blendMode)
      } catch (error) {
        console.warn(`Failed to load layer: ${layerPath}`, error)
        // Continue with other layers
      }
    }
  }

  /**
   * Export final image at export size
   */
  async export(outputPath: string): Promise<void> {
    if (!this.canvas) {
      throw new Error('Canvas not initialized')
    }

    // Scale up to export size using nearest neighbor for pixel art
    const finalImage = this.canvas.resize(
      this.options.exportSize,
      this.options.exportSize,
      {
        kernel: 'nearest', // Preserve pixel art crispness
      }
    )

    if (this.options.format === 'webp') {
      await finalImage
        .webp({ quality: this.options.quality })
        .toFile(outputPath)
    } else {
      await finalImage
        .png({ compressionLevel: 9 })
        .toFile(outputPath)
    }
  }

  /**
   * Export to buffer instead of file
   */
  async exportToBuffer(): Promise<Buffer> {
    if (!this.canvas) {
      throw new Error('Canvas not initialized')
    }

    const finalImage = this.canvas.resize(
      this.options.exportSize,
      this.options.exportSize,
      {
        kernel: 'nearest',
      }
    )

    if (this.options.format === 'webp') {
      return finalImage.webp({ quality: this.options.quality }).toBuffer()
    } else {
      return finalImage.png({ compressionLevel: 9 }).toBuffer()
    }
  }

  /**
   * Export thumbnail
   */
  async exportThumbnail(outputPath: string, size: number = 256): Promise<void> {
    if (!this.canvas) {
      throw new Error('Canvas not initialized')
    }

    await this.canvas
      .resize(size, size, { kernel: 'nearest' })
      .png({ compressionLevel: 9 })
      .toFile(outputPath)
  }

  /**
   * Reset compositor for next image
   */
  reset(): void {
    this.canvas = null
  }
}

// ============================================================================
// Quick Composition Functions
// ============================================================================

/**
 * Quick function to compose layers and export
 */
export async function composeAndExport(
  layers: SelectedLayer[],
  outputPath: string,
  options?: Partial<CompositorOptions>
): Promise<void> {
  const compositor = new LayerCompositor(options)

  await compositor.initCanvas()
  await compositor.compositeLayers(layers)
  await compositor.export(outputPath)

  compositor.reset()
}

/**
 * Compose layers and return buffer
 */
export async function composeToBuffer(
  layers: SelectedLayer[],
  options?: Partial<CompositorOptions>
): Promise<Buffer> {
  const compositor = new LayerCompositor(options)

  await compositor.initCanvas()
  await compositor.compositeLayers(layers)
  const buffer = await compositor.exportToBuffer()

  compositor.reset()
  return buffer
}

// ============================================================================
// Layer Path Resolution
// ============================================================================

/**
 * Resolve layer asset path based on lineage and asset name
 */
export function resolveLayerPath(
  layerDef: LayerDefinition,
  assetName: string,
  lineage?: string
): string {
  if (layerDef.lineageSpecific && lineage) {
    return `${layerDef.directory}/${lineage.toLowerCase()}/${assetName}.png`
  }
  return `${layerDef.directory}/${assetName}.png`
}

/**
 * Build full layer selection from visual traits
 */
export function buildLayerSelection(
  traits: {
    bodyType: string
    bodyPattern: string
    bodyColor: RGB
    eyeType: string
    eyeColor: RGB
    mouthType: string
    accessory: string | null
    headwear: string | null
    effect: string | null
  },
  lineage: string,
  backgroundRarity: RarityLevel
): SelectedLayer[] {
  const layers: SelectedLayer[] = []

  // Background (not lineage specific)
  const bgDef = LAYER_ORDER.find(l => l.name === 'background')!
  layers.push({
    layer: 'background',
    asset: {
      name: `bg_${backgroundRarity}`,
      filename: `bg_${backgroundRarity}.png`,
      path: resolveLayerPath(bgDef, `bg_${backgroundRarity}`),
      rarity: backgroundRarity,
      weight: 1,
    },
    blendMode: bgDef.blendMode,
    opacity: bgDef.opacity,
  })

  // Body (lineage specific, colorizable)
  const bodyDef = LAYER_ORDER.find(l => l.name === 'body')!
  layers.push({
    layer: 'body',
    asset: {
      name: traits.bodyType,
      filename: `${traits.bodyType}.png`,
      path: resolveLayerPath(bodyDef, traits.bodyType, lineage),
      rarity: 'common',
      weight: 1,
    },
    colorize: traits.bodyColor,
    blendMode: bodyDef.blendMode,
    opacity: bodyDef.opacity,
  })

  // Pattern (lineage specific, colorizable)
  if (traits.bodyPattern !== 'plain') {
    const patternDef = LAYER_ORDER.find(l => l.name === 'pattern')!
    layers.push({
      layer: 'pattern',
      asset: {
        name: traits.bodyPattern,
        filename: `${traits.bodyPattern}.png`,
        path: resolveLayerPath(patternDef, traits.bodyPattern, lineage),
        rarity: 'common',
        weight: 1,
      },
      blendMode: patternDef.blendMode,
      opacity: patternDef.opacity,
    })
  }

  // Face (lineage specific)
  const faceDef = LAYER_ORDER.find(l => l.name === 'face')!
  layers.push({
    layer: 'face',
    asset: {
      name: 'face_base',
      filename: 'face_base.png',
      path: resolveLayerPath(faceDef, 'face_base', lineage),
      rarity: 'common',
      weight: 1,
    },
    blendMode: faceDef.blendMode,
    opacity: faceDef.opacity,
  })

  // Eyes (lineage specific, colorizable)
  const eyesDef = LAYER_ORDER.find(l => l.name === 'eyes')!
  layers.push({
    layer: 'eyes',
    asset: {
      name: traits.eyeType,
      filename: `${traits.eyeType}.png`,
      path: resolveLayerPath(eyesDef, traits.eyeType, lineage),
      rarity: 'common',
      weight: 1,
    },
    colorize: traits.eyeColor,
    blendMode: eyesDef.blendMode,
    opacity: eyesDef.opacity,
  })

  // Mouth (lineage specific)
  const mouthDef = LAYER_ORDER.find(l => l.name === 'mouth')!
  layers.push({
    layer: 'mouth',
    asset: {
      name: traits.mouthType,
      filename: `${traits.mouthType}.png`,
      path: resolveLayerPath(mouthDef, traits.mouthType, lineage),
      rarity: 'common',
      weight: 1,
    },
    blendMode: mouthDef.blendMode,
    opacity: mouthDef.opacity,
  })

  // Accessory (optional)
  if (traits.accessory) {
    const accDef = LAYER_ORDER.find(l => l.name === 'accessory')!
    layers.push({
      layer: 'accessory',
      asset: {
        name: traits.accessory,
        filename: `${traits.accessory}.png`,
        path: resolveLayerPath(accDef, traits.accessory),
        rarity: 'common',
        weight: 1,
      },
      blendMode: accDef.blendMode,
      opacity: accDef.opacity,
    })
  }

  // Headwear (optional)
  if (traits.headwear) {
    const headDef = LAYER_ORDER.find(l => l.name === 'headwear')!
    layers.push({
      layer: 'headwear',
      asset: {
        name: traits.headwear,
        filename: `${traits.headwear}.png`,
        path: resolveLayerPath(headDef, traits.headwear),
        rarity: 'common',
        weight: 1,
      },
      blendMode: headDef.blendMode,
      opacity: headDef.opacity,
    })
  }

  // Effect (optional)
  if (traits.effect) {
    const effectDef = LAYER_ORDER.find(l => l.name === 'front_effect')!
    layers.push({
      layer: 'front_effect',
      asset: {
        name: traits.effect,
        filename: `${traits.effect}.png`,
        path: resolveLayerPath(effectDef, traits.effect, lineage),
        rarity: 'common',
        weight: 1,
      },
      blendMode: effectDef.blendMode,
      opacity: effectDef.opacity,
    })
  }

  return layers
}
