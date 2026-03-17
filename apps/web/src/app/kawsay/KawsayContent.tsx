'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Header, Container } from '@/components/layout'
import { Button } from '@/components/ui/Button'
import { HelpTooltip, Web3Terms } from '@/components/ui/Tooltip'
import { Modal } from '@/components/ui/Modal'
import { useCurrentAccount } from '@mysten/dapp-kit-react'
import { useMyGuardians } from '@/hooks/useGuardians'
import {
  useKawsayBalance,
  useKawsayTreasury,
  formatKawsay,
  calculateDailyRate,
  calculateEstimatedEarnings,
  getStakingTierInfo,
  KAWSAY_COSTS,
} from '@/hooks/useKawsay'
import { getLineageByName } from '@/config'
import { getDynamicGuardianImageUrl, formatAddress } from '@/lib/utils'

type TabType = 'overview' | 'guardians' | 'spend'

export function KawsayContent() {
  const account = useCurrentAccount()
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [selectedGuardian, setSelectedGuardian] = useState<string | null>(null)

  const { data: balance, isLoading: balanceLoading } = useKawsayBalance(account?.address)
  const { data: treasury, isLoading: treasuryLoading } = useKawsayTreasury()
  const { data: guardians, isLoading: guardiansLoading } = useMyGuardians(account?.address)

  const tabs: { id: TabType; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'guardians', label: 'My Guardians' },
    { id: 'spend', label: 'Spend KAWSAY' },
  ]

  return (
    <div className="w-full min-h-screen flex flex-col">
      <Header />

      <main className="w-full flex-1 pt-24 pb-20">
        <Container maxWidth="5xl">
          {/* Hero Section */}
          <div className="text-center mb-10">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              <span className="text-emerald-400">KAWSAY</span> - Life Force
            </h1>
            <p className="text-gray-400 max-w-2xl mx-auto">
              The sacred energy that flows through Pachamama. Your Guardians generate KAWSAY passively.
              Use it for breeding, evolution, rituals, and more.
            </p>
          </div>

          {/* Balance Card */}
          <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 border border-emerald-500/30 rounded-3xl p-8 mb-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 text-gray-400 mb-2">
                  <span>Your KAWSAY Balance</span>
                  <HelpTooltip content={Web3Terms.kawsay} />
                </div>
                {account ? (
                  balanceLoading ? (
                    <div className="h-12 w-48 bg-white/10 rounded animate-pulse" />
                  ) : (
                    <div className="text-5xl font-bold text-emerald-400">
                      {balance?.formatted ?? '0'}
                      <span className="text-2xl text-emerald-400/60 ml-2">KAWSAY</span>
                    </div>
                  )
                ) : (
                  <div className="text-2xl text-gray-500">Connect wallet to view</div>
                )}
              </div>

              {account && guardians && guardians.length > 0 && (
                <div className="flex flex-col items-end">
                  <div className="text-sm text-gray-400 mb-1 flex items-center gap-1">
                    Daily Generation Rate
                    <HelpTooltip content={Web3Terms.dailyRate} />
                  </div>
                  <div className="text-2xl font-bold text-white">
                    ~{formatKawsay(
                      guardians.reduce((sum, g) => sum + calculateDailyRate(g.lineage, g.evolutionStage), 0)
                    )}
                    <span className="text-lg text-gray-400 ml-1">/day</span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    From {guardians.length} Guardian{guardians.length !== 1 ? 's' : ''}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-5 py-2.5 rounded-xl font-medium transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-emerald-400 text-black'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <OverviewTab
              treasury={treasury}
              treasuryLoading={treasuryLoading}
              guardians={guardians ?? []}
            />
          )}

          {activeTab === 'guardians' && (
            <GuardiansTab
              guardians={guardians ?? []}
              guardiansLoading={guardiansLoading}
              onSelect={(id) => setSelectedGuardian(id)}
              isConnected={!!account}
            />
          )}

          {activeTab === 'spend' && (
            <SpendTab balance={balance?.balance ?? BigInt(0)} />
          )}
        </Container>
      </main>

      {/* Claim Modal */}
      <Modal
        isOpen={!!selectedGuardian}
        onClose={() => setSelectedGuardian(null)}
        title="Claim KAWSAY"
        description="Claim accumulated KAWSAY from your Guardian"
      >
        {selectedGuardian && guardians && (
          <ClaimModalContent
            guardian={guardians.find((g) => g.objectId === selectedGuardian)!}
            onClose={() => setSelectedGuardian(null)}
          />
        )}
      </Modal>

      <footer className="w-full border-t border-white/10 py-6">
        <Container className="text-center text-gray-500 text-sm">
          Pachamama Protocol - KAWSAY Management
        </Container>
      </footer>
    </div>
  )
}

