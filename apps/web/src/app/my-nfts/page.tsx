'use client'

import dynamic from 'next/dynamic'
import { Header, Container } from '@/components/layout'
import { GuardianCardSkeleton } from '@/components/nft'

// Dynamic import with SSR disabled to prevent hydration issues with wallet hooks
const MyNFTsContent = dynamic(() => import('./MyNFTsContent').then(mod => mod.MyNFTsContent), {
  ssr: false,
  loading: () => (
    <div>
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-3">My Guardians</h1>
        <p className="text-gray-400">Loading...</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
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
      <main className="w-full flex-1 pt-24 pb-20">
        <Container>
          <MyNFTsContent />
        </Container>
      </main>
      <footer className="w-full border-t border-white/10 py-6">
        <Container className="text-center text-gray-500 text-sm">
          Pachamama Protocol © 2025
        </Container>
      </footer>
    </div>
  )
}
