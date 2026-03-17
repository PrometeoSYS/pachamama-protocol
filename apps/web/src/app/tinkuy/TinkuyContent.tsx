'use client'

/**
 * Tinkuy (Breeding) Page Content
 *
 * Sacred breeding ritual UI for creating Guardian offspring.
 * Features:
 * - Parent selection from owned Guardians
 * - Elemental compatibility display
 * - Ritual offering selection
 * - Lunar phase and season info
 * - Offspring probability preview
 */

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { WalletButton } from '@/components/layout/WalletButton'
import { useCurrentAccount } from '@mysten/dapp-kit-react'
import { useMyGuardians } from '@/hooks/useGuardians'
import { Button } from '@/components/ui/Button'
import { HelpTooltip, Web3Terms } from '@/components/ui/Tooltip'
import { TransactionStatus, type TransactionState } from '@/components/ui/TransactionStatus'
import { LINEAGES, type LineageId } from '@/config'
import { cn } from '@/lib/utils'

// Types
interface Guardian {
  objectId: string
  number: number
  name: string
  lineage: LineageId
  generation: number
  evolutionStage: number
  isStaked: boolean
}

// Breeding constants (must match contract)
const MIN_LEVEL = 3
const MIN_AGE_DAYS = 30
const MAX_GENERATION = 7

// Elemental combinations
const ELEMENTAL_COMBOS: Record<string, { name: string; bonus: number; description: string }> = {
  'IGNIS_LOTUS': { name: 'Steam', bonus: 20, description: 'Fire + Heart creates purifying steam' },
  'ALTUS_AMARU': { name: 'Storm', bonus: 25, description: 'Sky + Serpent unleashes cosmic storms' },
  'IGNIS_UMBRA': { name: 'Volcanic', bonus: 30, description: 'Fire + Shadow births volcanic power' },
  'LOTUS_UMBRA': { name: 'Garden', bonus: 15, description: 'Heart + Shadow nurtures hidden gardens' },
  'ALTUS_LOTUS': { name: 'Rainbow', bonus: 35, description: 'Sky + Heart paints celestial rainbows' },
  'UMBRA_AMARU': { name: 'Abyss', bonus: 40, description: 'Shadow + Serpent opens the abyss' },
}

// Rituals
const RITUALS = [
  { id: 'none', name: 'No Ritual', cost: 0, bonus: 0, description: 'Standard breeding without offerings' },
  { id: 'pachamama', name: 'Pachamama', cost: 50, bonus: 10, description: 'Earth offering - +10% special offspring' },
  { id: 'inti', name: 'Inti', cost: 100, bonus: 15, description: 'Sun offering - +15% rare offspring' },
  { id: 'quilla', name: 'Quilla', cost: 200, bonus: 20, description: 'Moon offering - +20% legendary chance' },
  { id: 'viracocha', name: 'Viracocha', cost: 500, bonus: 50, description: 'Supreme offering - +50% all bonuses' },
]

// Lunar phases with effects
const LUNAR_PHASES = [
  { id: 0, name: 'New Moon', icon: '🌑', gestation: 28, effect: 'Best for UMBRA lineage' },
  { id: 1, name: 'Waxing', icon: '🌒', gestation: 21, effect: 'Best for ALTUS/LOTUS lineages' },
  { id: 2, name: 'Full Moon', icon: '🌕', gestation: 14, effect: 'Best for IGNIS lineage' },
  { id: 3, name: 'Waning', icon: '🌘', gestation: 28, effect: 'Balanced for all lineages' },
  { id: 4, name: 'Lunar Eclipse', icon: '🌙', gestation: 7, effect: 'Best for AMARU lineage' },
  { id: 5, name: 'Solar Eclipse', icon: '☀️', gestation: 3, effect: '1% cosmic twins chance!' },
]

