'use client'

/**
 * Modal Component
 *
 * Pixel art styled modal with animations and accessibility.
 * Used for confirmations, details, and important interactions.
 */

import { useEffect, useCallback, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  description?: string
  children: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  showCloseButton?: boolean
  closeOnBackdrop?: boolean
  closeOnEscape?: boolean
  className?: string
}

const sizes = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  full: 'max-w-4xl',
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  size = 'md',
  showCloseButton = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  className,
}: ModalProps) {
  // Handle escape key
  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (closeOnEscape && e.key === 'Escape') {
        onClose()
      }
    },
    [closeOnEscape, onClose]
  )

  // Handle backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (closeOnBackdrop && e.target === e.currentTarget) {
      onClose()
    }
  }

  // Add/remove event listeners
  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [isOpen, handleEscape])

  if (!isOpen) return null

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={handleBackdropClick}
    >
      {/* Backdrop - Pixel style with dithered effect */}
      <div
        className={cn(
          'absolute inset-0 bg-black/80',
          'animate-in fade-in duration-100'
        )}
        style={{
          // Pixel dither pattern
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='4'%3E%3Crect x='0' y='0' width='2' height='2' fill='%23000000' fill-opacity='0.3'/%3E%3Crect x='2' y='2' width='2' height='2' fill='%23000000' fill-opacity='0.3'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Modal - Pixel frame */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
        aria-describedby={description ? 'modal-description' : undefined}
        className={cn(
          'relative w-full',
          sizes[size],
          'bg-[var(--ui-stone)]',
          'border-4 border-[var(--ui-slate)]',
          // Pixel raised effect
          'shadow-[inset_-4px_-4px_0_0_rgba(0,0,0,0.3),inset_4px_4px_0_0_rgba(255,255,255,0.1),8px_8px_0_0_rgba(0,0,0,0.5)]',
          'animate-in fade-in zoom-in-95 duration-100',
          className
        )}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between p-4 border-b-4 border-[var(--ui-slate)]">
            <div>
              {title && (
                <h2
                  id="modal-title"
                  className="font-[var(--font-pixel)] text-[12px] uppercase tracking-wider text-[var(--ui-bone)]"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p
                  id="modal-description"
                  className="mt-2 font-[var(--font-pixel-alt)] text-sm text-[var(--ui-ash)]"
                >
                  {description}
                </p>
              )}
            </div>

            {showCloseButton && (
              <button
                onClick={onClose}
                className={cn(
                  'p-2 -m-1 ml-4',
                  'text-[var(--ui-ash)] hover:text-[var(--esmeralda-bright)]',
                  'border-4 border-transparent',
                  'hover:border-[var(--ui-slate)] hover:bg-[var(--ui-night)]',
                  'transition-all duration-[50ms]'
                )}
                aria-label="Close modal"
              >
                {/* Pixel X icon */}
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor">
                  <rect x="2" y="6" width="12" height="4" />
                  <rect x="6" y="2" width="4" height="12" />
                  <rect x="3" y="3" width="4" height="4" />
                  <rect x="9" y="3" width="4" height="4" />
                  <rect x="3" y="9" width="4" height="4" />
                  <rect x="9" y="9" width="4" height="4" />
                </svg>
              </button>
            )}
          </div>
        )}

        {/* Content */}
        <div className="p-4">
          {children}
        </div>
      </div>
    </div>
  )

  // Use portal to render at document root
  if (typeof window === 'undefined') return null

  return createPortal(modalContent, document.body)
}

/**
 * Confirmation Modal
 * Pixel-styled modal for confirmations
 */
