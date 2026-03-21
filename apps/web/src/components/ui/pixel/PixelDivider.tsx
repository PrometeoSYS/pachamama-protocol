'use client'

import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface PixelDividerProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'solid' | 'dashed' | 'dotted'
  orientation?: 'horizontal' | 'vertical'
  color?: 'default' | 'esmeralda' | 'oro'
}

const colors = {
  default: 'bg-[var(--ui-slate)]',
  esmeralda: 'bg-[var(--esmeralda-sacred)]',
  oro: 'bg-[var(--oro-inca)]',
}

export const PixelDivider = forwardRef<HTMLDivElement, PixelDividerProps>(
  (
    {
      className,
      variant = 'solid',
      orientation = 'horizontal',
      color = 'default',
      ...props
    },
    ref
  ) => {
    if (variant === 'dashed' || variant === 'dotted') {
      // Create pixel dashed/dotted effect
      const isHorizontal = orientation === 'horizontal'
      const pixelSize = variant === 'dotted' ? 4 : 8

      return (
        <div
          ref={ref}
          className={cn(
            isHorizontal ? 'w-full h-1 flex gap-1' : 'h-full w-1 flex flex-col gap-1',
            className
          )}
          {...props}
        >
          {/* Generate pixel segments */}
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                colors[color],
                isHorizontal
                  ? `h-full flex-1 min-w-[${pixelSize}px]`
                  : `w-full flex-1 min-h-[${pixelSize}px]`
              )}
              style={{
                minWidth: isHorizontal ? pixelSize : undefined,
                minHeight: !isHorizontal ? pixelSize : undefined,
              }}
            />
          ))}
        </div>
      )
    }

    return (
      <div
        ref={ref}
        className={cn(
          orientation === 'horizontal' ? 'w-full h-1' : 'h-full w-1',
          colors[color],
          className
        )}
        {...props}
      />
    )
  }
)

PixelDivider.displayName = 'PixelDivider'

export default PixelDivider
