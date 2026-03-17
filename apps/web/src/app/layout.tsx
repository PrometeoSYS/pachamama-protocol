import type { Metadata } from 'next'
import { Providers } from './providers'
import './globals.css'

export const metadata: Metadata = {
  title: 'Pachamama Protocol | Guardian NFTs on SUI',
  description: 'Genesis collection of 3,333 unique Guardians with sacred DNA on SUI Network',
  keywords: ['NFT', 'SUI', 'Blockchain', 'Guardians', 'Web3'],
  icons: {
    icon: '/favicon.svg',
    apple: '/favicon.svg',
  },
  openGraph: {
    title: 'Pachamama Protocol',
    description: 'Genesis collection of 3,333 unique Guardians with sacred DNA',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="w-full">
      <body className="antialiased w-full min-h-screen">
        <Providers>
          <div className="w-full min-h-screen flex flex-col">
            {children}
          </div>
        </Providers>
      </body>
    </html>
  )
}
