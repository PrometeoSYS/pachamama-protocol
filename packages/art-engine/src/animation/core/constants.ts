// ============================================================================
// ANIMATION SYSTEM - CONSTANTS
// ============================================================================
// Centralized configuration for all animation parameters
// ============================================================================

import type {
  LineageAnimationConfig,
  EvolutionAnimationTier,
  RarityAnimationConfig,
  AnimationConfig
} from './types'
import type { LineageId, EvolutionLevel, Rarity } from '../../procedural/guardian-renderer'

// -----------------------------------------------------------------------------
// Default Animation Config
// -----------------------------------------------------------------------------

export const DEFAULT_ANIMATION_CONFIG: AnimationConfig = {
  enabled: true,
  maxSize: 14000, // Leave buffer for base SVG (16KB limit)
  speedMultiplier: 1.0,
}

// -----------------------------------------------------------------------------
// Lineage Animation Configurations
// Each lineage has unique animation characteristics
// -----------------------------------------------------------------------------

export const LINEAGE_ANIMATIONS: Record<LineageId, LineageAnimationConfig> = {
  ALTUS: {
    breathing: {
      enabled: true,
      amplitude: 1,
      duration: 4,
      style: 'chest',
    },
    blink: {
      enabled: true,
      duration: 0.15,
      interval: 4,
      style: 'quick',
    },
    eyeGlow: {
      enabled: true,
      intensity: 0.6,
      pulseSpeed: 2,
      color: '#FFD700', // Golden
    },
    aura: {
      enabled: true,
      intensity: 0.4,
      pulseSpeed: 3,
      style: 'radial',
    },
    accessory: {
      enabled: true,
      shimmerSpeed: 2.5,
    },
  },

  UMBRA: {
    breathing: {
      enabled: true,
      amplitude: 0.5,
      duration: 5,
      style: 'subtle',
    },
    blink: {
      enabled: true,
      duration: 0.2,
      interval: 6,
      style: 'slow',
    },
    eyeGlow: {
      enabled: true,
      intensity: 0.8,
      pulseSpeed: 1.5,
      color: '#4CAF50', // Green (night vision)
    },
    aura: {
      enabled: true,
      intensity: 0.3,
      pulseSpeed: 4,
      style: 'outline',
    },
    accessory: {
      enabled: true,
      shimmerSpeed: 4,
    },
  },

  IGNIS: {
    breathing: {
      enabled: true,
      amplitude: 1.5,
      duration: 3,
      style: 'full-body',
    },
    blink: {
      enabled: true,
      duration: 0.1,
      interval: 3,
      style: 'quick',
    },
    eyeGlow: {
      enabled: true,
      intensity: 0.9,
      pulseSpeed: 1,
      color: '#FF5722', // Fire orange
    },
    aura: {
      enabled: true,
      intensity: 0.6,
      pulseSpeed: 1.5,
      style: 'particles',
    },
    accessory: {
      enabled: true,
      shimmerSpeed: 1.5,
    },
  },

  LOTUS: {
    breathing: {
      enabled: true,
      amplitude: 1,
      duration: 6,
      style: 'full-body',
    },
    blink: {
      enabled: true,
      duration: 0.3,
      interval: 5,
      style: 'slow',
    },
    eyeGlow: {
      enabled: true,
      intensity: 0.5,
      pulseSpeed: 3,
      color: '#CE93D8', // Soft purple
    },
    aura: {
      enabled: true,
      intensity: 0.5,
      pulseSpeed: 4,
      style: 'radial',
    },
    accessory: {
      enabled: true,
      shimmerSpeed: 3,
    },
  },

  AMARU: {
    breathing: {
      enabled: true,
      amplitude: 0.8,
      duration: 4.5,
      style: 'subtle',
    },
    blink: {
      enabled: true,
      duration: 0.25,
      interval: 8,
      style: 'double',
    },
    eyeGlow: {
      enabled: true,
      intensity: 0.7,
      pulseSpeed: 2.5,
      color: '#00BCD4', // Cyan
    },
    aura: {
      enabled: true,
      intensity: 0.4,
      pulseSpeed: 3.5,
      style: 'outline',
    },
    accessory: {
      enabled: true,
      shimmerSpeed: 3,
    },
  },
}

