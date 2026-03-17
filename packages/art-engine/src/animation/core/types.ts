// ============================================================================
// ANIMATION SYSTEM - CORE TYPES
// ============================================================================
// Modular, scalable animation system for Pachamama Protocol Guardians
// Designed to fit within SUI's 16KB pure argument limit
// ============================================================================

import type { LineageId, EvolutionLevel, Rarity, Aura } from '../../procedural/guardian-renderer'

// -----------------------------------------------------------------------------
// SMIL Animation Types
// -----------------------------------------------------------------------------

export interface SMILAnimate {
  attributeName: string
  values: string
  dur: string
  repeatCount: 'indefinite' | number
  begin?: string
  keyTimes?: string
  calcMode?: 'linear' | 'discrete' | 'paced' | 'spline'
  keySplines?: string
}

export interface SMILAnimateTransform {
  attributeName: 'transform'
  type: 'translate' | 'scale' | 'rotate' | 'skewX' | 'skewY'
  values: string
  dur: string
  repeatCount: 'indefinite' | number
  begin?: string
  additive?: 'sum' | 'replace'
}

export type SMILAnimation = SMILAnimate | SMILAnimateTransform

// -----------------------------------------------------------------------------
// Animation Effect Types
// -----------------------------------------------------------------------------

export interface AnimationEffect {
  /** Unique identifier for this effect */
  id: string
  /** Target element selector or ID */
  target: string
  /** SMIL animations to apply */
  animations: SMILAnimation[]
  /** Estimated byte size of this effect */
  estimatedSize: number
}

export interface AnimationConfig {
  /** Enable/disable all animations */
  enabled: boolean
  /** Maximum total animation size in bytes */
  maxSize: number
  /** Animation speed multiplier (1.0 = normal) */
  speedMultiplier: number
}

// -----------------------------------------------------------------------------
// Lineage Animation Configuration
// -----------------------------------------------------------------------------

export interface LineageAnimationConfig {
  /** Breathing animation config */
  breathing: {
    enabled: boolean
    amplitude: number      // Pixels of movement
    duration: number       // Seconds per breath cycle
    style: 'chest' | 'full-body' | 'subtle'
  }
  /** Eye blink config */
  blink: {
    enabled: boolean
    duration: number       // Blink duration in seconds
    interval: number       // Time between blinks
    style: 'quick' | 'slow' | 'double'
  }
  /** Eye glow config */
  eyeGlow: {
    enabled: boolean
    intensity: number      // 0-1
    pulseSpeed: number     // Seconds per pulse
    color?: string         // Override color
  }
  /** Personal aura config */
  aura: {
    enabled: boolean
    intensity: number      // 0-1
    pulseSpeed: number     // Seconds per pulse
    style: 'radial' | 'outline' | 'particles'
  }
  /** Accessory animations */
  accessory: {
    enabled: boolean
    shimmerSpeed: number   // Seconds per shimmer cycle
  }
}

// -----------------------------------------------------------------------------
// Evolution-based Animation Unlocks
// -----------------------------------------------------------------------------

export interface EvolutionAnimationTier {
  level: EvolutionLevel
  /** Which effects are unlocked at this level */
  unlocks: {
    breathing: boolean
    blink: boolean
    eyeGlow: boolean
    aura: boolean
    accessoryShimmer: boolean
    particles: boolean
  }
  /** Animation intensity multiplier */
  intensityMultiplier: number
  /** Additional particle count */
  particleBonus: number
}

// -----------------------------------------------------------------------------
// Rarity Animation Enhancements
// -----------------------------------------------------------------------------

export interface RarityAnimationConfig {
  rarity: Rarity
  /** Speed multiplier (higher rarity = more dynamic) */
  speedMultiplier: number
  /** Intensity multiplier */
  intensityMultiplier: number
  /** Enable special effects */
  specialEffects: boolean
  /** Border animation */
  borderGlow: boolean
}

// -----------------------------------------------------------------------------
// Animation Composer Output
// -----------------------------------------------------------------------------

export interface ComposedAnimation {
  /** SVG defs section (gradients, filters) */
  defs: string
  /** Animation elements to inject */
  animations: string
  /** CSS style block (if using CSS animations) */
  styles: string
  /** Total estimated size */
  totalSize: number
  /** List of active effects */
  activeEffects: string[]
}

// -----------------------------------------------------------------------------
// Animation Context (passed to effect generators)
// -----------------------------------------------------------------------------

export interface AnimationContext {
  /** Guardian ID for unique element IDs */
  guardianId: number
  /** Primary lineage */
  lineage: LineageId
  /** Secondary lineage for hybrids */
  secondaryLineage: LineageId | null
  /** Evolution level 1-6 */
  evolutionLevel: EvolutionLevel
  /** Rarity tier */
  rarity: Rarity
  /** Aura type */
  aura: Aura
  /** Is this a hybrid? */
  isHybrid: boolean
  /** Generation (0 = genesis) */
  generation: number
  /** Global config */
  config: AnimationConfig
}