interface OverviewTabProps {
  treasury: ReturnType<typeof useKawsayTreasury>['data']
  treasuryLoading: boolean
  guardians: ReturnType<typeof useMyGuardians>['data'] | []
}

function OverviewTab({ treasury, treasuryLoading, guardians }: OverviewTabProps) {
  const statsCards = [
    {
      label: 'Total Minted',
      value: treasury ? formatKawsay(treasury.totalMinted) : '---',
      icon: '🌱',
      color: 'text-emerald-400',
    },
    {
      label: 'Total Burned',
      value: treasury ? formatKawsay(treasury.totalBurned) : '---',
      icon: '🔥',
      color: 'text-orange-400',
    },
    {
      label: 'Community Pool',
      value: treasury ? formatKawsay(treasury.communityPoolBalance) : '---',
      icon: '🏛️',
      color: 'text-blue-400',
    },
    {
      label: 'Protocol Fees',
      value: treasury ? formatKawsay(treasury.totalProtocolFees) : '---',
      icon: '💎',
      color: 'text-purple-400',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Treasury Stats */}
      <div>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          Treasury Statistics
          <HelpTooltip content={Web3Terms.treasuryStats} />
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statsCards.map((stat) => (
            <div
              key={stat.label}
              className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5"
            >
              <div className="text-2xl mb-2">{stat.icon}</div>
              <div className="text-sm text-gray-400 mb-1">{stat.label}</div>
              {treasuryLoading ? (
                <div className="h-7 w-20 bg-white/10 rounded animate-pulse" />
              ) : (
                <div className={`text-xl font-bold ${stat.color}`}>{stat.value}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Generation Rates */}
      <div>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          Generation Rates by Lineage
          <HelpTooltip content={Web3Terms.evolution} />
        </h2>
        <div className="bg-[#1a1a24] border border-white/10 rounded-2xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left px-5 py-3 text-sm text-gray-400">Lineage</th>
                <th className="text-right px-5 py-3 text-sm text-gray-400">Base Rate</th>
                <th className="text-right px-5 py-3 text-sm text-gray-400 hidden md:table-cell">At Lvl 3</th>
                <th className="text-right px-5 py-3 text-sm text-gray-400 hidden md:table-cell">At Lvl 6</th>
              </tr>
            </thead>
            <tbody>
              {(['ALTUS', 'UMBRA', 'IGNIS', 'LOTUS', 'AMARU'] as const).map((lineage) => {
                const config = getLineageByName(lineage)
                return (
                  <tr key={lineage} className="border-b border-white/5 last:border-0">
                    <td className="px-5 py-4">
                      <span
                        className="font-medium"
                        style={{ color: config?.color ?? '#fff' }}
                      >
                        {lineage}
                      </span>
                    </td>
                    <td className="text-right px-5 py-4 font-mono">
                      {formatKawsay(calculateDailyRate(lineage, 1))}/day
                    </td>
                    <td className="text-right px-5 py-4 font-mono hidden md:table-cell text-gray-400">
                      {formatKawsay(calculateDailyRate(lineage, 3))}/day
                    </td>
                    <td className="text-right px-5 py-4 font-mono hidden md:table-cell text-emerald-400">
                      {formatKawsay(calculateDailyRate(lineage, 6))}/day
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Staking Bonuses */}
      <div>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          Hibernation Bonuses
          <HelpTooltip content={Web3Terms.stakingTier} />
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { days: 7, bonus: '+5%', tier: 'Bronze' },
            { days: 30, bonus: '+15%', tier: 'Silver' },
            { days: 90, bonus: '+30%', tier: 'Gold' },
            { days: 365, bonus: '+50%', tier: 'Diamond' },
          ].map((tier) => (
            <div
              key={tier.days}
              className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5 text-center"
            >
              <div className="text-2xl font-bold text-emerald-400 mb-1">{tier.bonus}</div>
              <div className="text-sm text-white font-medium">{tier.tier}</div>
              <div className="text-xs text-gray-500 mt-1">{tier.days}+ days</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

interface GuardiansTabProps {
  guardians: NonNullable<ReturnType<typeof useMyGuardians>['data']>
  guardiansLoading: boolean
  onSelect: (id: string) => void
  isConnected: boolean
}

function GuardiansTab({ guardians, guardiansLoading, onSelect, isConnected }: GuardiansTabProps) {
  if (!isConnected) {
    return (
      <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-12 text-center">
        <div className="text-5xl mb-4">🔗</div>
        <h3 className="text-xl font-bold mb-2">Connect Your Wallet</h3>
        <p className="text-gray-400 mb-6">
          Connect your wallet to see your Guardians and their KAWSAY earnings.
        </p>
      </div>
    )
  }

  if (guardiansLoading) {
    return (
      <div className="grid md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5 animate-pulse">
            <div className="flex gap-4">
              <div className="w-20 h-20 bg-white/10 rounded-xl" />
              <div className="flex-1 space-y-2">
                <div className="h-5 bg-white/10 rounded w-1/2" />
                <div className="h-4 bg-white/10 rounded w-1/3" />
                <div className="h-4 bg-white/10 rounded w-2/3" />
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (guardians.length === 0) {
    return (
      <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-12 text-center">
        <div className="text-5xl mb-4">🥚</div>
        <h3 className="text-xl font-bold mb-2">No Guardians Yet</h3>
        <p className="text-gray-400 mb-6">
          Mint your first Guardian to start generating KAWSAY.
        </p>
        <Link href="/mint">
          <Button variant="primary">Mint Guardian</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">{guardians.length} Guardian{guardians.length !== 1 ? 's' : ''}</h2>
        <Button variant="secondary" size="sm" disabled>
          Claim All (Coming Soon)
        </Button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {guardians.map((guardian) => {
          const lineageConfig = getLineageByName(guardian.lineage)
          const dailyRate = calculateDailyRate(guardian.lineage, guardian.evolutionStage)
          const stakingInfo = getStakingTierInfo(guardian.isStaked ? 30 : 0) // Simplified
          const currentEpoch = Math.floor(Date.now() / 1000 / 86400) // Rough epoch estimate
          const epochsSinceClaim = currentEpoch - Math.floor(guardian.lastClaimTime / 86400)
          const pendingKawsay = calculateEstimatedEarnings(
            guardian.lineage,
            guardian.evolutionStage,
            Math.max(0, epochsSinceClaim),
            guardian.isStaked ? 2 : 0
          )

          return (
            <div
              key={guardian.objectId}
              className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5 hover:border-emerald-500/30 transition-colors"
            >
              <div className="flex gap-4">
                {/* Image */}
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#12121a] flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getDynamicGuardianImageUrl(guardian.objectId)}
                    alt={guardian.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold truncate">{guardian.name}</span>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{
                        backgroundColor: `${lineageConfig?.color}20`,
                        color: lineageConfig?.color,
                      }}
                    >
                      {guardian.lineage}
                    </span>
                  </div>

                  <div className="text-sm text-gray-400 mb-2">
                    #{String(guardian.number).padStart(4, '0')} · Gen {guardian.generation} · Lvl {guardian.evolutionStage}
                  </div>

                  <div className="flex items-center gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Rate: </span>
                      <span className="text-emerald-400 font-medium">
                        {formatKawsay(dailyRate)}/day
                      </span>
                    </div>
                    {guardian.isStaked && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-400">
                        {stakingInfo.label}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Pending + Claim */}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/5">
                <div>
                  <div className="text-xs text-gray-500">Pending Claim</div>
                  <div className="text-lg font-bold text-emerald-400">
                    ~{formatKawsay(pendingKawsay)}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => onSelect(guardian.objectId)}
                >
                  Claim
                </Button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

interface SpendTabProps {
  balance: bigint
}

function SpendTab({ balance }: SpendTabProps) {
  const spendCategories = [
    {
      title: 'Breeding (Tinkuy)',
      icon: '🥚',
      items: [
        { name: 'Gen 0 Breeding', cost: KAWSAY_COSTS.BREEDING.G0, href: '/tinkuy' },
        { name: 'Gen 1 Breeding', cost: KAWSAY_COSTS.BREEDING.G1, href: '/tinkuy' },
        { name: 'Gen 2 Breeding', cost: KAWSAY_COSTS.BREEDING.G2, href: '/tinkuy' },
      ],
    },
    {
      title: 'Rituals',
      icon: '🌙',
      items: [
        { name: 'Offering to Pachamama', cost: KAWSAY_COSTS.RITUALS.PACHAMAMA },
        { name: 'Blessing of Inti', cost: KAWSAY_COSTS.RITUALS.INTI },
        { name: 'Grace of Quilla', cost: KAWSAY_COSTS.RITUALS.QUILLA },
        { name: 'Power of Viracocha', cost: KAWSAY_COSTS.RITUALS.VIRACOCHA },
      ],
    },
    {
      title: 'Guardian Actions',
      icon: '⚡',
      items: [
        { name: 'Rename Guardian', cost: KAWSAY_COSTS.ACTIONS.RENAME },
        { name: 'Evolve to Lvl 4', cost: KAWSAY_COSTS.ACTIONS.EVOLUTION_LVL4 },
        { name: 'Evolve to Lvl 5', cost: KAWSAY_COSTS.ACTIONS.EVOLUTION_LVL5 },
        { name: 'Evolve to Lvl 6', cost: KAWSAY_COSTS.ACTIONS.EVOLUTION_LVL6 },
        { name: 'Unlock Cosmetic', cost: KAWSAY_COSTS.ACTIONS.COSMETIC },
        { name: 'Special Blessing', cost: KAWSAY_COSTS.ACTIONS.BLESSING },
      ],
    },
  ]

  return (
    <div className="space-y-6">
      {spendCategories.map((category) => (
        <div key={category.title}>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span>{category.icon}</span>
            {category.title}
          </h2>
          <div className="bg-[#1a1a24] border border-white/10 rounded-2xl overflow-hidden">
            {category.items.map((item, idx) => {
              const canAfford = balance >= BigInt(item.cost)
              return (
                <div
                  key={item.name}
                  className={`flex items-center justify-between px-5 py-4 ${
                    idx !== category.items.length - 1 ? 'border-b border-white/5' : ''
                  }`}
                >
                  <span className="font-medium">{item.name}</span>
                  <div className="flex items-center gap-4">
                    <span className={`font-mono ${canAfford ? 'text-emerald-400' : 'text-gray-500'}`}>
                      {formatKawsay(item.cost)} KAWSAY
                    </span>
                    {'href' in item ? (
                      <Link href={item.href}>
                        <Button size="sm" variant={canAfford ? 'primary' : 'secondary'} disabled={!canAfford}>
                          Go
                        </Button>
                      </Link>
                    ) : (
                      <Button size="sm" variant="secondary" disabled>
                        Soon
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}

      <div className="bg-[#1a1a24] border border-yellow-500/20 rounded-2xl p-5">
        <div className="flex items-start gap-3">
          <span className="text-2xl">💡</span>
          <div>
            <h3 className="font-bold text-yellow-400 mb-1 flex items-center gap-2">
              KAWSAY Economics
              <HelpTooltip content={Web3Terms.protocolFee} />
            </h3>
            <p className="text-sm text-gray-400 flex items-center gap-1 flex-wrap">
              KAWSAY has a 1% protocol fee on all claims. Inactive wallets (30+ days) experience
              1% daily decay.
              <HelpTooltip content={Web3Terms.decay} />
              This creates healthy tokenomics that rewards active participants.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

interface ClaimModalContentProps {
  guardian: NonNullable<ReturnType<typeof useMyGuardians>['data']>[number]
  onClose: () => void
}

function ClaimModalContent({ guardian, onClose }: ClaimModalContentProps) {
  const lineageConfig = getLineageByName(guardian.lineage)
  const dailyRate = calculateDailyRate(guardian.lineage, guardian.evolutionStage)
  const currentEpoch = Math.floor(Date.now() / 1000 / 86400)
  const epochsSinceClaim = currentEpoch - Math.floor(guardian.lastClaimTime / 86400)
  const pendingKawsay = calculateEstimatedEarnings(
    guardian.lineage,
    guardian.evolutionStage,
    Math.max(0, epochsSinceClaim),
    guardian.isStaked ? 2 : 0
  )

  // Protocol fee (1%)
  const protocolFee = pendingKawsay / BigInt(100)
  const netAmount = pendingKawsay - protocolFee

  return (
    <div className="space-y-6">
      {/* Guardian Preview */}
      <div className="flex gap-4 items-center">
        <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#12121a]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getDynamicGuardianImageUrl(guardian.objectId)}
            alt={guardian.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <div className="font-bold">{guardian.name}</div>
          <div className="text-sm text-gray-400">
            <span style={{ color: lineageConfig?.color }}>{guardian.lineage}</span>
            {' · '}#{String(guardian.number).padStart(4, '0')}
          </div>
        </div>
      </div>

      {/* Breakdown */}
      <div className="bg-[#12121a] rounded-xl p-4 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Generation Rate</span>
          <span>{formatKawsay(dailyRate)}/day</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Days Since Last Claim</span>
          <span>{Math.max(0, epochsSinceClaim)} days</span>
        </div>
        {guardian.isStaked && (
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Hibernation Bonus</span>
            <span className="text-emerald-400">+15%</span>
          </div>
        )}
        <div className="border-t border-white/10 my-2" />
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Gross Amount</span>
          <span>{formatKawsay(pendingKawsay)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Protocol Fee (1%)</span>
          <span className="text-orange-400">-{formatKawsay(protocolFee)}</span>
        </div>
        <div className="border-t border-white/10 my-2" />
        <div className="flex justify-between font-bold">
          <span>You Receive</span>
          <span className="text-emerald-400">{formatKawsay(netAmount)} KAWSAY</span>
        </div>
      </div>

      {/* Object ID */}
      <div className="text-xs text-gray-500">
        Guardian ID: {formatAddress(guardian.objectId, 8)}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="secondary" fullWidth onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" fullWidth disabled>
          Claim (Coming Soon)
        </Button>
      </div>
    </div>
  )
}
