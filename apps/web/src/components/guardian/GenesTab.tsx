'use client'

import { useState } from 'react'
import { PixelButton } from '@/components/ui/pixel/PixelButton'
import { PixelCard } from '@/components/ui/pixel/PixelCard'
import {
  useEpigeneticProfile,
  useEpigeneticModification,
  MUTATION_INFO,
  TARGET_INFO,
  DNA_TARGETS,
  calculateMutationCost,
  calculateMutationChance,
  type MutationType,
  type DnaTarget,
} from '@/hooks/useEpigenetics'
import { formatKawsay, KAWSAY_COSTS } from '@/hooks/useKawsay'
import { cn } from '@/lib/utils'

interface GenesTabProps {
  guardianId: string
  isOwner: boolean
}

export function GenesTab({ guardianId, isOwner }: GenesTabProps) {
  const { data: profile, isLoading, refetch } = useEpigeneticProfile(guardianId)
  const { triggerMutation, stabilizeDna, isLoading: isMutating, state, error, reset } = useEpigeneticModification({
    onSuccess: () => refetch(),
  })
  const [selectedTarget, setSelectedTarget] = useState<DnaTarget | null>(null)

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-24 bg-[var(--ui-stone)] rounded-lg animate-pulse" />
        <div className="h-48 bg-[var(--ui-stone)] rounded-lg animate-pulse" />
      </div>
    )
  }

  const mutations = profile?.mutations || []
  const stability = profile?.stability || 100
  const cosmicResonance = profile?.cosmicResonance || 0
  const mutationChance = calculateMutationChance(stability, cosmicResonance)

  return (
    <div className="space-y-6">
      {/* DNA Stability */}
      <PixelCard className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-[var(--font-pixel)] text-sm uppercase text-[var(--ui-bone)]">
            DNA Stability
          </h3>
          <div className="text-2xl">
            {stability >= 80 ? '🧬' : stability >= 50 ? '⚗️' : '☣️'}
          </div>
        </div>

        {/* Stability Bar */}
        <div className="mb-3">
          <div className="flex justify-between text-xs text-[var(--ui-ash)] mb-1">
            <span>Stability</span>
            <span>{stability}%</span>
          </div>
          <div className="h-3 bg-[var(--ui-night)] rounded-sm overflow-hidden border-2 border-[var(--ui-slate)]">
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${stability}%`,
                background: stability >= 80 ? 'var(--esmeralda-sacred)' :
                           stability >= 50 ? 'var(--oro-inca)' : '#ef4444'
              }}
            />
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs mb-3">
          <div className="bg-[var(--ui-night)] rounded p-2">
            <div className="text-[var(--ui-bone)] font-bold">{mutations.length}</div>
            <div className="text-[var(--ui-ash)]">Mutations</div>
          </div>
          <div className="bg-[var(--ui-night)] rounded p-2">
            <div className="text-[var(--oro-inca)] font-bold">{cosmicResonance}%</div>
            <div className="text-[var(--ui-ash)]">Resonance</div>
          </div>
          <div className="bg-[var(--ui-night)] rounded p-2">
            <div className="text-[var(--esmeralda-bright)] font-bold">{mutationChance}%</div>
            <div className="text-[var(--ui-ash)]">Success</div>
          </div>
        </div>

        {isOwner && stability < 100 && (
          <PixelButton
            variant="secondary"
            size="sm"
            fullWidth
            onClick={() => stabilizeDna(guardianId, String(KAWSAY_COSTS.ACTIONS.DNA_STABILIZE))}
            disabled={isMutating}
            isLoading={isMutating && state === 'pending'}
          >
            Stabilize DNA ({formatKawsay(KAWSAY_COSTS.ACTIONS.DNA_STABILIZE)} KAWSAY)
          </PixelButton>
        )}
      </PixelCard>

      {/* Mutation Targets */}
      {isOwner && (
        <div>
          <h3 className="font-[var(--font-pixel)] text-sm uppercase text-[var(--ui-bone)] mb-3">
            Trigger Mutation
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Object.entries(DNA_TARGETS).map(([name, target]) => {
              const info = TARGET_INFO[target]
              const cost = calculateMutationCost(target, mutations.length)
              const isSelected = selectedTarget === target

              return (
                <PixelCard
                  key={name}
                  className={cn(
                    'p-3 cursor-pointer transition-all',
                    isSelected && 'ring-2 ring-[var(--esmeralda-sacred)]'
                  )}
                  onClick={() => setSelectedTarget(isSelected ? null : target)}
                >
                  <div className="text-center">
                    <span className="text-2xl">{info.icon}</span>
                    <h4 className="font-bold text-sm text-[var(--ui-bone)] mt-1">{info.name}</h4>
                    <p className="text-[10px] text-[var(--ui-ash)] mt-1">
                      {info.affectedStats.slice(0, 2).join(', ')}
                    </p>
                    <p className="text-xs text-[var(--oro-inca)] mt-2">
                      {formatKawsay(cost)}
                    </p>
                  </div>
                </PixelCard>
              )
            })}
          </div>

          {selectedTarget !== null && (
            <div className="mt-3">
              <PixelButton
                variant="gold"
                fullWidth
                onClick={() => {
                  const cost = calculateMutationCost(selectedTarget, mutations.length)
                  triggerMutation(guardianId, selectedTarget, cost.toString())
                }}
                disabled={isMutating}
                isLoading={isMutating}
              >
                Trigger {TARGET_INFO[selectedTarget].name} Mutation
              </PixelButton>
              <p className="text-center text-xs text-[var(--ui-ash)] mt-2">
                {mutationChance}% chance of beneficial outcome
              </p>
            </div>
          )}
        </div>
      )}

      {/* Active Mutations */}
      <div>
        <h3 className="font-[var(--font-pixel)] text-sm uppercase text-[var(--ui-bone)] mb-3">
          Active Mutations ({mutations.length})
        </h3>

        {mutations.length === 0 ? (
          <PixelCard className="p-6 text-center">
            <div className="text-4xl mb-2">🧬</div>
            <p className="text-[var(--ui-ash)]">No mutations detected</p>
            <p className="text-xs text-[var(--ui-ash)] mt-1">
              Trigger mutations to unlock hidden potential
            </p>
          </PixelCard>
        ) : (
          <div className="space-y-2">
            {mutations.map((mutation, index) => {
              const mutationInfo = MUTATION_INFO[mutation.mutationType as MutationType]
              const targetInfo = TARGET_INFO[mutation.target as DnaTarget]

              return (
                <PixelCard key={index} className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{mutationInfo?.icon || '?'}</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[var(--ui-bone)]">
                            {mutationInfo?.name || 'Unknown'}
                          </span>
                          <span className="text-xs text-[var(--ui-ash)]">
                            ({targetInfo?.name || 'Unknown'})
                          </span>
                        </div>
                        <p className="text-xs text-[var(--ui-ash)]">
                          {mutationInfo?.effect || 'Unknown effect'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={cn(
                        'text-xs font-bold',
                        mutation.isActive ? 'text-[var(--esmeralda-bright)]' : 'text-[var(--ui-ash)]'
                      )}>
                        {mutation.isActive ? 'Active' : 'Dormant'}
                      </div>
                      <div className="text-[10px] text-[var(--ui-ash)]">
                        +{mutation.magnitude}%
                      </div>
                    </div>
                  </div>
                </PixelCard>
              )
            })}
          </div>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
          {error}
          <button onClick={reset} className="ml-2 underline">Dismiss</button>
        </div>
      )}
    </div>
  )
}
