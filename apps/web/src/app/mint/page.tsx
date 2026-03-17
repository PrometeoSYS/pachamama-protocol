'use client'

import dynamic from 'next/dynamic'
import { Header, Container } from '@/components/layout'

// Dynamic import with SSR disabled to prevent hydration issues with wallet hooks
const MintContent = dynamic(() => import('./MintContent').then(mod => mod.MintContent), {
  ssr: false,
  loading: () => (
    <div className="max-w-lg mx-auto">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold mb-3">Mint Guardian</h1>
        <p className="text-gray-400">Loading...</p>
      </div>
      <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-6">
        <div className="text-center py-10">
          <div className="animate-pulse">
            <div className="h-12 w-12 bg-white/5 rounded-full mx-auto mb-4" />
            <div className="h-4 bg-white/5 rounded w-32 mx-auto" />
          </div>
        </div>
      </div>
    </div>
  ),
})

export default function MintPage() {
  return (
    <div className="w-full min-h-screen flex flex-col">
      <Header />
      <main className="w-full flex-1 pt-24 pb-20">
        <Container>
          <MintContent />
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
