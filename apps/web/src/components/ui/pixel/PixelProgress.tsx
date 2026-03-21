'use client'

import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface PixelProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number
  max?: number
  variant?: 'default' | 'esmeralda' | 'oro' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
  labelPosition?: 'inside' | 'outside'
}

const barVariants = {
  default: 'bg-[var(--ui-bone)]',
  esmeralda: 'bg-[var(--esmeralda-sacred)]',
  oro: 'bg-[var(--oro-inca)]',
  danger: 'bg-red-500',
}

const sizes = {
  sm: 'h-3',
  md: 'h-4',
  lg: 'h-6',
}

export const PixelProgress = forwardRef<HTMLDivElement, PixelProgressProps>(
  (
    {
      className,
      value,
      max = 100,
      variant = 'esmeralda',
      size = 'md',
      showLabel = false,
      labelPosition = 'outside',
      ...props
    },
    ref
  ) => {
    const percentage = Math.min(100, Math.max(0, (value / max) * 100))

    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        {/* Label outside (top) */}
        {showLabel && labelPosition === 'outside' && (
          <div className="flex justify-between mb-1">
            <span className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)] uppercase">
              Progress
            </span>
            <span className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-bone)]">
              {Math.round(percentage)}%
            </span>
          </div>
        )}

        {/* Progress track */}
        <div
          className={cn(
            'w-full',
            'bg-[var(--ui-night)]',
            'border-4 border-[var(--ui-slate)]',
            'overflow-hidden',
            'shadow-[inset_4px_4px_0_0_rgba(0,0,0,0.3)]',
            sizes[size]
          )}
        >
          {/* Progress bar */}
          <div
            className={cn(
              'h-full',
              'transition-[width] duration-100',
              // Stepped animation
              'motion-reduce:transition-none',
              barVariants[variant]
            )}
            style={{
              width: `${percentage}%`,
              // Use steps for pixel feel
              transition: 'width 0.1s steps(10)',
            }}
          >
            {/* Label inside */}
            {showLabel && labelPosition === 'inside' && size === 'lg' && (
              <span className="absolute inset-0 flex items-center justify-center font-[var(--font-pixel)] text-[8px] text-[var(--ui-void)]">
                {Math.round(percentage)}%
              </span>
            )}
          </div>
        </div>
      </div>
    )
  }
)

PixelProgress.displayName = 'PixelProgress'

export default PixelProgress
