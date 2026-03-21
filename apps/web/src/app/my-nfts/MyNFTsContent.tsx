'use client'

import Link from 'next/link'
import { WalletButton } from '@/components/layout/WalletButton'
import { GuardianCard, GuardianCardSkeleton } from '@/components/nft'
import { useMyGuardians } from '@/hooks/useGuardians'
import { useCurrentAccount } from '@mysten/dapp-kit-react'
import { useIsMounted } from '@/hooks/useIsMounted'
import { PixelButton } from '@/components/ui/pixel'

export function MyNFTsContent() {
  const isMounted = useIsMounted()
  const account = useCurrentAccount()
  const { data: guardians, isLoading } = useMyGuardians(account?.address)

  // Wait for client-side mount to avoid SSR hydration issues with wallet hooks
  if (!isMounted) {
    return (
      <div className="text-center py-20">
        <div className="w-8 h-8 border-4 border-[var(--esmeralda-bright)] border-t-transparent animate-spin mx-auto" />
        <p className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-ash)] mt-4 uppercase">Loading...</p>
      </div>
    )
  }

  return (
    <div>
      {/* Header - Pixel Style */}
      <div className="text-center mb-12">
        <h1 className="font-[var(--font-pixel)] text-[16px] sm:text-[20px] uppercase tracking-wider text-[var(--ui-bone)] mb-3 text-shadow-deep">
          My Guardians
        </h1>
        <p className="font-[var(--font-pixel)] text-[10px] text-[var(--esmeralda-bright)]">
          {account
            ? `${guardians?.length ?? 0} GUARDIANS IN WALLET`
            : 'CONNECT WALLET TO VIEW NFTS'}
        </p>
      </div>

      {/* Content */}
      {!account ? (
        <div className="text-center py-20 bg-[var(--ui-stone)] border-4 border-[var(--ui-slate)] shadow-[4px_4px_0_0_var(--ui-void)] max-w-md mx-auto">
          <div className="text-6xl mb-4">🔗</div>
          <div className="font-[var(--font-pixel)] text-[12px] uppercase text-[var(--ui-bone)] mb-2">Connect Your Wallet</div>
          <div className="font-[var(--font-pixel-alt)] text-sm text-[var(--ui-ash)] mb-6">
            Connect your SUI wallet to view and manage your Guardians
          </div>
          <WalletButton />
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <GuardianCardSkeleton key={i} />
          ))}
        </div>
      ) : guardians && guardians.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {guardians.map((guardian) => (
            <GuardianCard key={guardian.objectId} guardian={guardian} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-[var(--ui-stone)] border-4 border-[var(--ui-slate)] shadow-[4px_4px_0_0_var(--ui-void)] max-w-md mx-auto">
          <div className="text-6xl mb-4">🦙</div>
          <div className="font-[var(--font-pixel)] text-[12px] uppercase text-[var(--ui-bone)] mb-2">No Guardians Yet</div>
          <div className="font-[var(--font-pixel-alt)] text-sm text-[var(--ui-ash)] mb-6">
            You don't have any Guardians. Mint your first one!
          </div>
          <Link href="/mint">
            <PixelButton variant="primary" size="lg">
              Mint Guardian
            </PixelButton>
          </Link>
        </div>
      )}
    </div>
  )
}
