'use client'

import Link from 'next/link'
import { Header, Container } from '@/components/layout'
import { GuardianCard, GuardianCardSkeleton } from '@/components/nft'
import { PixelButton, PixelCard, PixelProgress } from '@/components/ui/pixel'
import { useCollection } from '@/hooks/useCollection'
import { useAllGuardians } from '@/hooks/useGuardians'
import { LINEAGES_ARRAY, COLLECTION } from '@/config'
import { Logo } from '@/components/ui'

export default function HomePage() {
  const { data: collection, isLoading: loadingCollection } = useCollection()
  const { data: guardians, isLoading: loadingGuardians } = useAllGuardians(8)

  const minted = collection?.currentSupply ?? 0
  const available = COLLECTION.MAX_SUPPLY - minted

  return (
    <div className="w-full relative">
      {/* CRT Scanlines Overlay */}
      <div className="crt-overlay" />

      <Header />

      {/* Hero Section */}
      <section className="w-full relative pt-24 sm:pt-32 pb-16 sm:pb-24 overflow-hidden dither-emerald">
        <Container className="relative text-center">
          {/* Animated Logo with glow */}
          <div className="mb-8 flex justify-center">
            <div className="pixel-pulse">
              <Logo size="xl" />
            </div>
          </div>

          {/* Title with arcade style */}
          <h1 className="arcade-title mb-4 sm:mb-6">
            <span className="block text-[var(--esmeralda-bright)] text-shadow-deep text-[20px] sm:text-[28px] md:text-[32px]">
              PACHAMAMA
            </span>
            <span className="block text-[var(--ui-bone)] text-shadow-deep text-[16px] sm:text-[20px] md:text-[24px]">
              PROTOCOL
            </span>
          </h1>

          <p className="font-[var(--font-pixel-alt)] text-sm sm:text-base md:text-lg text-[var(--ui-ash)] mb-8 sm:mb-10 max-w-2xl mx-auto text-outline px-4">
            {COLLECTION.DESCRIPTION} on{' '}
            <span className="text-[var(--esmeralda-bright)] hard-blink">SUI NETWORK</span>
          </p>

          {/* CTA Buttons - Chunky */}
          <div className="flex gap-3 sm:gap-6 justify-center flex-wrap mb-8 sm:mb-12 px-4">
            <Link href="/mint">
              <button className="nes-container px-4 sm:px-8 py-3 sm:py-4 bg-[var(--esmeralda-sacred)] border-[var(--esmeralda-bright)] text-[var(--ui-void)] font-[var(--font-pixel)] text-[10px] sm:text-[12px] uppercase tracking-wider hover:bg-[var(--esmeralda-bright)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-none cursor-pointer min-h-[44px]">
                ▶ MINT GUARDIAN
              </button>
            </Link>
            <Link href="/collection">
              <button className="nes-container px-4 sm:px-8 py-3 sm:py-4 bg-[var(--ui-stone)] border-[var(--ui-slate)] text-[var(--ui-bone)] font-[var(--font-pixel)] text-[10px] sm:text-[12px] uppercase tracking-wider hover:border-[var(--esmeralda-sacred)] hover:text-[var(--esmeralda-bright)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-none cursor-pointer min-h-[44px]">
                ◆ EXPLORE
              </button>
            </Link>
          </div>

          {/* Mint Progress - NES Style */}
          <div className="max-w-md mx-auto nes-container !p-4">
            <div className="flex justify-between font-[var(--font-pixel)] text-[10px] mb-3 uppercase">
              <span className="text-[var(--ui-ash)]">MINTING</span>
              <span className="text-[var(--esmeralda-bright)] hard-blink">
                {loadingCollection ? '...' : `${minted}/${COLLECTION.MAX_SUPPLY}`}
              </span>
            </div>
            {/* Chunky progress bar */}
            <div className="h-6 bg-[var(--ui-void)] border-4 border-[var(--ui-slate)]">
              <div
                className="h-full bg-[var(--esmeralda-sacred)] transition-none"
                style={{ width: loadingCollection ? '0%' : `${(minted / COLLECTION.MAX_SUPPLY) * 100}%` }}
              />
            </div>
          </div>
        </Container>
      </section>

      {/* Stats Section - Big chunky cards */}
      <section className="w-full pb-12 sm:pb-16 dither-checker">
        <Container className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
          {[
            { value: String(COLLECTION.MAX_SUPPLY), label: 'SUPPLY', color: 'var(--ui-bone)', icon: '■' },
            { value: loadingCollection ? '—' : String(minted), label: 'MINTED', color: 'var(--esmeralda-bright)', icon: '●' },
            { value: loadingCollection ? '—' : String(available), label: 'LEFT', color: 'var(--oro-sun)', icon: '◆' },
            { value: '5', label: 'LINEAGES', color: 'var(--lineage-umbra)', icon: '★' },
          ].map((stat, i) => (
            <div
              key={i}
              className="nes-container !p-3 sm:!p-4 text-center hover:translate-y-[-8px] active:translate-y-0"
              style={{ transition: 'transform 0.05s steps(2)' }}
            >
              <div className="text-xl sm:text-2xl mb-1 sm:mb-2" style={{ color: stat.color }}>{stat.icon}</div>
              <div className="font-[var(--font-pixel)] text-lg sm:text-2xl md:text-3xl text-shadow-deep" style={{ color: stat.color }}>
                {stat.value}
              </div>
              <div className="font-[var(--font-pixel)] text-[6px] sm:text-[8px] text-[var(--ui-ash)] uppercase tracking-wider mt-1 sm:mt-2">
                {stat.label}
              </div>
            </div>
          ))}
        </Container>
      </section>

      {/* Lineages Section */}
      <section className="w-full pb-12 sm:pb-16">
        <Container>
          <div className="flex items-center gap-2 sm:gap-4 mb-6 sm:mb-8">
            <h2 className="font-[var(--font-pixel)] text-[12px] sm:text-[14px] md:text-[16px] uppercase tracking-wider text-[var(--ui-bone)] text-shadow-deep whitespace-nowrap">
              ◆ LINEAGES ◆
            </h2>
            <div className="h-2 flex-1 bg-[var(--ui-slate)] dither-checker" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
            {LINEAGES_ARRAY.map((lineage) => {
              const count = collection?.lineageCounts?.[lineage.name.toLowerCase() as keyof typeof collection.lineageCounts] ?? 0
              return (
                <div
                  key={lineage.name}
                  className="nes-container !p-3 sm:!p-4 text-center hover:translate-y-[-4px] group"
                  style={{
                    borderColor: lineage.color,
                    transition: 'transform 0.05s steps(2)'
                  }}
                >
                  <div
                    className="w-10 h-10 sm:w-16 sm:h-16 mx-auto mb-2 sm:mb-3 flex items-center justify-center text-xl sm:text-3xl border-2 sm:border-4"
                    style={{
                      background: `${lineage.color}30`,
                      borderColor: lineage.color,
                    }}
                  >
                    {lineage.icon}
                  </div>
                  <div className="font-[var(--font-pixel)] text-[10px] sm:text-[12px] text-shadow-deep" style={{ color: lineage.color }}>
                    {lineage.name}
                  </div>
                  <div className="font-[var(--font-pixel)] text-[6px] sm:text-[8px] text-[var(--ui-ash)] mt-1 sm:mt-2 uppercase">
                    {loadingCollection ? '...' : `${count} MINTED`}
                  </div>
                </div>
              )
            })}
          </div>
        </Container>
      </section>

      {/* Recent Guardians Section */}
      <section className="w-full pb-16 sm:pb-24 dither-diagonal">
        <Container>
          <div className="flex items-center justify-between gap-4 mb-6 sm:mb-8">
            <h2 className="font-[var(--font-pixel)] text-[12px] sm:text-[14px] md:text-[16px] uppercase tracking-wider text-[var(--ui-bone)] text-shadow-deep">
              ▶ RECENT GUARDIANS
            </h2>
            <Link href="/collection">
              <button className="px-3 sm:px-4 py-2 bg-[var(--ui-stone)] border-2 sm:border-4 border-[var(--ui-slate)] font-[var(--font-pixel)] text-[8px] sm:text-[10px] text-[var(--ui-bone)] uppercase hover:border-[var(--esmeralda-sacred)] hover:text-[var(--esmeralda-bright)] shadow-[2px_2px_0_0_var(--ui-void)] sm:shadow-[4px_4px_0_0_var(--ui-void)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-none min-h-[44px] whitespace-nowrap">
                VIEW ALL →
              </button>
            </Link>
          </div>

          {loadingGuardians ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <GuardianCardSkeleton key={i} />
              ))}
            </div>
          ) : guardians && guardians.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-6">
              {guardians.slice(0, 8).map((guardian) => (
                <GuardianCard key={guardian.objectId} guardian={guardian} />
              ))}
            </div>
          ) : (
            <div className="nes-container text-center py-10 sm:py-16">
              <div className="text-4xl sm:text-6xl mb-3 sm:mb-4 sprite-bounce">🦙</div>
              <div className="font-[var(--font-pixel)] text-[12px] sm:text-[14px] uppercase tracking-wider text-[var(--ui-bone)] mb-2 text-shadow-deep">
                NO GUARDIANS YET
              </div>
              <div className="font-[var(--font-pixel-alt)] text-xs sm:text-sm text-[var(--ui-ash)] mb-4 sm:mb-6">
                Be the first to mint a Guardian!
              </div>
              <Link href="/mint">
                <button className="nes-container px-4 sm:px-6 py-2 sm:py-3 bg-[var(--esmeralda-sacred)] border-[var(--esmeralda-bright)] text-[var(--ui-void)] font-[var(--font-pixel)] text-[8px] sm:text-[10px] uppercase hover:bg-[var(--esmeralda-bright)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-none cursor-pointer min-h-[44px]">
                  MINT NOW
                </button>
              </Link>
            </div>
          )}
        </Container>
      </section>

      {/* Footer - Pixel Style */}
      <footer className="w-full border-t-4 sm:border-t-8 border-[var(--ui-slate)] py-6 sm:py-8 mt-auto dither-checker">
        <Container className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <Logo size="sm" />
            <span className="font-[var(--font-pixel)] text-[8px] sm:text-[10px] uppercase tracking-wider text-[var(--ui-bone)]">
              {COLLECTION.NAME}
            </span>
          </div>
          <div className="font-[var(--font-pixel)] text-[6px] sm:text-[8px] text-[var(--ui-ash)] uppercase tracking-wider text-center">
            ◆ BUILT ON SUI ◆ GENESIS 2025 ◆
          </div>
        </Container>
      </footer>
    </div>
  )
}
