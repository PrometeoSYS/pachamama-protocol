import { Suspense } from 'react'
import { TinkuyContent } from './TinkuyContent'

// Force dynamic rendering - wallet hooks require client context
export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Tinkuy | Pachamama Protocol',
  description: 'Sacred breeding ritual for Guardian offspring',
}

export default function TinkuyPage() {
  return (
    <main className="pt-24 pb-16 px-5">
      <Suspense fallback={<TinkuyLoadingSkeleton />}>
        <TinkuyContent />
      </Suspense>
    </main>
  )
}

function TinkuyLoadingSkeleton() {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-10">
        <div className="h-10 w-48 bg-white/10 rounded-lg mx-auto mb-4 animate-pulse" />
        <div className="h-5 w-72 bg-white/10 rounded-lg mx-auto animate-pulse" />
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="h-96 bg-white/5 rounded-2xl animate-pulse" />
        <div className="h-96 bg-white/5 rounded-2xl animate-pulse" />
      </div>
    </div>
  )
}
