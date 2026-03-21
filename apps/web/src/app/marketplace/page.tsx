'use client'

import dynamic from 'next/dynamic'
import { Header, Container } from '@/components/layout'
import { GuardianCardSkeleton } from '@/components/nft'
import { PixelCard } from '@/components/ui/pixel'
import { KIOSK_FEES } from '@/hooks/useKiosk'

// Dynamic import with SSR disabled to prevent hydration issues with wallet hooks
const MarketplaceContent = dynamic(
  () => import('./MarketplaceContent').then((mod) => mod.MarketplaceContent),
  {
    ssr: false,
    loading: () => (
      <>
        {/* Header */}
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="font-[var(--font-pixel)] text-[14px] sm:text-[16px] md:text-[20px] uppercase tracking-wider text-[var(--ui-bone)] mb-2 sm:mb-3">
            Marketplace
          </h1>
          <p className="font-[var(--font-pixel)] text-[8px] sm:text-[10px] text-[var(--esmeralda-bright)]">
            Trade Guardians with {KIOSK_FEES.TOTAL_FEE_BPS / 100}% fees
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

        {/* Loading Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <GuardianCardSkeleton key={i} />
          ))}
        </div>
      </>
    ),
  }
)

export default function MarketplacePage() {
  return (
    <div className="w-full min-h-screen flex flex-col">
      <Header />

      <main className="w-full flex-1 pt-20 sm:pt-24 pb-16 sm:pb-20">
        <Container>
          <MarketplaceContent />
        </Container>
      </main>
    </div>
  )
}
