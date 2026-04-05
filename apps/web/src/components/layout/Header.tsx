'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import { Logo } from '@/components/ui'
import { PRIMARY_NAV, SECONDARY_NAV, NAV_LINKS } from '@/config'

// Dynamic imports for wallet components (SSR-safe)
const WalletSection = dynamic(() => import('./WalletSection').then(m => m.WalletSection), {
  ssr: false,
  loading: () => <div className="w-24 h-8 bg-[var(--ui-stone)] animate-pulse border-4 border-[var(--ui-slate)]" />
})

// ============================================================================
// NavDropdown Component
// ============================================================================

interface NavDropdownProps {
  label: string
  isOpen: boolean
  onToggle: () => void
  onClose: () => void
}

function NavDropdown({ label, isOpen, onToggle, onClose }: NavDropdownProps) {
  const pathname = usePathname()
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target
      if (
        dropdownRef.current &&
        target instanceof Node &&
        !dropdownRef.current.contains(target)
      ) {
        onClose()
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen, onClose])

  // Check if any secondary link is active
  const hasActiveChild = SECONDARY_NAV.some(link => pathname === link.href)

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={onToggle}
        className={`
          flex items-center gap-1
          px-4 py-2
          font-[var(--font-pixel)] text-[10px] uppercase tracking-wider
          border-4
          shadow-[4px_4px_0_0_var(--ui-void)]
          active:translate-x-1 active:translate-y-1 active:shadow-none
          transition-none
          ${hasActiveChild
            ? 'text-[var(--ui-void)] bg-[var(--esmeralda-sacred)] border-[var(--esmeralda-bright)]'
            : 'text-[var(--ui-ash)] bg-[var(--ui-stone)] border-[var(--ui-slate)] hover:text-[var(--esmeralda-bright)] hover:border-[var(--esmeralda-sacred)]'
          }
        `}
      >
        {label}
        <svg
          className={`w-3 h-3 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="currentColor"
          viewBox="0 0 16 16"
        >
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="2" fill="none" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-48 bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] shadow-[4px_4px_0_0_var(--ui-void)] z-50">
          {SECONDARY_NAV.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={onClose}
              className={`
                flex items-center gap-3 px-4 py-3
                font-[var(--font-pixel)] text-[10px] uppercase
                border-b-2 border-[var(--ui-slate)] last:border-b-0
                transition-none
                ${pathname === link.href
                  ? 'bg-[var(--esmeralda-sacred)]/20 text-[var(--esmeralda-bright)]'
                  : 'text-[var(--ui-bone)] hover:bg-[var(--ui-stone)] hover:text-[var(--esmeralda-bright)]'
                }
              `}
            >
              {link.icon && <span className="text-base">{link.icon}</span>}
              <div>
                <div>{link.label}</div>
                {link.description && (
                  <div className="text-[8px] text-[var(--ui-ash)] normal-case tracking-normal mt-0.5">
                    {link.description}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Header Component
// ============================================================================

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const pathname = usePathname()

  // Memoized handlers to prevent re-renders
  const handleToggleDropdown = useCallback(() => setDropdownOpen(prev => !prev), [])
  const handleCloseDropdown = useCallback(() => setDropdownOpen(false), [])
  const handleToggleMobileMenu = useCallback(() => setMobileMenuOpen(prev => !prev), [])
  const handleCloseMobileMenu = useCallback(() => setMobileMenuOpen(false), [])

  // Close dropdown when route changes
  useEffect(() => {
    setDropdownOpen(false)
    setMobileMenuOpen(false)
  }, [pathname])

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[var(--ui-void)] border-b-8 border-[var(--ui-slate)] shadow-[0_8px_0_0_var(--ui-void)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <Logo size="md" showText />
        </Link>

        {/* Desktop Navigation - Clean Structure */}
        <nav className="hidden lg:flex items-center gap-2">
          {/* Primary Links */}
          {PRIMARY_NAV.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`
                px-4 py-2
                font-[var(--font-pixel)] text-[10px] uppercase tracking-wider
                border-4
                shadow-[4px_4px_0_0_var(--ui-void)]
                active:translate-x-1 active:translate-y-1 active:shadow-none
                transition-none
                ${pathname === link.href
                  ? 'text-[var(--ui-void)] bg-[var(--esmeralda-sacred)] border-[var(--esmeralda-bright)]'
                  : 'text-[var(--ui-ash)] bg-[var(--ui-stone)] border-[var(--ui-slate)] hover:text-[var(--esmeralda-bright)] hover:border-[var(--esmeralda-sacred)]'
                }
              `}
            >
              {pathname === link.href ? '▶ ' : ''}{link.label}
            </Link>
          ))}

          {/* More Dropdown */}
          <NavDropdown
            label="More"
            isOpen={dropdownOpen}
            onToggle={handleToggleDropdown}
            onClose={handleCloseDropdown}
          />
        </nav>

        {/* Right side - Wallet Section */}
        <div className="flex items-center gap-3">
          <WalletSection />

          {/* Mobile menu button */}
          <button
            onClick={handleToggleMobileMenu}
            className="lg:hidden p-3 text-[var(--ui-bone)] bg-[var(--ui-stone)] border-4 border-[var(--ui-slate)] shadow-[4px_4px_0_0_var(--ui-void)] hover:border-[var(--esmeralda-sacred)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-none"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? (
              <svg className="w-6 h-6" viewBox="0 0 16 16" fill="currentColor">
                <rect x="2" y="7" width="12" height="2" />
                <rect x="7" y="2" width="2" height="12" />
                <rect x="3" y="3" width="2" height="2" />
                <rect x="11" y="3" width="2" height="2" />
                <rect x="3" y="11" width="2" height="2" />
                <rect x="11" y="11" width="2" height="2" />
              </svg>
            ) : (
              <svg className="w-6 h-6" viewBox="0 0 16 16" fill="currentColor">
                <rect x="1" y="2" width="14" height="2" />
                <rect x="1" y="7" width="14" height="2" />
                <rect x="1" y="12" width="14" height="2" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <nav className="lg:hidden bg-[var(--ui-night)] border-t-4 border-[var(--ui-slate)] absolute top-16 sm:top-20 left-0 right-0 shadow-[0_8px_0_0_var(--ui-void)]">
          <div className="p-4 space-y-2">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={handleCloseMobileMenu}
                className={`
                  flex items-center gap-3
                  py-3 px-4
                  font-[var(--font-pixel)] text-[10px] uppercase tracking-wider
                  border-4
                  shadow-[4px_4px_0_0_var(--ui-void)]
                  active:translate-x-1 active:translate-y-1 active:shadow-none
                  transition-none
                  ${pathname === link.href
                    ? 'bg-[var(--esmeralda-sacred)] text-[var(--ui-void)] border-[var(--esmeralda-bright)]'
                    : 'bg-[var(--ui-stone)] text-[var(--ui-bone)] border-[var(--ui-slate)] hover:border-[var(--esmeralda-sacred)] hover:text-[var(--esmeralda-bright)]'
                  }
                `}
              >
                <span className="text-lg">{pathname === link.href ? '▶' : '◆'}</span>
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  )
}
