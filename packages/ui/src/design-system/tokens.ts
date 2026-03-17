/**
 * Pachamama Protocol Design System
 *
 * Centralized design tokens for consistent UI across all components.
 * Based on 2025-2026 NFT UI best practices research.
 *
 * References:
 * - Azuki: Clean anime aesthetic
 * - Magic Eden: Mobile-first, multi-chain
 * - Blur: Pro-trader analytics
 * - Pudgy Penguins: Mainstream appeal
 */

// =============================================================================
// COLOR PALETTE
// =============================================================================

export const colors = {
  // Brand Colors
  brand: {
    primary: '#34d399',      // Emerald - Main accent
    secondary: '#facc15',    // Gold - Secondary accent
    tertiary: '#a855f7',     // Purple - Tertiary accent
  },

  // Lineage Colors (Sacred 5)
  lineage: {
    ALTUS: {
      primary: '#87ceeb',    // Sky blue
      secondary: '#5ba3c9',
      bg: 'rgba(135, 206, 235, 0.1)',
      border: 'rgba(135, 206, 235, 0.3)',
    },
    UMBRA: {
      primary: '#9b59b6',    // Deep purple
      secondary: '#7d3c98',
      bg: 'rgba(155, 89, 182, 0.1)',
      border: 'rgba(155, 89, 182, 0.3)',
    },
    IGNIS: {
      primary: '#e74c3c',    // Fire red
      secondary: '#c0392b',
      bg: 'rgba(231, 76, 60, 0.1)',
      border: 'rgba(231, 76, 60, 0.3)',
    },
    LOTUS: {
      primary: '#f1c40f',    // Golden yellow
      secondary: '#d4ac0d',
      bg: 'rgba(241, 196, 15, 0.1)',
      border: 'rgba(241, 196, 15, 0.3)',
    },
    AMARU: {
      primary: '#00ff88',    // Serpent green
      secondary: '#00cc6a',
      bg: 'rgba(0, 255, 136, 0.1)',
      border: 'rgba(0, 255, 136, 0.3)',
    },
  },

  // Rarity Colors
  rarity: {
    comun: '#9ca3af',        // Gray
    raro: '#3b82f6',         // Blue
    epico: '#a855f7',        // Purple
    legendario: '#f59e0b',   // Amber
    mitico: '#ef4444',       // Red
  },

  // UI Colors
  ui: {
    background: '#0a0a0f',
    surface: '#1a1a24',
    surfaceHover: '#242432',
    border: 'rgba(255, 255, 255, 0.1)',
    borderHover: 'rgba(255, 255, 255, 0.2)',
  },

  // Text Colors
  text: {
    primary: '#ffffff',
    secondary: '#9ca3af',
    muted: '#6b7280',
    inverse: '#0a0a0f',
  },

  // Status Colors
  status: {
    success: '#22c55e',
    warning: '#f59e0b',
    error: '#ef4444',
    info: '#3b82f6',
  },

  // Gradients
  gradient: {
    brand: 'linear-gradient(135deg, #facc15 0%, #34d399 100%)',
    surface: 'linear-gradient(180deg, rgba(255,255,255,0.05) 0%, transparent 100%)',
    glow: 'radial-gradient(circle at center, rgba(52, 211, 153, 0.15) 0%, transparent 70%)',
  },
} as const

// =============================================================================
// TYPOGRAPHY
// =============================================================================

export const typography = {
  fontFamily: {
    sans: 'Inter, system-ui, -apple-system, sans-serif',
    mono: 'JetBrains Mono, Fira Code, monospace',
    display: 'Cal Sans, Inter, sans-serif',
  },

  fontSize: {
    xs: '0.75rem',      // 12px
    sm: '0.875rem',     // 14px
    base: '1rem',       // 16px
    lg: '1.125rem',     // 18px
    xl: '1.25rem',      // 20px
    '2xl': '1.5rem',    // 24px
    '3xl': '1.875rem',  // 30px
    '4xl': '2.25rem',   // 36px
    '5xl': '3rem',      // 48px
    '6xl': '3.75rem',   // 60px
  },

  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },

  lineHeight: {
    tight: '1.25',
    normal: '1.5',
    relaxed: '1.75',
  },
} as const

// =============================================================================
// SPACING
// =============================================================================

export const spacing = {
  0: '0',
  1: '0.25rem',   // 4px
  2: '0.5rem',    // 8px
  3: '0.75rem',   // 12px
  4: '1rem',      // 16px
  5: '1.25rem',   // 20px
  6: '1.5rem',    // 24px
  8: '2rem',      // 32px
  10: '2.5rem',   // 40px
  12: '3rem',     // 48px
  16: '4rem',     // 64px
  20: '5rem',     // 80px
  24: '6rem',     // 96px
} as const

// =============================================================================
// BORDERS & RADIUS
// =============================================================================

