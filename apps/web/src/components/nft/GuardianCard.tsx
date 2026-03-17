'use client'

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

export function GuardianCard({ guardian, useDynamicImage = true }: GuardianCardProps) {
  const lineage = getLineageByName(guardian.lineage)
  const color = lineage?.color ?? '#ffffff'
  const bgClass = lineage?.bgClass ?? 'bg-gray-500'
  const textClass = lineage?.textClass ?? 'text-white'

  // Use dynamic API for on-chain DNA rendering, or fallback to static images
  const imageUrl = useDynamicImage
    ? getDynamicGuardianImageUrl(guardian.objectId)
    : getGuardianImageUrl(guardian.number, guardian.lineage)

  return (
    <Link href={`/guardian/${guardian.objectId}`} aria-label={`View ${guardian.name}, ${guardian.lineage} Guardian #${guardian.number}`}>
      <div className="bg-[#1a1a24] border border-white/10 rounded-2xl overflow-hidden card-hover group cursor-pointer">
        {/* NFT Image */}
        <div className="aspect-square relative overflow-hidden bg-[#12121a]">
          {useDynamicImage ? (
            // SVG from dynamic API
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={`${guardian.name} - ${guardian.lineage} Guardian`}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <Image
              src={imageUrl}
              alt={`${guardian.name} - ${guardian.lineage} Guardian`}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 768px) 50vw, 25vw"
            />
          )}

          {/* Lineage Badge */}
          <div
            className={`absolute top-3 left-3 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide ${bgClass} ${textClass} shadow-lg`}
          >
            {guardian.lineage}
          </div>

          {/* Generation Badge */}
          <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-medium bg-black/50 text-white backdrop-blur-sm">
            Gen {guardian.generation}
          </div>

          {/* Staked Badge */}
          {guardian.isStaked && (
            <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-400 text-black">
              Staked
            </div>
          )}

          {/* Number overlay on hover */}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="text-4xl font-black text-white/80">#{guardian.number}</span>
          </div>
        </div>

        {/* Info */}
        <div className="p-4">
          <div className="font-semibold text-base mb-1 truncate group-hover:text-emerald-400 transition-colors">
            {guardian.name || `Guardian #${guardian.number}`}
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-500">
              #{String(guardian.number).padStart(4, '0')}
            </span>
            <span className="font-medium" style={{ color }}>
              {guardian.lineage}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}

export function GuardianCardSkeleton() {
  return (
    <div className="bg-[#1a1a24] border border-white/10 rounded-2xl overflow-hidden">
      {/* Image placeholder */}
      <div className="aspect-square bg-gradient-to-br from-white/5 to-white/10 relative">
        {/* Shimmer effect */}
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
        {/* Badge placeholders */}
        <div className="absolute top-3 left-3 w-16 h-6 bg-white/10 rounded-full animate-pulse" />
        <div className="absolute top-3 right-3 w-12 h-6 bg-white/10 rounded-full animate-pulse" />
      </div>
      {/* Info placeholder */}
      <div className="p-4 space-y-3">
        <div className="h-5 bg-white/10 rounded w-3/4 animate-pulse" />
        <div className="flex justify-between">
          <div className="h-4 bg-white/10 rounded w-16 animate-pulse" />
          <div className="h-4 bg-white/10 rounded w-14 animate-pulse" />
        </div>
      </div>
    </div>
  )
}
