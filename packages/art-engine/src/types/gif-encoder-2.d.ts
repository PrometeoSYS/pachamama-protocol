declare module 'gif-encoder-2' {
  type Algorithm = 'neuquant' | 'octree'

  interface GIFEncoderOut {
    getData(): Buffer
  }

  class GIFEncoder {
    out: GIFEncoderOut

    constructor(
      width: number,
      height: number,
      algorithm?: Algorithm,
      useOptimizer?: boolean,
      totalFrames?: number
    )

    setDelay(delay: number): void
    setQuality(quality: number): void
    setRepeat(repeat: number): void
    setThreshold(threshold: number): void
    setFrameRate(fps: number): void
    setTransparent(color: number | string): void

    start(): void
    addFrame(ctx: CanvasRenderingContext2D | Buffer | Uint8Array): void
    finish(): void
  }

  export default GIFEncoder
  export = GIFEncoder
}
