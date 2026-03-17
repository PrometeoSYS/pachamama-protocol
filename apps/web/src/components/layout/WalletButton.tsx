'use client'

import dynamic from 'next/dynamic'

// Dynamic import to avoid SSR issues with wallet components
const ConnectButton = dynamic(
  () => import('@mysten/dapp-kit-react/ui').then((mod) => mod.ConnectButton),
  { ssr: false }
)

export function WalletButton() {
  return <ConnectButton />
}
