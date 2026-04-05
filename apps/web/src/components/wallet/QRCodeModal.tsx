/**
 * QR Code Modal for Mobile Wallet Connection
 *
 * Shows a QR code that mobile users can scan from their wallet app
 * to open the dApp in the wallet's embedded browser.
 *
 * Flow:
 * 1. Desktop user clicks "Show QR Code"
 * 2. Modal shows QR with current page URL
 * 3. Mobile user scans with wallet app
 * 4. dApp opens in wallet's browser with full wallet access
 */

'use client'

import { useState, useEffect, useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { SUI_MOBILE_WALLETS, type MobileWalletId } from '@/hooks/useMobileWallet'

interface QRCodeModalProps {
  isOpen: boolean
  onClose: () => void
  url?: string // Custom URL, defaults to current page
}

export function QRCodeModal({ isOpen, onClose, url }: QRCodeModalProps) {
  const [currentUrl, setCurrentUrl] = useState('')
  const [selectedWallet, setSelectedWallet] = useState<MobileWalletId>('slush')
  const [copied, setCopied] = useState(false)
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current)
      }
    }
  }, [])

  // Get current URL on client
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentUrl(url || window.location.href)
    }
  }, [url])

  // Generate deep link URL for selected wallet
  const getDeepLinkUrl = (walletId: MobileWalletId): string => {
    const wallet = SUI_MOBILE_WALLETS[walletId]
    const encodedUrl = encodeURIComponent(currentUrl)
    return `${wallet.scheme}browser?url=${encodedUrl}`
  }

  // Copy URL to clipboard
  const copyUrl = async () => {
    // Clear any existing timeout
    if (copyTimeoutRef.current) {
      clearTimeout(copyTimeoutRef.current)
    }

    let success = false

    try {
      await navigator.clipboard.writeText(currentUrl)
      success = true
    } catch {
      // Fallback for older browsers
      try {
        const textArea = document.createElement('textarea')
        textArea.value = currentUrl
        textArea.style.position = 'fixed'
        textArea.style.opacity = '0'
        document.body.appendChild(textArea)
        textArea.select()
        success = document.execCommand('copy')
        document.body.removeChild(textArea)
      } catch {
        success = false
      }
    }

    if (success) {
      setCopied(true)
      copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-sm bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] shadow-[8px_8px_0_0_var(--ui-void)]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b-2 border-[var(--ui-slate)]">
          <h2 className="font-pixel text-[12px] text-[var(--oro-sun)] uppercase">
            Scan to Connect
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-white transition-colors"
            aria-label="Close"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        </div>

        {/* Wallet selector */}
        <div className="p-4 border-b-2 border-[var(--ui-slate)]">
          <div className="text-[8px] font-pixel text-[var(--ui-ash)] uppercase mb-2">
            Select Wallet
          </div>
          <div className="flex gap-2">
            {(Object.keys(SUI_MOBILE_WALLETS) as MobileWalletId[]).map((walletId) => {
              const wallet = SUI_MOBILE_WALLETS[walletId]
              const isSelected = selectedWallet === walletId

              return (
                <button
                  key={walletId}
                  onClick={() => setSelectedWallet(walletId)}
                  className={`
                    flex-1 py-2 px-3
                    font-pixel text-[8px] uppercase
                    border-2 transition-colors
                    ${isSelected
                      ? 'border-[var(--esmeralda-sacred)] bg-[var(--esmeralda-dark)]/30 text-[var(--esmeralda-bright)]'
                      : 'border-[var(--ui-slate)] text-[var(--ui-bone)] hover:border-[var(--ui-ash)]'
                    }
                  `}
                >
                  {wallet.name}
                </button>
              )
            })}
          </div>
        </div>

        {/* QR Code */}
        <div className="p-6 flex flex-col items-center">
          <div className="bg-white p-4 rounded-sm">
            <QRCodeSVG
              value={getDeepLinkUrl(selectedWallet)}
              size={200}
              level="M"
              includeMargin={false}
              bgColor="#FFFFFF"
              fgColor="#000000"
            />
          </div>

          {/* Instructions */}
          <div className="mt-4 text-center">
            <p className="text-[10px] text-[var(--ui-bone)] mb-2">
              Scan with <span className="text-[var(--esmeralda-bright)]">{SUI_MOBILE_WALLETS[selectedWallet].name}</span> app
            </p>
            <p className="text-[9px] text-[var(--ui-muted)]">
              Open wallet → Scanner/Browser → Scan QR
            </p>
          </div>
        </div>

        {/* URL section */}
        <div className="p-4 border-t-2 border-[var(--ui-slate)]">
          <div className="text-[8px] font-pixel text-[var(--ui-ash)] uppercase mb-2">
            Or copy URL manually
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={currentUrl}
              className="flex-1 px-3 py-2 bg-[var(--ui-void)] border-2 border-[var(--ui-slate)] text-[10px] text-[var(--ui-bone)] font-mono truncate"
            />
            <button
              onClick={copyUrl}
              className={`
                px-4 py-2 font-pixel text-[8px] uppercase
                border-2 transition-colors
                ${copied
                  ? 'border-[var(--esmeralda-sacred)] bg-[var(--esmeralda-sacred)] text-black'
                  : 'border-[var(--ui-slate)] text-[var(--ui-bone)] hover:border-[var(--esmeralda-sacred)]'
                }
              `}
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Download links */}
        <div className="p-4 border-t-2 border-[var(--ui-slate)] bg-[var(--ui-void)]/50">
          <div className="text-[8px] font-pixel text-[var(--ui-ash)] uppercase mb-2">
            Don&apos;t have {SUI_MOBILE_WALLETS[selectedWallet].name}?
          </div>
          <div className="flex gap-2">
            <a
              href={SUI_MOBILE_WALLETS[selectedWallet].iosStore}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-2 px-3 bg-[var(--ui-stone)] border-2 border-[var(--ui-slate)] text-[8px] font-pixel text-[var(--ui-bone)] uppercase text-center hover:border-[var(--ui-ash)] transition-colors"
            >
              App Store
            </a>
            <a
              href={SUI_MOBILE_WALLETS[selectedWallet].androidStore}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-2 px-3 bg-[var(--ui-stone)] border-2 border-[var(--ui-slate)] text-[8px] font-pixel text-[var(--ui-bone)] uppercase text-center hover:border-[var(--ui-ash)] transition-colors"
            >
              Play Store
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * QR Code Button - Trigger for the modal
 */
