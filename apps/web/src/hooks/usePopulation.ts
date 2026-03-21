'use client'

import { useQuery } from '@tanstack/react-query'
import { getObject } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'

// Population era names (must match contract)
export const POPULATION_ERAS = {
  GENESIS: 0,
  EXPANSION: 1,
  GOLDEN_AGE: 2,
  DECLINE: 3,
  DARK_AGE: 4,
  RENAISSANCE: 5,
  SINGULARITY: 6,
} as const

export type PopulationEra = typeof POPULATION_ERAS[keyof typeof POPULATION_ERAS]

// Era display info
export const ERA_INFO: Record<PopulationEra, { name: string; icon: string; description: string }> = {
  0: { name: 'Genesis', icon: '🌱', description: 'The beginning of all life' },
  1: { name: 'Expansion', icon: '🌿', description: 'Population grows rapidly' },
  2: { name: 'Golden Age', icon: '✨', description: 'Peak harmony and abundance' },
  3: { name: 'Decline', icon: '🍂', description: 'Resources become scarce' },
  4: { name: 'Dark Age', icon: '🌑', description: 'Population at minimum' },
  5: { name: 'Renaissance', icon: '🌅', description: 'Recovery and renewal' },
  6: { name: 'Singularity', icon: '💫', description: 'Transcendence achieved' },
}

export interface PopulationState {
  totalPopulation: number
  activePopulation: number
  genesisCount: number
  bredCount: number
  rebirthCount: number
  currentEra: PopulationEra
  eraStartEpoch: number
  birthsThisEra: number
  deathsThisEra: number
  carryingCapacity: number
  populationPressure: number
}

/**
 * Parse PopulationState from on-chain object fields
 */
function parsePopulationState(fields: Record<string, unknown>): PopulationState {
  return {
    totalPopulation: Number(fields.total_population) || 0,
    activePopulation: Number(fields.active_population) || 0,
    genesisCount: Number(fields.genesis_count) || 0,
    bredCount: Number(fields.bred_count) || 0,
    rebirthCount: Number(fields.rebirth_count) || 0,
    currentEra: (Number(fields.current_era) || 0) as PopulationEra,
    eraStartEpoch: Number(fields.era_start_epoch) || 0,
    birthsThisEra: Number(fields.births_this_era) || 0,
    deathsThisEra: Number(fields.deaths_this_era) || 0,
    carryingCapacity: Number(fields.carrying_capacity) || 3333,
    populationPressure: Number(fields.population_pressure) || 0,
  }
}

/**
 * Hook to fetch population state from blockchain
 */
export function usePopulation(populationStateId?: string) {
  return useQuery({
    queryKey: ['population-state', populationStateId],
    queryFn: async (): Promise<PopulationState | null> => {
      if (!populationStateId || populationStateId === '0x0') {
        return {
          totalPopulation: 0,
          activePopulation: 0,
          genesisCount: 0,
          bredCount: 0,
          rebirthCount: 0,
          currentEra: POPULATION_ERAS.GENESIS,
          eraStartEpoch: 0,
          birthsThisEra: 0,
          deathsThisEra: 0,
          carryingCapacity: 3333,
          populationPressure: 0,
        }
      }

      try {
        const response = await getObject(populationStateId)
        if (!response.data?.content?.fields) {
          return null
        }
        return parsePopulationState(response.data.content.fields as Record<string, unknown>)
      } catch (error) {
        console.error('Failed to fetch population state:', error)
        return null
      }
    },
    staleTime: 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  })
}

/**
 * Get era info by ID
 */
export function getEraInfo(eraId: PopulationEra) {
  return ERA_INFO[eraId] || ERA_INFO[0]
}

/**
 * Calculate population growth rate
 */
export function calculateGrowthRate(births: number, deaths: number, epochs: number): number {
  if (epochs === 0) return 0
  return ((births - deaths) / epochs) * 100
}

/**
 * Check if population is at carrying capacity
 */
export function isAtCapacity(population: number, capacity: number): boolean {
  return population >= capacity
}
