/**
 * SVG to GIF Converter
 * Converts animated SVGs to GIF format for NFT marketplace compatibility
 *
 * Uses Puppeteer to render SVG frames and gif-encoder-2 to create GIF
 */

import puppeteer, { Browser, Page } from 'puppeteer'
import GIFEncoder from 'gif-encoder-2'
import * as fs from 'fs'
import * as path from 'path'
import sharp from 'sharp'

export interface GifOptions {
  /** Output size in pixels (square) */
  size: number
  /** Duration in milliseconds */
  duration: number
  /** Frames per second */
  fps: number
  /** GIF quality (1-20, lower = better quality) */
  quality: number
  /** Repeat count (-1 = no repeat, 0 = infinite) */
  repeat: number
}

const DEFAULT_OPTIONS: GifOptions = {
  size: 512,
  duration: 4000, // 4 seconds to capture full animation cycle
  fps: 15,
  quality: 10,
  repeat: 0, // Infinite loop
}

let browserInstance: Browser | null = null

/**
 * Get or create browser instance (singleton)
 */
async function getBrowser(): Promise<Browser> {
  if (!browserInstance) {
    browserInstance = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    })
  }
  return browserInstance
}

/**
 * Close browser instance
 */
export async function closeBrowser(): Promise<void> {
  if (browserInstance) {
    await browserInstance.close()
    browserInstance = null
  }
}

/**
 * Convert SVG string to GIF buffer
 */