export function TinkuyContent() {
  const account = useCurrentAccount()
  const { data: myGuardians, isLoading } = useMyGuardians(account?.address)

  const [parent1, setParent1] = useState<Guardian | null>(null)
  const [parent2, setParent2] = useState<Guardian | null>(null)
  const [selectedRitual, setSelectedRitual] = useState(RITUALS[0])
  const [txState, setTxState] = useState<TransactionState>('idle')
  const [txDigest, setTxDigest] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  // Current lunar phase (simplified - would come from calendar contract)
  const currentPhase = LUNAR_PHASES[2] // Full Moon for demo

  // Calculate compatibility
  const compatibility = useMemo(() => {
    if (!parent1 || !parent2) return null

    const key1 = `${parent1.lineage}_${parent2.lineage}`
    const key2 = `${parent2.lineage}_${parent1.lineage}`

    return ELEMENTAL_COMBOS[key1] || ELEMENTAL_COMBOS[key2] || null
  }, [parent1, parent2])

  // Check if breeding is possible
  const canBreed = useMemo(() => {
    if (!parent1 || !parent2) return { valid: false, reason: 'Select two Guardians' }
    if (parent1.objectId === parent2.objectId) return { valid: false, reason: 'Cannot breed with self' }
    if (parent1.evolutionStage < MIN_LEVEL) return { valid: false, reason: `${parent1.name} needs Level ${MIN_LEVEL}+` }
    if (parent2.evolutionStage < MIN_LEVEL) return { valid: false, reason: `${parent2.name} needs Level ${MIN_LEVEL}+` }
    if (parent1.generation >= MAX_GENERATION) return { valid: false, reason: `${parent1.name} max generation reached` }
    if (parent2.generation >= MAX_GENERATION) return { valid: false, reason: `${parent2.name} max generation reached` }
    if (parent1.isStaked) return { valid: false, reason: `${parent1.name} is hibernating` }
    if (parent2.isStaked) return { valid: false, reason: `${parent2.name} is hibernating` }

    return { valid: true, reason: '' }
  }, [parent1, parent2])

  // Calculate offspring probability
  const offspringChances = useMemo(() => {
    const baseChances = {
      standard: 60,
      special: 30,
      rare: 8,
      cursed: 2,
      legendary: 0.001,
    }

    if (!compatibility && !selectedRitual.bonus) return baseChances

    const totalBonus = (compatibility?.bonus || 0) + selectedRitual.bonus

    return {
      standard: Math.max(30, 60 - totalBonus / 2),
      special: 30 + totalBonus / 3,
      rare: 8 + totalBonus / 5,
      cursed: Math.max(0.5, 2 - selectedRitual.bonus / 20),
      legendary: 0.001 + totalBonus / 10000,
    }
  }, [compatibility, selectedRitual])

  // Handle breeding
  const handleBreed = async () => {
    if (!canBreed.valid || !parent1 || !parent2) return

    try {
      setTxState('signing')
      setErrorMessage('')

      // TODO: Implement actual breeding transaction
      // This would call the breeding contract

      // Simulate for now
      await new Promise(resolve => setTimeout(resolve, 2000))

      setTxState('success')
      setTxDigest('0x' + Math.random().toString(16).slice(2))
    } catch (error) {
      console.error('Breeding failed:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Unknown error')
      setTxState('error')
    }
  }

  // Not connected
  if (!account) {
    return (
      <div className="max-w-lg mx-auto text-center py-20">
        <div className="text-6xl mb-6">🔗</div>
        <h1 className="text-3xl font-bold mb-4">Connect Wallet</h1>
        <p className="text-gray-400 mb-8">
          Connect your SUI wallet to access the sacred Tinkuy ritual
        </p>
        <WalletButton />
      </div>
    )
  }

  // Loading
  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-3">Tinkuy</h1>
          <p className="text-gray-400">Loading your Guardians...</p>
        </div>
        <div className="flex justify-center">
          <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  // No guardians
  if (!myGuardians || myGuardians.length < 2) {
    return (
      <div className="max-w-lg mx-auto text-center py-20">
        <div className="text-6xl mb-6">🥚</div>
        <h1 className="text-3xl font-bold mb-4">Need More Guardians</h1>
        <p className="text-gray-400 mb-8">
          You need at least 2 Guardians to perform the Tinkuy ritual.
          {myGuardians?.length === 1 && ' You currently have 1 Guardian.'}
        </p>
        <Link
          href="/mint"
          className="inline-flex px-6 py-3 bg-emerald-400 text-black font-bold rounded-xl hover:bg-emerald-300 transition-colors"
        >
          Mint Guardian
        </Link>
      </div>
    )
  }

  // Convert to Guardian type
  const guardians: Guardian[] = myGuardians.map(g => ({
    objectId: g.objectId,
    number: g.number,
    name: g.name || `Guardian #${g.number}`,
    lineage: g.lineage as LineageId,
    generation: g.generation,
    evolutionStage: g.evolutionStage || 1,
    isStaked: g.isStaked || false,
  }))

  const eligibleGuardians = guardians.filter(g =>
    g.evolutionStage >= MIN_LEVEL && g.generation < MAX_GENERATION && !g.isStaked
  )

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold mb-3">
          <span className="text-emerald-400">Tinkuy</span>
          <span className="text-gray-400 text-2xl ml-2">Sacred Breeding</span>
        </h1>
        <p className="text-gray-400 flex items-center justify-center gap-2">
          Unite two Guardians to create offspring
          <HelpTooltip content={Web3Terms.tinkuy} />
        </p>
      </div>

      {/* Current Conditions */}
      <div className="mb-8 p-4 bg-[#1a1a24] border border-white/10 rounded-2xl">
        <div className="flex flex-wrap items-center justify-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{currentPhase.icon}</span>
            <div>
              <div className="font-medium flex items-center gap-1">
                {currentPhase.name}
                <HelpTooltip content={Web3Terms.lunarPhase} />
              </div>
              <div className="text-gray-500 text-xs">{currentPhase.gestation} days gestation</div>
            </div>
          </div>
          <div className="w-px h-8 bg-white/10 hidden sm:block" />
          <div className="text-gray-400">
            <span className="text-emerald-400">{currentPhase.effect}</span>
          </div>
        </div>
      </div>

      {/* Parent Selection */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {/* Parent 1 */}
        <ParentSelector
          label="First Parent"
          selected={parent1}
          onSelect={setParent1}
          guardians={eligibleGuardians}
          excludeId={parent2?.objectId}
        />

        {/* Parent 2 */}
        <ParentSelector
          label="Second Parent"
          selected={parent2}
          onSelect={setParent2}
          guardians={eligibleGuardians}
          excludeId={parent1?.objectId}
        />
      </div>

      {/* Compatibility Display */}
      {parent1 && parent2 && (
        <div className="mb-8">
          <CompatibilityDisplay
            parent1={parent1}
            parent2={parent2}
            compatibility={compatibility}
          />
        </div>
      )}

      {/* Ritual Selection */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          Ritual Offering
          <HelpTooltip content={Web3Terms.ritual} />
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {RITUALS.map(ritual => (
            <button
              key={ritual.id}
              onClick={() => setSelectedRitual(ritual)}
              className={cn(
                'p-3 rounded-xl border transition-all text-center',
                selectedRitual.id === ritual.id
                  ? 'bg-emerald-400/10 border-emerald-400 text-emerald-400'
                  : 'bg-[#1a1a24] border-white/10 hover:border-white/20'
              )}
            >
              <div className="font-medium text-sm">{ritual.name}</div>
              {ritual.cost > 0 && (
                <div className="text-xs text-gray-500 mt-1">
                  {ritual.cost} KAWSAY
                </div>
              )}
              {ritual.bonus > 0 && (
                <div className="text-xs text-emerald-400 mt-1">
                  +{ritual.bonus}%
                </div>
              )}
            </button>
          ))}
        </div>
        {selectedRitual.id !== 'none' && (
          <p className="text-sm text-gray-400 mt-2">
            {selectedRitual.description}
          </p>
        )}
      </div>

      {/* Offspring Preview */}
      {parent1 && parent2 && (
        <div className="mb-8 p-6 bg-[#1a1a24] border border-white/10 rounded-2xl">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            Offspring Probability
            <HelpTooltip content={Web3Terms.offspring} />
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-center text-sm">
            <div>
              <div className="text-2xl mb-1">👶</div>
              <div className="text-gray-400">Standard</div>
              <div className="font-bold">{offspringChances.standard.toFixed(0)}%</div>
            </div>
            <div>
              <div className="text-2xl mb-1">✨</div>
              <div className="text-gray-400">Special</div>
              <div className="font-bold text-blue-400">{offspringChances.special.toFixed(0)}%</div>
            </div>
            <div>
              <div className="text-2xl mb-1">💎</div>
              <div className="text-gray-400">Rare</div>
              <div className="font-bold text-purple-400">{offspringChances.rare.toFixed(1)}%</div>
            </div>
            <div>
              <div className="text-2xl mb-1">💀</div>
              <div className="text-gray-400">Cursed</div>
              <div className="font-bold text-red-400">{offspringChances.cursed.toFixed(1)}%</div>
            </div>
            <div>
              <div className="text-2xl mb-1">👑</div>
              <div className="text-gray-400">Legendary</div>
              <div className="font-bold text-yellow-400">{offspringChances.legendary.toFixed(3)}%</div>
            </div>
          </div>
        </div>
      )}

      {/* Breed Button */}
      <div className="max-w-md mx-auto">
        <Button
          onClick={handleBreed}
          disabled={!canBreed.valid}
          isLoading={txState === 'signing' || txState === 'pending'}
          loadingText={txState === 'signing' ? 'Confirm in Wallet...' : 'Initiating Tinkuy...'}
          size="xl"
          fullWidth
        >
          {canBreed.valid ? 'Begin Tinkuy Ritual' : canBreed.reason}
        </Button>

        {selectedRitual.cost > 0 && canBreed.valid && (
          <p className="text-center text-sm text-gray-500 mt-2">
            This will cost {selectedRitual.cost} KAWSAY
          </p>
        )}
      </div>

      {/* Requirements Info */}
      <div className="mt-8 text-center text-xs text-gray-500 space-y-1">
        <p className="flex items-center justify-center gap-1">
          Requirements: Level {MIN_LEVEL}+ • {MIN_AGE_DAYS}+ days old • Generation &lt; {MAX_GENERATION}
          <HelpTooltip content={Web3Terms.generation} />
        </p>
        <p className="flex items-center justify-center gap-1">
          Guardians cannot be hibernating during breeding
          <HelpTooltip content={Web3Terms.cooldown} />
        </p>
      </div>

      {/* Transaction Status */}
      <TransactionStatus
        state={txState}
        digest={txDigest}
        error={errorMessage}
        onClose={() => setTxState('idle')}
      />
    </div>
  )
}

// ============================================================================
// Sub-components
// ============================================================================

interface ParentSelectorProps {
  label: string
  selected: Guardian | null
  onSelect: (guardian: Guardian | null) => void
  guardians: Guardian[]
  excludeId?: string
}

function ParentSelector({ label, selected, onSelect, guardians, excludeId }: ParentSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)

  const availableGuardians = guardians.filter(g => g.objectId !== excludeId)

  return (
    <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5">
      <div className="text-sm text-gray-400 mb-3">{label}</div>

      {selected ? (
        <div className="flex items-center gap-4">
          {/* Guardian Preview */}
          <div
            className="w-20 h-20 rounded-xl flex items-center justify-center text-4xl"
            style={{ backgroundColor: `${LINEAGES[selected.lineage]?.color}20` }}
          >
            {LINEAGES[selected.lineage]?.icon}
          </div>
          <div className="flex-1">
            <div className="font-semibold">{selected.name}</div>
            <div className="text-sm" style={{ color: LINEAGES[selected.lineage]?.color }}>
              {selected.lineage}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              Gen {selected.generation} • Level {selected.evolutionStage}
            </div>
          </div>
          <button
            onClick={() => onSelect(null)}
            className="p-2 text-gray-500 hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full py-8 border-2 border-dashed border-white/10 rounded-xl hover:border-emerald-400/50 transition-colors"
        >
          <div className="text-3xl mb-2">+</div>
          <div className="text-gray-400">Select Guardian</div>
        </button>
      )}

      {/* Selection Dropdown */}
      {isOpen && !selected && (
        <div className="mt-4 max-h-48 overflow-y-auto space-y-2">
          {availableGuardians.length === 0 ? (
            <div className="text-center text-gray-500 py-4">
              No eligible Guardians
            </div>
          ) : (
            availableGuardians.map(guardian => (
              <button
                key={guardian.objectId}
                onClick={() => {
                  onSelect(guardian)
                  setIsOpen(false)
                }}
                className="w-full flex items-center gap-3 p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors"
              >
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-xl"
                  style={{ backgroundColor: `${LINEAGES[guardian.lineage]?.color}20` }}
                >
                  {LINEAGES[guardian.lineage]?.icon}
                </div>
                <div className="flex-1 text-left">
                  <div className="font-medium text-sm">{guardian.name}</div>
                  <div className="text-xs text-gray-500">
                    {guardian.lineage} • Gen {guardian.generation} • Lv {guardian.evolutionStage}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

interface CompatibilityDisplayProps {
  parent1: Guardian
  parent2: Guardian
  compatibility: { name: string; bonus: number; description: string } | null
}

function CompatibilityDisplay({ parent1, parent2, compatibility }: CompatibilityDisplayProps) {
  return (
    <div className={cn(
      'p-6 rounded-2xl border text-center',
      compatibility
        ? 'bg-emerald-400/10 border-emerald-400/30'
        : 'bg-[#1a1a24] border-white/10'
    )}>
      <div className="flex items-center justify-center gap-4 mb-4">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
          style={{ backgroundColor: `${LINEAGES[parent1.lineage]?.color}20` }}
        >
          {LINEAGES[parent1.lineage]?.icon}
        </div>
        <div className="text-2xl">
          {compatibility ? '⚡' : '➕'}
        </div>
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
          style={{ backgroundColor: `${LINEAGES[parent2.lineage]?.color}20` }}
        >
          {LINEAGES[parent2.lineage]?.icon}
        </div>
      </div>

      {compatibility ? (
        <>
          <div className="text-xl font-bold text-emerald-400 mb-1">
            {compatibility.name} Combination!
          </div>
          <div className="text-sm text-gray-400 mb-2">
            {compatibility.description}
          </div>
          <div className="inline-block px-3 py-1 bg-emerald-400/20 rounded-full text-emerald-400 text-sm font-medium">
            +{compatibility.bonus}% bonus
          </div>
        </>
      ) : (
        <>
          <div className="text-lg font-medium text-gray-300 mb-1">
            Standard Combination
          </div>
          <div className="text-sm text-gray-500">
            No elemental bonus, but still viable for breeding
          </div>
        </>
      )}
    </div>
  )
}
