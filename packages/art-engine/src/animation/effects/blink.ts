// ============================================================================
// BLINK ANIMATION EFFECT
// ============================================================================
// Realistic eye blink animation for Guardians
// ============================================================================

import type { AnimationContext, AnimationEffect } from '../core/types'
import { LINEAGE_ANIMATIONS, EVOLUTION_ANIMATION_TIERS, ANIMATION_SIZE_ESTIMATES } from '../core/constants'

export interface BlinkOptions {
  /** Left eye center X position */
  leftEyeX: number
  /** Right eye center X position */
  rightEyeX: number
  /** Eye Y position */
  eyeY: number
  /** Eye width */
  eyeWidth: number
  /** Eye height */
  eyeHeight: number
  /** Eyelid color (usually skin color) */
  eyelidColor: string
}

/**
 * Generate blink animation for Guardian eyes
 * Creates eyelids that close over the eyes periodically
 */
export function generateBlinkAnimation(
  ctx: AnimationContext,
  options: BlinkOptions
): AnimationEffect | null {
  const evolutionTier = EVOLUTION_ANIMATION_TIERS[ctx.evolutionLevel]

  // Check if blink is unlocked at this evolution level
  if (!evolutionTier.unlocks.blink) {
    return null
  }

  const lineageConfig = LINEAGE_ANIMATIONS[ctx.lineage]
  if (!lineageConfig.blink.enabled) {
    return null
  }

  const { leftEyeX, rightEyeX, eyeY, eyeWidth, eyeHeight, eyelidColor } = options
  const { duration, interval, style } = lineageConfig.blink

  // Adjust timing based on context
  const speedMult = ctx.config.speedMultiplier
  const actualDuration = duration / speedMult
  const actualInterval = interval / speedMult

  // Generate unique IDs
  const uid = `blink_${ctx.guardianId}`

  // Build animation based on style
  let animationSVG = ''

  if (style === 'quick') {
    // Quick single blink
    animationSVG = generateQuickBlink(uid, leftEyeX, rightEyeX, eyeY, eyeWidth, eyeHeight, eyelidColor, actualDuration, actualInterval)
  } else if (style === 'slow') {
    // Slow deliberate blink
    animationSVG = generateSlowBlink(uid, leftEyeX, rightEyeX, eyeY, eyeWidth, eyeHeight, eyelidColor, actualDuration, actualInterval)
  } else if (style === 'double') {
    // Double blink (serpent-like)
    animationSVG = generateDoubleBlink(uid, leftEyeX, rightEyeX, eyeY, eyeWidth, eyeHeight, eyelidColor, actualDuration, actualInterval)
  }

  return {
    id: 'blink',
    target: 'eyes',
    animations: [],
    estimatedSize: ANIMATION_SIZE_ESTIMATES.blink,
  }
}

function generateQuickBlink(
  uid: string,
  leftX: number,
  rightX: number,
  y: number,
  width: number,
  height: number,
  color: string,
  duration: number,
  interval: number
): string {
  // Eyelids that quickly close and open
  const totalDur = interval
  const blinkDur = duration

  // Calculate keyTimes: open -> close -> open, with most time spent open
  const closeStart = 0.5 - (blinkDur / totalDur / 2)
  const closeEnd = 0.5 + (blinkDur / totalDur / 2)

  return `
<g id="${uid}">
  <!-- Left eyelid -->
  <rect x="${leftX}" y="${y}" width="${width}" height="0" fill="${color}">
    <animate attributeName="height" values="0;${height};0" dur="${totalDur}s" repeatCount="indefinite" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.4 0 0.2 1; 0.4 0 0.2 1"/>
  </rect>
  <!-- Right eyelid -->
  <rect x="${rightX}" y="${y}" width="${width}" height="0" fill="${color}">
    <animate attributeName="height" values="0;${height};0" dur="${totalDur}s" repeatCount="indefinite" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.4 0 0.2 1; 0.4 0 0.2 1"/>
  </rect>
</g>`
}

function generateSlowBlink(
  uid: string,
  leftX: number,
  rightX: number,
  y: number,
  width: number,
  height: number,
  color: string,
  duration: number,
  interval: number
): string {
  const totalDur = interval

  return `
<g id="${uid}">
  <rect x="${leftX}" y="${y}" width="${width}" height="0" fill="${color}">
    <animate attributeName="height" values="0;${height};${height};0" dur="${totalDur}s" repeatCount="indefinite" keyTimes="0;0.4;0.6;1"/>
  </rect>
  <rect x="${rightX}" y="${y}" width="${width}" height="0" fill="${color}">
    <animate attributeName="height" values="0;${height};${height};0" dur="${totalDur}s" repeatCount="indefinite" keyTimes="0;0.4;0.6;1"/>
  </rect>
</g>`
}

function generateDoubleBlink(
  uid: string,
  leftX: number,
  rightX: number,
  y: number,
  width: number,
  height: number,
  color: string,
  duration: number,
  interval: number
): string {
  const totalDur = interval

  // Double blink: two quick blinks in succession
  return `
<g id="${uid}">
  <rect x="${leftX}" y="${y}" width="${width}" height="0" fill="${color}">
    <animate attributeName="height" values="0;${height};0;${height};0" dur="${totalDur}s" repeatCount="indefinite" keyTimes="0;0.15;0.3;0.45;1"/>
  </rect>
  <rect x="${rightX}" y="${y}" width="${width}" height="0" fill="${color}">
    <animate attributeName="height" values="0;${height};0;${height};0" dur="${totalDur}s" repeatCount="indefinite" keyTimes="0;0.15;0.3;0.45;1"/>
  </rect>
</g>`
}

/**
 * Get the SVG string for blink animation
 */
export function renderBlinkSVG(ctx: AnimationContext, options: BlinkOptions): string {
  const evolutionTier = EVOLUTION_ANIMATION_TIERS[ctx.evolutionLevel]

  if (!evolutionTier.unlocks.blink) {
    return ''
  }

  const lineageConfig = LINEAGE_ANIMATIONS[ctx.lineage]
  if (!lineageConfig.blink.enabled) {
    return ''
  }

  const { leftEyeX, rightEyeX, eyeY, eyeWidth, eyeHeight, eyelidColor } = options
  const { duration, interval, style } = lineageConfig.blink
  const speedMult = ctx.config.speedMultiplier
  const actualInterval = interval / speedMult

  const uid = `blink_${ctx.guardianId}`

  if (style === 'quick') {
    return generateQuickBlink(uid, leftEyeX, rightEyeX, eyeY, eyeWidth, eyeHeight, eyelidColor, duration, actualInterval)
  } else if (style === 'slow') {
    return generateSlowBlink(uid, leftEyeX, rightEyeX, eyeY, eyeWidth, eyeHeight, eyelidColor, duration, actualInterval)
  } else {
    return generateDoubleBlink(uid, leftEyeX, rightEyeX, eyeY, eyeWidth, eyeHeight, eyelidColor, duration, actualInterval)
  }
}
