// Color Palettes - Professional Hue-Shifted Ramps
// Based on research: Lospec, SLYNYRD, Pixel Parmesan color theory

import type { LineagePalette, ColorRamp, RGB } from '../types'

// ============================================================================
// Lineage Palettes (8-10 colors each with hue shifting)
// ============================================================================

export const LINEAGE_PALETTES: Record<string, LineagePalette> = {
  ALTUS: {
    name: 'Sky Kingdom',
    primary: { r: 255, g: 215, b: 0 },     // Gold #FFD700
    secondary: { r: 255, g: 255, b: 255 }, // White #FFFFFF
    accent: { r: 135, g: 206, b: 235 },    // Sky Blue #87CEEB
    shadow: { r: 184, g: 134, b: 11 },     // Dark Goldenrod #B8860B
    highlight: { r: 255, g: 250, b: 205 }, // Lemon Chiffon #FFFACD

    palette: [
      '#4A3C1F', // Deep shadow (brown-olive)
      '#8B7355', // Mid shadow (warm brown)
      '#B8860B', // Shadow (dark goldenrod)
      '#DAA520', // Mid-dark (goldenrod)
      '#FFD700', // Primary (gold)
      '#FFE55C', // Mid-light (light gold)
      '#FFFACD', // Highlight (lemon chiffon)
      '#FFFFFF', // Pure highlight (white)
      '#87CEEB', // Accent (sky blue)
      '#000000', // Outline (black)
    ],
  },

  UMBRA: {
    name: 'Shadow Realm',
    primary: { r: 0, g: 0, b: 0 },         // Black #000000
    secondary: { r: 34, g: 139, b: 34 },   // Jade Green #228B22
    accent: { r: 128, g: 0, b: 128 },      // Purple #800080
    shadow: { r: 25, g: 25, b: 112 },      // Midnight Blue #191970
    highlight: { r: 144, g: 238, b: 144 }, // Light Green #90EE90

    palette: [
      '#0D0D0D', // Near black
      '#191970', // Midnight blue (shadow)
      '#2F2F4F', // Dark slate
      '#228B22', // Jade green (secondary)
      '#355E3B', // Hunter green
      '#4B0082', // Indigo
      '#800080', // Purple (accent)
      '#90EE90', // Light green (highlight)
      '#9400D3', // Dark violet
      '#000000', // Outline (black)
    ],
  },

  IGNIS: {
    name: 'Fire Domain',
    primary: { r: 255, g: 0, b: 0 },       // Red #FF0000
    secondary: { r: 255, g: 165, b: 0 },   // Orange #FFA500
    accent: { r: 255, g: 215, b: 0 },      // Gold #FFD700
    shadow: { r: 139, g: 0, b: 0 },        // Dark Red #8B0000
    highlight: { r: 255, g: 255, b: 0 },   // Yellow #FFFF00

    palette: [
      '#1A0A0A', // Deep shadow (near black-red)
      '#4A1010', // Dark maroon
      '#8B0000', // Dark red (shadow)
      '#B22222', // Fire brick
      '#FF0000', // Red (primary)
      '#FF4500', // Orange red
      '#FFA500', // Orange (secondary)
      '#FFD700', // Gold (accent)
      '#FFFF00', // Yellow (highlight)
      '#000000', // Outline (black)
    ],
  },

  LOTUS: {
    name: 'Ethereal Garden',
    primary: { r: 255, g: 255, b: 255 },   // White #FFFFFF
    secondary: { r: 255, g: 192, b: 203 }, // Pink #FFC0CB
    accent: { r: 139, g: 0, b: 255 },      // Violet #8B00FF
    shadow: { r: 230, g: 230, b: 250 },    // Lavender #E6E6FA
    highlight: { r: 255, g: 250, b: 250 }, // Snow #FFFAFA

    palette: [
      '#2E1A47', // Deep violet shadow
      '#4B0082', // Indigo
      '#663399', // Rebecca purple
      '#8B00FF', // Violet (accent)
      '#BA55D3', // Medium orchid
      '#DDA0DD', // Plum
      '#FFC0CB', // Pink (secondary)
      '#E6E6FA', // Lavender (shadow-light)
      '#FFFAFA', // Snow
      '#FFFFFF', // White (primary)
    ],
  },

  AMARU: {
    name: 'Ocean Depths',
    primary: { r: 64, g: 224, b: 208 },    // Turquoise #40E0D0
    secondary: { r: 192, g: 192, b: 192 }, // Silver #C0C0C0
    accent: { r: 80, g: 200, b: 120 },     // Emerald #50C878
    shadow: { r: 0, g: 128, b: 128 },      // Teal #008080
    highlight: { r: 127, g: 255, b: 212 }, // Aquamarine #7FFFD4

    palette: [
      '#0D3D3D', // Deep ocean
      '#005555', // Dark cyan
      '#008080', // Teal (shadow)
      '#20B2AA', // Light sea green
      '#40E0D0', // Turquoise (primary)
      '#50C878', // Emerald (accent)
      '#7FFFD4', // Aquamarine (highlight)
      '#AFEEEE', // Pale turquoise
      '#C0C0C0', // Silver (secondary)
      '#000000', // Outline (black)
    ],
  },
}

