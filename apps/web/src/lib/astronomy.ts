/**
 * Real Astronomical Calculations for Pachamama Protocol
 * Based on actual astronomical data and Andean calendar traditions
 */

// ============================================================================
// Constants
// ============================================================================

/** Synodic month (new moon to new moon) in days */
const SYNODIC_MONTH = 29.530588853

/** Known new moon for reference (Jan 6, 2000 18:14 UTC) */
const KNOWN_NEW_MOON = new Date('2000-01-06T18:14:00Z').getTime()

/** Milliseconds per day */
const MS_PER_DAY = 1000 * 60 * 60 * 24

// ============================================================================
// Lunar Phase Calculations
// ============================================================================

export type LunarPhaseId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7

export interface LunarPhase {
  id: LunarPhaseId
  name: string
  nameEs: string
  emoji: string
  illumination: string
  effect: string
}

export const LUNAR_PHASES: Record<LunarPhaseId, LunarPhase> = {
  0: { id: 0, name: 'New Moon', nameEs: 'Luna Nueva', emoji: '🌑', illumination: '0%', effect: 'Best for UMBRA - shadow energy strongest' },
  1: { id: 1, name: 'Waxing Crescent', nameEs: 'Creciente', emoji: '🌒', illumination: '1-49%', effect: 'Growth phase - good for evolution' },
  2: { id: 2, name: 'First Quarter', nameEs: 'Cuarto Creciente', emoji: '🌓', illumination: '50%', effect: 'Balance point - all lineages equal' },
  3: { id: 3, name: 'Waxing Gibbous', nameEs: 'Gibosa Creciente', emoji: '🌔', illumination: '51-99%', effect: 'Power building - IGNIS bonus' },
  4: { id: 4, name: 'Full Moon', nameEs: 'Luna Llena', emoji: '🌕', illumination: '100%', effect: 'Maximum power - 2x KAWSAY!' },
  5: { id: 5, name: 'Waning Gibbous', nameEs: 'Gibosa Menguante', emoji: '🌖', illumination: '99-51%', effect: 'Harvest phase - claim bonuses' },
  6: { id: 6, name: 'Last Quarter', nameEs: 'Cuarto Menguante', emoji: '🌗', illumination: '50%', effect: 'Reflection - LOTUS meditation bonus' },
  7: { id: 7, name: 'Waning Crescent', nameEs: 'Menguante', emoji: '🌘', illumination: '49-1%', effect: 'Rest phase - hibernation bonus' },
}

/**
 * Calculate current lunar phase (0-7) based on real astronomical data
 */
export function getLunarPhase(date: Date = new Date()): LunarPhaseId {
  const daysSinceKnownNewMoon = (date.getTime() - KNOWN_NEW_MOON) / MS_PER_DAY
  const lunarAge = daysSinceKnownNewMoon % SYNODIC_MONTH
  const phaseProgress = lunarAge / SYNODIC_MONTH
  return Math.floor(phaseProgress * 8) as LunarPhaseId
}

/**
 * Get lunar phase info
 */
export function getLunarPhaseInfo(date: Date = new Date()): LunarPhase {
  return LUNAR_PHASES[getLunarPhase(date)]
}

/**
 * Get lunar age in days (0-29.5)
 */
export function getLunarAge(date: Date = new Date()): number {
  const daysSinceKnownNewMoon = (date.getTime() - KNOWN_NEW_MOON) / MS_PER_DAY
  return daysSinceKnownNewMoon % SYNODIC_MONTH
}

/**
 * Get illumination percentage (0-100)
 */
export function getLunarIllumination(date: Date = new Date()): number {
  const age = getLunarAge(date)
  const progress = age / SYNODIC_MONTH
  // Illumination follows a sine wave from 0 to 1 to 0
  return Math.round(Math.sin(progress * Math.PI) * 100)
}

/**
 * Get next full moon date
 */
