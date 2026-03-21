'use client'

import { useQuery } from '@tanstack/react-query'
import { getObject } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'

// Lunar phases (must match contract)
export const LUNAR_PHASES = {
  NEW_MOON: 0,
  WAXING: 1,
  FULL_MOON: 2,
  WANING: 3,
  LUNAR_ECLIPSE: 4,
  SOLAR_ECLIPSE: 5,
} as const

// Seasons (must match contract)
export const SEASONS = {
  SPRING: 0,
  SUMMER: 1,
  AUTUMN: 2,
  WINTER: 3,
  EQUINOX: 4,
  SOLSTICE: 5,
} as const

export interface CalendarState {
  currentMoon: number
  currentPhase: number
  currentSeason: number
  daysSinceGenesis: number
  supayActive: boolean
  pachakutiImminent: boolean
}

// Phase display info
export const PHASE_INFO = [
  { id: 0, name: 'New Moon', icon: '🌑', gestation: 28, effect: 'Best for UMBRA lineage' },
  { id: 1, name: 'Waxing', icon: '🌒', gestation: 21, effect: 'Best for ALTUS/LOTUS lineages' },
  { id: 2, name: 'Full Moon', icon: '🌕', gestation: 14, effect: 'Best for IGNIS lineage' },
  { id: 3, name: 'Waning', icon: '🌘', gestation: 28, effect: 'Balanced for all lineages' },
  { id: 4, name: 'Lunar Eclipse', icon: '🌙', gestation: 7, effect: 'Best for AMARU lineage' },
  { id: 5, name: 'Solar Eclipse', icon: '☀️', gestation: 3, effect: '1% cosmic twins chance!' },
]

// Season display info
export const SEASON_INFO = [
  { id: 0, name: 'Spring', icon: '🌱', description: 'New beginnings' },
  { id: 1, name: 'Summer', icon: '☀️', description: 'Peak energy' },
  { id: 2, name: 'Autumn', icon: '🍂', description: 'Harvest time' },
  { id: 3, name: 'Winter', icon: '❄️', description: 'Rest and reflection' },
  { id: 4, name: 'Equinox', icon: '⚖️', description: 'Perfect balance' },
  { id: 5, name: 'Solstice', icon: '🌟', description: 'Maximum power' },
]

/**
 * Parse CalendarState from on-chain object
 */
function parseCalendarState(fields: Record<string, unknown>): CalendarState {
  return {
    currentMoon: Number(fields.current_moon) || 1,
    currentPhase: Number(fields.current_phase) || 0,
    currentSeason: Number(fields.current_season) || 0,
    daysSinceGenesis: Number(fields.days_since_genesis) || 0,
    supayActive: Boolean(fields.supay_active),
    pachakutiImminent: Boolean(fields.pachakuti_imminent),
  }
}

/**
 * Hook to fetch current calendar state from blockchain
 */
export function useCalendar() {
  return useQuery({
    queryKey: ['calendar-state', CONTRACTS.CALENDAR_STATE_ID],
    queryFn: async (): Promise<CalendarState | null> => {
      // Check if calendar is configured
      if (CONTRACTS.CALENDAR_STATE_ID === '0x0') {
        // Return default state when not configured
        return {
          currentMoon: 1,
          currentPhase: LUNAR_PHASES.FULL_MOON, // Default to Full Moon for testing
          currentSeason: SEASONS.SPRING,
          daysSinceGenesis: 0,
          supayActive: false,
          pachakutiImminent: false,
        }
      }

      try {
        const response = await getObject(CONTRACTS.CALENDAR_STATE_ID)

        if (!response.data?.content?.fields) {
          console.warn('Calendar state not found on-chain')
          return null
        }

        return parseCalendarState(response.data.content.fields as Record<string, unknown>)
      } catch (error) {
        console.error('Failed to fetch calendar state:', error)
        return null
      }
    },
    staleTime: 60 * 1000, // Cache for 1 minute
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  })
}

/**
 * Get phase info by ID
 */
export function getPhaseInfo(phaseId: number) {
  return PHASE_INFO[phaseId] || PHASE_INFO[0]
}

/**
 * Get season info by ID
 */
export function getSeasonInfo(seasonId: number) {
  return SEASON_INFO[seasonId] || SEASON_INFO[0]
}