// ============================================================================
// Color Ramps with Hue Shifting
// ============================================================================

export const COLOR_RAMPS: Record<string, ColorRamp> = {
  // Fire ramp: red → orange → yellow (warm shift)
  fire: {
    name: 'Fire',
    colors: ['#4A1010', '#8B0000', '#B22222', '#FF0000', '#FF4500', '#FFA500', '#FFD700', '#FFFF00'],
    hueShift: 8, // Degrees per step toward yellow
  },

  // Shadow ramp: violet → blue → cyan (cool shift)
  shadow: {
    name: 'Shadow',
    colors: ['#1A0A2E', '#2E1A47', '#3D2B5F', '#4B3D8E', '#6A5ACD', '#8B7BDB', '#A9A0DC'],
    hueShift: -5, // Degrees toward blue/violet
  },

  // Gold ramp: brown → gold → cream (classic metal)
  gold: {
    name: 'Gold',
    colors: ['#4A3C1F', '#6B5B2D', '#8B7355', '#B8860B', '#DAA520', '#FFD700', '#FFE55C', '#FFFACD'],
    hueShift: 5,
  },

  // Jade ramp: dark forest → jade → mint
  jade: {
    name: 'Jade',
    colors: ['#0D260D', '#1A4D1A', '#228B22', '#2E8B57', '#3CB371', '#66CDAA', '#90EE90'],
    hueShift: 3,
  },

  // Ocean ramp: deep blue → teal → aqua
  ocean: {
    name: 'Ocean',
    colors: ['#0D1A2E', '#0D3D3D', '#008080', '#20B2AA', '#40E0D0', '#7FFFD4', '#AFEEEE'],
    hueShift: 10, // Shift toward cyan/green
  },

  // Ethereal ramp: violet → pink → white
  ethereal: {
    name: 'Ethereal',
    colors: ['#2E1A47', '#4B0082', '#8B00FF', '#BA55D3', '#DDA0DD', '#FFC0CB', '#FFFAFA'],
    hueShift: 15, // Shift toward pink/red
  },

  // Skin tones (universal)
  skin: {
    name: 'Skin',
    colors: ['#3D2314', '#6B4423', '#8D5524', '#C68642', '#E0AC69', '#F1C27D', '#FFDBAC'],
    hueShift: 3,
  },
}

// ============================================================================
// Background Palettes by Rarity
// ============================================================================

export const BACKGROUND_COLORS = {
  common: [
    '#1A1A2E', // Dark blue-gray
    '#16213E', // Navy
    '#1F1F38', // Dark purple-gray
    '#2D2D44', // Muted purple
    '#1A2634', // Dark teal-gray
  ],

  rare: [
    '#2E4A62', // Steel blue
    '#3D5A5A', // Dark cyan
    '#4A3B5C', // Muted violet
    '#5C4033', // Brown
    '#3D4A3D', // Forest
  ],

  legendary: [
    '#5B2C6F', // Royal purple
    '#1E8449', // Emerald
    '#B7950B', // Gold
    '#922B21', // Crimson
    '#1A5276', // Deep blue
  ],

  mythic: [
    '#0D0221', // Cosmic black
    '#190A3D', // Deep space purple
    '#0A1931', // Midnight
  ],
}

