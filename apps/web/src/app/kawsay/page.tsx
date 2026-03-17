import { Suspense } from 'react'
import { KawsayContent } from './KawsayContent'

// Force dynamic rendering - wallet hooks require client context
export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'KAWSAY - Life Force | Pachamama Protocol',
  description: 'Manage your KAWSAY tokens. Claim earnings from Guardians, view treasury stats, and spend on rituals.',
}

function LoadingSkeleton() {
  return (
    <div className="animate-pulse space-y-8">
      <div className="h-32 bg-white/5 rounded-2xl" />
      <div className="grid md:grid-cols-3 gap-6">
        <div className="h-40 bg-white/5 rounded-2xl" />
        <div className="h-40 bg-white/5 rounded-2xl" />
        <div className="h-40 bg-white/5 rounded-2xl" />
      </div>
      <div className="h-64 bg-white/5 rounded-2xl" />
    </div>
  )
}

export default function KawsayPage() {
  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <KawsayContent />
    </Suspense>
  )
}