export function getNextFullMoon(from: Date = new Date()): Date {
  const age = getLunarAge(from)
  const daysToFull = SYNODIC_MONTH / 2 - age
  const daysUntilFull = daysToFull < 0 ? daysToFull + SYNODIC_MONTH : daysToFull
  return new Date(from.getTime() + daysUntilFull * MS_PER_DAY)
}

/**
 * Get next new moon date
 */
export function getNextNewMoon(from: Date = new Date()): Date {
  const age = getLunarAge(from)
  const daysUntilNew = SYNODIC_MONTH - age
  return new Date(from.getTime() + daysUntilNew * MS_PER_DAY)
}

// ============================================================================
// Andean 13-Moon System
// ============================================================================

export interface AndeanMoon {
  id: number
  name: string
  nameQuechua: string
  startDate: string // MM-DD format
  endDate: string   // MM-DD format
  element: string
  effect: string
  lineageBonus: string | null
  emoji: string
  color: string
}

/**
 * The 13 Andean Moons - each ~28 days, starting from Winter Solstice (Dec 21)
 * Based on traditional Andean/Maya calendar systems
 */
export const ANDEAN_MOONS: AndeanMoon[] = [
  { id: 1,  name: 'Moon of the Wolf', nameQuechua: 'Killa Atoq', startDate: '12-21', endDate: '01-17', element: 'Shadow', effect: 'Supay active - dark energy', lineageBonus: 'UMBRA', emoji: '🐺', color: 'var(--lineage-umbra)' },
  { id: 2,  name: 'Moon of Ice', nameQuechua: 'Killa Chiri', startDate: '01-18', endDate: '02-14', element: 'Water', effect: '+20% hibernation bonus', lineageBonus: null, emoji: '❄️', color: 'var(--esmeralda-bright)' },
  { id: 3,  name: 'Moon of Awakening', nameQuechua: 'Killa Rikchay', startDate: '02-15', endDate: '03-14', element: 'Air', effect: 'End hibernation without penalty', lineageBonus: 'ALTUS', emoji: '🌅', color: 'var(--lineage-altus)' },
  { id: 4,  name: 'Moon of Seeds', nameQuechua: 'Killa Muhu', startDate: '03-15', endDate: '04-11', element: 'Earth', effect: '+30% ALTUS breeding', lineageBonus: 'ALTUS', emoji: '🌱', color: 'var(--tierra-clay)' },
  { id: 5,  name: 'Moon of Flowers', nameQuechua: 'Killa Tika', startDate: '04-12', endDate: '05-09', element: 'Earth', effect: '+25% evolution success', lineageBonus: 'LOTUS', emoji: '🌸', color: 'var(--lineage-lotus)' },
  { id: 6,  name: 'Moon of Honey', nameQuechua: 'Killa Mishki', startDate: '05-10', endDate: '06-06', element: 'Life', effect: 'Universal breeding bonus', lineageBonus: null, emoji: '🍯', color: 'var(--oro-sun)' },
  { id: 7,  name: 'Moon of the Sun', nameQuechua: 'Killa Inti', startDate: '06-07', endDate: '07-04', element: 'Fire', effect: 'IGNIS dominance +50%', lineageBonus: 'IGNIS', emoji: '☀️', color: 'var(--lineage-ignis)' },
  { id: 8,  name: 'Moon of Thunder', nameQuechua: 'Killa Illapa', startDate: '07-05', endDate: '08-01', element: 'Storm', effect: '+50% mutation chance', lineageBonus: null, emoji: '⚡', color: 'var(--oro-inca)' },
  { id: 9,  name: 'Moon of Grain', nameQuechua: 'Killa Sara', startDate: '08-02', endDate: '08-29', element: 'Earth', effect: '+25% KAWSAY generation', lineageBonus: null, emoji: '🌾', color: 'var(--tierra-sand)' },
  { id: 10, name: 'Moon of Harvest', nameQuechua: 'Killa Pallay', startDate: '08-30', endDate: '09-26', element: 'Shadow', effect: '+30% UMBRA breeding', lineageBonus: 'UMBRA', emoji: '🌙', color: 'var(--lineage-umbra)' },
  { id: 11, name: 'Moon of Blood', nameQuechua: 'Killa Yawar', startDate: '09-27', endDate: '10-24', element: 'Shadow', effect: 'Supay hunting season', lineageBonus: 'AMARU', emoji: '🩸', color: 'var(--lineage-amaru)' },
  { id: 12, name: 'Moon of Mist', nameQuechua: 'Killa Phuyu', startDate: '10-25', endDate: '11-21', element: 'Spirit', effect: 'Hidden genes visible', lineageBonus: null, emoji: '🌫️', color: 'var(--ui-ash)' },
  { id: 13, name: 'Long Moon', nameQuechua: 'Killa Hatun', startDate: '11-22', endDate: '12-20', element: 'Spirit', effect: 'Pachakuti preparation', lineageBonus: 'AMARU', emoji: '🐍', color: 'var(--lineage-amaru)' },
]

