'use client'

import { useState } from 'react'
import { useCurrentAccount } from '@mysten/dapp-kit-react'
import { PixelButton } from '@/components/ui/pixel/PixelButton'
import { PixelCard } from '@/components/ui/pixel/PixelCard'
import {
  useArtifacts,
  useArtifactActions,
  RARITY_INFO,
  type Artifact,
  type ArtifactRarity,
} from '@/hooks/useArtifacts'
import { cn } from '@/lib/utils'
import { formatAddress } from '@/lib/utils'

interface ArtifactsTabProps {
  guardianId: string
  isOwner: boolean
}

// Artifact type display info
const ARTIFACT_TYPES: Record<number, { name: string; icon: string; description: string }> = {
  0: { name: 'Sacred Condor Feather', icon: '🪶', description: '+KAWSAY generation' },
  1: { name: 'Jaguar Claw', icon: '🐆', description: '+Breeding success' },
  2: { name: 'Dragon Scale', icon: '🔥', description: '+Combat power' },
  3: { name: 'Lotus Petal', icon: '🪷', description: '+Healing rate' },
  4: { name: 'Amaru Eye', icon: '👁️', description: '+Cosmic resonance' },
  5: { name: 'Ancient Quipu', icon: '🪢', description: '+XP gain' },
  6: { name: 'Sacred Coca Leaf', icon: '🍃', description: 'Cures diseases' },
  7: { name: 'Sun Stone', icon: '☀️', description: '+Evolution speed' },
}

export function ArtifactsTab({ guardianId, isOwner }: ArtifactsTabProps) {
  const account = useCurrentAccount()
  const { data: artifacts, isLoading, refetch } = useArtifacts(account?.address)
  const { equipArtifact, unequipArtifact, isLoading: isEquipping, error, reset } = useArtifactActions({
    onSuccess: () => refetch(),
  })
  const [selectedArtifact, setSelectedArtifact] = useState<string | null>(null)

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-24 bg-[var(--ui-stone)] rounded-lg animate-pulse" />
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-[var(--ui-stone)] rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  const ownedArtifacts = artifacts || []
  const equippedToThis = ownedArtifacts.filter(a => a.equippedTo === guardianId)
  const available = ownedArtifacts.filter(a => !a.isEquipped)

  return (
    <div className="space-y-6">
      {/* Equipped Artifacts */}
      <div>
        <h3 className="font-[var(--font-pixel)] text-sm uppercase text-[var(--ui-bone)] mb-3">
          Equipped ({equippedToThis.length})
        </h3>

        {equippedToThis.length === 0 ? (
          <PixelCard className="p-6 text-center">
            <div className="text-4xl mb-2">🎒</div>
            <p className="text-[var(--ui-ash)]">No artifacts equipped</p>
            <p className="text-xs text-[var(--ui-ash)] mt-1">
              Equip artifacts to boost your Guardian
            </p>
          </PixelCard>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {equippedToThis.map((artifact) => (
              <ArtifactCard
                key={artifact.objectId}
                artifact={artifact}
                isSelected={selectedArtifact === artifact.objectId}
                onSelect={() => setSelectedArtifact(
                  selectedArtifact === artifact.objectId ? null : artifact.objectId
                )}
                isOwner={isOwner}
                onAction={() => unequipArtifact(artifact.objectId, guardianId)}
                actionLabel="Unequip"
                isActing={isEquipping && selectedArtifact === artifact.objectId}
              />
            ))}
          </div>
        )}
      </div>

      {/* Available Artifacts */}
      {isOwner && available.length > 0 && (
        <div>
          <h3 className="font-[var(--font-pixel)] text-sm uppercase text-[var(--ui-bone)] mb-3">
            Available ({available.length})
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {available.map((artifact) => (
              <ArtifactCard
                key={artifact.objectId}
                artifact={artifact}
                isSelected={selectedArtifact === artifact.objectId}
                onSelect={() => setSelectedArtifact(
                  selectedArtifact === artifact.objectId ? null : artifact.objectId
                )}
                isOwner={isOwner}
                onAction={() => equipArtifact(artifact.objectId, guardianId)}
                actionLabel="Equip"
                isActing={isEquipping && selectedArtifact === artifact.objectId}
              />
            ))}
          </div>
        </div>
      )}

      {/* No Artifacts Message */}
      {ownedArtifacts.length === 0 && (
        <PixelCard className="p-6 text-center">
          <div className="text-4xl mb-2">🔮</div>
          <p className="text-[var(--ui-bone)]">No artifacts found</p>
          <p className="text-xs text-[var(--ui-ash)] mt-1">
            Artifacts are discovered through Tinkuy breeding rituals
          </p>
        </PixelCard>
      )}

      {/* Artifact Types Guide */}
      <details className="group">
        <summary className="font-[var(--font-pixel)] text-xs uppercase text-[var(--ui-ash)] cursor-pointer hover:text-[var(--ui-bone)]">
          Artifact Types
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          {Object.entries(ARTIFACT_TYPES).map(([type, info]) => (
            <div key={type} className="bg-[var(--ui-night)] rounded p-2 border border-[var(--ui-slate)]">
              <div className="flex items-center gap-2 mb-1">
                <span>{info.icon}</span>
                <span className="text-[var(--ui-bone)]">{info.name}</span>
              </div>
              <p className="text-[var(--ui-ash)]">{info.description}</p>
            </div>
          ))}
        </div>
      </details>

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

interface ArtifactCardProps {
  artifact: Artifact
  isSelected: boolean
  onSelect: () => void
  isOwner: boolean
  onAction: () => void
  actionLabel: string
  isActing: boolean
}

function ArtifactCard({
  artifact,
  isSelected,
  onSelect,
  isOwner,
  onAction,
  actionLabel,
  isActing,
}: ArtifactCardProps) {
  const typeInfo = ARTIFACT_TYPES[artifact.artifactType] || ARTIFACT_TYPES[0]
  const rarityInfo = RARITY_INFO[artifact.rarity as ArtifactRarity] || RARITY_INFO[0]

  return (
    <PixelCard
      className={cn(
        'p-3 cursor-pointer transition-all',
        isSelected && 'ring-2 ring-[var(--esmeralda-sacred)]'
      )}
      onClick={onSelect}
    >
      <div className="flex items-start justify-between mb-2">
        <span className="text-2xl">{typeInfo.icon}</span>
        <span
          className="text-[10px] font-bold px-1.5 py-0.5 rounded"
          style={{ backgroundColor: rarityInfo.color + '20', color: rarityInfo.color }}
        >
          {rarityInfo.name}
        </span>
      </div>

      <h4 className="font-bold text-sm text-[var(--ui-bone)] truncate">{artifact.name}</h4>
      <p className="text-[10px] text-[var(--ui-ash)] truncate">{typeInfo.description}</p>

      <div className="flex items-center justify-between mt-2 text-xs">
        <span className="text-[var(--oro-inca)]">+{artifact.power} Power</span>
        {artifact.isEquipped && (
          <span className="text-[var(--esmeralda-bright)]">Equipped</span>
        )}
      </div>

      {isSelected && isOwner && (
        <div className="mt-3 pt-3 border-t border-[var(--ui-slate)]">
          <PixelButton
            variant={actionLabel === 'Equip' ? 'primary' : 'secondary'}
            size="sm"
            fullWidth
            onClick={(e) => {
              e.stopPropagation()
              onAction()
            }}
            disabled={isActing}
            isLoading={isActing}
          >
            {actionLabel}
          </PixelButton>
        </div>
      )}
    </PixelCard>
  )
}
