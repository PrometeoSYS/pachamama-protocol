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
import { useTinkuy, RITUAL_TYPES } from '@/hooks/useTinkuy'
import { useIsMounted } from '@/hooks/useIsMounted'
import { Button } from '@/components/ui/Button'
import { HelpTooltip, Web3Terms } from '@/components/ui/Tooltip'
import { TransactionStatus } from '@/components/ui/TransactionStatus'
import { LINEAGES, type LineageId } from '@/config'
import { cn } from '@/lib/utils'
import { getLunarPhaseInfo, getAndeanMoon, getSeason, type LunarPhase, type AndeanMoon } from '@/lib/astronomy'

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

// Breeding effects by lunar phase
const LUNAR_BREEDING_EFFECTS: Record<number, { gestation: number; effect: string; bonus: string }> = {
  0: { gestation: 28, effect: 'Best for UMBRA lineage', bonus: '+30% UMBRA' },
  1: { gestation: 24, effect: 'Growth phase - balanced', bonus: '+10% all' },
  2: { gestation: 21, effect: 'Balance point - harmony', bonus: '+15% special' },
  3: { gestation: 18, effect: 'Power building - IGNIS favored', bonus: '+25% IGNIS' },
  4: { gestation: 14, effect: 'Maximum power - all bonuses!', bonus: '2x chance!' },
  5: { gestation: 18, effect: 'Harvest phase - LOTUS favored', bonus: '+25% LOTUS' },
  6: { gestation: 21, effect: 'Reflection - ALTUS favored', bonus: '+25% ALTUS' },
  7: { gestation: 24, effect: 'Rest phase - AMARU favored', bonus: '+30% AMARU' },
}