export async function svgToGif(
  svgContent: string,
  options: Partial<GifOptions> = {}
): Promise<Buffer> {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  const frameCount = Math.floor((opts.duration / 1000) * opts.fps)
  const frameDelay = Math.floor(1000 / opts.fps)

  const browser = await getBrowser()
  const page = await browser.newPage()

  try {
    // Set viewport to desired size
    await page.setViewport({
      width: opts.size,
      height: opts.size,
      deviceScaleFactor: 1,
    })

    // Create HTML wrapper for SVG with proper styling
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          html, body {
            width: ${opts.size}px;
            height: ${opts.size}px;
            overflow: hidden;
            background: transparent;
          }
          body {
            display: flex;
            align-items: center;
            justify-content: center;
          }
          svg {
            width: 100%;
            height: 100%;
            image-rendering: pixelated;
            image-rendering: crisp-edges;
          }
        </style>
      </head>
      <body>
        ${svgContent}
      </body>
      </html>
    `

    await page.setContent(html, { waitUntil: 'networkidle0' })

    // Wait a bit for SVG to render properly
    await page.evaluate(() => new Promise((r) => setTimeout(r, 100)))

    // Capture frames
    const frames: Buffer[] = []

    for (let i = 0; i < frameCount; i++) {
      // Take screenshot as PNG
      const screenshot = (await page.screenshot({
        type: 'png',
        omitBackground: false,
      })) as Buffer

      frames.push(screenshot)

      // Wait for next frame
      if (i < frameCount - 1) {
        await page.evaluate(
          (delay) => new Promise((resolve) => setTimeout(resolve, delay)),
          frameDelay
        )
      }
    }

    // Create GIF using gif-encoder-2
    const encoder = new GIFEncoder(opts.size, opts.size, 'neuquant', true)
    encoder.setDelay(frameDelay)
    encoder.setQuality(opts.quality)
    encoder.setRepeat(opts.repeat)
    encoder.start()

    // Add each frame
    for (const frame of frames) {
      // Use sharp to get raw RGBA pixels
      const { data, info } = await sharp(frame)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })

      // GIF encoder expects data in correct format
      encoder.addFrame(data as unknown as CanvasRenderingContext2D)
    }

    encoder.finish()

    return encoder.out.getData()
  } finally {
    await page.close()
  }
}

/**
 * Convert SVG file to GIF file
 */
export async function svgFileToGif(
  inputPath: string,
  outputPath: string,
  options: Partial<GifOptions> = {}
): Promise<void> {
  const svgContent = fs.readFileSync(inputPath, 'utf-8')
  const gifBuffer = await svgToGif(svgContent, options)
  fs.writeFileSync(outputPath, gifBuffer)
}

/**
 * Batch convert multiple SVGs to GIFs
 */
export async function batchSvgToGif(
  items: Array<{ svg: string; outputPath: string }>,
  options: Partial<GifOptions> = {},
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  const total = items.length

  for (let i = 0; i < items.length; i++) {
    const { svg, outputPath } = items[i]

    // Ensure output directory exists
    const dir = path.dirname(outputPath)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }

    const gifBuffer = await svgToGif(svg, options)
    fs.writeFileSync(outputPath, gifBuffer)

    if (onProgress) {
      onProgress(i + 1, total)
    }
  }

  // Close browser after batch
  await closeBrowser()
}

/**
 * Get optimal GIF options based on rarity
 */
export function getGifOptionsForRarity(rarity: string): Partial<GifOptions> {
  switch (rarity) {
    case 'mitico':
      // Mítico has most complex animations - higher fps, longer duration
      return { fps: 20, duration: 6000, quality: 8 }
    case 'legendario':
      // Legendario has fire animations
      return { fps: 18, duration: 5000, quality: 8 }
    case 'epico':
      // Épico has chakana + rays
      return { fps: 15, duration: 4000, quality: 10 }
    case 'raro':
      // Raro has constellation + shooting stars
      return { fps: 12, duration: 4000, quality: 10 }
    default:
      // Común has subtle shimmer
      return { fps: 10, duration: 3000, quality: 12 }
  }
}

/**
 * Alternative: Use ffmpeg for higher quality GIF
 * Requires ffmpeg to be installed
 */
export async function svgToGifFfmpeg(
  svgContent: string,
  outputPath: string,
  options: Partial<GifOptions> = {}
): Promise<void> {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  const frameCount = Math.floor((opts.duration / 1000) * opts.fps)
  const frameDelay = Math.floor(1000 / opts.fps)

  const browser = await getBrowser()
  const page = await browser.newPage()

  // Create temp directory for frames
  const tempDir = path.join(process.cwd(), '.temp-gif-frames')
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true })
  }

  try {
    await page.setViewport({
      width: opts.size,
      height: opts.size,
      deviceScaleFactor: 1,
    })

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          * { margin: 0; padding: 0; }
          body {
            width: ${opts.size}px;
            height: ${opts.size}px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          svg {
            width: 100%;
            height: 100%;
            image-rendering: pixelated;
          }
        </style>
      </head>
      <body>
        ${svgContent}
      </body>
      </html>
    `

    await page.setContent(html, { waitUntil: 'networkidle0' })

    // Capture frames
    for (let i = 0; i < frameCount; i++) {
      const framePath = path.join(tempDir, `frame_${String(i).padStart(4, '0')}.png`)
      await page.screenshot({ path: framePath, type: 'png' })

      if (i < frameCount - 1) {
        await page.evaluate(
          (delay) => new Promise((resolve) => setTimeout(resolve, delay)),
          frameDelay
        )
      }
    }

    await page.close()

    // Use ffmpeg to create GIF
    const { execSync } = await import('child_process')
    const palettePath = path.join(tempDir, 'palette.png')

    // Generate optimized palette
    execSync(
      `ffmpeg -y -framerate ${opts.fps} -i "${tempDir}/frame_%04d.png" -vf "palettegen=max_colors=256:stats_mode=diff" "${palettePath}"`,
      { stdio: 'pipe' }
    )

    // Create GIF with palette
    execSync(
      `ffmpeg -y -framerate ${opts.fps} -i "${tempDir}/frame_%04d.png" -i "${palettePath}" -lavfi "paletteuse=dither=bayer:bayer_scale=3" -loop 0 "${outputPath}"`,
      { stdio: 'pipe' }
    )

    // Cleanup temp files
    const files = fs.readdirSync(tempDir)
    for (const file of files) {
      fs.unlinkSync(path.join(tempDir, file))
    }
    fs.rmdirSync(tempDir)
  } catch (error) {
    // Cleanup on error
    if (fs.existsSync(tempDir)) {
      const files = fs.readdirSync(tempDir)
      for (const file of files) {
        fs.unlinkSync(path.join(tempDir, file))
      }
      fs.rmdirSync(tempDir)
    }
    throw error
  }
}
