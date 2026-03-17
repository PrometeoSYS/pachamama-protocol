/**
 * Navigation Configuration
 * Centralized navigation links for the application
 */

export interface NavLink {
  href: string
  label: string
}

export const NAV_LINKS: NavLink[] = [
  { href: '/', label: 'Home' },
  { href: '/collection', label: 'Collection' },
  { href: '/my-nfts', label: 'My NFTs' },
  { href: '/mint', label: 'Mint' },
  { href: '/tinkuy', label: 'Tinkuy' },
  { href: '/kawsay', label: 'KAWSAY' },
  { href: '/docs', label: 'Docs' },
]

export const FOOTER_LINKS = {
  explorer: 'https://suiscan.xyz/testnet',
  docs: '/docs',
  twitter: 'https://twitter.com/pachamama',
} as const
