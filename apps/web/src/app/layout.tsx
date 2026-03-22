import type { Metadata, Viewport } from 'next'
import { Press_Start_2P, VT323 } from 'next/font/google'
import { Providers } from './providers'
import './globals.css'

// Pixel fonts
const pixelFont = Press_Start_2P({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-pixel',
})

const pixelFontAlt = VT323({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-pixel-alt',
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://pachamamaprotocol.com'

// Viewport configuration (Next.js 16+ pattern)
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
  themeColor: '#0A0A0F',
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Pachamama Protocol | Guardian NFTs on SUI',
    template: '%s | Pachamama Protocol',
  },
  description: 'Genesis collection of 3,333 unique Guardians with sacred DNA on SUI Network. Living mentors connected to the cosmos and ancestral wisdom.',
  keywords: ['NFT', 'SUI', 'Blockchain', 'Guardians', 'Web3', 'Pixel Art', 'Andean', 'Sacred Geometry', 'KAWSAY'],
  authors: [{ name: 'Pachamama Protocol' }],
  creator: 'Pachamama Protocol',
  publisher: 'Pachamama Protocol',
  // Mobile & PWA optimizations
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Pachamama',
  },
  formatDetection: {
    telephone: false,
  },
  other: {
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'msapplication-TileColor': '#0A0A0F',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/favicon.svg',
    apple: '/favicon.svg',
    shortcut: '/favicon.svg',
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: 'Pachamama Protocol',
    title: 'Pachamama Protocol | Guardian NFTs on SUI',
    description: 'Genesis collection of 3,333 unique Guardians with sacred DNA on SUI Network',
    images: [
      {
        url: '/images/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Pachamama Protocol - Guardian NFTs',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pachamama Protocol | Guardian NFTs on SUI',
    description: 'Genesis collection of 3,333 unique Guardians with sacred DNA on SUI Network',
    images: ['/images/og-image.png'],
    creator: '@PachamamaNFT',
  },
  verification: {
    // Add when available
    // google: 'verification-code',
    // yandex: 'verification-code',
  },
  category: 'technology',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`w-full ${pixelFont.variable} ${pixelFontAlt.variable}`}>
      <body
        className="w-full min-h-screen font-pixel pixel-art-container"
        style={{
          // Disable font smoothing for crisp pixel fonts
          WebkitFontSmoothing: 'none',
          MozOsxFontSmoothing: 'grayscale',
          textRendering: 'optimizeSpeed',
        }}
      >
        <Providers>
          <div className="w-full min-h-screen flex flex-col">
            {children}
          </div>
        </Providers>
      </body>
    </html>
  )
}
