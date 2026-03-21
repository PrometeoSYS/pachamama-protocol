'use client'

import dynamic from 'next/dynamic'

// Disable SSR for wallet-dependent component
const TinkuyContent = dynamic(
  () => import('./TinkuyContent').then(mod => mod.TinkuyContent),
  {
    ssr: false,
    loading: () => <TinkuyLoadingSkeleton />,
  }
)

// Note: metadata moved to layout.tsx since client components can't export metadata

export default function TinkuyPage() {
  return (
    <main className="pt-20 sm:pt-24 pb-12 sm:pb-16 px-4 sm:px-5">
      <TinkuyContent />
    </main>
  )
}

function TinkuyLoadingSkeleton() {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-6 sm:mb-10">
        <div className="h-8 sm:h-10 w-36 sm:w-48 bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] mx-auto mb-3 sm:mb-4 pixel-shimmer" />
        <div className="h-4 sm:h-5 w-56 sm:w-72 bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] mx-auto pixel-shimmer" />
      </div>
      <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
        <div className="h-72 sm:h-96 bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] pixel-shimmer" />
        <div className="h-72 sm:h-96 bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] pixel-shimmer" />
      </div>
    </div>
  )
}
