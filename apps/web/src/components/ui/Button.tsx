'use client'

/**
 * Button Component
 *
 * Professional button with loading states, variants, and sizes.
 * Follows Web3 UX best practices for interactive elements.
 */

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
  size?: 'sm' | 'md' | 'lg' | 'xl'
  isLoading?: boolean
  loadingText?: string
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
}

const variants = {
  primary: cn(
    'bg-emerald-400 text-black font-bold',
    'hover:bg-emerald-300 active:bg-emerald-500',
    'shadow-lg shadow-emerald-400/20',
    'hover:shadow-emerald-400/30',
    'disabled:bg-emerald-400/50 disabled:shadow-none'
  ),
  secondary: cn(
    'bg-white/5 text-white font-semibold',
    'border border-white/20',
    'hover:bg-white/10 hover:border-white/30',
    'active:bg-white/15',
    'disabled:bg-white/5 disabled:text-white/50'
  ),
  ghost: cn(
    'bg-transparent text-gray-400',
    'hover:bg-white/5 hover:text-white',
    'active:bg-white/10',
    'disabled:text-gray-600'
  ),
  danger: cn(
    'bg-red-500 text-white font-bold',
    'hover:bg-red-400 active:bg-red-600',
    'shadow-lg shadow-red-500/20',
    'disabled:bg-red-500/50 disabled:shadow-none'
  ),
  outline: cn(
    'bg-transparent text-emerald-400 font-semibold',
    'border-2 border-emerald-400',
    'hover:bg-emerald-400/10',
    'active:bg-emerald-400/20',
    'disabled:border-emerald-400/50 disabled:text-emerald-400/50'
  ),
}

const sizes = {
  sm: 'px-3 py-1.5 text-sm rounded-lg gap-1.5',
  md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3 text-base rounded-xl gap-2',
  xl: 'px-8 py-4 text-lg rounded-xl gap-3',
}

const LoadingSpinner = ({ className }: { className?: string }) => (
  <svg
    className={cn('animate-spin', className)}
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
)

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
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
          'inline-flex items-center justify-center',
          'transition-all duration-200',
          'focus:outline-none focus:ring-2 focus:ring-emerald-400/50 focus:ring-offset-2 focus:ring-offset-[#0a0a0f]',
          'disabled:cursor-not-allowed',
          // Variant
          variants[variant],
          // Size
          sizes[size],
          // Full width
          fullWidth && 'w-full',
          // Custom
          className
        )}
        {...props}
      >
        {/* Loading Spinner */}
        {isLoading && (
          <LoadingSpinner
            className={cn(
              size === 'sm' && 'w-3.5 h-3.5',
              size === 'md' && 'w-4 h-4',
              size === 'lg' && 'w-5 h-5',
              size === 'xl' && 'w-6 h-6'
            )}
          />
        )}

        {/* Left Icon */}
        {!isLoading && leftIcon && (
          <span className="flex-shrink-0">{leftIcon}</span>
        )}

        {/* Text */}
        <span>
          {isLoading && loadingText ? loadingText : children}
        </span>

        {/* Right Icon */}
        {!isLoading && rightIcon && (
          <span className="flex-shrink-0">{rightIcon}</span>
        )}
      </button>
    )
  }
)

Button.displayName = 'Button'

/**
 * Icon Button - For icon-only buttons
 */
export interface IconButtonProps extends Omit<ButtonProps, 'leftIcon' | 'rightIcon' | 'loadingText'> {
  'aria-label': string
  icon: ReactNode
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, size = 'md', icon, ...props }, ref) => {
    const iconSizes = {
      sm: 'w-8 h-8',
      md: 'w-10 h-10',
      lg: 'w-12 h-12',
      xl: 'w-14 h-14',
    }

    return (
      <Button
        ref={ref}
        className={cn(
          iconSizes[size],
          'p-0 !rounded-full',
          className
        )}
        size={size}
        {...props}
      >
        {icon}
      </Button>
    )
  }
)

IconButton.displayName = 'IconButton'

/**
 * Connect Wallet Button - Specialized for wallet connection
 */
export interface ConnectWalletButtonProps extends Omit<ButtonProps, 'children'> {
  isConnected?: boolean
  address?: string
  onConnect?: () => void
  onDisconnect?: () => void
}

export const ConnectWalletButton = forwardRef<HTMLButtonElement, ConnectWalletButtonProps>(
  (
    {
      isConnected = false,
      address,
      onConnect,
      onDisconnect,
      className,
      ...props
    },
    ref
  ) => {
    if (isConnected && address) {
      return (
        <Button
          ref={ref}
          variant="secondary"
          onClick={onDisconnect}
          className={cn('font-mono', className)}
          leftIcon={
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
          }
          {...props}
        >
          {address.slice(0, 6)}...{address.slice(-4)}
        </Button>
      )
    }

    return (
      <Button
        ref={ref}
        variant="primary"
        onClick={onConnect}
        className={className}
        leftIcon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        }
        {...props}
      >
        Connect Wallet
      </Button>
    )
  }
)

ConnectWalletButton.displayName = 'ConnectWalletButton'

export default Button
