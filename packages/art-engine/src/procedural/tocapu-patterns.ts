// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║                    TOCAPU PATTERNS                                        ║
// ║                                                                           ║
// ║  Tocapus are geometric patterns from Inca textiles.                       ║
// ║  Each pattern is a 4x4 or 6x6 grid that tiles to create fabric-like       ║
// ║  backgrounds. Each lineage has distinctive patterns.                       ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

import { LineageId, TOCAPU_COLORS } from './andean-palette'

// Pattern definition: 2D array where each number is a color index (0-3)
export type TocapuPattern = number[][]

// ============================================================================
// ALTUS TOCAPUS - Solar/Condor motifs
// ============================================================================

const ALTUS_PATTERNS: TocapuPattern[] = [
  // Inti (Sun) - Radiating pattern
  [
    [0, 1, 1, 0],
    [1, 0, 0, 1],
    [1, 0, 0, 1],
    [0, 1, 1, 0],
  ],
  // Condor wings - Diagonal
  [
    [0, 0, 1, 2],
    [0, 1, 2, 1],
    [1, 2, 1, 0],
    [2, 1, 0, 0],
  ],
  // Mountain peaks
  [
    [3, 3, 0, 3],
    [3, 0, 0, 0],
    [0, 0, 0, 3],
    [3, 0, 3, 3],
  ],
  // Chakana (Andean cross) simplified
  [
    [3, 0, 0, 3],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [3, 0, 0, 3],
  ],
]

// ============================================================================
// UMBRA TOCAPUS - Lunar/Feline motifs
// ============================================================================

const UMBRA_PATTERNS: TocapuPattern[] = [
  // Quilla (Moon) phases
  [
    [3, 0, 0, 3],
    [0, 1, 1, 0],
    [0, 1, 1, 0],
    [3, 0, 0, 3],
  ],
  // Puma spots
  [
    [0, 3, 3, 0],
    [3, 1, 1, 3],
    [3, 1, 1, 3],
    [0, 3, 3, 0],
  ],
  // Night stars
  [
    [3, 2, 3, 2],
    [2, 3, 2, 3],
    [3, 2, 3, 2],
    [2, 3, 2, 3],
  ],
  // Shadow waves
  [
    [0, 0, 1, 1],
    [0, 1, 1, 0],
    [1, 1, 0, 0],
    [1, 0, 0, 1],
  ],
]

// ============================================================================
// IGNIS TOCAPUS - Fire/Volcano motifs
// ============================================================================

const IGNIS_PATTERNS: TocapuPattern[] = [
  // Flames rising
  [
    [3, 0, 0, 3],
    [0, 1, 1, 0],
    [1, 2, 2, 1],
    [2, 2, 2, 2],
  ],
  // Volcanic burst
  [
    [0, 1, 1, 0],
    [1, 0, 0, 1],
    [0, 1, 1, 0],
    [1, 0, 0, 1],
  ],
  // Lava flow
  [
    [0, 0, 1, 2],
    [0, 1, 2, 1],
    [1, 2, 1, 0],
    [2, 1, 0, 0],
  ],
  // Fire diamond
  [
    [3, 0, 0, 3],
    [0, 1, 1, 0],
    [0, 1, 1, 0],
    [3, 0, 0, 3],
  ],
]

// ============================================================================
// LOTUS TOCAPUS - Earth/Flower motifs
// ============================================================================

const LOTUS_PATTERNS: TocapuPattern[] = [
  // Flower bloom
  [
    [2, 0, 0, 2],
    [0, 1, 1, 0],
    [0, 1, 1, 0],
    [2, 0, 0, 2],
  ],
  // Seed pattern
  [
    [0, 2, 2, 0],
    [2, 0, 0, 2],
    [2, 0, 0, 2],
    [0, 2, 2, 0],
  ],
  // Leaf veins
  [
    [0, 0, 0, 1],
    [0, 0, 1, 0],
    [0, 1, 0, 0],
    [1, 0, 0, 0],
  ],
  // Earth layers
  [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [2, 2, 2, 2],
    [3, 3, 3, 3],
  ],
]

