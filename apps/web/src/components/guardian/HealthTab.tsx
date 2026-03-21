'use client'

import { useState } from 'react'
import { PixelButton } from '@/components/ui/pixel/PixelButton'
import { PixelCard } from '@/components/ui/pixel/PixelCard'
import {
  useGuardianHealth,
  useTreatment,
  DISEASE_INFO,
  SEVERITY_INFO,
  calculateTreatmentCost,
  isDiseasesCurable,
  type Disease,
  type DiseaseType,
  type SeverityLevel,
} from '@/hooks/useDiseases'
import { formatKawsay, KAWSAY_COSTS } from '@/hooks/useKawsay'
import { cn } from '@/lib/utils'

interface HealthTabProps {
  guardianId: string
  isOwner: boolean
}

export function HealthTab({ guardianId, isOwner }: HealthTabProps) {
  const { data: health, isLoading, refetch } = useGuardianHealth(guardianId)
  const { treatDisease, boostImmunity, isLoading: isTreating, state, error, reset } = useTreatment({
    onSuccess: () => refetch(),
  })
  const [selectedDisease, setSelectedDisease] = useState<number | null>(null)

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-24 bg-[var(--ui-stone)] rounded-lg animate-pulse" />
        <div className="h-32 bg-[var(--ui-stone)] rounded-lg animate-pulse" />
      </div>
    )
  }

  const diseases = health?.diseases || []
  const immunityLevel = health?.immunityLevel || 0

  return (
    <div className="space-y-6">
      {/* Immunity Status */}
      <PixelCard className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-[var(--font-pixel)] text-sm uppercase text-[var(--ui-bone)]">
            Immunity System
          </h3>
          <div className="text-2xl">
            {immunityLevel >= 80 ? '🛡️' : immunityLevel >= 50 ? '⚔️' : '⚠️'}
          </div>
        </div>

        {/* Immunity Bar */}
        <div className="mb-3">
          <div className="flex justify-between text-xs text-[var(--ui-ash)] mb-1">
            <span>Immunity Level</span>
            <span>{immunityLevel}%</span>
          </div>
          <div className="h-3 bg-[var(--ui-night)] rounded-sm overflow-hidden border-2 border-[var(--ui-slate)]">
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${immunityLevel}%`,
                background: immunityLevel >= 80 ? 'var(--esmeralda-sacred)' :
                           immunityLevel >= 50 ? 'var(--oro-inca)' : '#ef4444'
              }}
            />
          </div>
        </div>

        {isOwner && (
          <PixelButton
            variant="secondary"
            size="sm"
            fullWidth
            onClick={() => boostImmunity(guardianId, String(KAWSAY_COSTS.ACTIONS.IMMUNITY_BOOST))}
            disabled={isTreating || immunityLevel >= 100}
            isLoading={isTreating && state === 'pending'}
          >
            Boost Immunity ({formatKawsay(KAWSAY_COSTS.ACTIONS.IMMUNITY_BOOST)} KAWSAY)
          </PixelButton>
        )}
      </PixelCard>

      {/* Active Diseases */}
      <div>
        <h3 className="font-[var(--font-pixel)] text-sm uppercase text-[var(--ui-bone)] mb-3">
          Active Conditions ({diseases.length})
        </h3>

        {diseases.length === 0 ? (
          <PixelCard className="p-6 text-center">
            <div className="text-4xl mb-2">✨</div>
            <p className="text-[var(--ui-ash)]">This Guardian is healthy</p>
          </PixelCard>
        ) : (
          <div className="space-y-3">
            {diseases.map((disease, index) => (
              <DiseaseCard
                key={index}
                disease={disease}
                index={index}
                isSelected={selectedDisease === index}
                onSelect={() => setSelectedDisease(selectedDisease === index ? null : index)}
                isOwner={isOwner}
                onTreat={() => {
                  const cost = calculateTreatmentCost(disease.diseaseType, disease.severity)
                  treatDisease(guardianId, index, cost.toString())
                }}
                isTreating={isTreating && selectedDisease === index}
              />
            ))}
          </div>
        )}
      </div>

      {/* Disease Guide */}
      <details className="group">
        <summary className="font-[var(--font-pixel)] text-xs uppercase text-[var(--ui-ash)] cursor-pointer hover:text-[var(--ui-bone)]">
          Disease Guide
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          {Object.entries(DISEASE_INFO).map(([type, info]) => (
            <div key={type} className="bg-[var(--ui-night)] rounded p-2 border border-[var(--ui-slate)]">
              <div className="flex items-center gap-2 mb-1">
                <span>{info.icon}</span>
                <span className="text-[var(--ui-bone)]">{info.name}</span>
              </div>
              <p className="text-[var(--ui-ash)]">{info.description}</p>
              {!info.curable && (
                <span className="text-red-400 text-[10px]">Incurable</span>
              )}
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

interface DiseaseCardProps {
  disease: Disease
  index: number
  isSelected: boolean
  onSelect: () => void
  isOwner: boolean
  onTreat: () => void
  isTreating: boolean
}

function DiseaseCard({ disease, index, isSelected, onSelect, isOwner, onTreat, isTreating }: DiseaseCardProps) {
  const diseaseInfo = DISEASE_INFO[disease.diseaseType as DiseaseType] || DISEASE_INFO[0]
  const severityInfo = SEVERITY_INFO[disease.severity as SeverityLevel] || SEVERITY_INFO[0]
  const treatmentCost = calculateTreatmentCost(disease.diseaseType, disease.severity)
  const isCurable = isDiseasesCurable(disease.diseaseType)

  return (
    <PixelCard
      className={cn(
        'p-4 cursor-pointer transition-all',
        isSelected && 'ring-2 ring-[var(--esmeralda-sacred)]'
      )}
      onClick={onSelect}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{diseaseInfo.icon}</span>
          <div>
            <h4 className="font-bold text-[var(--ui-bone)]">{diseaseInfo.name}</h4>
            <p className="text-xs text-[var(--ui-ash)]">{diseaseInfo.description}</p>
          </div>
        </div>
        <div
          className="px-2 py-1 rounded text-xs font-bold"
          style={{ backgroundColor: severityInfo.color + '20', color: severityInfo.color }}
        >
          {severityInfo.name}
        </div>
      </div>

      {/* Stats Impact */}
      <div className="flex items-center gap-4 text-xs text-[var(--ui-ash)] mb-3">
        <span>Penalty: -{severityInfo.penalty}%</span>
        {disease.isChronic && <span className="text-red-400">Chronic</span>}
        <span>Epoch: {disease.contractedEpoch}</span>
      </div>

      {/* Treatment Section */}
      {isSelected && isOwner && (
        <div className="pt-3 border-t border-[var(--ui-slate)]">
          {isCurable ? (
            <PixelButton
              variant="primary"
              size="sm"
              fullWidth
              onClick={(e) => {
                e.stopPropagation()
                onTreat()
              }}
              disabled={isTreating}
              isLoading={isTreating}
            >
              Treat ({formatKawsay(treatmentCost)} KAWSAY)
            </PixelButton>
          ) : (
            <p className="text-center text-red-400 text-sm">
              This condition cannot be cured
            </p>
          )}
        </div>
      )}
    </PixelCard>
  )
}
