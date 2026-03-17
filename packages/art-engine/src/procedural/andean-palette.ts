// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║                    ANDEAN COLOR PALETTE                                   ║
// ║                                                                           ║
// ║  Colors based on traditional Andean natural dyes:                         ║
// ║  - Cochinilla (cochineal) → Reds, magentas, purples                       ║
// ║  - Añil/Indigo → Blues                                                    ║
// ║  - Chilca → Yellows, greens                                               ║
// ║  - Q'olle → Oranges                                                       ║
// ║  - Molle → Greens                                                         ║
// ║  - Nogal (walnut) → Browns, blacks                                        ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

export type LineageId = 'ALTUS' | 'UMBRA' | 'IGNIS' | 'LOTUS' | 'AMARU'

// ============================================================================
// MASTER PALETTE - 24 colors from natural Andean dyes
// ============================================================================

export const ANDEAN_COLORS = {
  // COCHINILLA (Cochineal) - Reds & Purples
  cochinilla_deep: '#8B0A1A',      // Deep crimson
  cochinilla_bright: '#DC143C',    // Bright red
  cochinilla_rose: '#E75480',      // Rose
  cochinilla_purple: '#722F37',    // Wine purple

  // AÑIL (Indigo) - Blues
  anil_deep: '#1A1A4E',            // Deep indigo
  anil_medium: '#2E4A7D',          // Medium blue
  anil_sky: '#4A7BA7',             // Sky blue
  anil_light: '#87CEEB',           // Light blue

  // CHILCA - Yellows & Lime
  chilca_gold: '#DAA520',          // Goldenrod
  chilca_bright: '#FFD700',        // Bright gold
  chilca_lime: '#9ACD32',          // Yellow-green
  chilca_pale: '#F0E68C',          // Khaki/pale yellow

  // Q'OLLE - Oranges
  qolle_fire: '#FF4500',           // Orange-red
  qolle_bright: '#FF8C00',         // Dark orange
  qolle_warm: '#FFA500',           // Orange
  qolle_sunset: '#FF6347',         // Tomato

  // MOLLE - Greens
  molle_forest: '#228B22',         // Forest green
  molle_sage: '#8FBC8F',           // Dark sea green
  molle_bright: '#32CD32',         // Lime green
  molle_olive: '#6B8E23',          // Olive drab

  // NOGAL (Walnut) - Browns & Earth
  nogal_dark: '#1A0F0A',           // Near black
  nogal_brown: '#5C4033',          // Brown
  nogal_earth: '#8B4513',          // Saddle brown
  nogal_clay: '#CD853F',           // Peru/clay

  // NEUTRALS - From natural fibers
  alpaca_white: '#FAF0E6',         // Linen/off-white
  alpaca_cream: '#F5DEB3',         // Wheat
  alpaca_grey: '#A9A9A9',          // Dark grey
  alpaca_black: '#0A0A0A',         // Near black
} as const

// ============================================================================
// LINEAGE-SPECIFIC PALETTES - 8 colors each
// ============================================================================

export interface LineagePalette {
  primary: string       // Main color
  secondary: string     // Accent color
  tertiary: string      // Third accent
  highlight: string     // Bright highlight
  shadow: string        // Dark shadow
  skin_base: string     // Skin tone base
  skin_shadow: string   // Skin shadow
  background: string    // Background color
}

export const LINEAGE_PALETTES: Record<LineageId, LineagePalette> = {
  // ALTUS - Condor/Sun lineage
  // Gold, warm browns, sky blue, solar energy
  ALTUS: {
    primary: ANDEAN_COLORS.chilca_gold,
    secondary: ANDEAN_COLORS.cochinilla_deep,
    tertiary: ANDEAN_COLORS.anil_sky,
    highlight: ANDEAN_COLORS.chilca_bright,
    shadow: ANDEAN_COLORS.nogal_brown,
    skin_base: ANDEAN_COLORS.nogal_clay,
    skin_shadow: ANDEAN_COLORS.nogal_brown,
    background: '#87CEEB',
  },

  // UMBRA - Moon/Feline lineage
  // Silvers, purples, deep blues, mystery
  UMBRA: {
    primary: ANDEAN_COLORS.anil_deep,
    secondary: ANDEAN_COLORS.cochinilla_purple,
    tertiary: ANDEAN_COLORS.alpaca_grey,
    highlight: ANDEAN_COLORS.alpaca_white,
    shadow: ANDEAN_COLORS.nogal_dark,
    skin_base: '#C4A77D',
    skin_shadow: '#8B7355',
    background: '#1A1A2E',
  },

  // IGNIS - Fire/Volcano lineage
  // Oranges, reds, flames, energy
  IGNIS: {
    primary: ANDEAN_COLORS.qolle_fire,
    secondary: ANDEAN_COLORS.cochinilla_bright,
    tertiary: ANDEAN_COLORS.qolle_warm,
    highlight: ANDEAN_COLORS.chilca_bright,
    shadow: ANDEAN_COLORS.cochinilla_deep,
    skin_base: ANDEAN_COLORS.nogal_clay,
    skin_shadow: ANDEAN_COLORS.nogal_earth,
    background: '#2D1B1B',
  },

  // LOTUS - Pachamama/Earth lineage
  // Greens, pinks, earth tones, fertility
  LOTUS: {
    primary: ANDEAN_COLORS.molle_forest,
    secondary: ANDEAN_COLORS.cochinilla_rose,
    tertiary: ANDEAN_COLORS.chilca_lime,
    highlight: ANDEAN_COLORS.alpaca_cream,
    shadow: ANDEAN_COLORS.molle_olive,
    skin_base: '#D2A679',
    skin_shadow: '#A67B5B',
    background: '#1A2E1A',
  },

  // AMARU - Serpent/Water lineage
  // Turquoise, blues, greens, cosmic serpent
  AMARU: {
    primary: '#40E0D0',  // Turquoise
    secondary: ANDEAN_COLORS.anil_medium,
    tertiary: ANDEAN_COLORS.molle_sage,
    highlight: ANDEAN_COLORS.anil_light,
    shadow: ANDEAN_COLORS.anil_deep,
    skin_base: '#B8926A',
    skin_shadow: '#8B7355',
    background: '#0A1A2A',
  },
}

