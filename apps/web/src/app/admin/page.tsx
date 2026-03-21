'use client'

import dynamic from 'next/dynamic'
import { Header, Container } from '@/components/layout'
import { PixelCard } from '@/components/ui/pixel'

// Dynamic import to avoid SSR issues with wallet hooks
const AdminContent = dynamic(() => import('./AdminContent').then(mod => mod.AdminContent), {
  ssr: false,
  loading: () => (
    <div className="text-center py-10">
      <div className="text-4xl mb-4 pixel-bounce">🔧</div>
      <div className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-ash)] uppercase">
        Loading Admin Panel...
      </div>
    </div>
  ),
})

export default function AdminPage() {
  return (
    <div className="w-full min-h-screen flex flex-col">
      <Header />
      <main className="w-full flex-1 pt-20 sm:pt-24 pb-16 sm:pb-20">
        <Container>
          {/* Warning Banner */}
          <PixelCard variant="glow" className="!border-[var(--oro-sun)] mb-6">
            <div className="flex items-center gap-3">
              <div className="text-2xl">⚠️</div>
              <div>
                <div className="font-[var(--font-pixel)] text-[10px] uppercase text-[var(--oro-sun)]">
                  Development Mode
                </div>
                <div className="font-[var(--font-pixel-alt)] text-xs text-[var(--ui-ash)]">
                  This page is for testing all protocol functions. Use on testnet only.
                </div>
              </div>
            </div>
          </PixelCard>

          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="font-[var(--font-pixel)] text-[16px] md:text-[20px] uppercase tracking-wider text-[var(--ui-bone)] mb-2">
              Admin / Testing Panel
            </h1>
            <p className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)] uppercase">
              Test all protocol functions without restrictions
            </p>
          </div>

          <AdminContent />
        </Container>
      </main>
      <footer className="w-full border-t-4 border-[var(--ui-slate)] py-4 sm:py-6">
        <Container className="text-center font-[var(--font-pixel)] text-[6px] sm:text-[8px] text-[var(--ui-ash)] uppercase tracking-wider">
          Pachamama Protocol - Dev Mode
        </Container>
      </footer>
    </div>
  )
}
