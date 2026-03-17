import type { Metadata } from 'next'
import { DocsContent } from './DocsContent'

export const metadata: Metadata = {
  title: 'Documentation | Pachamama Protocol',
  description: 'Complete guide to Pachamama Protocol - Guardians, DNA, KAWSAY, Tinkuy breeding, and developer resources.',
  keywords: ['Pachamama', 'Documentation', 'NFT', 'SUI', 'KAWSAY', 'Tinkuy', 'Guardians'],
}

export default function DocsPage() {
  return <DocsContent />
}
