/**
 * Navigation Configuration
 * Centralized navigation links for the application
 *
 * Structure:
 * - PRIMARY_NAV: Always visible in header (max 3 items)
 * - SECONDARY_NAV: Shown in "More" dropdown
 * - MOBILE_NAV: Full navigation for mobile menu
 */

export interface NavLink {
  href: string
  label: string
  icon?: string
  description?: string
}

export interface NavGroup {
  label: string
  links: NavLink[]
}

// ============================================================================
// Primary Navigation (always visible)
// ============================================================================

export const PRIMARY_NAV: NavLink[] = [
  { href: '/collection', label: 'Collection' },
  { href: '/marketplace', label: 'Marketplace' },
  { href: '/mint', label: 'Mint' },
]

// ============================================================================
// Secondary Navigation (in dropdown)
// ============================================================================

export const SECONDARY_NAV: NavLink[] = [
  { href: '/my-nfts', label: 'My NFTs', icon: '👤', description: 'Your Guardians' },
  { href: '/kawsay', label: 'KAWSAY', icon: '✨', description: 'Life Force Token' },
  { href: '/tinkuy', label: 'Tinkuy', icon: '🥚', description: 'Breed Guardians' },
  { href: '/calendar', label: 'Calendar', icon: '🌙', description: 'Andean Calendar' },
  { href: '/docs', label: 'Docs', icon: '📚', description: 'Documentation' },
  { href: '/admin', label: 'Admin', icon: '🔧', description: 'Testing Panel (Dev)' },
]

// ============================================================================
// Full Navigation (for mobile and legacy)
// ============================================================================

export const NAV_LINKS: NavLink[] = [
  { href: '/', label: 'Home' },
  ...PRIMARY_NAV,
  ...SECONDARY_NAV,
]

// ============================================================================
// Grouped Navigation (for organized dropdowns)
// ============================================================================

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Guardians',
    links: [
      { href: '/collection', label: 'Collection', icon: '🏛️' },
      { href: '/my-nfts', label: 'My NFTs', icon: '👤' },
      { href: '/mint', label: 'Mint', icon: '⚡' },
    ],
  },
  {
    label: 'Economy',
    links: [
      { href: '/kawsay', label: 'KAWSAY', icon: '✨' },
      { href: '/tinkuy', label: 'Tinkuy', icon: '🥚' },
      { href: '/marketplace', label: 'Marketplace', icon: '🏪' },
    ],
  },
  {
    label: 'Explore',
    links: [
      { href: '/calendar', label: 'Calendar', icon: '🌙' },
      { href: '/docs', label: 'Docs', icon: '📚' },
    ],
  },
]

// ============================================================================
// Footer Links
// ============================================================================

export const FOOTER_LINKS = {
  explorer: 'https://suiscan.xyz/testnet',
  docs: '/docs',
  twitter: 'https://twitter.com/pachamama',
} as const
