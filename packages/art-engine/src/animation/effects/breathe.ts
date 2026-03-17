// ============================================================================
// BREATHING ANIMATION EFFECT
// ============================================================================
// Subtle breathing animation that brings Guardians to life
// ============================================================================

import type { AnimationContext } from '../core/types'
import { LINEAGE_ANIMATIONS, EVOLUTION_ANIMATION_TIERS, RARITY_ANIMATIONS, ANIMATION_SIZE_ESTIMATES } from '../core/constants'

export interface BreatheOptions {
  /** Body center X position */
  bodyCenterX: number
  /** Body Y position (top of torso) */
  bodyY: number
  /** Body width */
  bodyWidth: number
  /** Body height */
  bodyHeight: number
}

/**
 * Generate breathing animation SVG
 * Creates a subtle vertical movement to simulate breathing
 */
export function renderBreathingSVG(ctx: AnimationContext, options: BreatheOptions): string {
  const evolutionTier = EVOLUTION_ANIMATION_TIERS[ctx.evolutionLevel]

  // Check if breathing is unlocked at this evolution level
  if (!evolutionTier.unlocks.breathing) {
    return ''
  }

  const lineageConfig = LINEAGE_ANIMATIONS[ctx.lineage]
  if (!lineageConfig.breathing.enabled) {
    return ''
  }

  const rarityConfig = RARITY_ANIMATIONS[ctx.rarity]
  const { amplitude, duration, style } = lineageConfig.breathing

  // Calculate actual values based on multipliers
  const intensityMult = evolutionTier.intensityMultiplier * rarityConfig.intensityMultiplier
  const speedMult = ctx.config.speedMultiplier * rarityConfig.speedMultiplier
  const actualAmplitude = amplitude * intensityMult
  const actualDuration = duration / speedMult

  const uid = `breathe_${ctx.guardianId}`

  if (style === 'chest') {
    return generateChestBreathing(uid, actualAmplitude, actualDuration)
  } else if (style === 'full-body') {
    return generateFullBodyBreathing(uid, actualAmplitude, actualDuration)
  } else {
    return generateSubtleBreathing(uid, actualAmplitude, actualDuration)
  }
}

/**
 * Chest breathing - only the torso area moves
 */
function generateChestBreathing(uid: string, amplitude: number, duration: number): string {
  // This creates a wrapper transform that will be applied to the body group
  return `
<animateTransform id="${uid}" attributeName="transform" type="translate" values="0,0;0,${-amplitude};0,0" dur="${duration}s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1; 0.4 0 0.6 1" keyTimes="0;0.5;1"/>`
}

/**
 * Full body breathing - entire character subtly moves
 */
function generateFullBodyBreathing(uid: string, amplitude: number, duration: number): string {
  // Combines vertical movement with subtle scale
  const scaleMin = 1.0
  const scaleMax = 1.0 + (amplitude * 0.01) // Very subtle scale

  return `
<animateTransform id="${uid}_translate" attributeName="transform" type="translate" values="0,0;0,${-amplitude};0,0" dur="${duration}s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1; 0.4 0 0.6 1" keyTimes="0;0.5;1" additive="sum"/>
<animateTransform id="${uid}_scale" attributeName="transform" type="scale" values="${scaleMin};${scaleMax};${scaleMin}" dur="${duration}s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1; 0.4 0 0.6 1" keyTimes="0;0.5;1" additive="sum"/>`
}

/**
 * Subtle breathing - barely perceptible, for stealthy lineages
 */
function generateSubtleBreathing(uid: string, amplitude: number, duration: number): string {
  // Minimal movement, longer duration
  const subtleAmplitude = amplitude * 0.5

  return `
<animateTransform id="${uid}" attributeName="transform" type="translate" values="0,0;0,${-subtleAmplitude};0,0" dur="${duration * 1.2}s" repeatCount="indefinite" calcMode="spline" keySplines="0.3 0 0.7 1; 0.3 0 0.7 1" keyTimes="0;0.5;1"/>`
}

/**
 * Get the animation wrapper start tag with breathing applied
 * Use this to wrap the body elements that should breathe
 */
export function getBreathingWrapperStart(ctx: AnimationContext): string {
  const evolutionTier = EVOLUTION_ANIMATION_TIERS[ctx.evolutionLevel]
  const lineageConfig = LINEAGE_ANIMATIONS[ctx.lineage]

  if (!evolutionTier.unlocks.breathing || !lineageConfig.breathing.enabled) {
    return '<g id="body-group">'
  }

  return `<g id="body-group">${renderBreathingSVG(ctx, { bodyCenterX: 16, bodyY: 17, bodyWidth: 8, bodyHeight: 6 })}`
}

/**
 * Get the animation wrapper end tag
 */
export function getBreathingWrapperEnd(): string {
  return '</g>'
}

/**
 * Estimate the size of breathing animation
 */
export function estimateBreathingSize(ctx: AnimationContext): number {
  const evolutionTier = EVOLUTION_ANIMATION_TIERS[ctx.evolutionLevel]
  const lineageConfig = LINEAGE_ANIMATIONS[ctx.lineage]

  if (!evolutionTier.unlocks.breathing || !lineageConfig.breathing.enabled) {
    return 0
  }

  // Full-body uses two transforms
  if (lineageConfig.breathing.style === 'full-body') {
    return ANIMATION_SIZE_ESTIMATES.breathing * 1.5
  }

  return ANIMATION_SIZE_ESTIMATES.breathing
}
