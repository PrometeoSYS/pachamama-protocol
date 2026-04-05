'use client'

import { useState, useRef, useEffect } from 'react'
import { useCurrentAccount } from '@mysten/dapp-kit-react'
import { ConnectButton } from '@mysten/dapp-kit-react/ui'
import { useWalletBalances } from '@/hooks/useWalletBalances'
import { useMobileWallet } from '@/hooks/useMobileWallet'
import { formatAddress } from '@/lib/utils'
import { MobileWalletButton } from '@/components/wallet/MobileWalletPrompt'
import { QRCodeButton } from '@/components/wallet/QRCodeModal'

// ============================================================================
// WalletSection Component
// ============================================================================

/**
 * Combined wallet section with:
 * - Balances dropdown when connected
 * - Connect button when disconnected (desktop)
 * - Mobile wallet prompt when on mobile browser
 * - Clean, compact design with touch-friendly sizing
 */
export function WalletSection() {
  const account = useCurrentAccount()
  const { sui, kawsay, isLoading, refetch } = useWalletBalances()
  const { preferredUIMode, isMobile } = useMobileWallet()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close on click outside (works for both mouse and touch)
  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      const target = event.target
      if (
        dropdownRef.current &&
        target instanceof Node &&
        !dropdownRef.current.contains(target)
      ) {
        setDropdownOpen(false)
      }
    }
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('touchstart', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
        document.removeEventListener('touchstart', handleClickOutside)
      }
    }
  }, [dropdownOpen])

  // Not connected - show appropriate connect UI
  if (!account) {
    // Mobile browser without wallet detection - show mobile prompt
    if (preferredUIMode === 'mobile-prompt') {
      return <MobileWalletButton />
    }

    // Desktop or wallet browser - show standard connect button with QR option
    return (
      <div className="flex items-center gap-2">
        {/* QR Code button for mobile users scanning from desktop */}
        <QRCodeButton className="hidden sm:flex" />

        {/* Main connect button */}
        <div className="wallet-connect-btn [&_button]:!bg-[var(--esmeralda-sacred)] [&_button]:!border-4 [&_button]:!border-[var(--esmeralda-bright)] [&_button]:!text-[var(--ui-void)] [&_button]:!font-[var(--font-pixel)] [&_button]:!text-[10px] [&_button]:!uppercase [&_button]:!shadow-[4px_4px_0_0_var(--ui-void)] [&_button]:!rounded-none [&_button]:!px-4 [&_button]:!py-2 [&_button]:!min-h-[44px] [&_button]:hover:!bg-[var(--esmeralda-bright)] [&_button]:active:!translate-x-1 [&_button]:active:!translate-y-1 [&_button]:active:!shadow-none">
          <ConnectButton />
        </div>
      </div>
    )
  }

  // Connected - show wallet dropdown
  return (
    <div ref={dropdownRef} className="relative">
      {/* Wallet Button with balances - touch friendly sizing */}
      <button
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="flex items-center gap-2 px-3 py-2 min-h-[44px] bg-[var(--ui-stone)] border-4 border-[var(--ui-slate)] shadow-[4px_4px_0_0_var(--ui-void)] hover:border-[var(--esmeralda-sacred)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-none touch-manipulation"
      >
        {/* Balances - hidden on very small screens */}
        <div className="hidden sm:flex items-center gap-2 text-[10px] font-[var(--font-pixel)]">
          <span className="text-blue-400">
            {isLoading ? '...' : sui?.formatted ?? '0'}
          </span>
          <span className="text-[var(--ui-slate)]">|</span>
          <span className="text-emerald-400">
            {isLoading ? '...' : kawsay?.formatted ?? '0'}
          </span>
        </div>

        {/* Address */}
        <span className="text-[10px] font-[var(--font-pixel)] text-[var(--ui-bone)]">
          {formatAddress(account.address)}
        </span>

        {/* Dropdown indicator */}
        <svg
          className={`w-3 h-3 text-[var(--ui-ash)] transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 16 16"
        >
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="2" />
        </svg>
      </button>

      {/* Dropdown - mobile: bottom sheet, desktop: dropdown */}
      {dropdownOpen && (
        <>
          {/* Mobile backdrop */}
          {isMobile && (
            <div
              className="fixed inset-0 bg-black/60 z-40 lg:hidden"
              onClick={() => setDropdownOpen(false)}
            />
          )}
          <div className={`
            ${isMobile
              ? 'fixed bottom-0 left-0 right-0 w-full rounded-t-none z-50'
              : 'absolute top-full right-0 mt-2 w-56 z-50'
            }
            bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] shadow-[4px_4px_0_0_var(--ui-void)]
          `}>
          {/* Balances Section */}
          <div className="p-4 border-b-2 border-[var(--ui-slate)]">
            <div className="text-[8px] font-[var(--font-pixel)] text-[var(--ui-ash)] uppercase mb-3">
              Balances
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-[var(--font-pixel)] text-[var(--ui-bone)]">SUI</span>
                <span className="text-[12px] font-[var(--font-pixel)] text-blue-400">
                  {isLoading ? '...' : sui?.formatted ?? '0'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-[var(--font-pixel)] text-[var(--ui-bone)]">KAWSAY</span>
                <span className="text-[12px] font-[var(--font-pixel)] text-emerald-400">
                  {isLoading ? '...' : kawsay?.formatted ?? '0'}
                </span>
              </div>
            </div>
          </div>

          {/* Address Section */}
          <div className="p-4 border-b-2 border-[var(--ui-slate)]">
            <div className="text-[8px] font-[var(--font-pixel)] text-[var(--ui-ash)] uppercase mb-2">
              Wallet
            </div>
            <div className="text-[10px] font-mono text-[var(--ui-bone)] break-all">
              {account.address}
            </div>
          </div>

          {/* Actions */}
          <div className="p-2 safe-area-bottom">
            <button
              onClick={() => {
                refetch()
                setDropdownOpen(false)
              }}
              className="w-full px-4 py-3 min-h-[44px] text-[10px] font-[var(--font-pixel)] uppercase text-[var(--ui-bone)] hover:bg-[var(--ui-stone)] hover:text-[var(--esmeralda-bright)] transition-none text-left touch-manipulation"
            >
              ↻ Refresh Balances
            </button>
          </div>
        </div>
        </>
      )}
    </div>
  )
}
