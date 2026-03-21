'use client'

import dynamic from 'next/dynamic'
import { Header, Container } from '@/components/layout'
import { GuardianCardSkeleton } from '@/components/nft'

// Dynamic import with SSR disabled to prevent hydration issues with wallet hooks
const MyNFTsContent = dynamic(() => import('./MyNFTsContent').then(mod => mod.MyNFTsContent), {
  ssr: false,
  loading: () => (
    <div>
      <div className="text-center mb-8 sm:mb-12">
        <h1 className="font-[var(--font-pixel)] text-[14px] sm:text-[16px] md:text-[20px] uppercase tracking-wider text-[var(--ui-bone)] mb-2 sm:mb-3">
          My Guardians
        </h1>
        <p className="font-[var(--font-pixel)] text-[8px] sm:text-[10px] text-[var(--ui-ash)] uppercase">Loading...</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <GuardianCardSkeleton key={i} />
        ))}
      </div>
    </div>
  ),
})

export default function MyNFTsPage() {
  return (
    <div className="w-full min-h-screen flex flex-col">
      <Header />
      <main className="w-full flex-1 pt-20 sm:pt-24 pb-16 sm:pb-20">
        <Container>
          <MyNFTsContent />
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
