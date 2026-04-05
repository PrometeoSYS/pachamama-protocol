'use client'

import { memo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { Guardian } from '@/types/guardian'
import { getLineageByName } from '@/config'
import { getDynamicGuardianImageUrl, getGuardianImageUrl } from '@/lib/utils'

interface GuardianCardProps {
  guardian: Guardian
  /** Use dynamic API for image (from on-chain DNA) */
  useDynamicImage?: boolean
}

export const GuardianCard = memo(function GuardianCard({ guardian, useDynamicImage = true }: GuardianCardProps) {
  const lineage = getLineageByName(guardian.lineage)
  const color = lineage?.color ?? '#ffffff'

  // Use dynamic API for on-chain DNA rendering, or fallback to static images
  const imageUrl = useDynamicImage
    ? getDynamicGuardianImageUrl(guardian.objectId)
    : getGuardianImageUrl(guardian.number, guardian.lineage)

  return (
    <Link href={`/guardian/${guardian.objectId}`} aria-label={`View ${guardian.name}, ${guardian.lineage} Guardian #${guardian.number}`}>
      <div
        className="bg-[var(--ui-stone)] border-8 border-[var(--ui-slate)] overflow-hidden shadow-[8px_8px_0_0_var(--ui-void)] hover:translate-y-[-8px] active:translate-y-0 active:shadow-[4px_4px_0_0_var(--ui-void)] group cursor-pointer"
        style={{
          borderColor: color,
          transition: 'transform 0.05s steps(2), box-shadow 0.05s steps(2)'
        }}
      >
        {/* NFT Image */}
        <div className="aspect-square relative overflow-hidden bg-[var(--ui-night)] dither-checker">
          {useDynamicImage ? (
            // SVG from dynamic API
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={`${guardian.name} - ${guardian.lineage} Guardian`}
              className="w-full h-full object-cover pixel-crisp"
              loading="lazy"
            />
          ) : (
            <Image
              src={imageUrl}
              alt={`${guardian.name} - ${guardian.lineage} Guardian`}
              fill
              className="object-cover pixel-crisp"
              sizes="(max-width: 768px) 50vw, 25vw"
            />
          )}

          {/* Lineage Badge - NES Style */}
          <div
            className="absolute top-0 left-0 px-2 py-1 font-[var(--font-pixel)] text-[8px] uppercase text-[var(--ui-void)] border-b-4 border-r-4"
            style={{ backgroundColor: color, borderColor: 'rgba(0,0,0,0.3)' }}
          >
            {guardian.lineage}
          </div>

          {/* Generation Badge */}
          <div className="absolute top-0 right-0 px-2 py-1 font-[var(--font-pixel)] text-[6px] uppercase bg-[var(--ui-void)] text-[var(--ui-bone)] border-b-4 border-l-4 border-[var(--ui-slate)]">
            GEN{guardian.generation}
          </div>

          {/* Staked Badge */}
          {guardian.isStaked && (
            <div className="absolute bottom-0 right-0 px-2 py-1 font-[var(--font-pixel)] text-[6px] uppercase bg-[var(--esmeralda-sacred)] text-[var(--ui-void)] border-t-4 border-l-4 border-[var(--esmeralda-dark)] hard-blink">
              STAKED
            </div>
          )}

          {/* Number overlay on hover - NES Style */}
          <div className="absolute inset-0 bg-[var(--ui-void)]/80 opacity-0 group-hover:opacity-100 flex items-center justify-center dither-dense" style={{ transition: 'opacity 0.05s steps(2)' }}>
            <span className="font-[var(--font-pixel)] text-3xl text-[var(--ui-bone)] text-shadow-deep">
              #{guardian.number}
            </span>
          </div>
        </div>

        {/* Info */}
        <div className="p-3 border-t-4" style={{ borderColor: 'rgba(0,0,0,0.3)' }}>
          <div className="font-[var(--font-pixel)] text-[10px] uppercase tracking-wider text-[var(--ui-bone)] mb-1 truncate group-hover:text-[var(--esmeralda-bright)]" style={{ transition: 'color 0.05s steps(2)' }}>
            {guardian.name || `GUARDIAN #${guardian.number}`}
          </div>
          <div className="flex justify-between items-center">
            <span className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)]">
              #{String(guardian.number).padStart(4, '0')}
            </span>
            <span className="font-[var(--font-pixel)] text-[8px]" style={{ color }}>
              ◆ {guardian.lineage}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
})

export function GuardianCardSkeleton() {
  return (
    <div className="bg-[var(--ui-stone)] border-8 border-[var(--ui-slate)] overflow-hidden shadow-[8px_8px_0_0_var(--ui-void)]">
      {/* Image placeholder */}
      <div className="aspect-square bg-[var(--ui-night)] relative pixel-shimmer dither-checker">
        {/* Badge placeholders */}
        <div className="absolute top-0 left-0 w-16 h-6 bg-[var(--ui-slate)]" />
        <div className="absolute top-0 right-0 w-12 h-6 bg-[var(--ui-slate)]" />
      </div>
      {/* Info placeholder */}
      <div className="p-3 border-t-4 border-[var(--ui-slate)] space-y-2">
        <div className="h-4 bg-[var(--ui-slate)] w-3/4 pixel-shimmer" />
        <div className="flex justify-between">
          <div className="h-3 bg-[var(--ui-slate)] w-12" />
          <div className="h-3 bg-[var(--ui-slate)] w-10" />
        </div>
      </div>
    </div>
  )
}
