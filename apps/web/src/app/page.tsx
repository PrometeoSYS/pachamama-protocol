'use client'

import Link from 'next/link'
import { Header, Container } from '@/components/layout'
import { GuardianCard, GuardianCardSkeleton } from '@/components/nft'
import { useCollection } from '@/hooks/useCollection'
import { useAllGuardians } from '@/hooks/useGuardians'
import { LINEAGES_ARRAY, COLLECTION } from '@/config'

export default function HomePage() {
  const { data: collection, isLoading: loadingCollection } = useCollection()
  const { data: guardians, isLoading: loadingGuardians } = useAllGuardians(8)

  const minted = collection?.currentSupply ?? 0
  const available = COLLECTION.MAX_SUPPLY - minted
  const progress = (minted / COLLECTION.MAX_SUPPLY) * 100

  return (
    <div className="w-full">
      <Header />

      {/* Hero Section */}
      <section className="w-full relative pt-32 pb-24 overflow-hidden">
        {/* Background Gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 via-transparent to-transparent pointer-events-none" />

        <Container className="relative text-center">
          <h1 className="text-4xl md:text-6xl font-extrabold mb-6">
            <span style={{ color: '#34d399', display: 'block' }}>Pachamama</span>
            <span style={{ color: '#ffffff', display: 'block' }}>Protocol</span>
          </h1>

          <p className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed">
            {COLLECTION.DESCRIPTION} on <span style={{ color: '#34d399' }}>SUI Network</span>
          </p>

          {/* CTA Buttons */}
          <div className="flex gap-4 justify-center flex-wrap mb-12">
            <Link
              href="/mint"
              className="px-8 py-4 bg-emerald-400 text-black font-bold rounded-xl hover:bg-emerald-300 transition-all hover:scale-105 shadow-lg shadow-emerald-400/20"
            >
              Mint Guardian
            </Link>
            <Link
              href="/collection"
              className="px-8 py-4 bg-white/5 border border-white/20 font-semibold rounded-xl hover:bg-white/10 transition-all hover:border-emerald-400/50"
            >
              Explore Collection
            </Link>
          </div>

          {/* Mint Progress */}
          <div className="max-w-md mx-auto">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-400">Minting Progress</span>
              <span style={{ color: '#34d399' }} className="font-semibold">
                {loadingCollection ? '...' : `${minted} / ${COLLECTION.MAX_SUPPLY}`}
              </span>
            </div>
            <div className="h-3 bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-yellow-400 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: loadingCollection ? '0%' : `${progress}%` }}
              />
            </div>
          </div>
        </Container>
      </section>

      {/* Stats Section */}
      <section className="w-full pb-16">
        <Container className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { value: String(COLLECTION.MAX_SUPPLY), label: 'Total Supply', color: '#ffffff' },
            { value: loadingCollection ? '—' : String(minted), label: 'Minted', color: '#34d399' },
            { value: loadingCollection ? '—' : String(available), label: 'Available', color: '#facc15' },
            { value: '5', label: 'Lineages', color: '#a855f7' },
          ].map((stat, i) => (
            <div
              key={i}
              className="bg-[#1a1a24] border border-white/10 rounded-2xl p-6 text-center card-hover"
            >
              <div className="text-3xl md:text-4xl font-bold" style={{ color: stat.color }}>
                {stat.value}
              </div>
              <div className="text-sm text-gray-500 uppercase tracking-wider mt-2">
                {stat.label}
              </div>
            </div>
          ))}
        </Container>
      </section>

      {/* Lineages Section */}
      <section className="w-full pb-16">
        <Container>
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl md:text-3xl font-bold">The Five Lineages</h2>
            <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent ml-6" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {LINEAGES_ARRAY.map((lineage) => {
              const count = collection?.lineageCounts?.[lineage.name.toLowerCase() as keyof typeof collection.lineageCounts] ?? 0
              return (
                <div
                  key={lineage.name}
                  className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5 text-center card-hover group"
                  style={{ borderColor: `${lineage.color}30` }}
                >
                  <div
                    className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center text-3xl transition-transform group-hover:scale-110"
                    style={{ background: `${lineage.color}20` }}
                  >
                    {lineage.icon}
                  </div>
                  <div className="font-bold text-lg" style={{ color: lineage.color }}>
                    {lineage.name}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {lineage.shortDesc}
                  </div>
                  <div className="text-sm text-gray-400 mt-2 font-medium">
                    {loadingCollection ? '...' : `${count} minted`}
                  </div>
                </div>
              )
            })}
          </div>
        </Container>
      </section>

      {/* Recent Guardians Section */}
      <section className="w-full pb-24">
        <Container>
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl md:text-3xl font-bold">Recent Guardians</h2>
            <Link
              href="/collection"
              className="text-sm font-medium hover:text-emerald-300 transition-colors flex items-center gap-1"
              style={{ color: '#34d399' }}
            >
              View All
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          {loadingGuardians ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <GuardianCardSkeleton key={i} />
              ))}
            </div>
          ) : guardians && guardians.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              {guardians.slice(0, 8).map((guardian, i) => (
                <div key={guardian.objectId} className="fade-in" style={{ animationDelay: `${i * 0.1}s` }}>
                  <GuardianCard guardian={guardian} />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-[#1a1a24] border border-white/10 rounded-2xl">
              <div className="text-6xl mb-4">🦙</div>
              <div className="text-xl font-semibold mb-2">No Guardians Yet</div>
              <div className="text-gray-400 mb-6">Be the first to mint a Guardian!</div>
              <Link
                href="/mint"
                className="inline-block px-6 py-3 bg-emerald-400 text-black font-semibold rounded-xl hover:bg-emerald-300 transition-colors"
              >
                Mint Now
              </Link>
            </div>
          )}
        </Container>
      </section>

      {/* Footer */}
      <footer className="w-full border-t border-white/10 py-8 mt-auto">
        <Container className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-400 to-emerald-400 flex items-center justify-center text-black font-bold text-sm">
              P
            </div>
            <span className="font-semibold">{COLLECTION.NAME}</span>
          </div>
          <div className="text-gray-500 text-sm">
            Built on SUI Network • Genesis Collection 2025
          </div>
        </Container>
      </footer>
    </div>
  )
}