// ============================================================================
// AMARU TOCAPUS - Serpent/Water motifs
// ============================================================================

const AMARU_PATTERNS: TocapuPattern[] = [
  // Serpent scales
  [
    [0, 1, 0, 1],
    [1, 0, 1, 0],
    [0, 1, 0, 1],
    [1, 0, 1, 0],
  ],
  // Water waves
  [
    [0, 0, 1, 1],
    [0, 1, 1, 0],
    [1, 1, 0, 0],
    [1, 0, 0, 1],
  ],
  // Cosmic spiral
  [
    [3, 0, 0, 0],
    [0, 0, 1, 0],
    [0, 1, 0, 0],
    [0, 0, 0, 3],
  ],
  // River flow
  [
    [2, 0, 0, 2],
    [0, 1, 1, 0],
    [0, 1, 1, 0],
    [2, 0, 0, 2],
  ],
]

// ============================================================================
// PATTERN REGISTRY
// ============================================================================

export const TOCAPU_PATTERNS: Record<LineageId, TocapuPattern[]> = {
  ALTUS: ALTUS_PATTERNS,
  UMBRA: UMBRA_PATTERNS,
  IGNIS: IGNIS_PATTERNS,
  LOTUS: LOTUS_PATTERNS,
  AMARU: AMARU_PATTERNS,
}

// ============================================================================
// PATTERN RENDERING
// ============================================================================

/**
 * Generate a pixel buffer for a tocapu pattern at specified size
 * Returns RGBA buffer
 */
export function renderTocapuPattern(
  lineage: LineageId,
  patternIndex: number,
  width: number,
  height: number
): { buffer: Buffer; colors: string[] } {
  const patterns = TOCAPU_PATTERNS[lineage]
  const pattern = patterns[patternIndex % patterns.length]
  const colors = TOCAPU_COLORS[lineage]

  const patternHeight = pattern.length
  const patternWidth = pattern[0].length

  // Create RGBA buffer
  const buffer = Buffer.alloc(width * height * 4)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Tile the pattern
      const patternY = y % patternHeight
      const patternX = x % patternWidth
      const colorIndex = pattern[patternY][patternX]
      const color = colors[colorIndex]

      // Parse hex color
      const r = parseInt(color.slice(1, 3), 16)
      const g = parseInt(color.slice(3, 5), 16)
      const b = parseInt(color.slice(5, 7), 16)

      const idx = (y * width + x) * 4
      buffer[idx] = r
      buffer[idx + 1] = g
      buffer[idx + 2] = b
      buffer[idx + 3] = 255 // Full opacity
    }
  }

  return { buffer, colors }
}

/**
 * Select a pattern based on guardian ID
 */
export function selectPattern(id: number, lineage: LineageId): number {
  const patterns = TOCAPU_PATTERNS[lineage]
  return id % patterns.length
}

/**
 * Get pattern description for metadata
 */
export function getPatternName(lineage: LineageId, patternIndex: number): string {
  const names: Record<LineageId, string[]> = {
    ALTUS: ['Inti (Sun)', 'Condor Wings', 'Mountain Peaks', 'Chakana Cross'],
    UMBRA: ['Quilla (Moon)', 'Puma Spots', 'Night Stars', 'Shadow Waves'],
    IGNIS: ['Rising Flames', 'Volcanic Burst', 'Lava Flow', 'Fire Diamond'],
    LOTUS: ['Flower Bloom', 'Seed Pattern', 'Leaf Veins', 'Earth Layers'],
    AMARU: ['Serpent Scales', 'Water Waves', 'Cosmic Spiral', 'River Flow'],
  }

  const lineageNames = names[lineage]
  return lineageNames[patternIndex % lineageNames.length]
}
