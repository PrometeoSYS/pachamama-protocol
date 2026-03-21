'use client'

import { use } from 'react'
import dynamic from 'next/dynamic'
import { Header, Container } from '@/components/layout'

// Dynamic import with SSR disabled to prevent hydration issues with wallet hooks
const GuardianDetailContent = dynamic(
  () => import('./GuardianDetailContent').then(mod => mod.GuardianDetailContent),
  {
    ssr: false,
    loading: () => (
      <div className="w-full min-h-screen flex flex-col">
        <Header />
        <main className="w-full flex-1 pt-24 pb-16">
          <Container maxWidth="4xl">
            <div className="animate-pulse">
              <div className="h-96 bg-white/5 rounded-xl mb-6" />
              <div className="h-8 bg-white/5 rounded w-1/3 mb-4" />
              <div className="h-4 bg-white/5 rounded w-1/2" />
            </div>
          </Container>
        </main>
      </div>
    ),
  }
)

interface PageProps {
  params: Promise<{ id: string }>
}

export default function GuardianDetailPage({ params }: PageProps) {
  const { id } = use(params)
  return <GuardianDetailContent id={id} />
}
