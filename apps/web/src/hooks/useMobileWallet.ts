/**
 * Mobile Wallet Detection Hook
 * Detects mobile devices, wallet apps, and provides deep linking utilities
 *
 * Key limitations:
 * - Standard mobile browsers CANNOT detect SUI wallets
 * - Users must either:
 *   1. Use wallet's embedded browser (Slush, Sui Wallet app)
 *   2. Use deep links to open wallet app
 *   3. Use zkLogin (web-based, no wallet needed)
 */

'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useWallets } from '@mysten/dapp-kit-react'

// Supported SUI mobile wallets with their deep link schemes
export const SUI_MOBILE_WALLETS = {
  slush: {
    name: 'Slush',
    scheme: 'slush://',
    iosStore: 'https://apps.apple.com/app/slush-wallet/id6504464870',
    androidStore: 'https://play.google.com/store/apps/details?id=app.slush',
    supportsZkLogin: true,
  },
  suiWallet: {
    name: 'Sui Wallet',
    scheme: 'suiwallet://',
    iosStore: 'https://apps.apple.com/app/sui-wallet/id6476572140',
    androidStore: 'https://play.google.com/store/apps/details?id=com.sui.wallet',
    supportsZkLogin: false,
  },
  suiet: {
    name: 'Suiet',
    scheme: 'suiet://',
    iosStore: 'https://apps.apple.com/app/suiet-sui-wallet/id6444946628',
    androidStore: 'https://play.google.com/store/apps/details?id=io.suiet.wallet',
    supportsZkLogin: false,
  },
} as const

export type MobileWalletId = keyof typeof SUI_MOBILE_WALLETS

export interface MobileWalletState {
  // Device detection
  isMobile: boolean
  isIOS: boolean
  isAndroid: boolean
  isTouchDevice: boolean

  // Wallet detection
  isInWalletBrowser: boolean
  detectedWalletBrowser: string | null
  hasAvailableWallets: boolean
  availableWalletCount: number

  // UI preferences
  preferredUIMode: 'standard' | 'mobile-prompt' | 'wallet-browser'

  // Actions
  openInWallet: (walletId: MobileWalletId) => void
  openAppStore: (walletId: MobileWalletId) => void
  getCurrentDappUrl: () => string
}

/**
 * Detect if running on a mobile device
 */
function detectMobile(): { isMobile: boolean; isIOS: boolean; isAndroid: boolean } {
  if (typeof window === 'undefined') {
    return { isMobile: false, isIOS: false, isAndroid: false }
  }

  const userAgent = navigator.userAgent || navigator.vendor || ''

  const isIOS = /iPad|iPhone|iPod/.test(userAgent) && !(window as unknown as { MSStream?: unknown }).MSStream
  const isAndroid = /Android/i.test(userAgent)
  const isMobile =
    isIOS ||
    isAndroid ||
    /webOS|BlackBerry|IEMobile|Opera Mini/i.test(userAgent) ||
    (window.innerWidth <= 768 && 'ontouchstart' in window)

  return { isMobile, isIOS, isAndroid }
}

/**
 * Detect if running inside a wallet's embedded browser
 */
function detectWalletBrowser(): { isInWalletBrowser: boolean; walletName: string | null } {
  if (typeof window === 'undefined') {
    return { isInWalletBrowser: false, walletName: null }
  }

  const userAgent = navigator.userAgent.toLowerCase()

  // Check for known wallet browser signatures
  if (userAgent.includes('slush') || userAgent.includes('stashed')) {
    return { isInWalletBrowser: true, walletName: 'Slush' }
  }
  if (userAgent.includes('suiwallet') || userAgent.includes('sui wallet')) {
    return { isInWalletBrowser: true, walletName: 'Sui Wallet' }
  }
  if (userAgent.includes('suiet')) {
    return { isInWalletBrowser: true, walletName: 'Suiet' }
  }

  // Check if wallets are immediately available (indicates wallet browser)
  // In standard browsers, wallets array would be empty on mobile
  if (typeof window !== 'undefined' && 'sui' in window) {
    return { isInWalletBrowser: true, walletName: 'Unknown Wallet' }
  }

  return { isInWalletBrowser: false, walletName: null }
}