export const borders = {
  radius: {
    none: '0',
    sm: '0.25rem',    // 4px
    md: '0.5rem',     // 8px
    lg: '0.75rem',    // 12px
    xl: '1rem',       // 16px
    '2xl': '1.5rem',  // 24px
    full: '9999px',
  },

  width: {
    none: '0',
    thin: '1px',
    medium: '2px',
    thick: '4px',
  },
} as const

// =============================================================================
// SHADOWS & EFFECTS
// =============================================================================

export const shadows = {
  none: 'none',
  sm: '0 1px 2px rgba(0, 0, 0, 0.3)',
  md: '0 4px 6px rgba(0, 0, 0, 0.4)',
  lg: '0 10px 15px rgba(0, 0, 0, 0.5)',
  xl: '0 20px 25px rgba(0, 0, 0, 0.6)',
  glow: {
    emerald: '0 0 20px rgba(52, 211, 153, 0.3)',
    gold: '0 0 20px rgba(250, 204, 21, 0.3)',
    purple: '0 0 20px rgba(168, 85, 247, 0.3)',
  },
  inner: 'inset 0 2px 4px rgba(0, 0, 0, 0.3)',
} as const

// =============================================================================
// ANIMATION
// =============================================================================

export const animation = {
  duration: {
    instant: '0ms',
    fast: '150ms',
    normal: '300ms',
    slow: '500ms',
    slower: '750ms',
  },

  easing: {
    linear: 'linear',
    easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
    easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
    easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  },

  keyframes: {
    fadeIn: {
      from: { opacity: 0 },
      to: { opacity: 1 },
    },
    slideUp: {
      from: { opacity: 0, transform: 'translateY(10px)' },
      to: { opacity: 1, transform: 'translateY(0)' },
    },
    pulse: {
      '0%, 100%': { opacity: 1 },
      '50%': { opacity: 0.5 },
    },
    shimmer: {
      from: { transform: 'translateX(-100%)' },
      to: { transform: 'translateX(100%)' },
    },
    glow: {
      '0%, 100%': { boxShadow: '0 0 20px rgba(52, 211, 153, 0.3)' },
      '50%': { boxShadow: '0 0 40px rgba(52, 211, 153, 0.5)' },
    },
  },
} as const

// =============================================================================
// BREAKPOINTS (Mobile-first like Magic Eden)
// =============================================================================

export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const

// =============================================================================
// Z-INDEX LAYERS
// =============================================================================

export const zIndex = {
  base: 0,
  dropdown: 10,
  sticky: 20,
  fixed: 30,
  modalBackdrop: 40,
  modal: 50,
  popover: 60,
  tooltip: 70,
  toast: 80,
} as const

// =============================================================================
// COMPONENT VARIANTS
// =============================================================================

export const componentVariants = {
  button: {
    primary: {
      bg: colors.brand.primary,
      text: colors.text.inverse,
      hover: '#2dd4bf',
      shadow: shadows.glow.emerald,
    },
    secondary: {
      bg: 'transparent',
      text: colors.text.primary,
      border: colors.ui.border,
      hover: colors.ui.surfaceHover,
    },
    ghost: {
      bg: 'transparent',
      text: colors.text.secondary,
      hover: colors.ui.surface,
    },
    danger: {
      bg: colors.status.error,
      text: colors.text.primary,
      hover: '#dc2626',
    },
  },

  card: {
    default: {
      bg: colors.ui.surface,
      border: colors.ui.border,
      radius: borders.radius['2xl'],
    },
    elevated: {
      bg: colors.ui.surface,
      border: colors.ui.border,
      shadow: shadows.lg,
      radius: borders.radius['2xl'],
    },
    interactive: {
      bg: colors.ui.surface,
      border: colors.ui.border,
      hoverBorder: colors.brand.primary,
      radius: borders.radius['2xl'],
    },
  },

  badge: {
    default: {
      bg: colors.ui.surfaceHover,
      text: colors.text.secondary,
    },
    success: {
      bg: 'rgba(34, 197, 94, 0.1)',
      text: colors.status.success,
    },
    warning: {
      bg: 'rgba(245, 158, 11, 0.1)',
      text: colors.status.warning,
    },
    error: {
      bg: 'rgba(239, 68, 68, 0.1)',
      text: colors.status.error,
    },
  },

  input: {
    default: {
      bg: colors.ui.surface,
      border: colors.ui.border,
      focusBorder: colors.brand.primary,
      text: colors.text.primary,
      placeholder: colors.text.muted,
    },
  },
} as const

// =============================================================================
// EXPORT ALL
// =============================================================================

export const designTokens = {
  colors,
  typography,
  spacing,
  borders,
  shadows,
  animation,
  breakpoints,
  zIndex,
  componentVariants,
} as const

export type DesignTokens = typeof designTokens
export type LineageId = keyof typeof colors.lineage
export type RarityId = keyof typeof colors.rarity
