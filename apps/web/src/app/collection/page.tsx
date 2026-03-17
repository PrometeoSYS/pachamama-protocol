'use client'

import { useState } from 'react'
import { Header, Container } from '@/components/layout'
import { GuardianCard, GuardianCardSkeleton } from '@/components/nft'
import { useAllGuardians } from '@/hooks/useGuardians'
import { useCollection } from '@/hooks/useCollection'
import { LINEAGE_FILTERS, COLLECTION } from '@/config'

export default function CollectionPage() {
  const [filter, setFilter] = useState<typeof LINEAGE_FILTERS[number]>('ALL')
  const { data: guardians, isLoading } = useAllGuardians(100)
  const { data: collection } = useCollection()

  const filteredGuardians = guardians?.filter(
    (g) => filter === 'ALL' || g.lineage === filter
  )

  return (
    <div className="w-full min-h-screen flex flex-col">
      <Header />

      <main className="w-full flex-1 pt-24 pb-20">
        <Container>
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-3">Collection Gallery</h1>
            <p className="text-gray-400">
              {collection?.currentSupply ?? 0} / {COLLECTION.MAX_SUPPLY} Guardians minted
            </p>
          </div>

          {/* Filters */}
          <div className="flex justify-center gap-2 mb-10 flex-wrap">
            {LINEAGE_FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-5 py-2.5 rounded-xl font-medium text-sm transition-colors ${
                  filter === f
                    ? 'bg-emerald-400 text-black'
                    : 'bg-white/5 border border-white/10 hover:bg-white/10'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Grid */}
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <GuardianCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredGuardians && filteredGuardians.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-5">
              {filteredGuardians.map((guardian) => (
                <GuardianCard key={guardian.objectId} guardian={guardian} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">🔍</div>
              <div className="text-xl font-semibold mb-2">No Guardians Found</div>
              <div className="text-gray-400">
                {filter === 'ALL' ? 'No guardians minted yet.' : `No ${filter} guardians found.`}
              </div>
            </div>
          )}
        </Container>
      </main>

      <footer className="w-full border-t border-white/10 py-6">
        <Container className="text-center text-gray-500 text-sm">
          {COLLECTION.NAME} © 2025
        </Container>
      </footer>
    </div>
  )
}