interface ConfirmModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  variant?: 'danger' | 'warning' | 'default'
  isLoading?: boolean
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'default',
  isLoading = false,
}: ConfirmModalProps) {
  const variantStyles = {
    danger: cn(
      'bg-red-600 border-red-400 text-white',
      'shadow-[inset_-4px_-4px_0_0_rgb(127,29,29),inset_4px_4px_0_0_rgb(248,113,113),4px_4px_0_0_rgba(0,0,0,0.5)]',
      'hover:bg-red-500'
    ),
    warning: cn(
      'bg-[var(--oro-inca)] border-[var(--oro-sun)] text-[var(--ui-void)]',
      'shadow-[inset_-4px_-4px_0_0_var(--oro-antique),inset_4px_4px_0_0_var(--oro-light),4px_4px_0_0_rgba(0,0,0,0.5)]',
      'hover:bg-[var(--oro-sun)]'
    ),
    default: cn(
      'bg-[var(--esmeralda-sacred)] border-[var(--esmeralda-bright)] text-[var(--ui-void)]',
      'shadow-[inset_-4px_-4px_0_0_var(--esmeralda-dark),inset_4px_4px_0_0_var(--esmeralda-mint),4px_4px_0_0_rgba(0,0,0,0.5)]',
      'hover:bg-[var(--esmeralda-bright)]'
    ),
  }

  const iconStyles = {
    danger: 'bg-red-500/20 border-red-500 text-red-400',
    warning: 'bg-[var(--oro-inca)]/20 border-[var(--oro-inca)] text-[var(--oro-sun)]',
    default: 'bg-[var(--esmeralda-sacred)]/20 border-[var(--esmeralda-sacred)] text-[var(--esmeralda-bright)]',
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <div className="text-center">
        {/* Pixel Icon */}
        <div
          className={cn(
            'mx-auto w-12 h-12 flex items-center justify-center mb-4',
            'border-4',
            iconStyles[variant]
          )}
        >
          {variant === 'danger' ? (
            // Pixel warning triangle
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
              <rect x="11" y="6" width="2" height="8" />
              <rect x="11" y="16" width="2" height="2" />
              <rect x="4" y="18" width="16" height="2" />
              <rect x="6" y="16" width="2" height="2" />
              <rect x="16" y="16" width="2" height="2" />
              <rect x="8" y="14" width="2" height="2" />
              <rect x="14" y="14" width="2" height="2" />
              <rect x="10" y="4" width="4" height="2" />
            </svg>
          ) : (
            // Pixel question mark
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
              <rect x="8" y="4" width="8" height="2" />
              <rect x="6" y="6" width="2" height="2" />
              <rect x="16" y="6" width="2" height="4" />
              <rect x="14" y="10" width="2" height="2" />
              <rect x="12" y="12" width="2" height="2" />
              <rect x="11" y="14" width="2" height="2" />
              <rect x="11" y="18" width="2" height="2" />
            </svg>
          )}
        </div>

        {/* Title */}
        <h3 className="font-[var(--font-pixel)] text-[12px] uppercase tracking-wider text-[var(--ui-bone)] mb-2">
          {title}
        </h3>

        {/* Message */}
        <p className="font-[var(--font-pixel-alt)] text-sm text-[var(--ui-ash)] mb-6">
          {message}
        </p>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={isLoading}
            className={cn(
              'flex-1 px-4 py-3',
              'font-[var(--font-pixel)] text-[10px] uppercase tracking-wider',
              'border-4 border-[var(--ui-slate)]',
              'bg-[var(--ui-night)] text-[var(--ui-bone)]',
              'shadow-[inset_-4px_-4px_0_0_rgba(0,0,0,0.3),inset_4px_4px_0_0_rgba(255,255,255,0.1),4px_4px_0_0_rgba(0,0,0,0.5)]',
              'hover:border-[var(--esmeralda-sacred)] hover:text-[var(--esmeralda-bright)]',
              'active:translate-x-1 active:translate-y-1 active:shadow-[inset_4px_4px_0_0_rgba(0,0,0,0.3)]',
              'transition-all duration-[50ms]',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={cn(
              'flex-1 px-4 py-3',
              'font-[var(--font-pixel)] text-[10px] uppercase tracking-wider',
              'border-4',
              'active:translate-x-1 active:translate-y-1 active:shadow-[inset_4px_4px_0_0_rgba(0,0,0,0.3)]',
              'transition-all duration-[50ms]',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              variantStyles[variant]
            )}
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="pixel-blink">...</span>
              </span>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default Modal
