'use client'

import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface PixelBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'esmeralda' | 'oro' | 'danger' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  lineage?: 'ALTUS' | 'UMBRA' | 'IGNIS' | 'LOTUS' | 'AMARU'
}

const lineageBadges = {
  ALTUS: cn(
    'bg-[var(--lineage-altus)]/20',
    'border-[var(--lineage-altus)]',
    'text-[var(--lineage-altus)]'
  ),
  UMBRA: cn(
    'bg-[var(--lineage-umbra)]/20',
    'border-[var(--lineage-umbra)]',
    'text-[var(--lineage-umbra)]'
  ),
  IGNIS: cn(
    'bg-[var(--lineage-ignis)]/20',
    'border-[var(--lineage-ignis)]',
    'text-[var(--lineage-ignis)]'
  ),
  LOTUS: cn(
    'bg-[var(--lineage-lotus)]/20',
    'border-[var(--lineage-lotus)]',
    'text-[var(--lineage-lotus)]'
  ),
  AMARU: cn(
    'bg-[var(--lineage-amaru)]/20',
    'border-[var(--lineage-amaru)]',
    'text-[var(--lineage-amaru)]'
  ),
}

const variants = {
  default: cn(
    'bg-[var(--ui-slate)]',
    'border-[var(--ui-ash)]',
    'text-[var(--ui-bone)]'
  ),
  esmeralda: cn(
    'bg-[var(--esmeralda-sacred)]',
    'border-[var(--esmeralda-bright)]',
    'text-[var(--ui-void)]'
  ),
  oro: cn(
    'bg-[var(--oro-inca)]',
    'border-[var(--oro-sun)]',
    'text-[var(--ui-void)]'
  ),
  danger: cn(
    'bg-red-600',
    'border-red-400',
    'text-white'
  ),
  outline: cn(
    'bg-transparent',
    'border-[var(--ui-slate)]',
    'text-[var(--ui-bone)]'
  ),
}

const sizes = {
  sm: 'px-2 py-0.5 text-[6px]',
  md: 'px-2 py-1 text-[8px]',
  lg: 'px-3 py-1.5 text-[10px]',
}

export const PixelBadge = forwardRef<HTMLSpanElement, PixelBadgeProps>(
  (
    {
      className,
      variant = 'default',
      size = 'md',
      lineage,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <span
        ref={ref}
        className={cn(
          // Base styles
          'inline-flex items-center justify-center',
          'border-2',
          'font-[var(--font-pixel)] uppercase tracking-wider',
          'shadow-[2px_2px_0_0_rgba(0,0,0,0.3)]',
          // Variant (lineage overrides variant)
          lineage ? lineageBadges[lineage] : variants[variant],
          // Size
          sizes[size],
          className
        )}
        {...props}
      >
        {children}
      </span>
    )
  }
)

PixelBadge.displayName = 'PixelBadge'

export default PixelBadge
