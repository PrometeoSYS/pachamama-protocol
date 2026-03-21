'use client'

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface PixelCardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'inset' | 'glow'
  lineage?: 'ALTUS' | 'UMBRA' | 'IGNIS' | 'LOTUS' | 'AMARU'
  header?: ReactNode
  footer?: ReactNode
  noPadding?: boolean
}

const lineageColors = {
  ALTUS: 'border-[var(--lineage-altus)]',
  UMBRA: 'border-[var(--lineage-umbra)]',
  IGNIS: 'border-[var(--lineage-ignis)]',
  LOTUS: 'border-[var(--lineage-lotus)]',
  AMARU: 'border-[var(--lineage-amaru)]',
}

const lineageGlows = {
  ALTUS: 'shadow-[0_0_0_4px_var(--lineage-altus)]',
  UMBRA: 'shadow-[0_0_0_4px_var(--lineage-umbra)]',
  IGNIS: 'shadow-[0_0_0_4px_var(--lineage-ignis)]',
  LOTUS: 'shadow-[0_0_0_4px_var(--lineage-lotus)]',
  AMARU: 'shadow-[0_0_0_4px_var(--lineage-amaru)]',
}

const variants = {
  default: cn(
    'bg-[var(--ui-stone)]',
    'border-[var(--ui-slate)]',
    'shadow-[4px_4px_0_0_rgba(0,0,0,0.5)]'
  ),
  elevated: cn(
    'bg-[var(--ui-stone)]',
    'border-[var(--ui-slate)]',
    'shadow-[8px_8px_0_0_rgba(0,0,0,0.5)]'
  ),
  inset: cn(
    'bg-[var(--ui-night)]',
    'border-[var(--ui-slate)]',
    'shadow-[inset_4px_4px_0_0_rgba(0,0,0,0.3)]'
  ),
  glow: cn(
    'bg-[var(--ui-stone)]',
    'border-[var(--esmeralda-sacred)]',
    'shadow-[0_0_0_4px_var(--esmeralda-sacred),4px_4px_0_0_rgba(0,0,0,0.5)]'
  ),
}

export const PixelCard = forwardRef<HTMLDivElement, PixelCardProps>(
  (
    {
      className,
      variant = 'default',
      lineage,
      header,
      footer,
      noPadding = false,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          // Base styles
          'border-4',
          'transition-transform duration-[50ms]',
          // Variant
          variants[variant],
          // Lineage border color override
          lineage && lineageColors[lineage],
          // Lineage glow for glow variant
          variant === 'glow' && lineage && lineageGlows[lineage],
          className
        )}
        {...props}
      >
        {/* Header */}
        {header && (
          <div
            className={cn(
              'border-b-4 border-[var(--ui-slate)]',
              'px-4 py-3',
              'font-[var(--font-pixel)] text-[10px] uppercase tracking-wider',
              'text-[var(--ui-bone)]',
              lineage && 'border-current'
            )}
          >
            {header}
          </div>
        )}

        {/* Content */}
        <div className={cn(!noPadding && 'p-4')}>{children}</div>

        {/* Footer */}
        {footer && (
          <div
            className={cn(
              'border-t-4 border-[var(--ui-slate)]',
              'px-4 py-3',
              lineage && 'border-current'
            )}
          >
            {footer}
          </div>
        )}
      </div>
    )
  }
)

PixelCard.displayName = 'PixelCard'

export default PixelCard