// ============================================================================
// Utility Functions
// ============================================================================

export function hexToRgb(hex: string): RGB {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) {
    return { r: 0, g: 0, b: 0 }
  }
  return {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  }
}

export function rgbToHex(rgb: RGB): string {
  return '#' + [rgb.r, rgb.g, rgb.b]
    .map(x => x.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
}

export function rgbToHsb(rgb: RGB): { h: number; s: number; b: number } {
  const r = rgb.r / 255
  const g = rgb.g / 255
  const b = rgb.b / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min

  let h = 0
  if (delta !== 0) {
    if (max === r) {
      h = 60 * (((g - b) / delta) % 6)
    } else if (max === g) {
      h = 60 * ((b - r) / delta + 2)
    } else {
      h = 60 * ((r - g) / delta + 4)
    }
  }
  if (h < 0) h += 360

  const s = max === 0 ? 0 : (delta / max) * 100
  const brightness = max * 100

  return { h, s, b: brightness }
}

export function hsbToRgb(hsb: { h: number; s: number; b: number }): RGB {
  const h = hsb.h
  const s = hsb.s / 100
  const v = hsb.b / 100

  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c

  let r = 0, g = 0, b = 0

  if (h >= 0 && h < 60) { r = c; g = x; b = 0 }
  else if (h >= 60 && h < 120) { r = x; g = c; b = 0 }
  else if (h >= 120 && h < 180) { r = 0; g = c; b = x }
  else if (h >= 180 && h < 240) { r = 0; g = x; b = c }
  else if (h >= 240 && h < 300) { r = x; g = 0; b = c }
  else { r = c; g = 0; b = x }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  }
}

/**
 * Apply hue shifting for professional shading
 * Highlights shift toward warm (yellow)
 * Shadows shift toward cool (blue/purple)
 */
export function shiftHue(rgb: RGB, amount: number): RGB {
  const hsb = rgbToHsb(rgb)
  hsb.h = (hsb.h + amount + 360) % 360
  return hsbToRgb(hsb)
}

/**
 * Create a shadow color with hue shift toward cool
 */
export function createShadow(rgb: RGB, darkenAmount = 30, hueShift = -15): RGB {
  const hsb = rgbToHsb(rgb)
  hsb.h = (hsb.h + hueShift + 360) % 360
  hsb.b = Math.max(0, hsb.b - darkenAmount)
  hsb.s = Math.min(100, hsb.s + 10)
  return hsbToRgb(hsb)
}

/**
 * Create a highlight color with hue shift toward warm
 */
export function createHighlight(rgb: RGB, lightenAmount = 25, hueShift = 15): RGB {
  const hsb = rgbToHsb(rgb)
  hsb.h = (hsb.h + hueShift + 360) % 360
  hsb.b = Math.min(100, hsb.b + lightenAmount)
  hsb.s = Math.max(0, hsb.s - 15)
  return hsbToRgb(hsb)
}

/**
 * Generate a full color ramp from a base color
 */
export function generateRamp(baseColor: RGB, steps = 5, hueShiftPerStep = 5): RGB[] {
  const ramp: RGB[] = []
  const midIndex = Math.floor(steps / 2)

  for (let i = 0; i < steps; i++) {
    const stepFromMid = i - midIndex
    const totalHueShift = stepFromMid * hueShiftPerStep

    if (stepFromMid < 0) {
      // Shadow side
      ramp.push(createShadow(baseColor, Math.abs(stepFromMid) * 15, totalHueShift))
    } else if (stepFromMid > 0) {
      // Highlight side
      ramp.push(createHighlight(baseColor, stepFromMid * 12, totalHueShift))
    } else {
      // Base color
      ramp.push(baseColor)
    }
  }

  return ramp
}

/**
 * Get palette for a lineage
 */
export function getLineagePalette(lineage: string): LineagePalette {
  return LINEAGE_PALETTES[lineage] || LINEAGE_PALETTES.ALTUS
}

/**
 * Get background color for rarity
 */
export function getBackgroundForRarity(rarity: string): string {
  const colors = BACKGROUND_COLORS[rarity as keyof typeof BACKGROUND_COLORS] || BACKGROUND_COLORS.common
  return colors[Math.floor(Math.random() * colors.length)]
}