interface QRCodeButtonProps {
  className?: string
}

export function QRCodeButton({ className = '' }: QRCodeButtonProps) {
  const [showModal, setShowModal] = useState(false)

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className={`
          inline-flex items-center gap-2
          px-3 py-2 min-h-[44px]
          bg-[var(--ui-stone)] border-2 border-[var(--ui-slate)]
          font-pixel text-[8px] text-[var(--ui-bone)] uppercase
          hover:border-[var(--esmeralda-sacred)] hover:text-[var(--esmeralda-bright)]
          transition-colors
          ${className}
        `}
        title="Show QR code for mobile wallet"
      >
        <QRIcon />
        <span className="hidden sm:inline">QR Code</span>
      </button>

      <QRCodeModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
      />
    </>
  )
}

/**
 * Simple QR icon (pixel style)
 */
function QRIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      {/* Top-left block */}
      <rect x="0" y="0" width="6" height="6" />
      <rect x="2" y="2" width="2" height="2" fill="var(--ui-stone)" />

      {/* Top-right block */}
      <rect x="10" y="0" width="6" height="6" />
      <rect x="12" y="2" width="2" height="2" fill="var(--ui-stone)" />

      {/* Bottom-left block */}
      <rect x="0" y="10" width="6" height="6" />
      <rect x="2" y="12" width="2" height="2" fill="var(--ui-stone)" />

      {/* Center pattern */}
      <rect x="8" y="8" width="2" height="2" />
      <rect x="12" y="8" width="2" height="2" />
      <rect x="8" y="12" width="2" height="2" />
      <rect x="14" y="10" width="2" height="2" />
      <rect x="10" y="14" width="2" height="2" />
    </svg>
  )
}

export default QRCodeModal
