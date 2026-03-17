'use client'

import Link from 'next/link'
import { WalletButton } from '@/components/layout/WalletButton'
import { GuardianCard, GuardianCardSkeleton } from '@/components/nft'
import { useMyGuardians } from '@/hooks/useGuardians'
import { useCurrentAccount } from '@mysten/dapp-kit-react'

export function MyNFTsContent() {
  const account = useCurrentAccount()
  const { data: guardians, isLoading } = useMyGuardians(account?.address)

  return (
    <div>
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-3">My Guardians</h1>
        <p className="text-gray-400">
          {account
            ? `${guardians?.length ?? 0} Guardians in your wallet`
            : 'Connect wallet to view your NFTs'}
        </p>
      </div>

      {/* Content */}
      {!account ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🔗</div>
          <div className="text-xl font-semibold mb-2">Connect Your Wallet</div>
          <div className="text-gray-400 mb-6">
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
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🦙</div>
          <div className="text-xl font-semibold mb-2">No Guardians Yet</div>
          <div className="text-gray-400 mb-6">
            You don't have any Guardians. Mint your first one!
          </div>
          <Link
            href="/mint"
            className="inline-block px-6 py-3 bg-emerald-400 text-black font-semibold rounded-xl"
          >
            Mint Guardian
          </Link>
        </div>
      )}
    </div>
  )
}
