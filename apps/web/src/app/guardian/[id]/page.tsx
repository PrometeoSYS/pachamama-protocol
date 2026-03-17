'use client'

import { use } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Header, Container } from '@/components/layout'
import { useGuardian } from '@/hooks/useGuardians'
import { getLineageByName } from '@/config'
import { formatAddress, getExplorerUrl, parseDNA, getGuardianImageUrl, getEvolutionImageUrl } from '@/lib/utils'

interface PageProps {
  params: Promise<{ id: string }>
}

export default function GuardianDetailPage({ params }: PageProps) {
  const { id } = use(params)
  const { data: guardian, isLoading, error } = useGuardian(id)

  if (isLoading) {
    return (
      <div className="w-full min-h-screen flex flex-col">
        <Header />
        <main className="w-full flex-1 pt-24 pb-16">
          <Container maxWidth="4xl">
            <div className="animate-pulse">
              <div className="h-96 bg-white/5 rounded-xl mb-6" />
              <div className="h-8 bg-white/5 rounded w-1/3 mb-4" />
              <div className="h-4 bg-white/5 rounded w-1/2" />
            </div>
          </Container>
        </main>
      </div>
    )
  }

  if (error || !guardian) {
    return (
      <div className="w-full min-h-screen flex flex-col">
        <Header />
        <main className="w-full flex-1 pt-24 pb-16">
          <Container maxWidth="4xl" className="text-center">
            <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-8">
              <div className="text-6xl mb-4">🔍</div>
              <h1 className="text-2xl font-bold mb-4">Guardian Not Found</h1>
              <p className="text-gray-400 mb-6">
                This Guardian doesn't exist or has been transferred.
              </p>
              <Link
                href="/collection"
                className="inline-block px-6 py-3 bg-emerald-400 text-black font-semibold rounded-xl hover:bg-emerald-300 transition-colors"
              >
                Back to Collection
              </Link>
            </div>
          </Container>
        </main>
      </div>
    )
  }

  const lineageConfig = getLineageByName(guardian.lineage)
  const lineageColor = lineageConfig?.color ?? '#ffffff'
  const dnaTraits = parseDNA(guardian.dna)
  const birthDate = new Date(guardian.birthTimestamp).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

  return (
    <div className="w-full min-h-screen flex flex-col">
      <Header />

      <main className="w-full flex-1 pt-24 pb-20">
        <Container maxWidth="5xl">
          {/* Back link */}
          <Link
            href="/collection"
            className="text-gray-400 hover:text-emerald-400 mb-6 inline-flex items-center gap-2 transition-colors"
          >
            ← Back to Collection
          </Link>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Image */}
            <div className="aspect-square rounded-2xl relative overflow-hidden border border-white/10 bg-[#12121a]">
              <Image
                src={getGuardianImageUrl(guardian.number, guardian.lineage)}
                alt={`${guardian.name} - ${guardian.lineage} Guardian #${guardian.number}`}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 50vw"
                priority
              />

              {/* Lineage Badge */}
              <div
                className="absolute top-4 left-4 px-4 py-2 rounded-full font-bold text-sm shadow-lg"
                style={{
                  background: lineageColor,
                  color: guardian.lineage === 'LOTUS' || guardian.lineage === 'ALTUS' ? '#000' : '#fff',
                }}
              >
                {guardian.lineage}
              </div>

              {/* Generation Badge */}
              <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full font-medium text-sm bg-black/60 text-white backdrop-blur-sm">
                Gen {guardian.generation}
              </div>

              {/* Staked Badge */}
              {guardian.isStaked && (
                <div className="absolute bottom-4 right-4 px-4 py-2 rounded-full font-bold text-sm bg-emerald-400 text-black">
                  Staked
                </div>
              )}

              {/* Number overlay */}
              <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded-full font-bold text-sm bg-black/60 text-white backdrop-blur-sm">
                #{String(guardian.number).padStart(4, '0')}
              </div>
            </div>

            {/* Info */}
            <div className="space-y-6">
              {/* Title */}
              <div>
                <h1 className="text-4xl font-bold mb-2">{guardian.name}</h1>
                <p className="text-gray-400">
                  Guardian #{String(guardian.number).padStart(4, '0')}
                </p>
              </div>

              {/* Lineage Description */}
              <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5">
                <h3 className="text-sm text-gray-400 mb-1">Lineage</h3>
                <p className="font-bold text-xl" style={{ color: lineageColor }}>
                  {guardian.lineage}
                </p>
                <p className="text-sm text-gray-400 mt-2">
                  {lineageConfig?.description ?? 'Ancient Guardian of Pachamama'}
                </p>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5">
                  <h3 className="text-sm text-gray-400 mb-1">Generation</h3>
                  <p className="font-bold text-2xl">{guardian.generation}</p>
                </div>
                <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5">
                  <h3 className="text-sm text-gray-400 mb-1">Evolution</h3>
                  <p className="font-bold text-2xl">Stage {guardian.evolutionStage}</p>
                </div>
                <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5">
                  <h3 className="text-sm text-gray-400 mb-1">Birth Date</h3>
                  <p className="font-bold text-lg">{birthDate}</p>
                </div>
                <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5">
                  <h3 className="text-sm text-gray-400 mb-1">KAWSAY</h3>
                  <p className="font-bold text-2xl text-emerald-400">
                    {guardian.kawsayGenerated.toString()}
                  </p>
                </div>
              </div>

              {/* DNA Traits */}
              <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5">
                <h3 className="text-sm text-gray-400 mb-4">DNA Traits</h3>
                <div className="grid grid-cols-5 gap-3">
                  {[
                    { name: 'Power', value: dnaTraits.power, color: '#e74c3c' },
                    { name: 'Wisdom', value: dnaTraits.wisdom, color: '#3498db' },
                    { name: 'Harmony', value: dnaTraits.harmony, color: '#2ecc71' },
                    { name: 'Spirit', value: dnaTraits.spirit, color: '#9b59b6' },
                    { name: 'Rarity', value: dnaTraits.rarity, color: '#f1c40f' },
                  ].map((trait) => (
                    <div key={trait.name} className="text-center">
                      <div
                        className="text-2xl font-bold"
                        style={{ color: trait.color }}
                      >
                        {trait.value}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">{trait.name}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-4">
                <a
                  href={getExplorerUrl('object', guardian.objectId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 px-6 bg-white/5 border border-white/10 font-semibold rounded-xl hover:bg-white/10 transition-colors text-center"
                >
                  View on Explorer
                </a>
              </div>

              {/* Object ID */}
              <div className="text-sm text-gray-500">
                <span>Object ID: </span>
                <a
                  href={getExplorerUrl('object', guardian.objectId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-gray-400 hover:text-emerald-400 transition-colors"
                >
                  {formatAddress(guardian.objectId, 8)}
                </a>
              </div>
            </div>
          </div>
        </Container>
      </main>

      <footer className="w-full border-t border-white/10 py-6">
        <Container className="text-center text-gray-500 text-sm">
          Pachamama Protocol © 2025
        </Container>
      </footer>
    </div>
  )
}