// -----------------------------------------------------------------------------
// Evolution Animation Tiers
// Higher evolution = more animations unlocked
// -----------------------------------------------------------------------------

export const EVOLUTION_ANIMATION_TIERS: Record<EvolutionLevel, EvolutionAnimationTier> = {
  1: { // Semilla
    level: 1,
    unlocks: {
      breathing: false,
      blink: true,
      eyeGlow: false,
      aura: false,
      accessoryShimmer: false,
      particles: false,
    },
    intensityMultiplier: 0.5,
    particleBonus: 0,
  },
  2: { // Brote
    level: 2,
    unlocks: {
      breathing: true,
      blink: true,
      eyeGlow: false,
      aura: false,
      accessoryShimmer: false,
      particles: false,
    },
    intensityMultiplier: 0.7,
    particleBonus: 0,
  },
  3: { // Flor
    level: 3,
    unlocks: {
      breathing: true,
      blink: true,
      eyeGlow: true,
      aura: false,
      accessoryShimmer: true,
      particles: false,
    },
    intensityMultiplier: 0.85,
    particleBonus: 1,
  },
  4: { // Fruto
    level: 4,
    unlocks: {
      breathing: true,
      blink: true,
      eyeGlow: true,
      aura: true,
      accessoryShimmer: true,
      particles: false,
    },
    intensityMultiplier: 1.0,
    particleBonus: 2,
  },
  5: { // Árbol
    level: 5,
    unlocks: {
      breathing: true,
      blink: true,
      eyeGlow: true,
      aura: true,
      accessoryShimmer: true,
      particles: true,
    },
    intensityMultiplier: 1.15,
    particleBonus: 3,
  },
  6: { // Bosque
    level: 6,
    unlocks: {
      breathing: true,
      blink: true,
      eyeGlow: true,
      aura: true,
      accessoryShimmer: true,
      particles: true,
    },
    intensityMultiplier: 1.3,
    particleBonus: 5,
  },
}

// -----------------------------------------------------------------------------
// Rarity Animation Enhancements
// -----------------------------------------------------------------------------

export const RARITY_ANIMATIONS: Record<Rarity, RarityAnimationConfig> = {
  comun: {
    rarity: 'comun',
    speedMultiplier: 1.0,
    intensityMultiplier: 1.0,
    specialEffects: false,
    borderGlow: false,
  },
  raro: {
    rarity: 'raro',
    speedMultiplier: 1.1,
    intensityMultiplier: 1.2,
    specialEffects: false,
    borderGlow: true,
  },
  epico: {
    rarity: 'epico',
    speedMultiplier: 1.2,
    intensityMultiplier: 1.4,
    specialEffects: true,
    borderGlow: true,
  },
  legendario: {
    rarity: 'legendario',
    speedMultiplier: 1.3,
    intensityMultiplier: 1.6,
    specialEffects: true,
    borderGlow: true,
  },
  mitico: {
    rarity: 'mitico',
    speedMultiplier: 1.4,
    intensityMultiplier: 2.0,
    specialEffects: true,
    borderGlow: true,
  },
}

// -----------------------------------------------------------------------------
// Animation Size Estimates (for budget management)
// -----------------------------------------------------------------------------

export const ANIMATION_SIZE_ESTIMATES = {
  blink: 350,           // ~350 bytes per blink animation
  breathing: 280,       // ~280 bytes for breathing
  eyeGlow: 420,         // ~420 bytes for eye glow pulse
  auraRadial: 650,      // ~650 bytes for radial aura
  auraOutline: 480,     // ~480 bytes for outline aura
  auraParticles: 180,   // ~180 bytes per particle
  accessoryShimmer: 320,// ~320 bytes for shimmer
  borderGlow: 400,      // ~400 bytes for border glow
} as const
