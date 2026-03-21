'use client'

import { useState, useEffect } from 'react'
import { useNetworkStatus } from '@/hooks/useNetworkStatus'
import { PixelCard, PixelButton } from '@/components/ui/pixel'

/**
 * Offline banner - shows when user loses internet connection
 * Uses client-side only rendering to avoid hydration mismatch
 */
export function OfflineBanner() {
  const [mounted, setMounted] = useState(false)
  const { isOnline, rpcHealthy, checkHealth } = useNetworkStatus()

  // Only render on client to avoid hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Don't render on server or if online
  if (!mounted || (isOnline && rpcHealthy)) return null

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] bg-[var(--lineage-ignis)] border-b-4 border-[var(--ui-night)] px-4 py-3">
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 bg-[var(--ui-night)] animate-pulse" />
          <span className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-night)] uppercase">
            {!isOnline ? 'No Internet Connection' : 'Blockchain Unavailable'}
          </span>
        </div>
        <PixelButton
          variant="secondary"
          size="sm"
          onClick={() => checkHealth()}
        >
          Retry
        </PixelButton>
      </div>
    </div>
  )
}

/**
 * Full-page offline state
 */
export function OfflineState({ onRetry }: { onRetry?: () => void }) {
  const { checkHealth } = useNetworkStatus()

  const handleRetry = async () => {
    const healthy = await checkHealth()
    if (healthy && onRetry) {
      onRetry()
    }
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <PixelCard variant="elevated" className="max-w-md w-full text-center">
        <div className="py-8 px-4">
          {/* Pixel WiFi Icon */}
          <div className="w-16 h-16 mx-auto mb-6 relative">
            <svg viewBox="0 0 32 32" className="w-full h-full text-[var(--ui-ash)]">
              {/* WiFi waves */}
              <rect x="14" y="26" width="4" height="4" fill="currentColor" />
              <rect x="10" y="20" width="4" height="4" fill="currentColor" opacity="0.6" />
              <rect x="18" y="20" width="4" height="4" fill="currentColor" opacity="0.6" />
              <rect x="6" y="14" width="4" height="4" fill="currentColor" opacity="0.4" />
              <rect x="22" y="14" width="4" height="4" fill="currentColor" opacity="0.4" />
              <rect x="2" y="8" width="4" height="4" fill="currentColor" opacity="0.2" />
              <rect x="26" y="8" width="4" height="4" fill="currentColor" opacity="0.2" />
              {/* X mark */}
              <rect x="8" y="10" width="4" height="4" fill="var(--lineage-ignis)" />
              <rect x="12" y="14" width="4" height="4" fill="var(--lineage-ignis)" />
              <rect x="16" y="18" width="4" height="4" fill="var(--lineage-ignis)" />
              <rect x="20" y="10" width="4" height="4" fill="var(--lineage-ignis)" />
              <rect x="16" y="10" width="4" height="4" fill="var(--lineage-ignis)" />
              <rect x="12" y="18" width="4" height="4" fill="var(--lineage-ignis)" />
            </svg>
          </div>

          <h2 className="font-[var(--font-pixel)] text-[14px] text-[var(--ui-bone)] uppercase mb-3">
            Connection Lost
          </h2>
          <p className="font-[var(--font-pixel-alt)] text-sm text-[var(--ui-ash)] mb-6">
            Unable to connect to the blockchain network. Please check your internet connection and try again.
          </p>

          <div className="space-y-3">
            <PixelButton
              variant="primary"
              size="lg"
              fullWidth
              onClick={handleRetry}
            >
              Try Again
            </PixelButton>

            <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)] uppercase">
              Tip: Check if other websites load
            </div>
          </div>
        </div>
      </PixelCard>
    </div>
  )
}

/**
 * Network error display for inline errors
 */
export function NetworkErrorDisplay({
  error,
  onRetry,
  compact = false,
}: {
  error: Error
  onRetry?: () => void
  compact?: boolean
}) {
  const isOffline = error.message.includes('Failed to fetch') ||
    error.message.includes('NetworkError') ||
    error.message.includes('DISCONNECTED')

  const isTimeout = error.message.includes('timeout')

  const getMessage = () => {
    if (isOffline) return 'No internet connection'
    if (isTimeout) return 'Request timed out'
    return 'Something went wrong'
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2 text-[var(--lineage-ignis)]">
        <div className="w-2 h-2 bg-current" />
        <span className="font-[var(--font-pixel)] text-[8px] uppercase">
          {getMessage()}
        </span>
        {onRetry && (
          <button
            onClick={onRetry}
            className="font-[var(--font-pixel)] text-[8px] text-[var(--esmeralda-bright)] uppercase hover:underline"
          >
            Retry
          </button>
        )}
      </div>
    )
  }

  return (
    <PixelCard variant="inset" className="!border-[var(--lineage-ignis)]">
      <div className="p-4 text-center">
        <div className="font-[var(--font-pixel)] text-[10px] text-[var(--lineage-ignis)] uppercase mb-2">
          {getMessage()}
        </div>
        <p className="font-[var(--font-pixel-alt)] text-xs text-[var(--ui-ash)] mb-4">
          {error.message}
        </p>
        {onRetry && (
          <PixelButton variant="secondary" size="sm" onClick={onRetry}>
            Try Again
          </PixelButton>
        )}
      </div>
    </PixelCard>
  )
}

/**
 * Loading state with network awareness
 */
export function NetworkAwareLoading({ message = 'Loading...' }: { message?: string }) {
  const { isOnline, isSlowConnection } = useNetworkStatus()

  return (
    <div className="text-center py-8">
      <div className="w-8 h-8 border-2 border-[var(--esmeralda-bright)] border-t-transparent mx-auto mb-4 animate-spin" />
      <p className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-ash)] uppercase">
        {message}
      </p>
      {isSlowConnection && (
        <p className="font-[var(--font-pixel)] text-[8px] text-[var(--oro-sun)] uppercase mt-2">
          Slow connection detected...
        </p>
      )}
      {!isOnline && (
        <p className="font-[var(--font-pixel)] text-[8px] text-[var(--lineage-ignis)] uppercase mt-2">
          Waiting for connection...
        </p>
      )}
    </div>
  )
}
