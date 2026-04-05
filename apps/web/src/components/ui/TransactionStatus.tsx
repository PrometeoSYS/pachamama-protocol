'use client'

/**
 * Transaction Status Component
 *
 * Shows real-time transaction status with explorer links.
 * Key pattern from Web3 UX research: Transaction transparency reduces user anxiety.
 *
 * States:
 * - idle: No transaction
 * - signing: Waiting for wallet signature
 * - pending: Transaction submitted, waiting for confirmation
 * - success: Transaction confirmed
 * - error: Transaction failed
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { cn, getExplorerUrl } from '@/lib/utils'

export type TransactionState = 'idle' | 'signing' | 'pending' | 'success' | 'error'

interface TransactionStatusProps {
  state: TransactionState
  digest?: string
  error?: string
  onClose?: () => void
  className?: string
}

const stateConfig = {
  idle: {
    icon: null,
    title: '',
    color: '',
  },
  signing: {
    icon: (
      <svg className="w-6 h-6 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
      </svg>
    ),
    title: 'Awaiting Signature',
    subtitle: 'Please confirm in your wallet',
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-400/10',
    borderColor: 'border-yellow-400/30',
  },
  pending: {
    icon: (
      <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
      </svg>
    ),
    title: 'Processing Transaction',
    subtitle: 'Confirming on SUI blockchain...',
    color: 'text-blue-400',
    bgColor: 'bg-blue-400/10',
    borderColor: 'border-blue-400/30',
  },
  success: {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    title: 'Transaction Successful',
    subtitle: 'Your transaction has been confirmed',
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-400/10',
    borderColor: 'border-emerald-400/30',
  },
  error: {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    title: 'Transaction Failed',
    subtitle: 'Something went wrong',
    color: 'text-red-400',
    bgColor: 'bg-red-400/10',
    borderColor: 'border-red-400/30',
  },
}

// Map common blockchain errors to user-friendly messages
function getErrorMessage(error: string): string {
  const errorMap: Record<string, string> = {
    'InsufficientGas': 'Not enough SUI for gas fees. Please add more SUI to your wallet.',
    'InsufficientCoinBalance': 'Insufficient balance to complete this transaction.',
    'MoveAbort': 'The smart contract rejected this action.',
    'UserRejected': 'You cancelled the transaction.',
    'user rejected': 'You cancelled the transaction.',
    'MintLimitReached': 'You have reached the maximum mint limit per wallet.',
    'MintingPaused': 'Minting is currently paused.',
    'SoldOut': 'All Guardians have been minted.',
    'InvalidPrice': 'The mint price has changed. Please refresh and try again.',
  }

  for (const [key, message] of Object.entries(errorMap)) {
    if (error.toLowerCase().includes(key.toLowerCase())) {
      return message
    }
  }

  return error
}

export function TransactionStatus({
  state,
  digest,
  error,
  onClose,
  className,
}: TransactionStatusProps) {
  // Generate explorer URL dynamically based on network config
  const txExplorerUrl = digest ? getExplorerUrl('tx', digest) : ''
  const [isVisible, setIsVisible] = useState(false)
  const onCloseRef = useRef(onClose)
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Keep onClose ref updated
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    setIsVisible(state !== 'idle')
  }, [state])

  const handleClose = useCallback(() => {
    setIsVisible(false)
    closeTimeoutRef.current = setTimeout(() => {
      onCloseRef.current?.()
    }, 300)
  }, [])

  if (state === 'idle' || !isVisible) return null

  const config = stateConfig[state]
  const displayError = error ? getErrorMessage(error) : config.subtitle

  return (
    <div
      className={cn(
        'fixed bottom-4 right-4 z-50 max-w-sm w-full',
        'animate-in slide-in-from-bottom-4 fade-in duration-300',
        className
      )}
    >
      <div
        className={cn(
          'rounded-2xl border p-4',
          'backdrop-blur-xl',
          config.bgColor,
          config.borderColor
        )}
      >
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className={cn('flex-shrink-0', config.color)}>
            {config.icon}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h4 className={cn('font-semibold', config.color)}>
              {config.title}
            </h4>
            <p className="text-sm text-gray-400 mt-0.5">
              {state === 'error' ? displayError : config.subtitle}
            </p>

            {/* Transaction Hash */}
            {digest && (state === 'pending' || state === 'success') && (
              <a
                href={txExplorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 mt-2 text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                <span className="font-mono">
                  {digest.slice(0, 8)}...{digest.slice(-6)}
                </span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            )}
          </div>

          {/* Close Button */}
          {(state === 'success' || state === 'error') && onClose && (
            <button
              onClick={handleClose}
              className="flex-shrink-0 p-1 text-gray-500 hover:text-gray-300 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Progress Bar for Pending */}
        {state === 'pending' && (
          <div className="mt-3 h-1 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-blue-400 rounded-full animate-pulse w-2/3" />
          </div>
        )}
      </div>
    </div>
  )
}

export default TransactionStatus
