// Calendar Types - Synced with calendar.move

// ============================================================================
// 13 Moon System
// ============================================================================

export type MoonId =
  | 'WOLF'        // Luna del Lobo - Dec 21 - Jan 17
  | 'ICE'         // Luna de Hielo - Jan 18 - Feb 14
  | 'AWAKENING'   // Luna del Despertar - Feb 15 - Mar 14
  | 'SEEDS'       // Luna de Semillas - Mar 15 - Apr 11
  | 'FLOWERS'     // Luna de Flores - Apr 12 - May 9
  | 'HONEY'       // Luna de Miel - May 10 - Jun 6
  | 'SUN'         // Luna del Sol - Jun 7 - Jul 4
  | 'THUNDER'     // Luna de Trueno - Jul 5 - Aug 1
  | 'GRAIN'       // Luna de Grano - Aug 2 - Aug 29
  | 'HARVEST'     // Luna de Cosecha - Aug 30 - Sep 26
  | 'BLOOD'       // Luna de Sangre - Sep 27 - Oct 24
  | 'FOG'         // Luna de Niebla - Oct 25 - Nov 21
  | 'LONG'        // Luna Larga - Nov 22 - Dec 20

export const MOON_IDS: Record<MoonId, number> = {
  WOLF: 0,
  ICE: 1,
  AWAKENING: 2,
  SEEDS: 3,
  FLOWERS: 4,
  HONEY: 5,
  SUN: 6,
  THUNDER: 7,
  GRAIN: 8,
  HARVEST: 9,
  BLOOD: 10,
  FOG: 11,
  LONG: 12,
}

export interface Moon {
  id: MoonId
  name: string
  nameEs: string
  startDay: number  // Day of year (1-365)
  endDay: number
  effect: string
}

export const MOONS: Moon[] = [
  { id: 'WOLF', name: 'Wolf Moon', nameEs: 'Luna del Lobo', startDay: 355, endDay: 17, effect: 'Supay active' },
  { id: 'ICE', name: 'Ice Moon', nameEs: 'Luna de Hielo', startDay: 18, endDay: 45, effect: 'Hibernation bonus' },
  { id: 'AWAKENING', name: 'Awakening Moon', nameEs: 'Luna del Despertar', startDay: 46, endDay: 73, effect: 'End hibernation' },
  { id: 'SEEDS', name: 'Seeds Moon', nameEs: 'Luna de Semillas', startDay: 74, endDay: 101, effect: 'ALTUS breeding' },
  { id: 'FLOWERS', name: 'Flower Moon', nameEs: 'Luna de Flores', startDay: 102, endDay: 129, effect: 'Evolution +25%' },
  { id: 'HONEY', name: 'Honey Moon', nameEs: 'Luna de Miel', startDay: 130, endDay: 157, effect: 'Universal breeding' },
  { id: 'SUN', name: 'Sun Moon', nameEs: 'Luna del Sol', startDay: 158, endDay: 185, effect: 'IGNIS dominant' },
  { id: 'THUNDER', name: 'Thunder Moon', nameEs: 'Luna de Trueno', startDay: 186, endDay: 213, effect: 'Mutations +50%' },
  { id: 'GRAIN', name: 'Grain Moon', nameEs: 'Luna de Grano', startDay: 214, endDay: 241, effect: 'KAWSAY +25%' },
  { id: 'HARVEST', name: 'Harvest Moon', nameEs: 'Luna de Cosecha', startDay: 242, endDay: 269, effect: 'UMBRA breeding' },
  { id: 'BLOOD', name: 'Blood Moon', nameEs: 'Luna de Sangre', startDay: 270, endDay: 297, effect: 'Supay hunting' },
  { id: 'FOG', name: 'Fog Moon', nameEs: 'Luna de Niebla', startDay: 298, endDay: 325, effect: 'Hidden genes visible' },
  { id: 'LONG', name: 'Long Moon', nameEs: 'Luna Larga', startDay: 326, endDay: 354, effect: 'Pachakuti preparation' },
]

// ============================================================================
// Lunar Phases
// ============================================================================

export type LunarPhaseId =
  | 'NEW_MOON'           // 0
  | 'WAXING_CRESCENT'    // 1
  | 'FIRST_QUARTER'      // 2
  | 'WAXING_GIBBOUS'     // 3
  | 'FULL_MOON'          // 4
  | 'WANING_GIBBOUS'     // 5
  | 'LAST_QUARTER'       // 6
  | 'WANING_CRESCENT'    // 7
  | 'LUNAR_ECLIPSE'      // 8
  | 'SOLAR_ECLIPSE'      // 9

export const LUNAR_PHASE_IDS: Record<LunarPhaseId, number> = {
  NEW_MOON: 0,
  WAXING_CRESCENT: 1,
  FIRST_QUARTER: 2,
  WAXING_GIBBOUS: 3,
  FULL_MOON: 4,
  WANING_GIBBOUS: 5,
  LAST_QUARTER: 6,
  WANING_CRESCENT: 7,
  LUNAR_ECLIPSE: 8,
  SOLAR_ECLIPSE: 9,
}

export interface LunarPhaseInfo {
  id: LunarPhaseId
  name: string
  nameEs: string
  breedingEffect: string
  evolutionBonus: number  // percentage
}

