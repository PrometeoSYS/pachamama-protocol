'use client'

import { useState, useEffect, useCallback } from 'react'

/**
 * Hook for scroll spy navigation
 * Tracks which section is currently visible in the viewport
 */
export function useScrollSpy(sectionIds: string[], offset = 100) {
  const [activeSection, setActiveSection] = useState(sectionIds[0] || '')

  const handleScroll = useCallback(() => {
    const scrollPosition = window.scrollY + offset

    // Find the section that is currently in view
    for (let i = sectionIds.length - 1; i >= 0; i--) {
      const section = document.getElementById(sectionIds[i])
      if (section) {
        const sectionTop = section.offsetTop
        if (scrollPosition >= sectionTop) {
          setActiveSection(sectionIds[i])
          return
        }
      }
    }

    // Default to first section if none matched
    if (sectionIds.length > 0) {
      setActiveSection(sectionIds[0])
    }
  }, [sectionIds, offset])

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll() // Check initial position

    return () => window.removeEventListener('scroll', handleScroll)
  }, [handleScroll])

  const scrollToSection = useCallback((sectionId: string) => {
    const section = document.getElementById(sectionId)
    if (section) {
      const top = section.offsetTop - offset + 20
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }, [offset])

  return { activeSection, scrollToSection }
}
