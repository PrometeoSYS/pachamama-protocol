'use client'

import dynamic from 'next/dynamic'

// ============================================================================
// Balance Badge Component (internal)
// ============================================================================

interface BalanceBadgeProps {
  label: string
  value: string
  color: string
  isLoading?: boolean
}

function BalanceBadge({ label, value, color, isLoading }: BalanceBadgeProps) {
  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--ui-stone)] border-4 border-[var(--ui-slate)] text-[10px] font-[var(--font-pixel)]">
      <span className={color}>{label}</span>
      <span className="text-[var(--ui-bone)]">
        {isLoading ? (
          <span className="animate-pulse">...</span>
        ) : (
          value
        )}
      </span>
    </div>
  )
}

// ============================================================================
// Internal component that uses wallet hooks
// ============================================================================

function WalletBalancesInternal() {
  // Dynamic import to avoid SSR issues
  const { useWalletBalances } = require('@/hooks/useWalletBalances')
  const { sui, kawsay, isLoading, isConnected } = useWalletBalances()

  // Don't render if not connected
  if (!isConnected) {
    return null
  }

  return (
    <div className="hidden sm:flex items-center gap-2">
      <BalanceBadge
        label="SUI"
        value={sui?.formatted ?? '0'}
        color="text-blue-400"
        isLoading={isLoading && !sui}
      />
      <BalanceBadge
        label="KWY"
        value={kawsay?.formatted ?? '0'}
        color="text-emerald-400"
        isLoading={isLoading && !kawsay}
      />
    </div>
  )
}

function WalletBalancesCompactInternal() {
  const { useWalletBalances } = require('@/hooks/useWalletBalances')
  const { sui, kawsay, isLoading, isConnected } = useWalletBalances()

  if (!isConnected) {
    return null
  }

  return (
    <div className="flex items-center gap-3 text-xs font-[var(--font-pixel)]">
      <span className="text-blue-400">
        {isLoading ? '...' : `${sui?.formatted ?? '0'} SUI`}
      </span>
      <span className="text-emerald-400">
        {isLoading ? '...' : `${kawsay?.formatted ?? '0'} KWY`}
      </span>
    </div>
  )
}

// ============================================================================
// Exported components with SSR disabled
// ============================================================================

/**
 * Displays SUI and KAWSAY balances in the header
 * Only visible when wallet is connected
 * Hidden on mobile (sm:flex)
 */
export const WalletBalances = dynamic(
  () => Promise.resolve(WalletBalancesInternal),
  { ssr: false }
)

/**
 * Compact variant for mobile/smaller spaces
 */
export const WalletBalancesCompact = dynamic(
  () => Promise.resolve(WalletBalancesCompactInternal),
  { ssr: false }
)