export function TinkuyContent() {
  // All hooks must be called before any early return (React Rules of Hooks)
  const isMounted = useIsMounted()
  const account = useCurrentAccount()
  const { data: myGuardians, isLoading } = useMyGuardians(account?.address)
  const tinkuy = useTinkuy()

  const [parent1, setParent1] = useState<Guardian | null>(null)
  const [parent2, setParent2] = useState<Guardian | null>(null)
  const [selectedRitual, setSelectedRitual] = useState(RITUALS[0])

  // Get real astronomical data
  const lunarPhase = useMemo(() => getLunarPhaseInfo(), [])
  const andeanMoon = useMemo(() => getAndeanMoon(), [])
  const season = useMemo(() => getSeason(), [])
  const breedingEffect = LUNAR_BREEDING_EFFECTS[lunarPhase.id] ?? LUNAR_BREEDING_EFFECTS[4]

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

  // Handle breeding using real blockchain transaction
  const handleBreed = async () => {
    if (!canBreed.valid || !parent1 || !parent2) return

    // Map ritual name to contract ritual type
    const ritualTypeMap: Record<string, number> = {
      'none': RITUAL_TYPES.NONE,
      'pachamama': RITUAL_TYPES.PACHAMAMA,
      'inti': RITUAL_TYPES.INTI,
      'quilla': RITUAL_TYPES.QUILLA,
      'viracocha': RITUAL_TYPES.VIRACOCHA,
    }
    const ritualType = ritualTypeMap[selectedRitual.id] ?? RITUAL_TYPES.NONE

    // Initiate Tinkuy transaction
    await tinkuy.initiateTinkuy(parent1.objectId, parent2.objectId, ritualType)
  }

  // Wait for client-side mount to avoid SSR hydration issues with wallet hooks
  if (!isMounted) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-3">Tinkuy</h1>
          <p className="text-gray-400">Loading...</p>
        </div>
        <div className="flex justify-center">
          <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    )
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
      {/* Header - Pixel Style */}
      <div className="text-center mb-10">
        <h1 className="font-[var(--font-pixel)] text-xl sm:text-2xl mb-3 text-shadow-deep">
          <span className="text-[var(--esmeralda-bright)]">TINKUY</span>
          <span className="text-[var(--ui-ash)] text-sm sm:text-base ml-2">// SACRED BREEDING</span>
        </h1>
        <p className="text-[var(--ui-ash)] flex items-center justify-center gap-2 font-[var(--font-pixel-alt)] text-lg">
          Unite two Guardians to create offspring
          <HelpTooltip content={Web3Terms.tinkuy} />
        </p>
      </div>

      {/* Current Conditions - Pixel Style */}
      <div className="mb-8 p-4 bg-[var(--ui-stone)] border-4 border-[var(--ui-slate)] shadow-[4px_4px_0_0_var(--ui-void)]">
        <div className="flex flex-wrap items-center justify-center gap-6 text-sm">
          {/* Lunar Phase */}
          <div className="flex items-center gap-2">
            <span className="text-2xl">{lunarPhase.emoji}</span>
            <div>
              <div className="font-[var(--font-pixel)] text-[10px] uppercase flex items-center gap-1">
                {lunarPhase.name}
                <HelpTooltip content={Web3Terms.lunarPhase} />
              </div>
              <div className="text-[var(--ui-ash)] text-xs">{breedingEffect.gestation} days gestation</div>
            </div>
          </div>

          <div className="w-1 h-8 bg-[var(--ui-slate)] hidden sm:block" />

          {/* Andean Moon */}
          <div className="flex items-center gap-2">
            <span className="text-2xl">{andeanMoon.emoji}</span>
            <div>
              <div className="font-[var(--font-pixel)] text-[10px] uppercase">
                {andeanMoon.name}
              </div>
              <div className="text-[var(--ui-ash)] text-xs">{andeanMoon.nameQuechua}</div>
            </div>
          </div>

          <div className="w-1 h-8 bg-[var(--ui-slate)] hidden sm:block" />

          {/* Effect */}
          <div className="text-center">
            <div className="text-[var(--esmeralda-bright)] font-[var(--font-pixel)] text-[10px]">
              {breedingEffect.bonus}
            </div>
            <div className="text-[var(--ui-ash)] text-xs">{breedingEffect.effect}</div>
          </div>
        </div>

        {/* Lineage Bonus from Andean Moon */}
        {andeanMoon.lineageBonus && (
          <div className="mt-3 pt-3 border-t-2 border-[var(--ui-slate)] text-center">
            <span className="text-[var(--oro-sun)] font-[var(--font-pixel)] text-[10px]">
              {andeanMoon.emoji} MOON BONUS: +25% {andeanMoon.lineageBonus} OFFSPRING
            </span>
          </div>
        )}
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

      {/* Ritual Selection - Pixel Style */}
      <div className="mb-8">
        <h3 className="font-[var(--font-pixel)] text-[12px] uppercase mb-4 flex items-center gap-2 text-[var(--oro-sun)]">
          ◆ Ritual Offering
          <HelpTooltip content={Web3Terms.ritual} />
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {RITUALS.map(ritual => (
            <button
              key={ritual.id}
              onClick={() => setSelectedRitual(ritual)}
              className={cn(
                'p-3 border-4 text-center transition-none',
                'shadow-[4px_4px_0_0_var(--ui-void)]',
                'active:translate-x-1 active:translate-y-1 active:shadow-none',
                selectedRitual.id === ritual.id
                  ? 'bg-[var(--esmeralda-dark)] border-[var(--esmeralda-bright)] text-[var(--esmeralda-bright)]'
                  : 'bg-[var(--ui-stone)] border-[var(--ui-slate)] text-[var(--ui-bone)] hover:border-[var(--esmeralda-sacred)]'
              )}
            >
              <div className="font-[var(--font-pixel)] text-[10px] uppercase">{ritual.name}</div>
              {ritual.cost > 0 && (
                <div className="text-xs text-[var(--ui-ash)] mt-1 font-[var(--font-pixel-alt)]">
                  {ritual.cost} KAWSAY
                </div>
              )}
              {ritual.bonus > 0 && (
                <div className="text-xs text-[var(--esmeralda-bright)] mt-1 font-[var(--font-pixel)]">
                  +{ritual.bonus}%
                </div>
              )}
            </button>
          ))}
        </div>
        {selectedRitual.id !== 'none' && (
          <p className="text-sm text-[var(--ui-ash)] mt-2 font-[var(--font-pixel-alt)]">
            {selectedRitual.description}
          </p>
        )}
      </div>

      {/* Offspring Preview - Pixel Style */}
      {parent1 && parent2 && (
        <div className="mb-8 p-6 bg-[var(--ui-stone)] border-4 border-[var(--ui-slate)] shadow-[4px_4px_0_0_var(--ui-void)]">
          <h3 className="font-[var(--font-pixel)] text-[12px] uppercase mb-4 flex items-center gap-2 text-[var(--oro-sun)]">
            ◆ Offspring Probability
            <HelpTooltip content={Web3Terms.offspring} />
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-center">
            <div className="p-3 bg-[var(--ui-night)] border-2 border-[var(--ui-slate)]">
              <div className="text-2xl mb-1">👶</div>
              <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--ui-ash)]">Standard</div>
              <div className="font-[var(--font-pixel)] text-[var(--ui-bone)]">{offspringChances.standard.toFixed(0)}%</div>
            </div>
            <div className="p-3 bg-[var(--ui-night)] border-2 border-[var(--nes-blue)]">
              <div className="text-2xl mb-1">✨</div>
              <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--nes-blue-light)]">Special</div>
              <div className="font-[var(--font-pixel)] text-[var(--nes-blue-light)]">{offspringChances.special.toFixed(0)}%</div>
            </div>
            <div className="p-3 bg-[var(--ui-night)] border-2 border-[var(--nes-purple)]">
              <div className="text-2xl mb-1">💎</div>
              <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--nes-purple-light)]">Rare</div>
              <div className="font-[var(--font-pixel)] text-[var(--nes-purple-light)]">{offspringChances.rare.toFixed(1)}%</div>
            </div>
            <div className="p-3 bg-[var(--ui-night)] border-2 border-[var(--nes-red)]">
              <div className="text-2xl mb-1">💀</div>
              <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--nes-red-light)]">Cursed</div>
              <div className="font-[var(--font-pixel)] text-[var(--nes-red-light)]">{offspringChances.cursed.toFixed(1)}%</div>
            </div>
            <div className="p-3 bg-[var(--ui-night)] border-2 border-[var(--oro-inca)]">
              <div className="text-2xl mb-1">👑</div>
              <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--oro-sun)]">Legendary</div>
              <div className="font-[var(--font-pixel)] text-[var(--oro-sun)]">{offspringChances.legendary.toFixed(3)}%</div>
            </div>
          </div>
        </div>
      )}

      {/* Breed Button */}
      <div className="max-w-md mx-auto">
        <Button
          onClick={handleBreed}
          disabled={!canBreed.valid || tinkuy.isLoading}
          isLoading={tinkuy.isLoading}
          loadingText={tinkuy.state === 'signing' ? 'Confirm in Wallet...' : 'Initiating Tinkuy...'}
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
        state={tinkuy.state === 'confirming' ? 'signing' : tinkuy.state}
        digest={tinkuy.result?.digest || ''}
        error={tinkuy.error || ''}
        onClose={() => tinkuy.reset()}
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
    <div className="bg-[var(--ui-stone)] border-4 border-[var(--ui-slate)] shadow-[4px_4px_0_0_var(--ui-void)] p-5">
      <div className="font-[var(--font-pixel)] text-[10px] uppercase text-[var(--ui-ash)] mb-3">{label}</div>

      {selected ? (
        <div className="flex items-center gap-4">
          {/* Guardian Preview */}
          <div
            className="w-20 h-20 flex items-center justify-center text-4xl border-4"
            style={{
              backgroundColor: `${LINEAGES[selected.lineage]?.color}20`,
              borderColor: LINEAGES[selected.lineage]?.color
            }}
          >
            {LINEAGES[selected.lineage]?.icon}
          </div>
          <div className="flex-1">
            <div className="font-[var(--font-pixel)] text-[12px] text-[var(--ui-bone)]">{selected.name}</div>
            <div className="font-[var(--font-pixel)] text-[10px] uppercase" style={{ color: LINEAGES[selected.lineage]?.color }}>
              {selected.lineage}
            </div>
            <div className="text-xs text-[var(--ui-ash)] mt-1 font-[var(--font-pixel-alt)]">
              Gen {selected.generation} • Level {selected.evolutionStage}
            </div>
          </div>
          <button
            onClick={() => onSelect(null)}
            className="p-2 text-[var(--ui-ash)] hover:text-[var(--nes-red)] transition-none border-2 border-[var(--ui-slate)] hover:border-[var(--nes-red)]"
          >
            <span className="font-[var(--font-pixel)] text-lg">✗</span>
          </button>
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full py-8 border-4 border-dashed border-[var(--ui-slate)] hover:border-[var(--esmeralda-sacred)] transition-none"
        >
          <div className="font-[var(--font-pixel)] text-2xl mb-2 text-[var(--esmeralda-bright)]">+</div>
          <div className="font-[var(--font-pixel)] text-[10px] uppercase text-[var(--ui-ash)]">Select Guardian</div>
        </button>
      )}

      {/* Selection Dropdown */}
      {isOpen && !selected && (
        <div className="mt-4 max-h-48 overflow-y-auto space-y-2 border-t-2 border-[var(--ui-slate)] pt-4">
          {availableGuardians.length === 0 ? (
            <div className="text-center text-[var(--ui-ash)] py-4 font-[var(--font-pixel)] text-[10px]">
              NO ELIGIBLE GUARDIANS
            </div>
          ) : (
            availableGuardians.map(guardian => (
              <button
                key={guardian.objectId}
                onClick={() => {
                  onSelect(guardian)
                  setIsOpen(false)
                }}
                className="w-full flex items-center gap-3 p-3 bg-[var(--ui-night)] border-2 border-[var(--ui-slate)] hover:border-[var(--esmeralda-sacred)] transition-none"
              >
                <div
                  className="w-10 h-10 flex items-center justify-center text-xl border-2"
                  style={{
                    backgroundColor: `${LINEAGES[guardian.lineage]?.color}20`,
                    borderColor: LINEAGES[guardian.lineage]?.color
                  }}
                >
                  {LINEAGES[guardian.lineage]?.icon}
                </div>
                <div className="flex-1 text-left">
                  <div className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-bone)]">{guardian.name}</div>
                  <div className="text-xs text-[var(--ui-ash)] font-[var(--font-pixel-alt)]">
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
      'p-6 border-4 text-center shadow-[4px_4px_0_0_var(--ui-void)]',
      compatibility
        ? 'bg-[var(--esmeralda-dark)] border-[var(--esmeralda-bright)]'
        : 'bg-[var(--ui-stone)] border-[var(--ui-slate)]'
    )}>
      <div className="flex items-center justify-center gap-4 mb-4">
        <div
          className="w-12 h-12 flex items-center justify-center text-2xl border-4"
          style={{
            backgroundColor: `${LINEAGES[parent1.lineage]?.color}20`,
            borderColor: LINEAGES[parent1.lineage]?.color
          }}
        >
          {LINEAGES[parent1.lineage]?.icon}
        </div>
        <div className="font-[var(--font-pixel)] text-2xl text-[var(--oro-sun)]">
          {compatibility ? '⚡' : '➕'}
        </div>
        <div
          className="w-12 h-12 flex items-center justify-center text-2xl border-4"
          style={{
            backgroundColor: `${LINEAGES[parent2.lineage]?.color}20`,
            borderColor: LINEAGES[parent2.lineage]?.color
          }}
        >
          {LINEAGES[parent2.lineage]?.icon}
        </div>
      </div>

      {compatibility ? (
        <>
          <div className="font-[var(--font-pixel)] text-[14px] uppercase text-[var(--esmeralda-bright)] mb-1">
            {compatibility.name} COMBINATION!
          </div>
          <div className="text-sm text-[var(--esmeralda-mint)] mb-2 font-[var(--font-pixel-alt)]">
            {compatibility.description}
          </div>
          <div className="inline-block px-4 py-2 bg-[var(--ui-void)] border-2 border-[var(--esmeralda-bright)] font-[var(--font-pixel)] text-[12px] text-[var(--esmeralda-bright)]">
            +{compatibility.bonus}% BONUS
          </div>
        </>
      ) : (
        <>
          <div className="font-[var(--font-pixel)] text-[12px] uppercase text-[var(--ui-bone)] mb-1">
            Standard Combination
          </div>
          <div className="text-sm text-[var(--ui-ash)] font-[var(--font-pixel-alt)]">
            No elemental bonus, but still viable for breeding
          </div>
        </>
      )}
    </div>
  )
}
