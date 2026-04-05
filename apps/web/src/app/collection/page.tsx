'use client'

import { useState, useMemo } from 'react'
import { Header, Container } from '@/components/layout'
import { GuardianCard, GuardianCardSkeleton } from '@/components/nft'
import { useAllGuardians } from '@/hooks/useGuardians'
import { useCollection } from '@/hooks/useCollection'
import { LINEAGE_FILTERS, COLLECTION } from '@/config'
import { PixelButton, PixelCard, PixelProgress } from '@/components/ui/pixel'

export default function CollectionPage() {
  const [filter, setFilter] = useState<typeof LINEAGE_FILTERS[number]>('ALL')
  const { data: guardians, isLoading } = useAllGuardians(100)
  const { data: collection } = useCollection()

  const filteredGuardians = useMemo(
    () => guardians?.filter((g) => filter === 'ALL' || g.lineage === filter),
    [guardians, filter]
  )

  const minted = collection?.currentSupply ?? 0

  return (
    <div className="w-full min-h-screen flex flex-col">
      <Header />

      <main className="w-full flex-1 pt-20 sm:pt-24 pb-16 sm:pb-20">
        <Container>
          {/* Header */}
          <div className="text-center mb-8 sm:mb-12">
            <h1 className="font-[var(--font-pixel)] text-[14px] sm:text-[16px] md:text-[20px] uppercase tracking-wider text-[var(--ui-bone)] mb-2 sm:mb-3">
              Collection Gallery
            </h1>
            <p className="font-[var(--font-pixel)] text-[8px] sm:text-[10px] text-[var(--esmeralda-bright)]">
              {minted} / {COLLECTION.MAX_SUPPLY} Guardians minted
            </p>

            {/* Progress bar */}
            <div className="max-w-[200px] sm:max-w-xs mx-auto mt-3 sm:mt-4">
              <PixelProgress
                value={minted}
                max={COLLECTION.MAX_SUPPLY}
                variant="esmeralda"
                size="sm"
              />
            </div>
          </div>

          {/* Filters - Pixel Style */}
          <div className="flex justify-center gap-1.5 sm:gap-2 mb-6 sm:mb-10 flex-wrap px-2">
            {LINEAGE_FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`
                  px-2 sm:px-4 py-1.5 sm:py-2
                  font-[var(--font-pixel)] text-[6px] sm:text-[8px] uppercase tracking-wider
                  border-2 sm:border-4
                  transition-all duration-[50ms]
                  min-h-[36px] sm:min-h-[44px]
                  ${
                    filter === f
                      ? 'bg-[var(--esmeralda-sacred)] text-[var(--ui-void)] border-[var(--esmeralda-bright)] shadow-[inset_-2px_-2px_0_0_var(--esmeralda-dark),inset_2px_2px_0_0_var(--esmeralda-mint)]'
                      : 'bg-[var(--ui-stone)] text-[var(--ui-bone)] border-[var(--ui-slate)] hover:border-[var(--esmeralda-sacred)] hover:text-[var(--esmeralda-bright)]'
                  }
                `}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Grid */}
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <GuardianCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredGuardians && filteredGuardians.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-5">
              {filteredGuardians.map((guardian, i) => (
                <div
                  key={guardian.objectId}
                  className="fade-in"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <GuardianCard guardian={guardian} />
                </div>
              ))}
            </div>
          ) : (
            <PixelCard variant="inset" className="text-center py-10 sm:py-16">
              <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">🔍</div>
              <div className="font-[var(--font-pixel)] text-[10px] sm:text-[12px] uppercase tracking-wider text-[var(--ui-bone)] mb-2">
                No Guardians Found
              </div>
              <div className="font-[var(--font-pixel-alt)] text-xs sm:text-sm text-[var(--ui-ash)]">
                {filter === 'ALL' ? 'No guardians minted yet.' : `No ${filter} guardians found.`}
              </div>
            </PixelCard>
          )}
        </Container>
      </main>

      <footer className="w-full border-t-4 border-[var(--ui-slate)] py-4 sm:py-6">
        <Container className="text-center font-[var(--font-pixel)] text-[6px] sm:text-[8px] text-[var(--ui-ash)] uppercase tracking-wider">
          {COLLECTION.NAME} © 2025
        </Container>
      </footer>
    </div>
  )
}
