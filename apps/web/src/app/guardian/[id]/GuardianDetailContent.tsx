'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Header, Container } from '@/components/layout'
import { useGuardian, useMyGuardians } from '@/hooks/useGuardians'
import { useCurrentAccount } from '@mysten/dapp-kit-react'
import { getLineageByName } from '@/config'
import { formatAddress, getExplorerUrl, parseDNA, getDynamicGuardianImageUrl } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { HelpTooltip, Web3Terms } from '@/components/ui/Tooltip'
import { Modal } from '@/components/ui/Modal'
import { HibernationCard, HibernationBadge } from '@/components/nft/HibernationCard'
import { formatKawsay, calculateDailyRate } from '@/hooks/useKawsay'
import { GuardianTabs, TabPanel, HealthTab, GenesTab, ArtifactsTab, type TabConfig } from '@/components/guardian'

interface GuardianDetailContentProps {
  id: string
}

const GUARDIAN_TABS: TabConfig[] = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'health', label: 'Health', icon: '💚' },
  { id: 'genes', label: 'Genes', icon: '🧬' },
  { id: 'artifacts', label: 'Artifacts', icon: '🔮' },
]

export function GuardianDetailContent({ id }: GuardianDetailContentProps) {
  const { data: guardian, isLoading, error } = useGuardian(id)
  const account = useCurrentAccount()
  const { data: myGuardians } = useMyGuardians(account?.address)
  const [showTraitsModal, setShowTraitsModal] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')

  // Check if current user owns this Guardian by verifying it's in their owned objects
  const isOwner = useMemo(() => {
    if (!account || !myGuardians || !id) return false
    return myGuardians.some(g => g.objectId === id)
  }, [account, myGuardians, id])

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
                This Guardian doesn&apos;t exist or has been transferred.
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

  // Memoize trait display data to prevent re-creation on each render
  const traitDisplayData = useMemo(() => [
    { name: 'Power', value: dnaTraits.power, color: '#e74c3c' },
    { name: 'Wisdom', value: dnaTraits.wisdom, color: '#3498db' },
    { name: 'Harmony', value: dnaTraits.harmony, color: '#2ecc71' },
    { name: 'Spirit', value: dnaTraits.spirit, color: '#9b59b6' },
    { name: 'Rarity', value: dnaTraits.rarity, color: '#f1c40f' },
  ], [dnaTraits.power, dnaTraits.wisdom, dnaTraits.harmony, dnaTraits.spirit, dnaTraits.rarity])

  return (
    <div className="w-full min-h-screen flex flex-col">
      <Header />

      <main className="w-full flex-1 pt-20 sm:pt-24 pb-16 sm:pb-20">
        <Container maxWidth="5xl">
          {/* Back link */}
          <Link
            href="/collection"
            className="text-gray-400 hover:text-emerald-400 mb-4 sm:mb-6 inline-flex items-center gap-2 transition-colors text-sm"
          >
            ← Back to Collection
          </Link>

          <div className="grid md:grid-cols-2 gap-6 sm:gap-8">
            {/* Image - Dynamic from on-chain DNA */}
            <div className="space-y-4">
              <div className="aspect-square rounded-2xl relative overflow-hidden border border-white/10 bg-[#12121a]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getDynamicGuardianImageUrl(guardian.objectId)}
                  alt={`${guardian.name} - ${guardian.lineage} Guardian #${guardian.number}`}
                  className="w-full h-full object-cover"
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
                    Hibernating
                  </div>
                )}

                {/* Number overlay */}
                <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded-full font-bold text-sm bg-black/60 text-white backdrop-blur-sm">
                  #{String(guardian.number).padStart(4, '0')}
                </div>
              </div>

              {/* Quick Actions for Owner */}
              {isOwner && (
                <div className="space-y-3">
                  <Link href="/tinkuy" className="block">
                    <Button variant="secondary" fullWidth leftIcon={<span>🥚</span>} disabled={guardian.isStaked}>
                      {guardian.isStaked ? 'Awaken First' : 'Use in Tinkuy'}
                    </Button>
                  </Link>
                </div>
              )}

              {/* Hibernation Card for Owner */}
              {isOwner && (
                <HibernationCard guardian={guardian} />
              )}
            </div>

            {/* Info */}
            <div className="space-y-4 sm:space-y-6">
              {/* Title */}
              <div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1 sm:mb-2">{guardian.name}</h1>
                <p className="text-gray-400 text-sm sm:text-base">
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
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div className="bg-[#1a1a24] border border-white/10 rounded-xl sm:rounded-2xl p-3 sm:p-5">
                  <h3 className="text-xs sm:text-sm text-gray-400 mb-1">Generation</h3>
                  <p className="font-bold text-xl sm:text-2xl">{guardian.generation}</p>
                </div>
                <div className="bg-[#1a1a24] border border-white/10 rounded-xl sm:rounded-2xl p-3 sm:p-5">
                  <h3 className="text-xs sm:text-sm text-gray-400 mb-1">Evolution</h3>
                  <p className="font-bold text-xl sm:text-2xl">Stage {guardian.evolutionStage}</p>
                </div>
                <div className="bg-[#1a1a24] border border-white/10 rounded-xl sm:rounded-2xl p-3 sm:p-5">
                  <h3 className="text-xs sm:text-sm text-gray-400 mb-1">Birth Date</h3>
                  <p className="font-bold text-sm sm:text-lg">{birthDate}</p>
                </div>
                <div className="bg-[#1a1a24] border border-white/10 rounded-xl sm:rounded-2xl p-3 sm:p-5">
                  <h3 className="text-xs sm:text-sm text-gray-400 mb-1">Daily Rate</h3>
                  <p className="font-bold text-xl sm:text-2xl text-emerald-400">
                    {formatKawsay(calculateDailyRate(guardian.lineage, guardian.evolutionStage))}
                    <span className="text-xs sm:text-sm text-gray-400 ml-1">/day</span>
                  </p>
                </div>
              </div>

              {/* DNA Traits */}
              <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5">
                <h3 className="text-sm text-gray-400 mb-4">DNA Traits</h3>
                <div className="grid grid-cols-5 gap-3">
                  {traitDisplayData.map((trait) => (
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

              {/* KAWSAY Earnings */}
              <div className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border border-emerald-500/20 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm text-gray-400 flex items-center gap-1.5">
                    Total KAWSAY Generated
                    <HelpTooltip content={Web3Terms.kawsay} />
                  </h3>
                  {isOwner && (
                    <Link href="/kawsay">
                      <Button size="sm" variant="primary">
                        Manage KAWSAY
                      </Button>
                    </Link>
                  )}
                </div>
                <p className="font-bold text-3xl text-emerald-400">
                  {formatKawsay(guardian.kawsayGenerated)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {guardian.isStaked && <HibernationBadge isHibernating={true} daysStaked={30} size="sm" />}
                  {!guardian.isStaked && 'Generating at base rate'}
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-4">
                <a
                  href={getExplorerUrl('object', guardian.objectId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 px-6 bg-white/5 border border-white/10 font-semibold rounded-xl hover:bg-white/10 transition-colors text-center inline-flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  Explorer
                </a>
                <button
                  onClick={() => setShowTraitsModal(true)}
                  className="flex-1 py-3 px-6 bg-white/5 border border-white/10 font-semibold rounded-xl hover:bg-white/10 transition-colors text-center inline-flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  Full DNA
                </button>
              </div>

              {/* Object ID */}
              <div className="text-sm text-gray-500 space-y-1">
                <div>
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
                {guardian.parentA && (
                  <div>
                    <span>Parent 1: </span>
                    <Link
                      href={`/guardian/${guardian.parentA}`}
                      className="font-mono text-gray-400 hover:text-emerald-400 transition-colors"
                    >
                      {formatAddress(guardian.parentA, 6)}
                    </Link>
                  </div>
                )}
                {guardian.parentB && (
                  <div>
                    <span>Parent 2: </span>
                    <Link
                      href={`/guardian/${guardian.parentB}`}
                      className="font-mono text-gray-400 hover:text-emerald-400 transition-colors"
                    >
                      {formatAddress(guardian.parentB, 6)}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Management Tabs */}
          {isOwner && (
            <div className="mt-8 sm:mt-12">
              <GuardianTabs
                tabs={GUARDIAN_TABS}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                className="mb-6"
              />

              <TabPanel isActive={activeTab === 'overview'}>
                <div className="text-center py-8 text-[var(--ui-ash)]">
                  <p>Scroll up to see Guardian overview</p>
                </div>
              </TabPanel>

              <TabPanel isActive={activeTab === 'health'}>
                <HealthTab guardianId={id} isOwner={isOwner} />
              </TabPanel>

              <TabPanel isActive={activeTab === 'genes'}>
                <GenesTab guardianId={id} isOwner={isOwner} />
              </TabPanel>

              <TabPanel isActive={activeTab === 'artifacts'}>
                <ArtifactsTab guardianId={id} isOwner={isOwner} />
              </TabPanel>
            </div>
          )}
        </Container>
      </main>

      {/* DNA Modal */}
      <Modal
        isOpen={showTraitsModal}
        onClose={() => setShowTraitsModal(false)}
        title="Guardian DNA"
        description="64 bytes of unique on-chain data"
        size="lg"
      >
        <div className="space-y-4">
          <div className="bg-[#12121a] rounded-xl p-4 font-mono text-xs text-gray-400 break-all">
            {guardian.dna || 'DNA not available'}
          </div>
          <div className="grid grid-cols-5 gap-4 text-center">
            {traitDisplayData.map((trait) => (
              <div key={trait.name} className="bg-[#12121a] rounded-xl p-3">
                <div
                  className="text-2xl font-bold"
                  style={{ color: trait.color }}
                >
                  {trait.value}
                </div>
                <div className="text-xs text-gray-500 mt-1">{trait.name}</div>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <footer className="w-full border-t border-white/10 py-6">
        <Container className="text-center text-gray-500 text-sm">
          Pachamama Protocol © 2025
        </Container>
      </footer>
    </div>
  )
}