/**
 * Detect touch device capability
 */
function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false

  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches
  )
}

/**
 * Hook for mobile wallet detection and interaction
 */
export function useMobileWallet(): MobileWalletState {
  const wallets = useWallets()
  const deepLinkTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [state, setState] = useState<{
    isMobile: boolean
    isIOS: boolean
    isAndroid: boolean
    isTouchDevice: boolean
    isInWalletBrowser: boolean
    detectedWalletBrowser: string | null
  }>({
    isMobile: false,
    isIOS: false,
    isAndroid: false,
    isTouchDevice: false,
    isInWalletBrowser: false,
    detectedWalletBrowser: null,
  })

  // Detect device on mount and cleanup timeout on unmount
  useEffect(() => {
    const { isMobile, isIOS, isAndroid } = detectMobile()
    const { isInWalletBrowser, walletName } = detectWalletBrowser()
    const isTouchDevice = detectTouchDevice()

    setState({
      isMobile,
      isIOS,
      isAndroid,
      isTouchDevice,
      isInWalletBrowser,
      detectedWalletBrowser: walletName,
    })

    return () => {
      if (deepLinkTimeoutRef.current) {
        clearTimeout(deepLinkTimeoutRef.current)
      }
    }
  }, [])

  // Get current dApp URL for deep linking
  const getCurrentDappUrl = useCallback((): string => {
    if (typeof window === 'undefined') return ''
    return window.location.href
  }, [])

  // Open dApp in wallet's embedded browser
  const openInWallet = useCallback(
    (walletId: MobileWalletId) => {
      const wallet = SUI_MOBILE_WALLETS[walletId]
      if (!wallet) return

      // Clear any previous timeout
      if (deepLinkTimeoutRef.current) {
        clearTimeout(deepLinkTimeoutRef.current)
      }

      const dappUrl = encodeURIComponent(getCurrentDappUrl())
      const deepLink = `${wallet.scheme}browser?url=${dappUrl}`

      // Try to open deep link
      window.location.href = deepLink

      // Fallback check after timeout (if deep link fails)
      deepLinkTimeoutRef.current = setTimeout(() => {
        if (document.visibilityState === 'visible') {
          // Deep link didn't work, user is still here
          // Could show a modal asking if they want to download the app
        }
      }, 2000)
    },
    [getCurrentDappUrl]
  )

  // Open app store for wallet
  const openAppStore = useCallback(
    (walletId: MobileWalletId) => {
      const wallet = SUI_MOBILE_WALLETS[walletId]
      if (!wallet) return

      const storeUrl = state.isIOS ? wallet.iosStore : wallet.androidStore
      window.open(storeUrl, '_blank')
    },
    [state.isIOS]
  )

  // Determine preferred UI mode
  const preferredUIMode = (() => {
    if (state.isInWalletBrowser) return 'wallet-browser' as const
    if (state.isMobile && wallets.length === 0) return 'mobile-prompt' as const
    return 'standard' as const
  })()

  return {
    // Device detection
    isMobile: state.isMobile,
    isIOS: state.isIOS,
    isAndroid: state.isAndroid,
    isTouchDevice: state.isTouchDevice,

    // Wallet detection
    isInWalletBrowser: state.isInWalletBrowser,
    detectedWalletBrowser: state.detectedWalletBrowser,
    hasAvailableWallets: wallets.length > 0,
    availableWalletCount: wallets.length,

    // UI preferences
    preferredUIMode,

    // Actions
    openInWallet,
    openAppStore,
    getCurrentDappUrl,
  }
}

/**
 * Helper hook for simple mobile detection
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const { isMobile: detected } = detectMobile()
    setIsMobile(detected)

    // Also listen for resize (tablet rotation, etc.)
    const handleResize = () => {
      const { isMobile: newDetected } = detectMobile()
      setIsMobile(newDetected)
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return isMobile
}

/**
 * Helper hook for touch device detection
 */
export function useIsTouchDevice(): boolean {
  const [isTouch, setIsTouch] = useState(false)

  useEffect(() => {
    setIsTouch(detectTouchDevice())
  }, [])

  return isTouch
}
