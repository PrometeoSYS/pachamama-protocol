import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Pachamama Protocol',
    short_name: 'Pachamama',
    description: 'Genesis collection of 3,333 unique Guardians with sacred DNA on SUI Network',
    start_url: '/',
    display: 'standalone',
    background_color: '#0A0A0F',
    theme_color: '#1A7F4B',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/favicon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    categories: ['games', 'entertainment', 'lifestyle'],
    screenshots: [],
  }
}
