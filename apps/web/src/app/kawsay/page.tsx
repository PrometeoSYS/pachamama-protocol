'use client'

import dynamic from 'next/dynamic'
import { Header, Container } from '@/components/layout'

// Note: metadata moved to layout.tsx since client components can't export metadata

// Dynamic import with SSR disabled to prevent hydration issues with wallet hooks
const KawsayContent = dynamic(
  () => import('./KawsayContent').then(mod => mod.KawsayContent),
  {
    ssr: false,
    loading: () => (
      <div className="w-full min-h-screen flex flex-col">
        <Header />
        <main className="w-full flex-1 pt-20 sm:pt-24 pb-16 sm:pb-20">
          <Container maxWidth="5xl">
            <div className="text-center mb-10">
              <h1 className="font-[var(--font-pixel)] text-[16px] md:text-[20px] uppercase tracking-wider text-[var(--ui-bone)] mb-3">
                <span className="text-[var(--esmeralda-bright)]">KAWSAY</span> - Life Force
              </h1>
              <p className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)] uppercase">Loading...</p>
            </div>
            <div className="space-y-8">
              <div className="h-32 bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] pixel-shimmer" />
              <div className="grid md:grid-cols-3 gap-6">
                <div className="h-40 bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] pixel-shimmer" />
                <div className="h-40 bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] pixel-shimmer" />
                <div className="h-40 bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] pixel-shimmer" />
              </div>
            </div>
          </Container>
        </main>
      </div>
    ),
  }
)

export default function KawsayPage() {
  return <KawsayContent />
}