export const LUNAR_PHASES: LunarPhaseInfo[] = [
  { id: 'NEW_MOON', name: 'New Moon', nameEs: 'Luna Nueva', breedingEffect: 'Potent hidden genes', evolutionBonus: 10 },
  { id: 'WAXING_CRESCENT', name: 'Waxing Crescent', nameEs: 'Luna Creciente', breedingEffect: 'Growth tendency', evolutionBonus: 12 },
  { id: 'FIRST_QUARTER', name: 'First Quarter', nameEs: 'Cuarto Creciente', breedingEffect: 'Accelerated growth', evolutionBonus: 15 },
  { id: 'WAXING_GIBBOUS', name: 'Waxing Gibbous', nameEs: 'Gibosa Creciente', breedingEffect: 'Strong stats', evolutionBonus: 18 },
  { id: 'FULL_MOON', name: 'Full Moon', nameEs: 'Luna Llena', breedingEffect: 'High mutation (+30%)', evolutionBonus: 25 },
  { id: 'WANING_GIBBOUS', name: 'Waning Gibbous', nameEs: 'Gibosa Menguante', breedingEffect: 'Wisdom genes', evolutionBonus: 15 },
  { id: 'LAST_QUARTER', name: 'Last Quarter', nameEs: 'Cuarto Menguante', breedingEffect: 'Ancestral genes', evolutionBonus: 10 },
  { id: 'WANING_CRESCENT', name: 'Waning Crescent', nameEs: 'Luna Menguante', breedingEffect: 'Mystery genes', evolutionBonus: 5 },
  { id: 'LUNAR_ECLIPSE', name: 'Lunar Eclipse', nameEs: 'Eclipse Lunar', breedingEffect: 'Special birth (7 days)', evolutionBonus: 50 },
  { id: 'SOLAR_ECLIPSE', name: 'Solar Eclipse', nameEs: 'Eclipse Solar', breedingEffect: 'Legendary birth (3 days)', evolutionBonus: 100 },
]

// ============================================================================
// Seasons
// ============================================================================

export type SeasonId = 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER'

export const SEASON_IDS: Record<SeasonId, number> = {
  SPRING: 0,
  SUMMER: 1,
  AUTUMN: 2,
  WINTER: 3,
}

export interface Season {
  id: SeasonId
  name: string
  nameEs: string
  months: [number, number, number]  // Month numbers
  dominantLineage: string
  specialDay?: string
}

export const SEASONS: Season[] = [
  { id: 'SPRING', name: 'Spring', nameEs: 'Primavera', months: [3, 4, 5], dominantLineage: 'ALTUS', specialDay: 'Equinox' },
  { id: 'SUMMER', name: 'Summer', nameEs: 'Verano', months: [6, 7, 8], dominantLineage: 'IGNIS', specialDay: 'Solstice' },
  { id: 'AUTUMN', name: 'Autumn', nameEs: 'Otoño', months: [9, 10, 11], dominantLineage: 'UMBRA', specialDay: 'Equinox + Pachakuti' },
  { id: 'WINTER', name: 'Winter', nameEs: 'Invierno', months: [12, 1, 2], dominantLineage: 'LOTUS', specialDay: 'Solstice' },
]

// ============================================================================
// Long Cycles
// ============================================================================

export interface LongCycle {
  name: string
  nameEs: string
  daysInCycle: number
  yearsApprox: number
  effect: string
}

export const LONG_CYCLES: LongCycle[] = [
  { name: 'Tzolkin', nameEs: 'Tzolkin', daysInCycle: 260, yearsApprox: 0.71, effect: 'Sacred calendar reset' },
  { name: 'Venus Cycle', nameEs: 'Ciclo de Venus', daysInCycle: 2922, yearsApprox: 8, effect: 'Quetzalcoatl returns' },
  { name: 'Saros', nameEs: 'Saros', daysInCycle: 6585, yearsApprox: 18.03, effect: 'Eclipse prediction' },
  { name: 'Metonic', nameEs: 'Metónico', daysInCycle: 6940, yearsApprox: 19, effect: 'Great breeding reset' },
  { name: 'Maya Jubilee', nameEs: 'Jubileo Maya', daysInCycle: 18993, yearsApprox: 52, effect: 'Great Pachakuti' },
]

// ============================================================================
// Calendar State Structure
// ============================================================================

export interface CalendarState {
  currentDay: number           // Day counter since epoch
  currentMoon: MoonId
  currentLunarPhase: LunarPhaseId
  currentSeason: SeasonId
  isEclipseSolar: boolean
  isEclipseLunar: boolean
  isSolstice: boolean
  isEquinox: boolean
  nextSolarEclipse: number     // Day number
  nextLunarEclipse: number
  nextSolstice: number
  nextEquinox: number
  tzolkinDay: number           // 1-260
  venusDay: number             // Position in Venus cycle
}

// ============================================================================
// Events
// ============================================================================

export interface CalendarUpdatedEvent {
  day: number
  moon: number
  phase: number
  season: number
}

export interface SpecialEventEvent {
  eventType: 'SOLAR_ECLIPSE' | 'LUNAR_ECLIPSE' | 'SOLSTICE' | 'EQUINOX' | 'PACHAKUTI'
  day: number
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get moon info for a given day of year
 */
export function getMoonForDay(dayOfYear: number): Moon {
  for (const moon of MOONS) {
    if (moon.startDay <= moon.endDay) {
      if (dayOfYear >= moon.startDay && dayOfYear <= moon.endDay) return moon
    } else {
      // Handles year wrap (Wolf Moon)
      if (dayOfYear >= moon.startDay || dayOfYear <= moon.endDay) return moon
    }
  }
  return MOONS[0] // Default to Wolf Moon
}

/**
 * Get season for a given month
 */
export function getSeasonForMonth(month: number): Season {
  return SEASONS.find(s => s.months.includes(month)) ?? SEASONS[0]
}

/**
 * Calculate Tzolkin day (1-260 cycle)
 */
export function getTzolkinDay(daysSinceEpoch: number): number {
  return ((daysSinceEpoch % 260) + 260) % 260 || 260
}