/**
 * Get the current Andean moon based on date
 */
export function getAndeanMoon(date: Date = new Date()): AndeanMoon {
  const month = date.getMonth() + 1 // 1-12
  const day = date.getDate()

  // Create comparison string (MM-DD)
  const dateStr = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  for (const moon of ANDEAN_MOONS) {
    const start = moon.startDate
    const end = moon.endDate

    // Handle year wrap (Dec 21 - Jan 17)
    if (start > end) {
      // Moon spans year boundary
      if (dateStr >= start || dateStr <= end) {
        return moon
      }
    } else {
      // Normal moon
      if (dateStr >= start && dateStr <= end) {
        return moon
      }
    }
  }

  // Fallback to Moon 1 (shouldn't happen)
  return ANDEAN_MOONS[0]
}

/**
 * Get days remaining in current Andean moon
 */
export function getDaysRemainingInMoon(date: Date = new Date()): number {
  const moon = getAndeanMoon(date)
  const year = date.getFullYear()

  // Parse end date
  const [endMonth, endDay] = moon.endDate.split('-').map(Number)
  let endDate = new Date(year, endMonth - 1, endDay)

  // Handle year wrap
  if (moon.startDate > moon.endDate && date.getMonth() >= 10) {
    endDate = new Date(year + 1, endMonth - 1, endDay)
  }

  const diff = endDate.getTime() - date.getTime()
  return Math.ceil(diff / MS_PER_DAY)
}

// ============================================================================
// Seasons
// ============================================================================

export interface Season {
  id: number
  name: string
  nameEs: string
  emoji: string
  effect: string
}

export const SEASONS: Record<number, Season> = {
  0: { id: 0, name: 'Spring', nameEs: 'Primavera', emoji: '🌱', effect: 'Growth - breeding success +10%' },
  1: { id: 1, name: 'Summer', nameEs: 'Verano', emoji: '☀️', effect: 'Peak energy - KAWSAY +15%' },
  2: { id: 2, name: 'Autumn', nameEs: 'Otono', emoji: '🍂', effect: 'Harvest - claim bonuses +10%' },
  3: { id: 3, name: 'Winter', nameEs: 'Invierno', emoji: '❄️', effect: 'Rest - hibernation bonus +25%' },
}

export const SPECIAL_DAYS = {
  SPRING_EQUINOX: { month: 3, day: 20, name: 'Spring Equinox', emoji: '⚖️' },
  SUMMER_SOLSTICE: { month: 6, day: 21, name: 'Summer Solstice', emoji: '🌞' },
  AUTUMN_EQUINOX: { month: 9, day: 22, name: 'Autumn Equinox', emoji: '⚖️' },
  WINTER_SOLSTICE: { month: 12, day: 21, name: 'Winter Solstice', emoji: '🌟' },
}

/**
 * Get current season (Southern Hemisphere - Andean perspective)
 * Note: Dates are approximate, actual dates vary slightly each year
 */
