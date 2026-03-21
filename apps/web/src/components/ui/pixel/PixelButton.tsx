'use client'

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'gold' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg' | 'xl'
  isLoading?: boolean
  loadingText?: string
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
}

const variants = {
  primary: cn(
    'bg-[var(--esmeralda-sacred)] text-[var(--ui-void)]',
    'border-[var(--esmeralda-bright)]',
    'shadow-[inset_-4px_-4px_0_0_var(--esmeralda-dark),inset_4px_4px_0_0_var(--esmeralda-mint),4px_4px_0_0_rgba(0,0,0,0.5)]',
    'hover:bg-[var(--esmeralda-bright)]',
  ),
  secondary: cn(
    'bg-[var(--ui-stone)] text-[var(--ui-bone)]',
    'border-[var(--ui-slate)]',
    'shadow-[inset_-4px_-4px_0_0_rgba(0,0,0,0.3),inset_4px_4px_0_0_rgba(255,255,255,0.1),4px_4px_0_0_rgba(0,0,0,0.5)]',
    'hover:border-[var(--esmeralda-sacred)] hover:text-[var(--esmeralda-bright)]',
  ),
  gold: cn(
    'bg-[var(--oro-inca)] text-[var(--ui-void)]',
    'border-[var(--oro-sun)]',
    'shadow-[inset_-4px_-4px_0_0_var(--oro-antique),inset_4px_4px_0_0_var(--oro-light),4px_4px_0_0_rgba(0,0,0,0.5)]',
    'hover:bg-[var(--oro-sun)]',
  ),
  danger: cn(
    'bg-red-600 text-white',
    'border-red-400',
    'shadow-[inset_-4px_-4px_0_0_rgb(127,29,29),inset_4px_4px_0_0_rgb(248,113,113),4px_4px_0_0_rgba(0,0,0,0.5)]',
    'hover:bg-red-500',
  ),
  ghost: cn(
    'bg-transparent text-[var(--ui-bone)]',
    'border-transparent',
    'shadow-none',
    'hover:bg-[var(--ui-stone)] hover:border-[var(--ui-slate)]',
  ),
}

const sizes = {
  sm: 'px-3 py-1.5 text-[8px]',
  md: 'px-4 py-2 text-[10px]',
  lg: 'px-6 py-3 text-[10px]',
  xl: 'px-8 py-4 text-[12px]',
}

export const PixelButton = forwardRef<HTMLButtonElement, PixelButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      loadingText,
      leftIcon,
      rightIcon,
      fullWidth = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={cn(
          // Base styles
          'inline-flex items-center justify-center gap-2',
          'border-4',
          'font-[var(--font-pixel)] uppercase tracking-wider',
          'cursor-pointer select-none',
          // Pixel-perfect transitions
          'transition-transform duration-[50ms]',
          // Active press effect
          'active:translate-x-1 active:translate-y-1 active:shadow-[inset_4px_4px_0_0_rgba(0,0,0,0.3),inset_-4px_-4px_0_0_rgba(255,255,255,0.1)]',
          // Disabled state
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-x-0 disabled:active:translate-y-0',
          // Focus ring
          'focus:outline-none focus:ring-4 focus:ring-[var(--esmeralda-sacred)]/50',
          // Variants and sizes
          variants[variant],
          sizes[size],
          fullWidth && 'w-full',
          className
        )}
        {...props}
      >
        {/* Loading spinner */}
        {isLoading && (
          <span className="pixel-blink">
            <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor">
              <rect x="7" y="0" width="2" height="4" />
              <rect x="7" y="12" width="2" height="4" />
              <rect x="0" y="7" width="4" height="2" />
              <rect x="12" y="7" width="4" height="2" />
            </svg>
          </span>
        )}

        {/* Left icon */}
        {!isLoading && leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}

        {/* Content */}
        <span>{isLoading && loadingText ? loadingText : children}</span>

        {/* Right icon */}
        {!isLoading && rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
      </button>
    )
  }
)

PixelButton.displayName = 'PixelButton'

export default PixelButton
