'use client'

import { useState } from 'react'
import Link from 'next/link'
import { GuardianCardSkeleton } from '@/components/nft'
import { PixelButton, PixelCard } from '@/components/ui/pixel'
import { useMarketplaceListings, useKiosk, getFeeBreakdown, formatSuiPrice, KIOSK_FEES } from '@/hooks/useKiosk'
import { useGuardian } from '@/hooks/useGuardians'
import { useCurrentAccount } from '@mysten/dapp-kit-react'
import { LINEAGE_COLORS } from '@/config/lineages'
import type { Listing } from '@/hooks/useKiosk'

export function MarketplaceContent() {
  const { data: listings, isLoading } = useMarketplaceListings()
  const account = useCurrentAccount()

  return (
    <>
      {/* Header */}
      <div className="text-center mb-8 sm:mb-12">
        <h1 className="font-[var(--font-pixel)] text-[14px] sm:text-[16px] md:text-[20px] uppercase tracking-wider text-[var(--ui-bone)] mb-2 sm:mb-3">
          Marketplace
        </h1>
        <p className="font-[var(--font-pixel)] text-[8px] sm:text-[10px] text-[var(--esmeralda-bright)]">
          Trade Guardians with {KIOSK_FEES.TOTAL_FEE_BPS / 100}% fees ({KIOSK_FEES.ROYALTY_BPS / 100}% royalty + {KIOSK_FEES.PROTOCOL_FEE_BPS / 100}% protocol)
        </p>
      </div>

      {/* Fee Info Card */}
      <PixelCard className="max-w-2xl mx-auto mb-8 p-4">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-ash)] mb-1">Creator Royalty</div>
            <div className="font-[var(--font-pixel)] text-[12px] text-[var(--oro-inca)]">{KIOSK_FEES.ROYALTY_BPS / 100}%</div>
          </div>
          <div>
            <div className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-ash)] mb-1">Protocol Fee</div>
            <div className="font-[var(--font-pixel)] text-[12px] text-[var(--esmeralda-bright)]">{KIOSK_FEES.PROTOCOL_FEE_BPS / 100}%</div>
          </div>
          <div>
            <div className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-ash)] mb-1">Total Fees</div>
            <div className="font-[var(--font-pixel)] text-[12px] text-[var(--ui-bone)]">{KIOSK_FEES.TOTAL_FEE_BPS / 100}%</div>
          </div>
        </div>
      </PixelCard>

      {/* Listings Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <GuardianCardSkeleton key={i} />
          ))}
        </div>
      ) : listings && listings.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {listings.map((listing, i) => (
            <div
              key={listing.guardianId}
              className="fade-in"
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <ListingCard listing={listing} isOwner={listing.seller === account?.address} />
            </div>
          ))}
        </div>
      ) : (
        <PixelCard variant="inset" className="text-center py-10 sm:py-16">
          <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">🏪</div>
          <div className="font-[var(--font-pixel)] text-[10px] sm:text-[12px] uppercase tracking-wider text-[var(--ui-bone)] mb-2">
            No Listings Yet
          </div>
          <div className="font-[var(--font-pixel-alt)] text-xs sm:text-sm text-[var(--ui-ash)] mb-4">
            Be the first to list a Guardian for sale!
          </div>
          <Link href="/my-nfts">
            <PixelButton variant="primary" size="sm">
              View My Guardians
            </PixelButton>
          </Link>
        </PixelCard>
      )}
    </>
  )
}

interface ListingCardProps {
  listing: Listing
  isOwner: boolean
}

function ListingCard({ listing, isOwner }: ListingCardProps) {
  const { data: guardian, isLoading } = useGuardian(listing.guardianId)
  const { delistGuardian, isLoading: isTransacting, error } = useKiosk()
  const account = useCurrentAccount()
  const [showDetails, setShowDetails] = useState(false)

  if (isLoading || !guardian) {
    return <GuardianCardSkeleton />
  }

  const lineageColor = LINEAGE_COLORS[guardian.lineage] || '#1A7F4B'
  const fees = getFeeBreakdown(listing.price)

  return (
    <PixelCard
      className="overflow-hidden cursor-pointer transition-all hover:scale-[1.02]"
      onClick={() => setShowDetails(!showDetails)}
    >
      {/* Guardian Image Placeholder */}
      <div
        className="aspect-square bg-gradient-to-br from-[var(--ui-stone)] to-[var(--ui-night)] flex items-center justify-center text-4xl"
        style={{ borderBottom: `4px solid ${lineageColor}` }}
      >
        <span className="opacity-50">
          {guardian.lineage === 'ALTUS' && '🦅'}
          {guardian.lineage === 'UMBRA' && '🐆'}
          {guardian.lineage === 'IGNIS' && '🐉'}
          {guardian.lineage === 'LOTUS' && '🌸'}
          {guardian.lineage === 'AMARU' && '🐍'}
        </span>
      </div>

      {/* Info */}
      <div className="p-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-bone)] truncate">
            {guardian.name || `Guardian #${guardian.number}`}
          </h3>
          <span
            className="font-[var(--font-pixel)] text-[8px] px-2 py-0.5 rounded"
            style={{ backgroundColor: lineageColor + '30', color: lineageColor }}
          >
            {guardian.lineage}
          </span>
        </div>

        {/* Price */}
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)]">Price</div>
            <div className="font-[var(--font-pixel)] text-[12px] text-[var(--oro-inca)]">
              {formatSuiPrice(listing.price)} SUI
            </div>
          </div>
          <div className="text-right">
            <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)]">Gen</div>
            <div className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-bone)]">
              G{guardian.generation}
            </div>
          </div>
        </div>

        {/* Expanded Details */}
        {showDetails && (
          <div className="border-t border-[var(--ui-slate)] pt-3 space-y-2">
            <div className="grid grid-cols-2 gap-2 text-[8px]">
              <div>
                <span className="text-[var(--ui-ash)]">Royalty:</span>
                <span className="text-[var(--ui-bone)] ml-1">{fees.royalty} SUI</span>
              </div>
              <div>
                <span className="text-[var(--ui-ash)]">Protocol:</span>
                <span className="text-[var(--ui-bone)] ml-1">{fees.protocolFee} SUI</span>
              </div>
            </div>
            <div className="font-[var(--font-pixel)] text-[10px] text-[var(--esmeralda-bright)]">
              Total: {fees.total} SUI
            </div>

            {/* Actions */}
            {account?.address && (
              <div className="pt-2">
                {isOwner ? (
                  <PixelButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={(e) => {
                      e.stopPropagation()
                      delistGuardian(listing.kioskId, listing.guardianId)
                    }}
                    disabled={isTransacting}
                    isLoading={isTransacting}
                  >
                    Delist
                  </PixelButton>
                ) : (
                  <PixelButton
                    variant="gold"
                    size="sm"
                    fullWidth
                    onClick={(e) => {
                      e.stopPropagation()
                      // Note: This needs a proper coin selection UI
                      // purchaseGuardian(listing.kioskId, listing.guardianId, listing.price, coinId)
                    }}
                    disabled={isTransacting}
                  >
                    Buy Now
                  </PixelButton>
                )}
              </div>
            )}

            {error && (
              <p className="font-[var(--font-pixel)] text-[8px] text-red-400 mt-2">{error}</p>
            )}
          </div>
        )}
      </div>
    </PixelCard>
  )
}