export function getSeason(date: Date = new Date()): Season {
  const month = date.getMonth() + 1
  const day = date.getDate()

  // Southern Hemisphere seasons (opposite of Northern)
  // Summer: Dec 21 - Mar 20
  // Autumn: Mar 21 - Jun 20
  // Winter: Jun 21 - Sep 22
  // Spring: Sep 23 - Dec 20

  if ((month === 12 && day >= 21) || month <= 2 || (month === 3 && day <= 20)) {
    return SEASONS[1] // Summer
  }
  if ((month === 3 && day >= 21) || month <= 5 || (month === 6 && day <= 20)) {
    return SEASONS[2] // Autumn
  }
  if ((month === 6 && day >= 21) || month <= 8 || (month === 9 && day <= 22)) {
    return SEASONS[3] // Winter
  }
  return SEASONS[0] // Spring
}

/**
 * Check if today is a special astronomical day
 */
export function getSpecialDay(date: Date = new Date()): typeof SPECIAL_DAYS[keyof typeof SPECIAL_DAYS] | null {
  const month = date.getMonth() + 1
  const day = date.getDate()

  for (const special of Object.values(SPECIAL_DAYS)) {
    // Allow 1 day tolerance for astronomical variation
    if (special.month === month && Math.abs(special.day - day) <= 1) {
      return special
    }
  }
  return null
}

// ============================================================================
// Upcoming Events
// ============================================================================

export interface UpcomingEvent {
  date: Date
  name: string
  type: 'moon' | 'lunar' | 'season' | 'special'
  emoji: string
  description: string
}

/**
 * Get upcoming astronomical events (next 30 days)
 */
export function getUpcomingEvents(from: Date = new Date(), days: number = 30): UpcomingEvent[] {
  const events: UpcomingEvent[] = []
  const endDate = new Date(from.getTime() + days * MS_PER_DAY)

  // Next full moon
  const nextFull = getNextFullMoon(from)
  if (nextFull <= endDate) {
    events.push({
      date: nextFull,
      name: 'Full Moon',
      type: 'lunar',
      emoji: '🌕',
      description: '2x KAWSAY generation!',
    })
  }

  // Next new moon
  const nextNew = getNextNewMoon(from)
  if (nextNew <= endDate) {
    events.push({
      date: nextNew,
      name: 'New Moon',
      type: 'lunar',
      emoji: '🌑',
      description: 'Shadow energy peaks - UMBRA bonus',
    })
  }

  // Check for special days in range
  const current = new Date(from)
  while (current <= endDate) {
    const special = getSpecialDay(current)
    if (special) {
      events.push({
        date: new Date(current),
        name: special.name,
        type: 'special',
        emoji: special.emoji,
        description: 'Astronomical alignment - special bonuses!',
      })
    }
    current.setDate(current.getDate() + 1)
  }

  // Sort by date
  events.sort((a, b) => a.date.getTime() - b.date.getTime())

  return events
}

// ============================================================================
// Maya Sacred Calendar
// ============================================================================

/** Maya Tzolkin cycle (260 days) */
const TZOLKIN_CYCLE = 260

/** Reference date for Tzolkin (known day in cycle) */
const TZOLKIN_REFERENCE = new Date('2012-12-21T00:00:00Z').getTime() // End of 13th Baktun

/**
 * Get current Tzolkin day number (1-260)
 */
export function getTzolkinDay(date: Date = new Date()): number {
  const daysSinceRef = Math.floor((date.getTime() - TZOLKIN_REFERENCE) / MS_PER_DAY)
  const day = ((daysSinceRef % TZOLKIN_CYCLE) + TZOLKIN_CYCLE) % TZOLKIN_CYCLE
  return day + 1 // 1-indexed
}

/**
 * Check if it's a Tzolkin sacred day (every 20 days is significant)
 */
export function isTzolkinSacredDay(date: Date = new Date()): boolean {
  const day = getTzolkinDay(date)
  return day % 20 === 0 || day === 1 || day === 260
}
