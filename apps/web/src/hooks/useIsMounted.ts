'use client'

import { useState, useEffect } from 'react'

/**
 * Hook to check if component is mounted on client side.
 * Prevents SSR hydration issues with wallet hooks from @mysten/dapp-kit-react.
 *
 * Usage:
 * ```tsx
 * const isMounted = useIsMounted()
 * if (!isMounted) return <LoadingSpinner />
 *
 * // Now safe to use useCurrentAccount(), useDAppKit(), etc.
 * ```
 */
export function useIsMounted(): boolean {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  return mounted
}
