'use client'

import dynamic from 'next/dynamic'
import { Header, Container } from '@/components/layout'
import { PixelCard } from '@/components/ui/pixel'

// Dynamic import with SSR disabled to prevent hydration issues with wallet hooks
const MintContent = dynamic(() => import('./MintContent').then(mod => mod.MintContent), {
  ssr: false,
  loading: () => (
    <div className="max-w-lg mx-auto">
      <div className="text-center mb-10">
        <h1 className="font-[var(--font-pixel)] text-[16px] md:text-[20px] uppercase tracking-wider text-[var(--ui-bone)] mb-3">
          Mint Guardian
        </h1>
        <p className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)] uppercase">Loading...</p>
      </div>
      <PixelCard variant="default" className="p-6">
        <div className="text-center py-10">
          <div className="pixel-shimmer h-12 w-12 mx-auto mb-4" />
          <div className="pixel-shimmer h-4 w-32 mx-auto" />
        </div>
      </PixelCard>
    </div>
  ),
})

export default function MintPage() {
  return (
    <div className="w-full min-h-screen flex flex-col">
      <Header />
      <main className="w-full flex-1 pt-20 sm:pt-24 pb-16 sm:pb-20">
        <Container>
          <MintContent />
        </Container>
      </main>
      <footer className="w-full border-t-4 border-[var(--ui-slate)] py-4 sm:py-6">
        <Container className="text-center font-[var(--font-pixel)] text-[6px] sm:text-[8px] text-[var(--ui-ash)] uppercase tracking-wider">
          Pachamama Protocol © 2025
        </Container>
      </footer>
    </div>
  )
}
