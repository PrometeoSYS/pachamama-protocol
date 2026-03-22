/**
 * Mobile Wallet Prompt Component
 * Shown to mobile users who can't connect via standard browser
 *
 * Provides options to:
 * 1. Open dApp in wallet's embedded browser (recommended)
 * 2. Download wallet app
 * 3. Use zkLogin (coming soon)
 */

'use client'

import { useState } from 'react'
import { useMobileWallet, SUI_MOBILE_WALLETS, type MobileWalletId } from '@/hooks/useMobileWallet'

interface MobileWalletPromptProps {
  onClose?: () => void
  className?: string
}

export function MobileWalletPrompt({ onClose, className = '' }: MobileWalletPromptProps) {
  const { isIOS, openInWallet, openAppStore } = useMobileWallet()
  const [selectedWallet, setSelectedWallet] = useState<MobileWalletId | null>(null)

  const walletOptions: MobileWalletId[] = ['slush', 'suiWallet', 'suiet']

  const handleOpenInWallet = (walletId: MobileWalletId) => {
    setSelectedWallet(walletId)
    openInWallet(walletId)
  }

  const handleDownload = (walletId: MobileWalletId) => {
    openAppStore(walletId)
  }

  return (
    <div className={`mobile-wallet-prompt ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-pixel text-[12px] text-[var(--oro-sun)] uppercase">
          Connect Wallet
        </h3>
        {onClose && (
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-white"
            aria-label="Close"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        )}
      </div>

      {/* Info message */}
      <div className="bg-[var(--ui-void)] border-2 border-[var(--ui-slate)] p-3 mb-4">
        <p className="text-[12px] text-[var(--ui-muted)] leading-relaxed">
          To connect on mobile, open this page in your wallet&apos;s browser.
        </p>
      </div>

      {/* Wallet options */}
      <div className="space-y-2">
        {walletOptions.map((walletId) => {
          const wallet = SUI_MOBILE_WALLETS[walletId]
          const isSelected = selectedWallet === walletId

          return (
            <div
              key={walletId}
              className={`
                border-2 p-3
                ${isSelected ? 'border-[var(--esmeralda-sacred)] bg-[var(--esmeralda-dark)]/20' : 'border-[var(--ui-slate)]'}
                transition-colors
              `}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <WalletIcon walletId={walletId} />
                  <div>
                    <span className="font-pixel text-[10px] text-white uppercase">
                      {wallet.name}
                    </span>
                    {wallet.supportsZkLogin && (
                      <span className="ml-2 text-[8px] text-[var(--esmeralda-bright)] uppercase">
                        + zkLogin
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleOpenInWallet(walletId)}
                    className="btn btn-sm bg-[var(--esmeralda-sacred)] text-black font-pixel text-[8px] uppercase px-3 py-1"
                  >
                    Open
                  </button>
                  <button
                    onClick={() => handleDownload(walletId)}
                    className="btn btn-sm bg-[var(--ui-slate)] text-white font-pixel text-[8px] uppercase px-3 py-1"
                  >
                    {isIOS ? 'App Store' : 'Play Store'}
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Instructions */}
      <div className="mt-4 pt-4 border-t border-[var(--ui-slate)]">
        <h4 className="font-pixel text-[8px] text-[var(--ui-muted)] uppercase mb-2">
          How to Connect:
        </h4>
        <ol className="text-[11px] text-[var(--ui-muted)] space-y-1 list-decimal list-inside">
          <li>Tap &quot;Open&quot; to launch wallet app</li>
          <li>Find the browser/dApp section</li>
          <li>This page will load inside the wallet</li>
          <li>Tap &quot;Connect Wallet&quot; to proceed</li>
        </ol>
      </div>

      {/* Slush zkLogin option */}
      <div className="mt-4 p-3 bg-[var(--oro-antique)]/10 border-2 border-[var(--oro-inca)]">
        <div className="flex items-start gap-2">
          <span className="text-[var(--oro-sun)] text-[16px]">*</span>
          <div>
            <p className="font-pixel text-[8px] text-[var(--oro-sun)] uppercase mb-1">
              No Wallet? Use zkLogin
            </p>
            <p className="text-[10px] text-[var(--oro-light)]">
              Slush supports login with Google - no seed phrase needed!
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Wallet icon component
 */
function WalletIcon({ walletId }: { walletId: MobileWalletId }) {
  // Simple colored squares as wallet icons (pixel style)
  const colors: Record<MobileWalletId, string> = {
    slush: 'var(--esmeralda-bright)',
    suiWallet: '#6FBCF0',
    suiet: '#FF6B6B',
  }

  return (
    <div
      className="w-8 h-8 border-2 border-[var(--ui-slate)]"
      style={{ backgroundColor: colors[walletId] }}
    />
  )
}

/**
 * Compact mobile wallet button
 * Shows a single button that opens the prompt
 */
export function MobileWalletButton({ className = '' }: { className?: string }) {
  const [showPrompt, setShowPrompt] = useState(false)

  return (
    <>
      <button
        onClick={() => setShowPrompt(true)}
        className={`
          btn bg-[var(--esmeralda-sacred)] text-black
          font-pixel text-[10px] uppercase
          px-4 py-2 min-h-[44px]
          border-4 border-[var(--esmeralda-bright)]
          shadow-[4px_4px_0_0_var(--ui-void)]
          active:translate-x-1 active:translate-y-1 active:shadow-none
          ${className}
        `}
      >
        Connect Wallet
      </button>

      {showPrompt && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/80"
            onClick={() => setShowPrompt(false)}
          />

          {/* Prompt modal */}
          <div className="relative w-full sm:max-w-md bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] p-4 m-4 sm:m-0 shadow-[8px_8px_0_0_var(--ui-void)]">
            <MobileWalletPrompt onClose={() => setShowPrompt(false)} />
          </div>
        </div>
      )}
    </>
  )
}

export default MobileWalletPrompt
