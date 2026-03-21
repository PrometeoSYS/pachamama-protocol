'use client'

import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface PixelInputProps extends InputHTMLAttributes<HTMLInputElement> {
  variant?: 'default' | 'search' | 'error'
  inputSize?: 'sm' | 'md' | 'lg'
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  error?: string
}

const variants = {
  default: cn(
    'bg-[var(--ui-night)]',
    'border-[var(--ui-slate)]',
    'focus:border-[var(--esmeralda-sacred)]'
  ),
  search: cn(
    'bg-[var(--ui-night)]',
    'border-[var(--ui-slate)]',
    'focus:border-[var(--oro-inca)]'
  ),
  error: cn(
    'bg-[var(--ui-night)]',
    'border-red-500',
    'focus:border-red-400'
  ),
}

const sizes = {
  sm: 'px-3 py-2 text-[8px]',
  md: 'px-4 py-3 text-[10px]',
  lg: 'px-5 py-4 text-[12px]',
}

export const PixelInput = forwardRef<HTMLInputElement, PixelInputProps>(
  (
    {
      className,
      variant = 'default',
      inputSize = 'md',
      leftIcon,
      rightIcon,
      error,
      disabled,
      ...props
    },
    ref
  ) => {
    const finalVariant = error ? 'error' : variant

    return (
      <div className="relative">
        {/* Left Icon */}
        {leftIcon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ui-ash)]">
            {leftIcon}
          </div>
        )}

        <input
          ref={ref}
          disabled={disabled}
          className={cn(
            // Base styles
            'w-full',
            'border-4',
            'font-[var(--font-pixel)] uppercase tracking-wider',
            'text-[var(--ui-bone)]',
            'placeholder:text-[var(--ui-ash)]',
            'outline-none',
            'shadow-[inset_4px_4px_0_0_rgba(0,0,0,0.3)]',
            'transition-colors duration-[50ms]',
            // Disabled
            'disabled:opacity-50 disabled:cursor-not-allowed',
            // Variant
            variants[finalVariant],
            // Size
            sizes[inputSize],
            // Icons padding
            leftIcon && 'pl-10',
            rightIcon && 'pr-10',
            className
          )}
          {...props}
        />

        {/* Right Icon */}
        {rightIcon && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ui-ash)]">
            {rightIcon}
          </div>
        )}

        {/* Error message */}
        {error && (
          <p className="mt-2 font-[var(--font-pixel)] text-[8px] text-red-400 uppercase">
            {error}
          </p>
        )}
      </div>
    )
  }
)

PixelInput.displayName = 'PixelInput'

export default PixelInput