// ============================================================================
// TOCAPU PATTERN COLORS - For geometric patterns
// ============================================================================

export const TOCAPU_COLORS: Record<LineageId, string[]> = {
  ALTUS: [
    ANDEAN_COLORS.chilca_gold,
    ANDEAN_COLORS.cochinilla_deep,
    ANDEAN_COLORS.alpaca_white,
    ANDEAN_COLORS.nogal_dark,
  ],
  UMBRA: [
    ANDEAN_COLORS.anil_deep,
    ANDEAN_COLORS.cochinilla_purple,
    ANDEAN_COLORS.alpaca_grey,
    ANDEAN_COLORS.nogal_dark,
  ],
  IGNIS: [
    ANDEAN_COLORS.qolle_fire,
    ANDEAN_COLORS.cochinilla_bright,
    ANDEAN_COLORS.chilca_bright,
    ANDEAN_COLORS.nogal_dark,
  ],
  LOTUS: [
    ANDEAN_COLORS.molle_forest,
    ANDEAN_COLORS.cochinilla_rose,
    ANDEAN_COLORS.alpaca_cream,
    ANDEAN_COLORS.molle_olive,
  ],
  AMARU: [
    '#40E0D0',
    ANDEAN_COLORS.anil_medium,
    ANDEAN_COLORS.molle_sage,
    ANDEAN_COLORS.anil_deep,
  ],
}

// ============================================================================
// SKIN TONE VARIATIONS - Representing Andean peoples
// ============================================================================

export const SKIN_TONES = [
  { base: '#E8C4A2', shadow: '#C9A882', name: 'light' },
  { base: '#D2A679', shadow: '#A67B5B', name: 'medium_light' },
  { base: '#C4946A', shadow: '#8B6914', name: 'medium' },
  { base: '#B8926A', shadow: '#8B7355', name: 'medium_tan' },
  { base: '#A67B5B', shadow: '#6B4423', name: 'tan' },
  { base: '#8B6914', shadow: '#5C4033', name: 'brown' },
] as const

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Parse hex color to RGB
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) throw new Error(`Invalid hex color: ${hex}`)
  return {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  }
}

/**
 * Convert RGB to hex
 */
export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => {
    const hex = Math.max(0, Math.min(255, Math.round(x))).toString(16)
    return hex.length === 1 ? '0' + hex : hex
  }).join('')
}

/**
 * Blend two colors
 */
export function blendColors(color1: string, color2: string, ratio: number = 0.5): string {
  const c1 = hexToRgb(color1)
  const c2 = hexToRgb(color2)
  return rgbToHex(
    c1.r + (c2.r - c1.r) * ratio,
    c1.g + (c2.g - c1.g) * ratio,
    c1.b + (c2.b - c1.b) * ratio
  )
}

/**
 * Darken a color
 */
export function darken(color: string, amount: number = 0.2): string {
  const { r, g, b } = hexToRgb(color)
  return rgbToHex(
    r * (1 - amount),
    g * (1 - amount),
    b * (1 - amount)
  )
}

/**
 * Lighten a color
 */
export function lighten(color: string, amount: number = 0.2): string {
  const { r, g, b } = hexToRgb(color)
  return rgbToHex(
    r + (255 - r) * amount,
    g + (255 - g) * amount,
    b + (255 - b) * amount
  )
}

/**
 * Get random skin tone for a lineage
 */
export function getSkinTone(id: number, lineage: LineageId): typeof SKIN_TONES[number] {
  // Use ID to deterministically select skin tone
  const index = id % SKIN_TONES.length
  return SKIN_TONES[index]
}
