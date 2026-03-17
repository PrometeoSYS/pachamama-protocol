// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║                    GUARDIAN RENDERER - MASTER EDITION                      ║
// ║                                                                            ║
// ║  Sistema completo de renderizado procedural para Pachamama Guardians       ║
// ║                                                                            ║
// ║  ✓ Cabezas diferenciadas con siluetas únicas por linaje                   ║
// ║  ✓ Sistema de linajes + Fondos dramáticos por rareza                      ║
// ║  ✓ Sistema de traits (piel, ojos, accesorios, marcas, auras)              ║
// ║  ✓ Ciclo de vida (generaciones, evolución, híbridos)                      ║
// ║  ✓ Pixel art de alta calidad con detalles curados                         ║
// ║                                                                            ║
// ║  5 Linajes × 4 Pieles × 5 Ojos × 4 Expresiones × 8 Accesorios             ║
// ║  × 6 Marcas × 3 Poses × 5 Auras × 6 Evoluciones × Generaciones            ║
// ║  = MILLONES de combinaciones únicas                                        ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

import sharp from 'sharp'

// =============================================================================
// TYPES
// =============================================================================

export type LineageId = 'ALTUS' | 'UMBRA' | 'IGNIS' | 'LOTUS' | 'AMARU'
export type SkinTone = 'pale' | 'warm' | 'tan' | 'deep' | 'mystic'
export type EyeColor = 'earth' | 'gold' | 'fire' | 'sky' | 'void' | 'hetero'
export type Expression = 'serene' | 'fierce' | 'wise' | 'joyful' | 'mystic'
export type Accessory = 'none' | 'earring_gold' | 'earring_gem' | 'necklace' | 'headband' | 'crown' | 'feathers' | 'mask' | 'third_eye'
export type BodyMarking = 'none' | 'tribal' | 'sacred_dots' | 'war_paint' | 'celestial' | 'serpent' | 'chakana'
export type Aura = 'none' | 'subtle' | 'radiant' | 'blazing' | 'divine'
export type Rarity = 'comun' | 'raro' | 'epico' | 'legendario' | 'mitico'
export type EvolutionLevel = 1 | 2 | 3 | 4 | 5 | 6

export const EVOLUTION_NAMES: Record<EvolutionLevel, string> = {
  1: 'Semilla', 2: 'Brote', 3: 'Flor', 4: 'Fruto', 5: 'Árbol', 6: 'Bosque'
}

export interface ProTraits {
  // Core identity
  id: number
  lineage: LineageId
  secondaryLineage: LineageId | null  // Para híbridos
  generation: number                   // 0 = Genesis, 1+ = offspring
  evolutionLevel: EvolutionLevel       // 1-6

  // Visual traits
  skinTone: SkinTone
  eyeColor: EyeColor
  expression: Expression
  accessory: Accessory
  bodyMarking: BodyMarking
  pose: number
  aura: Aura
  rarity: Rarity

  // Special flags
  isMutant: boolean
  isAncient: boolean
  hasHalo: boolean
}

// =============================================================================
// LINEAGE CONFIGURATION
// =============================================================================

interface LineageConfig {
  name: string
  symbol: string
  element: string
  supply: number
  icon: string
  headType: string
}

export const LINEAGES: Record<LineageId, LineageConfig> = {
  ALTUS: { name: 'El Linaje del Cielo', symbol: 'Guacamayo Sagrado', element: 'Aire', supply: 1000, icon: '🦜', headType: 'guacamayo' },
  UMBRA: { name: 'El Linaje de la Tierra', symbol: 'Felino Nocturno', element: 'Tierra', supply: 800, icon: '🐆', headType: 'jaguar' },
  IGNIS: { name: 'El Linaje del Fuego', symbol: 'Serpiente Emplumada', element: 'Fuego', supply: 666, icon: '🐉', headType: 'dragon' },
  LOTUS: { name: 'El Linaje del Éter', symbol: 'Flor del Despertar', element: 'Éter', supply: 534, icon: '🪷', headType: 'lotus' },
  AMARU: { name: 'El Linaje del Agua', symbol: 'Serpiente Cósmica', element: 'Agua', supply: 333, icon: '🐍', headType: 'serpent' },
}

// =============================================================================
// COLOR PALETTES - Curated and harmonious
// =============================================================================

interface LineagePalette {
  primary: string       // Color principal del linaje
  secondary: string     // Color secundario
  accent: string        // Acento brillante
  detail: string        // Detalles pequeños
  outline: string       // Contorno oscuro
  glow: string          // Brillo/aura
}

const LINEAGE_PALETTES: Record<LineageId, LineagePalette> = {
  ALTUS: {
    primary: '#FFD700',    // Dorado sol
    secondary: '#E53935',  // Rojo pluma
    accent: '#42A5F5',     // Azul cielo
    detail: '#FFFFFF',     // Blanco puro
    outline: '#5D4037',    // Marrón oscuro
    glow: '#FFF59D',       // Amarillo suave
  },
  UMBRA: {
    primary: '#FF8F00',    // Naranja jaguar
    secondary: '#1A1A1A',  // Negro profundo
    accent: '#4CAF50',     // Verde selva
    detail: '#FFFFFF',     // Bigotes blancos
    outline: '#3E2723',    // Marrón muy oscuro
    glow: '#A5D6A7',       // Verde suave
  },
  IGNIS: {
    primary: '#FF5722',    // Naranja fuego
    secondary: '#FFEB3B',  // Amarillo llama
    accent: '#D32F2F',     // Rojo intenso
    detail: '#FFFFFF',     // Blanco chispa
    outline: '#BF360C',    // Rojo oscuro
    glow: '#FFCC80',       // Naranja suave
  },
  LOTUS: {
    primary: '#F8BBD9',    // Rosa pétalo
    secondary: '#FFD700',  // Dorado centro
    accent: '#CE93D8',     // Lila suave
    detail: '#FFFFFF',     // Blanco luz
    outline: '#AD1457',    // Rosa oscuro
    glow: '#F3E5F5',       // Rosa muy suave
  },
  AMARU: {
    primary: '#26A69A',    // Turquesa profundo
    secondary: '#1565C0',  // Azul agua
    accent: '#69F0AE',     // Verde agua
    detail: '#FFD700',     // Dorado escamas
    outline: '#004D40',    // Teal oscuro
    glow: '#80DEEA',       // Cyan suave
  },
}

// =============================================================================
// SKIN TONES - Per lineage with mystical variations
// =============================================================================

interface SkinColors {
  base: string
  highlight: string
  shadow: string
  blush: string
}

const SKIN_PALETTES: Record<LineageId, Record<SkinTone, SkinColors>> = {
  ALTUS: {
    pale:   { base: '#FFECD2', highlight: '#FFF8F0', shadow: '#DEB887', blush: '#FFCDD2' },
    warm:   { base: '#E6C9A8', highlight: '#F5E1C8', shadow: '#B8956E', blush: '#FFAB91' },
    tan:    { base: '#C9A86C', highlight: '#DBC08A', shadow: '#8B7355', blush: '#FF8A65' },
    deep:   { base: '#8D5524', highlight: '#A66E2C', shadow: '#5D3A1A', blush: '#D84315' },
    mystic: { base: '#FFE082', highlight: '#FFF8E1', shadow: '#FFB300', blush: '#FFD54F' }, // Golden glow
  },
  UMBRA: {
    pale:   { base: '#D7CCC8', highlight: '#EFEBE9', shadow: '#A1887F', blush: '#FFAB91' },
    warm:   { base: '#BCAAA4', highlight: '#D7CCC8', shadow: '#795548', blush: '#FF8A65' },
    tan:    { base: '#8D6E63', highlight: '#A1887F', shadow: '#5D4037', blush: '#FF7043' },
    deep:   { base: '#4E342E', highlight: '#5D4037', shadow: '#3E2723', blush: '#BF360C' },
    mystic: { base: '#546E7A', highlight: '#78909C', shadow: '#37474F', blush: '#4DB6AC' }, // Shadow tint
  },
  IGNIS: {
    pale:   { base: '#FFCCBC', highlight: '#FFE0B2', shadow: '#FFAB91', blush: '#FF8A65' },
    warm:   { base: '#FFAB91', highlight: '#FFCCBC', shadow: '#E64A19', blush: '#FF5722' },
    tan:    { base: '#D84315', highlight: '#E64A19', shadow: '#BF360C', blush: '#DD2C00' },
    deep:   { base: '#8D4004', highlight: '#A64B00', shadow: '#5D2A00', blush: '#FF3D00' },
    mystic: { base: '#FF8A65', highlight: '#FFAB91', shadow: '#E64A19', blush: '#FF6E40' }, // Fire glow
  },
  LOTUS: {
    pale:   { base: '#FCE4EC', highlight: '#FFF0F5', shadow: '#F8BBD9', blush: '#F48FB1' },
    warm:   { base: '#F8BBD9', highlight: '#FCE4EC', shadow: '#EC407A', blush: '#F06292' },
    tan:    { base: '#E1BEE7', highlight: '#F3E5F5', shadow: '#AB47BC', blush: '#BA68C8' },
    deep:   { base: '#CE93D8', highlight: '#E1BEE7', shadow: '#7B1FA2', blush: '#9C27B0' },
    mystic: { base: '#E8EAF6', highlight: '#FFFFFF', shadow: '#C5CAE9', blush: '#7986CB' }, // Ethereal
  },
  AMARU: {
    pale:   { base: '#B2DFDB', highlight: '#E0F2F1', shadow: '#80CBC4', blush: '#4DB6AC' },
    warm:   { base: '#80CBC4', highlight: '#B2DFDB', shadow: '#26A69A', blush: '#009688' },
    tan:    { base: '#4DB6AC', highlight: '#80CBC4', shadow: '#00897B', blush: '#00796B' },
    deep:   { base: '#00796B', highlight: '#00897B', shadow: '#004D40', blush: '#00695C' },
    mystic: { base: '#84FFFF', highlight: '#E0FFFF', shadow: '#00BCD4', blush: '#00E5FF' }, // Aqua glow
  },
}

// =============================================================================
// EYE COLORS - Expressive and distinct
// =============================================================================

interface EyeColors {
  sclera: string      // Blanco del ojo
  iris: string        // Color del iris
  pupil: string       // Pupila
  shine: string       // Brillo
  iris2?: string      // Para heterocromía
}

const EYE_PALETTES: Record<EyeColor, EyeColors> = {
  earth:  { sclera: '#FFFAF0', iris: '#5D4037', pupil: '#1A1A1A', shine: '#FFFFFF' },
  gold:   { sclera: '#FFFAF0', iris: '#FFB300', pupil: '#5D4037', shine: '#FFEB3B' },
  fire:   { sclera: '#FFF3E0', iris: '#D32F2F', pupil: '#4A0000', shine: '#FFCDD2' },
  sky:    { sclera: '#F3F9FF', iris: '#1976D2', pupil: '#0D47A1', shine: '#BBDEFB' },
  void:   { sclera: '#F0F0F0', iris: '#7B1FA2', pupil: '#4A0072', shine: '#E1BEE7' },
  hetero: { sclera: '#FFFAF0', iris: '#FFB300', pupil: '#1A1A1A', shine: '#FFFFFF', iris2: '#1976D2' },
}

// =============================================================================
// RARITY PALETTES - Professional animated effects
// =============================================================================

interface RarityPalette {
  bg1: string; bg2: string; bg3: string
  glow1: string; glow2: string
  particle1: string; particle2: string; particle3: string
  border: string
}

const RARITY_PALETTES: Record<Rarity, RarityPalette> = {
  comun: {
    bg1: '#0d0d15', bg2: '#141428', bg3: '#1a1a35',
    glow1: '#333355', glow2: '#444466',
    particle1: '#555577', particle2: '#666688', particle3: '#777799',
    border: '#333344'
  },
  raro: {
    bg1: '#050a18', bg2: '#0a1530', bg3: '#102050',
    glow1: '#1565C0', glow2: '#42A5F5',
    particle1: '#64B5F6', particle2: '#90CAF9', particle3: '#BBDEFB',
    border: '#1976D2'
  },
  epico: {
    bg1: '#0a0515', bg2: '#150a28', bg3: '#251545',
    glow1: '#7B1FA2', glow2: '#AB47BC',
    particle1: '#CE93D8', particle2: '#E1BEE7', particle3: '#F3E5F5',
    border: '#9C27B0'
  },
  legendario: {
    bg1: '#150a00', bg2: '#281500', bg3: '#3d2000',
    glow1: '#E65100', glow2: '#FF9800',
    particle1: '#FFB74D', particle2: '#FFCC80', particle3: '#FFE0B2',
    border: '#FF6D00'
  },
  mitico: {
    bg1: '#050005', bg2: '#0a000a', bg3: '#150015',
    glow1: '#C2185B', glow2: '#E91E63',
    particle1: '#F48FB1', particle2: '#FFD700', particle3: '#00E5FF',
    border: '#FF1744'
  },
}

// =============================================================================
// EVOLUTION VISUALS - Progressive detail
// =============================================================================

interface EvolutionStyle {
  scale: number
  hasAccessory: boolean
  hasMarking: boolean
  hasAura: boolean
  detailLevel: number
  glowIntensity: number
}

const EVOLUTION_STYLES: Record<EvolutionLevel, EvolutionStyle> = {
  1: { scale: 0.75, hasAccessory: false, hasMarking: false, hasAura: false, detailLevel: 1, glowIntensity: 0 },
  2: { scale: 0.85, hasAccessory: false, hasMarking: true,  hasAura: false, detailLevel: 2, glowIntensity: 0.1 },
  3: { scale: 0.95, hasAccessory: true,  hasMarking: true,  hasAura: false, detailLevel: 3, glowIntensity: 0.2 },
  4: { scale: 1.0,  hasAccessory: true,  hasMarking: true,  hasAura: true,  detailLevel: 4, glowIntensity: 0.3 },
  5: { scale: 1.0,  hasAccessory: true,  hasMarking: true,  hasAura: true,  detailLevel: 5, glowIntensity: 0.5 },
  6: { scale: 1.0,  hasAccessory: true,  hasMarking: true,  hasAura: true,  detailLevel: 6, glowIntensity: 0.7 },
}

// =============================================================================
// CHARACTER ANIMATION CONFIG - Animaciones del personaje por linaje
// =============================================================================

interface CharacterAnimationConfig {
  blink: { enabled: boolean; interval: number; duration: number; style: 'quick' | 'slow' | 'double' }
  breathe: { enabled: boolean; amplitude: number; duration: number }
  eyeGlow: { enabled: boolean; intensity: number; pulseSpeed: number; color: string }
  auraPulse: { enabled: boolean; intensity: number; speed: number }
}

const CHARACTER_ANIMATIONS: Record<LineageId, CharacterAnimationConfig> = {
  ALTUS: {
    blink: { enabled: true, interval: 4, duration: 0.15, style: 'quick' },
    breathe: { enabled: true, amplitude: 0.5, duration: 3.5 },
    eyeGlow: { enabled: true, intensity: 0.6, pulseSpeed: 2, color: '#FFD700' },
    auraPulse: { enabled: true, intensity: 0.4, speed: 3 },
  },
  UMBRA: {
    blink: { enabled: true, interval: 6, duration: 0.2, style: 'slow' },
    breathe: { enabled: true, amplitude: 0.3, duration: 5 },
    eyeGlow: { enabled: true, intensity: 0.8, pulseSpeed: 1.5, color: '#4CAF50' },
    auraPulse: { enabled: true, intensity: 0.3, speed: 4 },
  },
  IGNIS: {
    blink: { enabled: true, interval: 3, duration: 0.1, style: 'quick' },
    breathe: { enabled: true, amplitude: 0.8, duration: 2.5 },
    eyeGlow: { enabled: true, intensity: 0.9, pulseSpeed: 1, color: '#FF5722' },
    auraPulse: { enabled: true, intensity: 0.6, speed: 1.5 },
  },
  LOTUS: {
    blink: { enabled: true, interval: 5, duration: 0.25, style: 'slow' },
    breathe: { enabled: true, amplitude: 0.5, duration: 5 },
    eyeGlow: { enabled: true, intensity: 0.5, pulseSpeed: 3, color: '#CE93D8' },
    auraPulse: { enabled: true, intensity: 0.5, speed: 4 },
  },
  AMARU: {
    blink: { enabled: true, interval: 8, duration: 0.2, style: 'double' },
    breathe: { enabled: true, amplitude: 0.4, duration: 4 },
    eyeGlow: { enabled: true, intensity: 0.7, pulseSpeed: 2.5, color: '#00BCD4' },
    auraPulse: { enabled: true, intensity: 0.4, speed: 3.5 },
  },
}

// Niveles de evolución que desbloquean animaciones
const EVOLUTION_ANIMATION_UNLOCKS: Record<EvolutionLevel, { blink: boolean; breathe: boolean; eyeGlow: boolean; auraPulse: boolean }> = {
  1: { blink: true,  breathe: false, eyeGlow: false, auraPulse: false },  // Semilla: solo parpadeo
  2: { blink: true,  breathe: true,  eyeGlow: false, auraPulse: false },  // Brote: + respiración
  3: { blink: true,  breathe: true,  eyeGlow: true,  auraPulse: false },  // Flor: + brillo ojos
  4: { blink: true,  breathe: true,  eyeGlow: true,  auraPulse: true  },  // Fruto: + aura
  5: { blink: true,  breathe: true,  eyeGlow: true,  auraPulse: true  },  // Árbol
  6: { blink: true,  breathe: true,  eyeGlow: true,  auraPulse: true  },  // Bosque
}

// Posiciones de ojos por linaje (para animaciones)
const EYE_POSITIONS: Record<LineageId, { left: { x: number; y: number }; right: { x: number; y: number }; width: number; height: number }> = {
  ALTUS: { left: { x: 12, y: 6 }, right: { x: 18, y: 6 }, width: 2, height: 2 },
  UMBRA: { left: { x: 12, y: 6 }, right: { x: 18, y: 6 }, width: 2, height: 2 },
  IGNIS: { left: { x: 11, y: 6 }, right: { x: 19, y: 6 }, width: 2, height: 3 },
  LOTUS: { left: { x: 12, y: 8 }, right: { x: 18, y: 8 }, width: 2, height: 2 },
  AMARU: { left: { x: 12, y: 9 }, right: { x: 19, y: 9 }, width: 2, height: 2 },
}

// =============================================================================
// SEEDED RANDOM - Deterministic generation
// =============================================================================

class SeededRandom {
  private seed: number
  constructor(seed: number) { this.seed = seed }

  next(): number {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff
    return this.seed / 0x7fffffff
  }

  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min
  }

  pick<T>(arr: T[]): T {
    return arr[Math.floor(this.next() * arr.length)]
  }

  nextFloat(min: number, max: number): number {
    return this.next() * (max - min) + min
  }
}

// =============================================================================
// PARSE TRAITS FROM ID
// =============================================================================

export function parseIdToTraits(id: number): ProTraits {
  const rng = new SeededRandom(id * 31337)

  // Determine lineage from ID range
  let lineage: LineageId
  if (id <= 1000) lineage = 'ALTUS'
  else if (id <= 1800) lineage = 'UMBRA'
  else if (id <= 2466) lineage = 'IGNIS'
  else if (id <= 3000) lineage = 'LOTUS'
  else lineage = 'AMARU'

  // Rarity roll
  const rarityRoll = rng.next()
  const rarity: Rarity = rarityRoll < 0.01 ? 'mitico'
    : rarityRoll < 0.05 ? 'legendario'
    : rarityRoll < 0.15 ? 'epico'
    : rarityRoll < 0.40 ? 'raro'
    : 'comun'

  // Evolution based on rarity and randomness
  const evoRoll = rng.next()
  let evolutionLevel: EvolutionLevel = 1
  if (rarity === 'mitico') evolutionLevel = 6
  else if (rarity === 'legendario') evolutionLevel = rng.pick([4, 5, 6])
  else if (rarity === 'epico') evolutionLevel = rng.pick([3, 4, 5])
  else if (rarity === 'raro') evolutionLevel = rng.pick([2, 3, 4])
  else evolutionLevel = evoRoll < 0.5 ? 1 : evoRoll < 0.8 ? 2 : 3

  // Skin tones - mystic only for epic+
  const skinOptions: SkinTone[] = rarity === 'comun'
    ? ['pale', 'warm', 'tan', 'deep']
    : ['pale', 'warm', 'tan', 'deep', 'mystic']

  // Eye colors - hetero only for legendary+
  const eyeOptions: EyeColor[] = rarity === 'legendario' || rarity === 'mitico'
    ? ['earth', 'gold', 'fire', 'sky', 'void', 'hetero']
    : ['earth', 'gold', 'fire', 'sky', 'void']

  // Accessories - rare items only for higher rarity
  const accessoryOptions: Accessory[] = rarity === 'comun'
    ? ['none', 'none', 'none', 'earring_gold', 'necklace']
    : rarity === 'raro'
    ? ['none', 'none', 'earring_gold', 'earring_gem', 'necklace', 'headband']
    : rarity === 'epico'
    ? ['none', 'earring_gem', 'necklace', 'headband', 'feathers', 'mask']
    : ['earring_gem', 'headband', 'crown', 'feathers', 'mask', 'third_eye']

  // Markings - sacred only for epic+
  const markingOptions: BodyMarking[] = rarity === 'comun'
    ? ['none', 'none', 'tribal', 'sacred_dots']
    : ['none', 'tribal', 'sacred_dots', 'war_paint', 'celestial', 'serpent', 'chakana']

  // Aura - stronger for higher rarity
  const auraOptions: Aura[] = rarity === 'comun'
    ? ['none', 'none', 'subtle']
    : rarity === 'raro'
    ? ['none', 'subtle', 'radiant']
    : rarity === 'epico'
    ? ['subtle', 'radiant', 'blazing']
    : ['radiant', 'blazing', 'divine']

  return {
    id,
    lineage,
    secondaryLineage: null,  // Genesis are pure
    generation: 0,
    evolutionLevel,
    skinTone: rng.pick(skinOptions),
    eyeColor: rng.pick(eyeOptions),
    expression: rng.pick(['serene', 'fierce', 'wise', 'joyful', 'mystic'] as Expression[]),
    accessory: rng.pick(accessoryOptions),
    bodyMarking: rng.pick(markingOptions),
    pose: rng.nextInt(0, 2),
    aura: rng.pick(auraOptions),
    rarity,
    isMutant: rarityRoll < 0.02,
    isAncient: false,
    hasHalo: rarity === 'mitico',
  }
}

// =============================================================================
// CREATE OFFSPRING (BREEDING)
// =============================================================================

export function createOffspring(parent1: ProTraits, parent2: ProTraits, offspringId: number): ProTraits {
  const rng = new SeededRandom(offspringId * 77777)

  const generation = Math.max(parent1.generation, parent2.generation) + 1

  // Determine if hybrid
  let primaryLineage: LineageId
  let secondaryLineage: LineageId | null = null

  if (parent1.lineage === parent2.lineage) {
    primaryLineage = parent1.lineage
  } else {
    primaryLineage = rng.pick([parent1.lineage, parent2.lineage])
    secondaryLineage = primaryLineage === parent1.lineage ? parent2.lineage : parent1.lineage
  }

  // Inherit traits with mutation chance
  const inheritOrMutate = <T>(options: T[], parent1Val: T, parent2Val: T, mutationChance: number): T => {
    if (rng.next() < mutationChance) return rng.pick(options)
    return rng.pick([parent1Val, parent2Val])
  }

  const skinTones: SkinTone[] = ['pale', 'warm', 'tan', 'deep', 'mystic']
  const eyeColors: EyeColor[] = ['earth', 'gold', 'fire', 'sky', 'void', 'hetero']
  const expressions: Expression[] = ['serene', 'fierce', 'wise', 'joyful', 'mystic']
  const accessories: Accessory[] = ['none', 'earring_gold', 'earring_gem', 'necklace', 'headband', 'crown', 'feathers', 'mask', 'third_eye']
  const markings: BodyMarking[] = ['none', 'tribal', 'sacred_dots', 'war_paint', 'celestial', 'serpent', 'chakana']
  const auras: Aura[] = ['none', 'subtle', 'radiant', 'blazing', 'divine']

  // Rarity influenced by parents
  const parentRarityScore = (['comun', 'raro', 'epico', 'legendario', 'mitico'].indexOf(parent1.rarity) +
    ['comun', 'raro', 'epico', 'legendario', 'mitico'].indexOf(parent2.rarity)) / 2

  const rarityRoll = rng.next() + parentRarityScore * 0.1
  const rarity: Rarity = rarityRoll < 0.4 ? 'comun'
    : rarityRoll < 0.7 ? 'raro'
    : rarityRoll < 0.9 ? 'epico'
    : rarityRoll < 0.98 ? 'legendario'
    : 'mitico'

  return {
    id: offspringId,
    lineage: primaryLineage,
    secondaryLineage,
    generation,
    evolutionLevel: 1,  // Offspring start at level 1
    skinTone: inheritOrMutate(skinTones, parent1.skinTone, parent2.skinTone, 0.15),
    eyeColor: secondaryLineage && rng.next() > 0.8 ? 'hetero' : inheritOrMutate(eyeColors, parent1.eyeColor, parent2.eyeColor, 0.1),
    expression: inheritOrMutate(expressions, parent1.expression, parent2.expression, 0.2),
    accessory: inheritOrMutate(accessories, parent1.accessory, parent2.accessory, 0.3),
    bodyMarking: secondaryLineage ? 'chakana' : inheritOrMutate(markings, parent1.bodyMarking, parent2.bodyMarking, 0.2),
    pose: rng.nextInt(0, 2),
    aura: generation >= 3 ? rng.pick(['radiant', 'blazing']) : inheritOrMutate(auras, parent1.aura, parent2.aura, 0.2),
    rarity,
    isMutant: rng.next() > 0.95,
    isAncient: generation >= 4 && rng.next() > 0.7,
    hasHalo: rarity === 'mitico' || (generation >= 4 && rng.next() > 0.9),
  }
}

// =============================================================================
// EVOLVE GUARDIAN
// =============================================================================

export function evolveGuardian(traits: ProTraits): ProTraits {
  if (traits.evolutionLevel >= 6) return traits
  return { ...traits, evolutionLevel: (traits.evolutionLevel + 1) as EvolutionLevel }
}

// =============================================================================
// PIXEL HELPERS
// =============================================================================

interface Px { x: number; y: number; w: number; h: number; fill: string }

const px = (x: number, y: number, w: number, h: number, fill: string): Px => ({ x, y, w, h, fill })
const dot = (x: number, y: number, fill: string): Px => px(x, y, 1, 1, fill)

function toSVGRects(pixels: Px[]): string {
  // Optimized: no whitespace between rects
  return pixels.map(p =>
    `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${p.fill}"/>`
  ).join('')
}

// =============================================================================
// RENDER BACKGROUND SVG - Professional animated backgrounds
// =============================================================================

function renderBackgroundSVG(traits: ProTraits, rng: SeededRandom): string {
  const p = RARITY_PALETTES[traits.rarity]
  const palette = LINEAGE_PALETTES[traits.lineage]
  let svg = ''

  // Prefijo único para gradientes - evita conflictos cuando múltiples SVGs están en el mismo DOM
  const gid = `g${traits.id}_`

  // ═══════════════════════════════════════════════════════════════════════════
  // COMÚN - Cielo nocturno con estrellas estáticas
  // ═══════════════════════════════════════════════════════════════════════════
  if (traits.rarity === 'comun') {
    svg += `<defs>
      <linearGradient id="${gid}bg" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${p.bg1}"/>
        <stop offset="50%" stop-color="${p.bg2}"/>
        <stop offset="100%" stop-color="${p.bg3}"/>
      </linearGradient>
    </defs>`
    svg += `<rect x="0" y="0" width="32" height="32" fill="url(#${gid}bg)"/>`

    // Estrellas estáticas
    for (let i = 0; i < 12; i++) {
      const x = rng.nextInt(1, 30)
      const y = rng.nextInt(1, 14)
      svg += `<rect x="${x}" y="${y}" width="1" height="1" fill="${p.particle1}" opacity="0.6"/>`
    }
    return svg
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // RARO - Cosmos Profundo + Aurora Sutil + Constelaciones Vivas (CSS optimizado)
  // ═══════════════════════════════════════════════════════════════════════════
  if (traits.rarity === 'raro') {
    const r = gid

    // CSS animations for common patterns (much smaller than SMIL)
    svg += `<style>.p{animation:p 2s infinite}.f{animation:f 3s infinite}@keyframes p{0%,100%{opacity:.4}50%{opacity:1}}@keyframes f{0%,100%{opacity:0}50%{opacity:.7}}</style>`

    svg += `<defs><radialGradient id="${r}n1" cx="20%" cy="30%" r="50%"><stop offset="0" stop-color="${p.glow1}" stop-opacity=".5"/><stop offset="1" stop-color="#0000"/><animate attributeName="cx" values="20%;30%;20%" dur="8s" repeatCount="indefinite"/><animate attributeName="cy" values="30%;40%;30%" dur="6s" repeatCount="indefinite"/></radialGradient><radialGradient id="${r}n2" cx="80%" cy="70%" r="40%"><stop offset="0" stop-color="${p.glow2}" stop-opacity=".4"/><stop offset="1" stop-color="#0000"/><animate attributeName="cx" values="80%;70%;80%" dur="7s" repeatCount="indefinite"/><animate attributeName="cy" values="70%;60%;70%" dur="9s" repeatCount="indefinite"/></radialGradient><radialGradient id="${r}n3" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="${p.particle1}" stop-opacity=".2"/><stop offset="1" stop-color="#0000"/></radialGradient><linearGradient id="${r}b" x1="0" y1="0" x2="100%" y2="100%"><stop offset="0" stop-color="${p.bg1}"/><stop offset="50%" stop-color="${p.bg2}"/><stop offset="1" stop-color="${p.bg3}"/></linearGradient><linearGradient id="${r}a" x1="0" y1="0" x2="100%" y2="0"><stop offset="0" stop-color="${p.glow1}" stop-opacity=".3"><animate attributeName="stop-opacity" values=".2;.5;.2" dur="3s" repeatCount="indefinite"/></stop><stop offset="50%" stop-color="${p.glow2}" stop-opacity=".4"><animate attributeName="stop-opacity" values=".3;.6;.3" dur="2.5s" repeatCount="indefinite"/></stop><stop offset="1" stop-color="${p.particle1}" stop-opacity=".3"><animate attributeName="stop-opacity" values=".2;.5;.2" dur="3.5s" repeatCount="indefinite"/></stop></linearGradient></defs>`

    // Background + Nebulae
    svg += `<rect width="32" height="32" fill="url(#${r}b)"/><rect width="32" height="32" fill="url(#${r}n1)"><animate attributeName="opacity" values=".4;.7;.4" dur="4s" repeatCount="indefinite"/></rect><rect width="32" height="32" fill="url(#${r}n2)"><animate attributeName="opacity" values=".5;.3;.5" dur="3s" repeatCount="indefinite"/></rect><rect width="32" height="32" fill="url(#${r}n3)"><animate attributeName="opacity" values=".2;.4;.2" dur="5s" repeatCount="indefinite"/></rect>`

    // Aurora (3 waves)
    for (let i = 0; i < 3; i++) {
      const y = 2 + i * 4
      svg += `<rect x="0" y="${y}" width="32" height="2" fill="url(#${r}a)" opacity=".4"><animate attributeName="y" values="${y};${y + 1};${y - 1};${y}" dur="${3 + i * 0.5}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".2;.5;.2" dur="${2.5 + i * 0.3}s" repeatCount="indefinite"/></rect>`
    }

    // Stars with CSS pulse animation (saves ~400 bytes vs SMIL)
    const stars = [[5,3],[8,5],[12,2],[15,6],[20,3],[25,5],[28,2],[3,7],[17,4],[23,7]]
    for (let i = 0; i < stars.length; i++) {
      const [x, y] = stars[i]
      const s = i % 3 === 0 ? 2 : 1
      svg += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${p.particle3}" class="p" style="animation-duration:${1.2 + rng.nextFloat(0, 0.8)}s"/>`
      if (s === 2) svg += `<rect x="${x - 1}" y="${y - 1}" width="4" height="4" fill="${p.glow2}" opacity=".2" class="p" style="animation-duration:${1.5 + rng.nextFloat(0, 0.5)}s"/>`
    }

    // Constellations
    svg += `<g class="p" style="animation-duration:4s"><rect x="5" y="3" width="3" height="1" fill="${p.particle2}"/><rect x="8" y="4" width="1" height="1" fill="${p.particle2}"/><rect x="12" y="2" width="3" height="1" fill="${p.particle2}"/><rect x="15" y="3" width="1" height="3" fill="${p.particle2}"/><rect x="20" y="3" width="5" height="1" fill="${p.particle2}"/><rect x="25" y="4" width="3" height="1" fill="${p.particle2}"/><rect x="23" y="5" width="1" height="2" fill="${p.particle2}"/></g>`

    // Shooting stars (4, need SMIL for translate)
    for (let i = 0; i < 4; i++) {
      const sx = rng.nextInt(-5, 8), sy = rng.nextInt(1, 10), d = i * 2.5
      svg += `<g opacity="0"><rect x="${sx}" y="${sy}" width="6" height="1" fill="${p.glow1}"/><rect x="${sx + 6}" y="${sy}" width="3" height="1" fill="${p.glow2}" opacity=".7"/><rect x="${sx + 9}" y="${sy}" width="2" height="1" fill="${p.particle3}" opacity=".4"/><animate attributeName="opacity" values="0;.8;1;.5;0" dur="1.5s" begin="${d}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0,0;30,10" dur="1s" begin="${d}s" repeatCount="indefinite"/></g>`
    }

    // Floating particles with CSS animation
    for (let i = 0; i < 6; i++) {
      const x = rng.nextInt(2, 29), sy = rng.nextInt(20, 30)
      svg += `<rect x="${x}" y="${sy}" width="1" height="1" fill="${p.particle2}" class="f" style="animation-duration:${3 + i * 0.4}s"><animate attributeName="y" values="${sy};${sy - 18};${sy}" dur="${3 + i * 0.4}s" repeatCount="indefinite"/></rect>`
    }

    // Central pulse
    svg += `<rect x="12" y="12" width="8" height="8" fill="${p.glow1}" opacity="0"><animate attributeName="opacity" values="0;.15;0" dur="4s" repeatCount="indefinite"/></rect>`

    return svg
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ÉPICO - Vórtice de Energía + Chakana Pulsante + Rayos de Poder
  // ═══════════════════════════════════════════════════════════════════════════
  if (traits.rarity === 'epico') {
    svg += `<defs>
      <radialGradient id="${gid}vortex" cx="50%" cy="50%" r="70%">
        <stop offset="0%" stop-color="${p.bg3}"/>
        <stop offset="40%" stop-color="${p.bg2}"/>
        <stop offset="100%" stop-color="${p.bg1}"/>
      </radialGradient>
      <radialGradient id="${gid}energy-core" cx="50%" cy="50%" r="30%">
        <stop offset="0%" stop-color="${p.glow2}" stop-opacity="0.6"/>
        <stop offset="100%" stop-color="transparent"/>
      </radialGradient>
    </defs>`

    svg += `<rect x="0" y="0" width="32" height="32" fill="url(#${gid}vortex)"/>`

    // Núcleo de energía pulsante
    svg += `<rect x="8" y="8" width="16" height="16" fill="url(#${gid}energy-core)">
      <animate attributeName="opacity" values="0.3;0.8;0.3" dur="1.5s" repeatCount="indefinite"/>
    </rect>`

    // Anillos de vórtice girando
    svg += `<g opacity="0.3">
      <animateTransform attributeName="transform" type="rotate" values="0 16 16;360 16 16" dur="8s" repeatCount="indefinite"/>
      <rect x="6" y="15" width="20" height="2" fill="${p.glow1}"/>
      <rect x="15" y="6" width="2" height="20" fill="${p.glow1}"/>
    </g>`
    svg += `<g opacity="0.2">
      <animateTransform attributeName="transform" type="rotate" values="45 16 16;405 16 16" dur="10s" repeatCount="indefinite"/>
      <rect x="8" y="15" width="16" height="2" fill="${p.glow2}"/>
      <rect x="15" y="8" width="2" height="16" fill="${p.glow2}"/>
    </g>`

    // Chakana pulsante COMPLETA (8 esquinas)
    svg += `<g opacity="0.25">
      <animate attributeName="opacity" values="0.15;0.35;0.15" dur="2s" repeatCount="indefinite"/>
      <rect x="14" y="4" width="4" height="24" fill="${p.particle1}"/>
      <rect x="4" y="14" width="24" height="4" fill="${p.particle1}"/>
      <!-- Esquinas superiores e inferiores -->
      <rect x="10" y="6" width="4" height="4" fill="${p.particle2}"/>
      <rect x="18" y="6" width="4" height="4" fill="${p.particle2}"/>
      <rect x="10" y="22" width="4" height="4" fill="${p.particle2}"/>
      <rect x="18" y="22" width="4" height="4" fill="${p.particle2}"/>
      <!-- Esquinas laterales -->
      <rect x="6" y="10" width="4" height="4" fill="${p.particle2}"/>
      <rect x="6" y="18" width="4" height="4" fill="${p.particle2}"/>
      <rect x="22" y="10" width="4" height="4" fill="${p.particle2}"/>
      <rect x="22" y="18" width="4" height="4" fill="${p.particle2}"/>
    </g>`

    // Rayos de poder con ancho pulsante
    svg += `<g opacity="0.4">`
    const rayAngles = [45, 135, 225, 315]
    for (let i = 0; i < rayAngles.length; i++) {
      const angle = rayAngles[i]
      const length = 10 + (i % 2) * 3
      svg += `<rect x="16" y="16" width="${length}" height="2" fill="${p.glow1}" transform="rotate(${angle} 16 16)">
        <animate attributeName="opacity" values="0.2;0.6;0.2" dur="${1 + (i % 4) * 0.3}s" repeatCount="indefinite"/>
        <animate attributeName="width" values="${length};${length + 3};${length}" dur="${1 + (i % 4) * 0.3}s" repeatCount="indefinite"/>
      </rect>`
    }
    svg += `</g>`

    // Partículas flotando hacia arriba
    for (let i = 0; i < 8; i++) {
      const x = rng.nextInt(4, 27)
      const startY = rng.nextInt(20, 28)
      svg += `<rect x="${x}" y="${startY}" width="1" height="1" fill="${p.particle3}">
        <animate attributeName="y" values="${startY};${startY - 15};${startY}" dur="${2 + i * 0.3}s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0;1;0" dur="${2 + i * 0.3}s" repeatCount="indefinite"/>
      </rect>`
    }

    // Bordes se renderizan separadamente en renderBorderSVG() para que queden encima del personaje

    return svg
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // LEGENDARIO - Explosión Solar + Espiral de Fuego + Aura Ardiente (CSS optimizado)
  // ═══════════════════════════════════════════════════════════════════════════
  if (traits.rarity === 'legendario') {
    const l = gid

    // CSS animations for rays and particles
    svg += `<style>.r{animation:r 1s infinite}.fp{animation:fp 2s infinite}@keyframes r{0%,100%{opacity:.3}50%{opacity:.8}}@keyframes fp{0%,100%{opacity:1}50%{opacity:.5}100%{opacity:0}}</style>`

    svg += `<defs><radialGradient id="${l}s" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="${p.particle3}"/><stop offset="30%" stop-color="${p.glow2}"/><stop offset="60%" stop-color="${p.glow1}"/><stop offset="1" stop-color="${p.bg1}"/></radialGradient><linearGradient id="${l}f" x1="0" y1="100%" x2="0" y2="0"><stop offset="0" stop-color="${p.glow1}"/><stop offset="50%" stop-color="${p.glow2}"/><stop offset="1" stop-color="${p.particle3}"/></linearGradient></defs>`

    svg += `<rect width="32" height="32" fill="url(#${l}s)"/>`

    // Solar rays with CSS animation
    svg += `<g opacity=".5">`
    for (let i = 0; i < 12; i++) {
      const angle = i * 30, len = 10 + (i % 3) * 3
      svg += `<rect x="16" y="16" width="${len}" height="2" fill="${p.particle2}" transform="rotate(${angle} 16 16)" class="r" style="animation-duration:${1 + (i % 4) * 0.3}s"/>`
    }
    svg += `</g>`

    // Fire spiral rotating
    svg += `<g><animateTransform attributeName="transform" type="rotate" values="0 16 16;360 16 16" dur="6s" repeatCount="indefinite"/><rect x="16" y="4" width="2" height="4" fill="${p.particle1}" opacity=".7"/><rect x="22" y="8" width="2" height="3" fill="${p.particle2}" opacity=".6"/><rect x="26" y="14" width="3" height="2" fill="${p.particle1}" opacity=".5"/><rect x="24" y="22" width="2" height="3" fill="${p.particle2}" opacity=".6"/><rect x="18" y="26" width="3" height="2" fill="${p.particle1}" opacity=".7"/><rect x="10" y="24" width="2" height="3" fill="${p.particle2}" opacity=".6"/><rect x="4" y="18" width="3" height="2" fill="${p.particle1}" opacity=".5"/><rect x="6" y="10" width="2" height="3" fill="${p.particle2}" opacity=".6"/></g>`

    // Fire aura (simplified: 5 bars instead of 8)
    svg += `<g opacity=".6">`
    for (let i = 0; i < 5; i++) {
      const x = i * 6 + 3, h = 4 + rng.nextInt(0, 2), by = 32 - h
      svg += `<rect x="${x}" y="${by}" width="2" height="${h}" fill="url(#${l}f)"><animate attributeName="height" values="${h};${h + 2};${h}" dur="${0.5 + i * 0.1}s" repeatCount="indefinite"/><animate attributeName="y" values="${by};${by - 2};${by}" dur="${0.5 + i * 0.1}s" repeatCount="indefinite"/></rect>`
    }
    svg += `</g>`

    // Fire particles (reduced to 8 for size, still looks good)
    for (let i = 0; i < 8; i++) {
      const x = rng.nextInt(4, 27), sy = rng.nextInt(22, 28)
      const color = rng.pick([p.particle1, p.particle2, p.particle3])
      svg += `<rect x="${x}" y="${sy}" width="1" height="1" fill="${color}" class="fp" style="animation-duration:${1.5 + i * 0.3}s"><animate attributeName="y" values="${sy};${sy - 18};${sy}" dur="${1.5 + i * 0.3}s" repeatCount="indefinite"/></rect>`
    }

    return svg
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MÍTICO - Cosmos Infinito + Aurora Boreal + Portal Dimensional (CSS optimizado)
  // ═══════════════════════════════════════════════════════════════════════════
  if (traits.rarity === 'mitico') {
    const m = gid
    const rb = ['#F08','#F0F','#80F','#08F','#0FF','#0F8','#8F0','#FF0','#F80','#F00']

    // CSS animations for stars and particles
    svg += `<style>.s{animation:s 1s infinite}.mp{animation:mp 2s infinite}@keyframes s{0%,100%{opacity:.3}50%{opacity:1}}@keyframes mp{0%{opacity:0}25%,75%{opacity:1}100%{opacity:0}}</style>`

    svg += `<defs><radialGradient id="${m}c" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#1a0033"/><stop offset="50%" stop-color="#0d001a"/><stop offset="1" stop-color="#000005"/></radialGradient><linearGradient id="${m}a" x1="0" y1="0" x2="100%" y2="0"><stop offset="0" stop-color="#0F8"><animate attributeName="stop-color" values="#0F8;#0FF;#80F;#F0F;#0F8" dur="4s" repeatCount="indefinite"/></stop><stop offset="50%" stop-color="#0FF"><animate attributeName="stop-color" values="#0FF;#80F;#F0F;#0F8;#0FF" dur="4s" repeatCount="indefinite"/></stop><stop offset="1" stop-color="#F0F"><animate attributeName="stop-color" values="#F0F;#0F8;#0FF;#80F;#F0F" dur="4s" repeatCount="indefinite"/></stop></linearGradient><radialGradient id="${m}p" cx="50%" cy="50%" r="40%"><stop offset="0" stop-color="#FFF" stop-opacity=".8"><animate attributeName="stop-opacity" values=".5;1;.5" dur="1s" repeatCount="indefinite"/></stop><stop offset="30%" stop-color="#FFD700" stop-opacity=".5"/><stop offset="1" stop-color="#0000"/></radialGradient></defs>`

    svg += `<rect width="32" height="32" fill="url(#${m}c)"/>`

    // Galaxies
    svg += `<rect x="3" y="3" width="6" height="4" fill="#40A" opacity=".3"/><rect x="23" y="5" width="5" height="3" fill="#A04" opacity=".3"/><rect x="10" y="25" width="4" height="3" fill="#04A" opacity=".3"/>`

    // Aurora (reduced to 3 waves)
    svg += `<g opacity=".4">`
    for (let i = 0; i < 3; i++) {
      const y = 2 + i * 4
      svg += `<rect x="0" y="${y}" width="32" height="2" fill="url(#${m}a)"><animate attributeName="y" values="${y};${y + 1};${y - 1};${y}" dur="${2 + i * 0.5}s" repeatCount="indefinite"/></rect>`
    }
    svg += `</g>`

    // Portal
    svg += `<rect x="8" y="8" width="16" height="16" fill="url(#${m}p)"/>`

    // Portal rings (reduced to 2)
    svg += `<g opacity=".5"><animateTransform attributeName="transform" type="rotate" values="0 16 16;360 16 16" dur="4s" repeatCount="indefinite"/><rect x="10" y="15" width="12" height="2" fill="#FFD700"/><rect x="15" y="10" width="2" height="12" fill="#FFD700"/></g><g opacity=".3"><animateTransform attributeName="transform" type="rotate" values="360 16 16;0 16 16" dur="6s" repeatCount="indefinite"/><rect x="6" y="15" width="20" height="2" fill="#F0F"/><rect x="15" y="6" width="2" height="20" fill="#F0F"/></g>`

    // Chakana (simplified corners)
    svg += `<g opacity=".25"><animateTransform attributeName="transform" type="rotate" values="0 16 16;360 16 16" dur="20s" repeatCount="indefinite"/><rect x="14" y="2" width="4" height="28" fill="#FFD700"/><rect x="2" y="14" width="28" height="4" fill="#FFD700"/><rect x="10" y="4" width="4" height="4" fill="#F0F"/><rect x="18" y="4" width="4" height="4" fill="#0FF"/><rect x="10" y="24" width="4" height="4" fill="#0FF"/><rect x="18" y="24" width="4" height="4" fill="#F0F"/></g>`

    // Rainbow stars (reduced to 12)
    for (let i = 0; i < 12; i++) {
      const x = rng.nextInt(1, 30), y = rng.nextInt(1, 30)
      svg += `<rect x="${x}" y="${y}" width="1" height="1" fill="${rb[i % 10]}" class="s" style="animation-duration:${0.5 + (i % 4) * 0.4}s"/>`
    }

    // Rainbow particles (reduced to 8, simplified)
    for (let i = 0; i < 8; i++) {
      const x = rng.nextInt(4, 27), sy = rng.nextInt(22, 28)
      svg += `<rect x="${x}" y="${sy}" width="1" height="2" fill="${rb[i % 10]}" class="mp" style="animation-duration:${2 + i * 0.2}s"><animate attributeName="y" values="${sy};${sy - 22};${sy}" dur="${2 + i * 0.2}s" repeatCount="indefinite"/></rect>`
    }
  }

  return svg
}

// =============================================================================
// RENDER OUTER BORDER - Canvas estandarizado 36x36, arte de 32x32 centrado
// =============================================================================

function renderOuterBorderSVG(traits: ProTraits, canvasSize: number, borderWidth: number): string {
  const p = RARITY_PALETTES[traits.rarity]
  const rainbow = ['#FF0080', '#FF00FF', '#8000FF', '#0080FF', '#00FFFF', '#00FF80', '#80FF00', '#FFFF00', '#FF8000', '#FF0000']
  let svg = ''

  // COMÚN - Sin borde (solo padding)
  if (traits.rarity === 'comun' || borderWidth === 0) {
    return ''
  }

  // Canvas siempre es 36x36, contenido siempre en (2,2) a (34,34)
  // RARO/ÉPICO: borde de 1px en el borde exterior (0 y 35)
  // LEGENDARIO/MÍTICO: borde de 2px en el borde exterior (0-1 y 34-35)

  // RARO - Borde 2px pulsante (sin gap con contenido)
  if (traits.rarity === 'raro') {
    return `<g><animate attributeName="opacity" values=".5;.9;.5" dur="2.5s" repeatCount="indefinite"/><rect width="36" height="2" fill="${p.border}"/><rect y="34" width="36" height="2" fill="${p.border}"/><rect width="2" height="36" fill="${p.border}"/><rect x="34" width="2" height="36" fill="${p.border}"/></g>`
  }

  // ÉPICO - Borde 2px pulsante (sin gap con contenido)
  if (traits.rarity === 'epico') {
    return `<g><animate attributeName="opacity" values=".6;1;.6" dur="1.5s" repeatCount="indefinite"/><rect width="36" height="2" fill="${p.border}"/><rect y="34" width="36" height="2" fill="${p.border}"/><rect width="2" height="36" fill="${p.border}"/><rect x="34" width="2" height="36" fill="${p.border}"/></g>`
  }

  // LEGENDARIO - Borde 2px pulsante
  if (traits.rarity === 'legendario') {
    return `<g><animate attributeName="opacity" values=".7;1;.7" dur="1s" repeatCount="indefinite"/><rect width="36" height="2" fill="${p.border}"/><rect y="34" width="36" height="2" fill="${p.border}"/><rect width="2" height="36" fill="${p.border}"/><rect x="34" width="2" height="36" fill="${p.border}"/></g>`
  }

  // MÍTICO - Borde rainbow 2px
  if (traits.rarity === 'mitico') {
    const rb = '#F08;#80F;#0FF;#0F8;#FF0;#F08'
    return `<g><animate attributeName="opacity" values=".8;1;.8" dur="1.5s" repeatCount="indefinite"/><rect width="36" height="2" fill="#F08"><animate attributeName="fill" values="${rb}" dur="3s" repeatCount="indefinite"/></rect><rect y="34" width="36" height="2" fill="#F08"><animate attributeName="fill" values="${rb}" dur="3s" repeatCount="indefinite"/></rect><rect width="2" height="36" fill="#F08"><animate attributeName="fill" values="${rb}" dur="3s" repeatCount="indefinite"/></rect><rect x="34" width="2" height="36" fill="#F08"><animate attributeName="fill" values="${rb}" dur="3s" repeatCount="indefinite"/></rect></g>`
  }

  return svg
}

// =============================================================================
// RENDER BODY
// =============================================================================

function renderBody(traits: ProTraits): Px[] {
  const skin = SKIN_PALETTES[traits.lineage][traits.skinTone]
  const palette = LINEAGE_PALETTES[traits.lineage]
  const evo = EVOLUTION_STYLES[traits.evolutionLevel]
  const pixels: Px[] = []

  // Adjust for evolution scale
  const yOffset = evo.scale < 1 ? Math.round((1 - evo.scale) * 4) : 0

  // === TORSO ===
  pixels.push(px(12, 16 + yOffset, 8, 6, skin.base))
  pixels.push(px(12, 16 + yOffset, 3, 3, skin.highlight))
  pixels.push(px(17, 19 + yOffset, 2, 2, skin.shadow))

  // Clothing/chest detail with lineage color
  pixels.push(px(13, 17 + yOffset, 6, 4, palette.primary + '40'))

  // === NECK ===
  pixels.push(px(14, 14 + yOffset, 4, 2, skin.base))
  pixels.push(px(14, 14 + yOffset, 2, 1, skin.highlight))

  // === ARMS ===
  if (traits.pose === 0) {
    // Arms down
    pixels.push(px(9, 17 + yOffset, 3, 5, skin.base))
    pixels.push(px(20, 17 + yOffset, 3, 5, skin.base))
    pixels.push(px(9, 17 + yOffset, 1, 2, skin.highlight))
    pixels.push(px(21, 19 + yOffset, 2, 2, skin.shadow))
    // Hands
    pixels.push(px(8, 22 + yOffset, 3, 2, skin.base))
    pixels.push(px(21, 22 + yOffset, 3, 2, skin.base))
  } else if (traits.pose === 1) {
    // Arms raised
    pixels.push(px(7, 13 + yOffset, 3, 5, skin.base))
    pixels.push(px(22, 13 + yOffset, 3, 5, skin.base))
    pixels.push(px(7, 13 + yOffset, 1, 2, skin.highlight))
    // Hands up
    pixels.push(px(6, 10 + yOffset, 3, 3, skin.base))
    pixels.push(px(23, 10 + yOffset, 3, 3, skin.base))
  } else {
    // Arms crossed
    pixels.push(px(10, 17 + yOffset, 4, 4, skin.base))
    pixels.push(px(18, 17 + yOffset, 4, 4, skin.base))
    pixels.push(px(12, 19 + yOffset, 4, 2, skin.base))
    pixels.push(px(16, 19 + yOffset, 4, 2, skin.base))
  }

  // === LEGS ===
  pixels.push(px(12, 22 + yOffset, 3, 5, skin.base))
  pixels.push(px(17, 22 + yOffset, 3, 5, skin.base))
  pixels.push(px(12, 22 + yOffset, 1, 2, skin.highlight))
  pixels.push(px(18, 24 + yOffset, 2, 2, skin.shadow))

  // === FEET ===
  pixels.push(px(11, 27 + yOffset, 4, 2, skin.shadow))
  pixels.push(px(17, 27 + yOffset, 4, 2, skin.shadow))

  // === SHADOW ON GROUND ===
  pixels.push(px(10, 29, 12, 2, '#00000030'))

  return pixels
}

// =============================================================================
// EXPRESSION SYSTEM - Diferentes expresiones faciales por lineage
// =============================================================================
// Cada lineage tiene 5 expresiones: serene, fierce, wise, joyful, mystic
// Las expresiones modifican ojos y boca para dar personalidad única
// =============================================================================

interface ExpressionPixels {
  eyes: Px[]
  mouth: Px[]
  extras?: Px[]  // cejas, mejillas adicionales, etc.
}

// LOTUS EXPRESSIONS - Espíritu floral con expresiones MUY distinguibles
// Basado en: https://kontrol.gg/the-art-of-emotion-in-pixel-art-characters/
function getLotusExpression(
  expression: Expression,
  skin: SkinColors,
  eyes: EyeColors
): ExpressionPixels {
  const result: ExpressionPixels = { eyes: [], mouth: [], extras: [] }

  switch (expression) {
    case 'joyful':
      // ========== FELIZ: Ojos cerrados felices (^_^), sonrisa GRANDE ==========
      // Ojos como arcos felices (^_^) - NO círculos, ARCOS
      result.eyes.push(px(11, 8, 4, 1, eyes.iris))      // Arco izq
      result.eyes.push(dot(10, 9, eyes.iris))           // Curva abajo izq
      result.eyes.push(dot(15, 9, eyes.iris))           // Curva abajo izq
      result.eyes.push(px(17, 8, 4, 1, eyes.iris))      // Arco der
      result.eyes.push(dot(16, 9, eyes.iris))           // Curva abajo der
      result.eyes.push(dot(21, 9, eyes.iris))           // Curva abajo der
      // SONRISA MUY GRANDE - boca abierta mostrando felicidad
      result.mouth.push(px(13, 12, 6, 2, '#1A1A1A'))    // Boca abierta negra
      result.mouth.push(px(14, 12, 4, 1, '#FF6B6B'))    // Lengua/interior rosa
      result.mouth.push(dot(12, 11, skin.shadow))       // Esquina sonrisa izq
      result.mouth.push(dot(19, 11, skin.shadow))       // Esquina sonrisa der
      // Mejillas MUY sonrojadas (círculos rosados)
      result.extras!.push(px(9, 10, 2, 2, '#FF69B4'))
      result.extras!.push(px(21, 10, 2, 2, '#FF69B4'))
      break

    case 'serene':
      // ========== SERENO: Ojos suaves mirando al frente, sonrisa gentil ==========
      // Ojos normales ovalados
      result.eyes.push(px(11, 7, 4, 3, eyes.sclera))
      result.eyes.push(px(17, 7, 4, 3, eyes.sclera))
      result.eyes.push(px(12, 8, 2, 2, eyes.iris))
      result.eyes.push(px(18, 8, 2, 2, eyes.iris))
      result.eyes.push(dot(12, 8, eyes.shine))
      result.eyes.push(dot(18, 8, eyes.shine))
      // Sonrisa suave (línea curva simple)
      result.mouth.push(dot(14, 12, skin.shadow))
      result.mouth.push(px(15, 12, 2, 1, '#FFB6C1'))
      result.mouth.push(dot(17, 12, skin.shadow))
      // Mejillas sutiles
      result.extras!.push(px(9, 10, 2, 1, skin.blush + '60'))
      result.extras!.push(px(21, 10, 2, 1, skin.blush + '60'))
      break

    case 'wise':
      // ========== SABIO: Ojos SEMICERRADOS, expresión pensativa ==========
      // Ojos muy entrecerrados (líneas horizontales)
      result.eyes.push(px(11, 8, 4, 1, eyes.sclera))
      result.eyes.push(px(17, 8, 4, 1, eyes.sclera))
      result.eyes.push(px(12, 8, 2, 1, eyes.iris))
      result.eyes.push(px(18, 8, 2, 1, eyes.iris))
      // Párpados pesados cubriendo
      result.extras!.push(px(11, 7, 4, 1, skin.base))
      result.extras!.push(px(17, 7, 4, 1, skin.base))
      result.extras!.push(px(11, 9, 4, 1, skin.shadow))
      result.extras!.push(px(17, 9, 4, 1, skin.shadow))
      // Boca neutral pequeña
      result.mouth.push(px(15, 12, 2, 1, skin.shadow))
      break

    case 'fierce':
      // ========== DETERMINADO: Cejas fruncidas (\ /), mirada intensa ==========
      // Ojos normales pero con ceño
      result.eyes.push(px(11, 7, 4, 3, eyes.sclera))
      result.eyes.push(px(17, 7, 4, 3, eyes.sclera))
      result.eyes.push(px(12, 8, 2, 2, eyes.iris))
      result.eyes.push(px(18, 8, 2, 2, eyes.iris))
      result.eyes.push(dot(13, 8, eyes.pupil))
      result.eyes.push(dot(19, 8, eyes.pupil))
      // CEJAS MUY FRUNCIDAS - forman V invertida (\ /)
      result.extras!.push(px(11, 6, 2, 1, '#8B4513'))   // Ceja izq \
      result.extras!.push(dot(13, 7, '#8B4513'))        // Ceja izq baja
      result.extras!.push(px(19, 6, 2, 1, '#8B4513'))   // Ceja der /
      result.extras!.push(dot(18, 7, '#8B4513'))        // Ceja der baja
      // Boca seria/apretada
      result.mouth.push(px(14, 12, 4, 1, '#8B4513'))
      break

    case 'mystic':
    default:
      // ========== MÍSTICO: Ojos CERRADOS completamente, meditación ==========
      // Ojos cerrados - solo líneas curvas
      result.eyes.push(px(11, 8, 4, 1, skin.shadow))    // Línea ojo izq
      result.eyes.push(px(17, 8, 4, 1, skin.shadow))    // Línea ojo der
      // Pestañas largas hacia abajo
      result.extras!.push(dot(12, 9, skin.shadow))
      result.extras!.push(dot(13, 9, skin.shadow))
      result.extras!.push(dot(18, 9, skin.shadow))
      result.extras!.push(dot(19, 9, skin.shadow))
      // Tercer ojo brillante en frente
      result.extras!.push(dot(16, 5, '#FFD700'))
      result.extras!.push(dot(15, 4, '#FFF59D'))
      result.extras!.push(dot(17, 4, '#FFF59D'))
      // Sonrisa serena
      result.mouth.push(px(14, 12, 4, 1, skin.shadow))
      result.mouth.push(px(15, 12, 2, 1, '#FFB6C1'))
      // Aura mística alrededor
      result.extras!.push(px(9, 6, 2, 2, '#FFFFFF20'))
      result.extras!.push(px(21, 6, 2, 2, '#FFFFFF20'))
      break
  }

  return result
}

// JAGUAR (UMBRA) EXPRESSIONS - Felino con expresiones MUY distinguibles
// Inspirado en expresiones de gatos reales
function getJaguarExpression(
  expression: Expression,
  jWhite: string,
  jBlack: string,
  jPink: string
): ExpressionPixels {
  const result: ExpressionPixels = { eyes: [], mouth: [], extras: [] }

  switch (expression) {
    case 'fierce':
      // ========== FEROZ: Ojos estrechos, colmillos, gruñendo ==========
      // Ojos muy estrechos (amenazante)
      result.eyes.push(px(11, 6, 4, 1, jWhite))       // Solo 1 pixel alto
      result.eyes.push(px(17, 6, 4, 1, jWhite))
      result.eyes.push(px(12, 6, 2, 1, '#B8860B'))    // Iris ámbar oscuro
      result.eyes.push(px(18, 6, 2, 1, '#B8860B'))
      result.eyes.push(dot(13, 6, jBlack))            // Pupilas como rajas
      result.eyes.push(dot(19, 6, jBlack))
      // Boca abierta mostrando colmillos GRANDES
      result.mouth.push(px(13, 11, 6, 2, jBlack))     // Boca abierta negra
      result.mouth.push(px(14, 11, 4, 1, '#8B0000'))  // Interior rojo oscuro
      // COLMILLOS visibles
      result.extras!.push(px(14, 13, 1, 2, '#FFFFFF'))  // Colmillo izq
      result.extras!.push(px(17, 13, 1, 2, '#FFFFFF'))  // Colmillo der
      // Arrugas de gruñido
      result.extras!.push(dot(10, 8, jBlack))
      result.extras!.push(dot(21, 8, jBlack))
      break

    case 'joyful':
      // ========== CONTENTO: Ojos cerrados como gato feliz ==========
      // Ojos cerrados felices (como gato ronroneando)
      result.eyes.push(px(11, 6, 4, 1, jBlack))       // Línea curva
      result.eyes.push(dot(10, 7, jBlack))            // Curva abajo
      result.eyes.push(dot(15, 7, jBlack))
      result.eyes.push(px(17, 6, 4, 1, jBlack))
      result.eyes.push(dot(16, 7, jBlack))
      result.eyes.push(dot(21, 7, jBlack))
      // Boca con sonrisa gatuna (w pequeña)
      result.mouth.push(dot(15, 11, jBlack))
      result.mouth.push(dot(16, 11, jBlack))
      result.mouth.push(dot(14, 12, jBlack))
      result.mouth.push(dot(17, 12, jBlack))
      // Mejillas rosadas muy visibles
      result.extras!.push(px(9, 8, 2, 2, jPink))
      result.extras!.push(px(21, 8, 2, 2, jPink))
      break

    case 'wise':
      // ========== SABIO: Ojos MUY entrecerrados, calculador ==========
      // Solo ranuras de ojos (gato observando presa)
      result.eyes.push(px(11, 7, 4, 1, '#DAA520'))     // Solo línea de iris
      result.eyes.push(px(17, 7, 4, 1, '#DAA520'))
      result.eyes.push(dot(13, 7, jBlack))            // Pupila vertical
      result.eyes.push(dot(19, 7, jBlack))
      // Párpados cubriendo casi todo
      result.extras!.push(px(11, 6, 4, 1, '#C9A227'))  // Párpado superior
      result.extras!.push(px(17, 6, 4, 1, '#C9A227'))
      result.extras!.push(px(11, 8, 4, 1, '#C9A227'))  // Párpado inferior
      result.extras!.push(px(17, 8, 4, 1, '#C9A227'))
      // Boca neutral cerrada
      result.mouth.push(px(14, 11, 4, 1, jBlack))
      break

    case 'mystic':
      // ========== MÍSTICO: Ojos completamente dorados brillantes ==========
      // Ojos completamente dorados (sin pupila visible)
      result.eyes.push(px(11, 6, 4, 2, '#FFD700'))     // Todo dorado
      result.eyes.push(px(17, 6, 4, 2, '#FFD700'))
      // Brillo intenso
      result.eyes.push(dot(11, 6, '#FFFFFF'))
      result.eyes.push(dot(17, 6, '#FFFFFF'))
      result.eyes.push(dot(14, 6, '#FFF59D'))
      result.eyes.push(dot(20, 6, '#FFF59D'))
      // Aura dorada alrededor
      result.extras!.push(dot(10, 5, '#FFD70060'))
      result.extras!.push(dot(15, 5, '#FFD70060'))
      result.extras!.push(dot(16, 5, '#FFD70060'))
      result.extras!.push(dot(21, 5, '#FFD70060'))
      // Boca serena
      result.mouth.push(px(14, 11, 4, 1, jBlack))
      break

    case 'serene':
    default:
      // ========== SERENO: Expresión relajada normal ==========
      // Ojos normales ovalados
      result.eyes.push(px(11, 6, 4, 2, jWhite))
      result.eyes.push(px(17, 6, 4, 2, jWhite))
      result.eyes.push(px(12, 6, 2, 2, '#DAA520'))
      result.eyes.push(px(18, 6, 2, 2, '#DAA520'))
      result.eyes.push(dot(13, 6, jBlack))
      result.eyes.push(dot(19, 6, jBlack))
      result.eyes.push(dot(12, 6, '#FFFFFF'))
      result.eyes.push(dot(18, 6, '#FFFFFF'))
      // Boca W felina suave
      result.mouth.push(dot(15, 11, jBlack))
      result.mouth.push(dot(16, 11, jBlack))
      result.mouth.push(dot(14, 12, jBlack))
      result.mouth.push(dot(17, 12, jBlack))
      break
  }

  return result
}

// DRAGON (IGNIS) EXPRESSIONS - Reptil con expresiones MUY distinguibles
// Clave: el FUEGO cambia radicalmente entre expresiones
function getDragonExpression(
  expression: Expression,
  dragonFire: string,
  dragonOrange: string
): ExpressionPixels {
  const result: ExpressionPixels = { eyes: [], mouth: [], extras: [] }

  switch (expression) {
    case 'fierce':
      // ========== FURIOSO: Ojos rojos, fuego intenso pero balanceado ==========
      // Ojos completamente ROJOS (furia máxima)
      result.eyes.push(px(10, 6, 4, 3, '#FF0000'))     // Todo el ojo rojo
      result.eyes.push(px(18, 6, 4, 3, '#FF0000'))
      result.eyes.push(px(12, 6, 1, 3, '#1A1A1A'))     // Pupila vertical
      result.eyes.push(px(20, 6, 1, 3, '#1A1A1A'))
      result.eyes.push(dot(10, 6, '#FFFF00'))          // Brillo amarillo
      result.eyes.push(dot(18, 6, '#FFFF00'))
      // Fuego intenso pero PROPORCIONAL (4px de alto en lugar de 7)
      result.mouth.push(px(14, 13, 4, 1, '#FFFFFF'))   // Centro blanco caliente (pequeño)
      result.mouth.push(px(13, 14, 6, 1, '#FFFF00'))   // Amarillo
      result.mouth.push(px(12, 15, 8, 1, dragonOrange))
      result.mouth.push(px(11, 16, 10, 1, dragonFire))
      // Chispas que dan sensación de intensidad sin ocupar tanto espacio
      result.extras!.push(dot(10, 14, '#FFD700'))
      result.extras!.push(dot(21, 14, '#FFD700'))
      result.extras!.push(dot(9, 15, dragonOrange))
      result.extras!.push(dot(22, 15, dragonOrange))
      result.extras!.push(dot(8, 16, '#FF4500'))
      result.extras!.push(dot(23, 16, '#FF4500'))
      break

    case 'joyful':
      // ========== CONTENTO: Ojos suaves, SIN fuego (solo humo) ==========
      // Ojos normales verdes (relajado)
      result.eyes.push(px(10, 6, 4, 3, '#FFFAF0'))
      result.eyes.push(px(18, 6, 4, 3, '#FFFAF0'))
      result.eyes.push(px(11, 7, 2, 2, '#32CD32'))     // Iris VERDE (no fuego)
      result.eyes.push(px(19, 7, 2, 2, '#32CD32'))
      result.eyes.push(dot(12, 7, '#1A1A1A'))
      result.eyes.push(dot(20, 7, '#1A1A1A'))
      result.eyes.push(dot(11, 6, '#FFFFFF'))
      result.eyes.push(dot(19, 6, '#FFFFFF'))
      // Solo HUMO gris (sin fuego)
      result.mouth.push(px(14, 14, 4, 2, '#D3D3D3'))
      result.mouth.push(px(13, 15, 6, 2, '#A9A9A9'))
      result.mouth.push(px(14, 16, 4, 1, '#808080'))
      // Nubecitas de humo
      result.extras!.push(dot(12, 13, '#E0E0E0'))
      result.extras!.push(dot(19, 13, '#E0E0E0'))
      break

    case 'wise':
      // ========== SABIO: Ojos MUY entrecerrados, fuego pequeño ==========
      // Ojos como ranuras (pensando)
      result.eyes.push(px(10, 7, 4, 1, '#FFFAF0'))     // Solo 1 pixel alto
      result.eyes.push(px(18, 7, 4, 1, '#FFFAF0'))
      result.eyes.push(px(11, 7, 2, 1, dragonOrange))
      result.eyes.push(px(19, 7, 1, 1, dragonOrange))
      // Escamas/párpados cubriendo
      result.extras!.push(px(10, 6, 4, 1, '#228B22'))
      result.extras!.push(px(18, 6, 4, 1, '#228B22'))
      result.extras!.push(px(10, 8, 4, 1, '#006400'))
      result.extras!.push(px(18, 8, 4, 1, '#006400'))
      // Fuego pequeño y controlado
      result.mouth.push(px(15, 14, 2, 1, '#FFFF00'))
      result.mouth.push(px(14, 15, 4, 1, dragonOrange))
      break

    case 'mystic':
      // ========== MÍSTICO: Ojos y fuego PÚRPURA ==========
      // Ojos completamente púrpura
      result.eyes.push(px(10, 6, 4, 3, '#9932CC'))     // Púrpura completo
      result.eyes.push(px(18, 6, 4, 3, '#9932CC'))
      result.eyes.push(px(12, 6, 1, 3, '#4B0082'))     // Pupila índigo
      result.eyes.push(px(20, 6, 1, 3, '#4B0082'))
      result.eyes.push(dot(10, 6, '#E6E6FA'))
      result.eyes.push(dot(18, 6, '#E6E6FA'))
      // Fuego PÚRPURA místico
      result.mouth.push(px(14, 14, 4, 2, '#E6E6FA'))   // Lavanda centro
      result.mouth.push(px(13, 15, 6, 2, '#DA70D6'))   // Orquídea
      result.mouth.push(px(12, 16, 8, 2, '#9932CC'))   // Púrpura oscuro
      result.mouth.push(px(11, 17, 10, 2, '#4B0082'))  // Índigo
      // Partículas mágicas
      result.extras!.push(dot(10, 14, '#E6E6FA'))
      result.extras!.push(dot(21, 14, '#E6E6FA'))
      result.extras!.push(dot(9, 16, '#DA70D6'))
      result.extras!.push(dot(22, 16, '#DA70D6'))
      break

    case 'serene':
    default:
      // ========== SERENO: Expresión normal, fuego moderado ==========
      // Ojos normales con iris de fuego
      result.eyes.push(px(10, 6, 4, 3, '#FFFAF0'))
      result.eyes.push(px(18, 6, 4, 3, '#FFFAF0'))
      result.eyes.push(px(11, 6, 2, 3, dragonFire))
      result.eyes.push(px(19, 6, 2, 3, dragonFire))
      result.eyes.push(px(12, 6, 1, 3, '#1A1A1A'))
      result.eyes.push(px(20, 6, 1, 3, '#1A1A1A'))
      result.eyes.push(dot(11, 6, '#FFD700'))
      result.eyes.push(dot(19, 6, '#FFD700'))
      // Fuego moderado normal
      result.mouth.push(px(14, 14, 4, 2, '#FFFF00'))
      result.mouth.push(px(13, 15, 6, 2, dragonOrange))
      result.mouth.push(px(12, 16, 8, 2, dragonFire))
      break
  }

  return result
}

// AMARU (WIRACOCHA) EXPRESSIONS - Deidad con expresiones divinas
function getAmaruExpression(
  expression: Expression,
  skin: SkinColors,
  eyes: EyeColors,
  sunBright: string,
  tearBlue: string,
  tearLight: string
): ExpressionPixels {
  const result: ExpressionPixels = { eyes: [], mouth: [], extras: [] }

  switch (expression) {
    case 'fierce':
      // Ojos divinos intensos
      result.eyes.push(px(11, 8, 3, 3, eyes.sclera))
      result.eyes.push(px(18, 8, 3, 3, eyes.sclera))
      result.eyes.push(px(12, 9, 2, 2, '#FFD700'))  // Iris dorado brillante
      result.eyes.push(px(19, 9, 2, 2, '#FFD700'))
      result.eyes.push(dot(12, 9, '#1A1A1A'))
      result.eyes.push(dot(20, 9, '#1A1A1A'))
      // Cejas fruncidas
      result.extras!.push(px(10, 7, 4, 1, '#555555'))
      result.extras!.push(px(18, 7, 4, 1, '#555555'))
      // Lágrimas de fuego (no agua)
      result.extras!.push(px(10, 11, 1, 3, '#FF8C00'))
      result.extras!.push(px(21, 11, 1, 3, '#FF8C00'))
      result.extras!.push(dot(10, 14, '#FF4500'))
      result.extras!.push(dot(21, 14, '#FF4500'))
      break

    case 'joyful':
      // Ojos cálidos y benevolentes
      result.eyes.push(px(11, 8, 3, 3, eyes.sclera))
      result.eyes.push(px(18, 8, 3, 3, eyes.sclera))
      result.eyes.push(px(12, 9, 2, 2, eyes.iris))
      result.eyes.push(px(19, 9, 2, 2, eyes.iris))
      result.eyes.push(dot(12, 9, eyes.pupil))
      result.eyes.push(dot(20, 9, eyes.pupil))
      result.eyes.push(dot(12, 8, '#FFFFFF'))
      result.eyes.push(dot(19, 8, '#FFFFFF'))
      // Sin lágrimas (dios feliz)
      // Barba más corta y sonriente
      result.mouth.push(px(12, 13, 8, 1, '#F5F5F5'))
      result.mouth.push(px(13, 14, 6, 1, '#E8E8E8'))
      break

    case 'wise':
    default:
      // Expresión sabia default (como estaba)
      result.eyes.push(px(11, 8, 3, 3, eyes.sclera))
      result.eyes.push(px(18, 8, 3, 3, eyes.sclera))
      result.eyes.push(px(12, 9, 2, 2, eyes.iris))
      result.eyes.push(px(19, 9, 2, 2, eyes.iris))
      result.eyes.push(dot(12, 9, eyes.pupil))
      result.eyes.push(dot(20, 9, eyes.pupil))
      result.eyes.push(dot(12, 8, '#FFFFFF'))
      result.eyes.push(dot(19, 8, '#FFFFFF'))
      result.eyes.push(dot(13, 9, sunBright + '60'))
      // Cejas pobladas
      result.extras!.push(px(10, 7, 3, 1, '#757575'))
      result.extras!.push(px(19, 7, 3, 1, '#757575'))
      // Lágrimas normales
      result.extras!.push(px(10, 11, 1, 3, tearBlue))
      result.extras!.push(px(21, 11, 1, 3, tearBlue))
      result.extras!.push(dot(10, 14, tearBlue))
      result.extras!.push(dot(21, 14, tearBlue))
      result.extras!.push(dot(10, 16, tearLight))
      result.extras!.push(dot(21, 16, tearLight))
      break

    case 'serene':
      // Expresión pacífica
      result.eyes.push(px(11, 8, 3, 2, eyes.sclera))  // Ojos semicerrados
      result.eyes.push(px(18, 8, 3, 2, eyes.sclera))
      result.eyes.push(px(12, 8, 2, 2, eyes.iris))
      result.eyes.push(px(19, 8, 2, 2, eyes.iris))
      result.eyes.push(dot(12, 8, '#FFFFFF'))
      result.eyes.push(dot(19, 8, '#FFFFFF'))
      // Lágrimas suaves
      result.extras!.push(dot(10, 11, tearLight + '80'))
      result.extras!.push(dot(21, 11, tearLight + '80'))
      break

    case 'mystic':
      // Ojos cerrados, en trance divino
      result.eyes.push(px(11, 8, 3, 1, '#757575'))  // Solo línea
      result.eyes.push(px(18, 8, 3, 1, '#757575'))
      // Tercer ojo brillante
      result.extras!.push(dot(16, 6, '#FFD700'))
      result.extras!.push(dot(15, 5, '#FFF59D'))
      result.extras!.push(dot(17, 5, '#FFF59D'))
      // Lágrimas doradas
      result.extras!.push(px(10, 11, 1, 3, '#FFD700'))
      result.extras!.push(px(21, 11, 1, 3, '#FFD700'))
      result.extras!.push(dot(10, 14, sunBright))
      result.extras!.push(dot(21, 14, sunBright))
      break
  }

  return result
}

// ALTUS (GUACAMAYO) EXPRESSIONS - Pájaro con ojos expresivos
function getAltusExpression(
  expression: Expression,
  mBlack: string
): ExpressionPixels {
  const result: ExpressionPixels = { eyes: [], mouth: [], extras: [] }

  switch (expression) {
    case 'joyful':
      // Ojos felices - arqueados hacia arriba (^_^)
      result.eyes.push(px(12, 6, 2, 1, mBlack))  // Ojo izq como arco
      result.eyes.push(dot(12, 7, mBlack))
      result.eyes.push(dot(13, 7, mBlack))
      result.eyes.push(px(18, 6, 2, 1, mBlack))  // Ojo der como arco
      result.eyes.push(dot(18, 7, mBlack))
      result.eyes.push(dot(19, 7, mBlack))
      // Mejillas sonrojadas
      result.extras!.push(px(10, 8, 2, 1, '#FF8A8040'))
      result.extras!.push(px(20, 8, 2, 1, '#FF8A8040'))
      break

    case 'fierce':
      // Ojos intensos con ceño fruncido
      result.eyes.push(px(12, 6, 2, 2, mBlack))
      result.eyes.push(px(18, 6, 2, 2, mBlack))
      result.eyes.push(dot(12, 6, '#FFFFFF'))
      result.eyes.push(dot(18, 6, '#FFFFFF'))
      // Cejas fruncidas (plumas bajadas)
      result.extras!.push(px(11, 5, 3, 1, '#C62828'))
      result.extras!.push(px(18, 5, 3, 1, '#C62828'))
      break

    case 'wise':
      // Ojos entrecerrados, mirada conocedora
      result.eyes.push(px(12, 7, 2, 1, mBlack))  // Ojos más pequeños/cerrados
      result.eyes.push(px(18, 7, 2, 1, mBlack))
      result.eyes.push(dot(12, 7, '#FFFFFF'))
      result.eyes.push(dot(18, 7, '#FFFFFF'))
      // Párpados superiores
      result.extras!.push(px(12, 6, 2, 1, '#E53935'))
      result.extras!.push(px(18, 6, 2, 1, '#E53935'))
      break

    case 'mystic':
      // Ojos brillantes con aura
      result.eyes.push(px(12, 6, 2, 2, '#FFFFFF'))  // Ojos blancos brillantes
      result.eyes.push(px(18, 6, 2, 2, '#FFFFFF'))
      result.eyes.push(dot(12, 6, '#FFD700'))  // Pupila dorada
      result.eyes.push(dot(18, 6, '#FFD700'))
      // Aura alrededor de ojos
      result.extras!.push(dot(11, 5, '#FFD70040'))
      result.extras!.push(dot(14, 5, '#FFD70040'))
      result.extras!.push(dot(17, 5, '#FFD70040'))
      result.extras!.push(dot(20, 5, '#FFD70040'))
      break

    case 'serene':
    default:
      // Expresión normal - ojos redondos con brillo
      result.eyes.push(px(12, 6, 2, 2, mBlack))
      result.eyes.push(dot(12, 6, '#FFFFFF'))
      result.eyes.push(px(18, 6, 2, 2, mBlack))
      result.eyes.push(dot(18, 6, '#FFFFFF'))
      break
  }

  return result
}

// =============================================================================
// RENDER HEAD - LINEAGE SPECIFIC (CORRECTED REPRESENTATIONS)
// =============================================================================
// ALTUS = GUACAMAYO (loro colorido, no cóndor)
// UMBRA = JAGUAR (felino con rosetas, cráneo ancho, orejas pequeñas)
// IGNIS = DRAGÓN (reptil con cuernos y fuego)
// LOTUS = FLOR DE LOTO (espíritu floral)
// AMARU = WIRACOCHA (deidad andina con corona solar y lágrimas)
// =============================================================================

function renderHead(traits: ProTraits): Px[] {
  const skin = SKIN_PALETTES[traits.lineage][traits.skinTone]
  const palette = LINEAGE_PALETTES[traits.lineage]
  const eyes = EYE_PALETTES[traits.eyeColor]
  const pixels: Px[] = []

  const outline = '#1A1A1A'

  switch (traits.lineage) {
    case 'ALTUS':
      // ═══════════════════════════════════════════════════════════════════════
      // GUACAMAYO - DISEÑO REFINADO
      // Silueta clara de pájaro tropical con pico curvo distintivo
      // ═══════════════════════════════════════════════════════════════════════

      // Paleta vibrante
      const mRed = '#E53935'        // Rojo brillante
      const mRedDark = '#C62828'    // Rojo oscuro
      const mYellow = '#FFD600'     // Amarillo intenso
      const mBlue = '#1565C0'       // Azul profundo
      const mBlack = '#1A1A1A'      // Negro puro

      // ═══ 1. PLUMAS TRICOLOR (forma de cresta, no cuadradas) ═══
      // Plumas rojas izquierda - forma triangular
      pixels.push(px(7, 1, 4, 4, mRed))
      pixels.push(px(8, 0, 3, 1, mRed))
      pixels.push(dot(9, 0, '#FF6659'))              // Highlight

      // Plumas amarillas centro - más altas
      pixels.push(px(11, 0, 2, 5, mYellow))
      pixels.push(px(13, 0, 2, 4, mYellow))
      pixels.push(px(15, 0, 2, 5, mYellow))
      pixels.push(dot(13, 0, '#FFEE58'))             // Highlight

      // Plumas azules derecha - forma triangular
      pixels.push(px(17, 1, 4, 4, mBlue))
      pixels.push(px(18, 0, 3, 1, mBlue))
      pixels.push(dot(19, 0, '#42A5F5'))             // Highlight

      // ═══ 2. CABEZA ROJA REDONDEADA ═══
      pixels.push(px(9, 4, 14, 9, mRed))             // Cabeza principal
      pixels.push(px(10, 3, 12, 1, mRed))            // Curva superior
      // Sombra para volumen
      pixels.push(px(9, 10, 2, 2, mRedDark))
      pixels.push(px(21, 10, 2, 2, mRedDark))

      // ═══ 3. PARCHE BLANCO FACIAL ═══
      pixels.push(px(11, 5, 10, 5, '#FFFFFF'))       // Área blanca
      pixels.push(px(12, 6, 8, 3, '#F8F8F8'))        // Sombra suave

      // ═══ 4. PICO DE FRENTE (centrado y simétrico) ═══
      // Vista frontal - el pico apunta hacia abajo, centrado
      pixels.push(px(14, 9, 4, 2, mBlack))           // Base del pico (ancha)
      pixels.push(px(15, 11, 2, 2, mBlack))          // Medio (más angosto)
      pixels.push(px(15, 13, 2, 1, '#333333'))       // Punta
      // Highlight central para dar volumen
      pixels.push(dot(15, 9, '#4A4A4A'))
      pixels.push(dot(16, 9, '#4A4A4A'))

      // ═══ 5. OJOS EXPRESIVOS (usa sistema de expresiones) ═══
      const altusExpr = getAltusExpression(traits.expression, mBlack)
      pixels.push(...altusExpr.eyes)
      if (altusExpr.extras) pixels.push(...altusExpr.extras)
      break

    case 'UMBRA':
      // ═══════════════════════════════════════════════════════════════════════
      // JAGUAR - REDISEÑO V2
      // Basado en referencias: ojos almendra, nariz triangular, orejas V invertida
      // cara muy ancha y redondeada, manchas visibles en cara
      // ═══════════════════════════════════════════════════════════════════════

      // Paleta jaguar dorado
      const jGold = '#E6A830'         // Pelaje dorado principal
      const jLight = '#F4C560'        // Highlights
      const jDark = '#C4862A'         // Sombras
      const jBlack = '#1A1A1A'        // Negro (manchas, ojos)
      const jWhite = '#FFFEF0'        // Blanco (hocico, ojos)
      const jPink = '#E8A0A0'         // Rosa (nariz, orejas internas)

      // 1. OREJAS TRIANGULARES (V invertida) - pequeñas pero puntiagudas
      // Oreja izquierda - triángulo
      pixels.push(px(8, 2, 3, 3, jGold))
      pixels.push(dot(9, 2, jLight))                 // Punta
      pixels.push(dot(9, 3, jPink))                  // Interior rosa
      pixels.push(dot(8, 4, jDark))                  // Base sombra
      // Oreja derecha - triángulo
      pixels.push(px(21, 2, 3, 3, jGold))
      pixels.push(dot(22, 2, jLight))
      pixels.push(dot(22, 3, jPink))
      pixels.push(dot(23, 4, jDark))

      // 2. CABEZA ANCHA Y REDONDEADA (forma distintiva)
      pixels.push(px(7, 4, 18, 11, jGold))           // Cabeza principal
      pixels.push(px(6, 6, 2, 6, jGold))             // Mejilla izq extendida
      pixels.push(px(24, 6, 2, 6, jGold))            // Mejilla der extendida
      pixels.push(px(8, 5, 16, 1, jLight))           // Frente iluminada
      // Sombras laterales
      pixels.push(px(7, 8, 2, 4, jDark))
      pixels.push(px(23, 8, 2, 4, jDark))

      // 3. MANCHAS/PUNTOS EN LA CARA (característica distintiva)
      // Manchas en frente
      pixels.push(dot(10, 5, jBlack))
      pixels.push(dot(21, 5, jBlack))
      pixels.push(dot(14, 4, jBlack))
      pixels.push(dot(17, 4, jBlack))
      // Manchas en mejillas (más grandes, típicas del jaguar)
      pixels.push(px(7, 9, 2, 2, jBlack))
      pixels.push(px(23, 9, 2, 2, jBlack))
      // Manchas debajo de ojos
      pixels.push(dot(11, 9, jBlack))
      pixels.push(dot(20, 9, jBlack))

      // 4. NARIZ TRIANGULAR GRANDE + HOCICO (antes de expresión)
      // Hocico blanco/crema
      pixels.push(px(12, 8, 8, 6, jWhite))
      // Nariz triangular rosa/marrón
      pixels.push(px(14, 8, 4, 2, jPink))            // Nariz base
      pixels.push(px(15, 8, 2, 1, '#C07070'))        // Parte superior oscura
      // Línea de la nariz hacia boca
      pixels.push(dot(15, 10, jBlack))
      pixels.push(dot(16, 10, jBlack))

      // 5. EXPRESIÓN FACIAL (ojos + boca según expresión)
      const jaguarExpr = getJaguarExpression(traits.expression, jWhite, jBlack, jPink)
      pixels.push(...jaguarExpr.eyes)
      pixels.push(...jaguarExpr.mouth)
      if (jaguarExpr.extras) pixels.push(...jaguarExpr.extras)

      // 6. BIGOTES CORTOS
      pixels.push(px(8, 11, 3, 1, '#FFFFFF'))
      pixels.push(px(21, 11, 3, 1, '#FFFFFF'))
      break

    case 'IGNIS':
      // ═══════════════════════════════════════════════════════════════════════
      // DRAGÓN - Basado en referencias de Mega Voxels y pixel art clásico
      // Colores: Verde (cuerpo), Naranja (vientre), Cuernos prominentes
      // Ojos de fuego, escamas visibles, fuego de la boca/nariz
      // ═══════════════════════════════════════════════════════════════════════

      // Paleta dragón clásica (referencias de expertos)
      const dragonGreen = '#228B22'       // Verde bosque (cuerpo)
      const dragonLime = '#32CD32'         // Verde lima (highlights)
      const dragonDark = '#006400'         // Verde oscuro (sombras)
      const dragonOrange = '#FF8C00'       // Naranja (vientre/fuego)
      const dragonHorn = '#F5F5DC'         // Beige/hueso (cuernos)
      const dragonFire = '#FF4500'         // Rojo-naranja (fuego)

      // === CUERNOS PROMINENTES (silueta de dragón) ===
      // Cuerno izquierdo - curvo hacia atrás
      pixels.push(px(6, 0, 2, 5, dragonHorn))
      pixels.push(px(5, 1, 1, 3, '#DDD'))
      pixels.push(px(4, 2, 1, 2, '#CCC'))
      pixels.push(dot(6, 0, '#FFFFFF'))              // Punta brillante

      // Cuerno derecho
      pixels.push(px(24, 0, 2, 5, dragonHorn))
      pixels.push(px(26, 1, 1, 3, '#DDD'))
      pixels.push(px(27, 2, 1, 2, '#CCC'))
      pixels.push(dot(25, 0, '#FFFFFF'))

      // === CABEZA DE REPTIL VERDE ===
      pixels.push(px(8, 4, 16, 9, dragonGreen))
      pixels.push(px(9, 3, 14, 1, dragonGreen))
      // Volumen y forma
      pixels.push(px(9, 5, 5, 4, dragonLime))        // Highlight
      pixels.push(px(19, 7, 4, 4, dragonDark))       // Sombra

      // === ESCAMAS EN LA CRESTA (3 escamas en línea) ===
      pixels.push(px(13, 2, 2, 2, dragonOrange))     // Escama izq
      pixels.push(px(15, 1, 2, 2, dragonOrange))     // Escama centro (más alta)
      pixels.push(px(17, 2, 2, 2, dragonOrange))     // Escama der
      // Highlights en escamas
      pixels.push(dot(13, 2, '#FFD700'))
      pixels.push(dot(15, 1, '#FFD700'))
      pixels.push(dot(17, 2, '#FFD700'))

      // === HOCICO ALARGADO (forma de lagarto/cocodrilo) ===
      pixels.push(px(10, 10, 12, 3, dragonGreen))
      pixels.push(px(11, 13, 10, 2, dragonLime))     // Mandíbula inferior más clara
      // Fosas nasales con humo/fuego
      pixels.push(px(11, 10, 2, 1, '#1A1A1A'))       // Fosa izq
      pixels.push(px(19, 10, 2, 1, '#1A1A1A'))       // Fosa der
      // Humo saliendo de fosas
      pixels.push(dot(11, 9, '#808080'))
      pixels.push(dot(19, 9, '#808080'))
      pixels.push(dot(10, 8, '#A9A9A9'))
      pixels.push(dot(20, 8, '#A9A9A9'))

      // === DIENTES (fila de triángulos blancos) ===
      pixels.push(dot(12, 12, '#FFFFFF'))
      pixels.push(dot(14, 12, '#FFFFFF'))
      pixels.push(dot(16, 12, '#FFFFFF'))
      pixels.push(dot(18, 12, '#FFFFFF'))
      pixels.push(dot(20, 12, '#FFFFFF'))

      // === EXPRESIÓN FACIAL (ojos + fuego según expresión) ===
      const dragonExpr = getDragonExpression(traits.expression, dragonFire, dragonOrange)
      pixels.push(...dragonExpr.eyes)
      pixels.push(...dragonExpr.mouth)
      if (dragonExpr.extras) pixels.push(...dragonExpr.extras)

      // === MARCAS DE ESCAMAS EN MEJILLAS ===
      pixels.push(dot(9, 8, dragonDark))
      pixels.push(dot(9, 10, dragonDark))
      pixels.push(dot(22, 8, dragonDark))
      pixels.push(dot(22, 10, dragonDark))
      break

    case 'LOTUS':
      // ═══════════════════════════════════════════════════════════════════════
      // FLOR DE LOTO - Espíritu floral con pétalos y centro dorado
      // (Sin cambios mayores, estaba bien)
      // ═══════════════════════════════════════════════════════════════════════

      // === PÉTALOS GRANDES RODEANDO ===
      // Pétalo superior
      pixels.push(px(11, 0, 10, 5, palette.primary))
      pixels.push(px(12, 0, 8, 3, palette.detail))
      pixels.push(px(14, 0, 4, 1, '#FFFFFF'))

      // Pétalos laterales superiores
      pixels.push(px(5, 2, 5, 6, palette.primary))
      pixels.push(px(6, 3, 3, 4, palette.detail))
      pixels.push(px(22, 2, 5, 6, palette.primary))
      pixels.push(px(23, 3, 3, 4, palette.detail))

      // Pétalos laterales medios
      pixels.push(px(2, 6, 4, 7, palette.accent))
      pixels.push(px(26, 6, 4, 7, palette.accent))

      // Pétalos inferiores
      pixels.push(px(4, 12, 4, 5, palette.primary))
      pixels.push(px(24, 12, 4, 5, palette.primary))

      // === CENTRO DORADO (con cara) ===
      pixels.push(px(9, 5, 14, 10, skin.base))
      pixels.push(px(10, 4, 12, 1, palette.secondary))
      pixels.push(px(12, 3, 8, 1, '#FFD700'))
      pixels.push(px(14, 2, 4, 1, '#FFEB3B'))

      // Estambres dorados
      pixels.push(dot(10, 3, '#FFF59D'))
      pixels.push(dot(13, 2, '#FFF59D'))
      pixels.push(dot(18, 2, '#FFF59D'))
      pixels.push(dot(21, 3, '#FFF59D'))

      // === EXPRESIÓN FACIAL (usa sistema de expresiones) ===
      const lotusExpr = getLotusExpression(traits.expression, skin, eyes)
      pixels.push(...lotusExpr.eyes)
      pixels.push(...lotusExpr.mouth)
      if (lotusExpr.extras) pixels.push(...lotusExpr.extras)
      break

    case 'AMARU':
      // ═══════════════════════════════════════════════════════════════════════
      // WIRACOCHA - El Dios Creador Andino (Gateway of the Sun, Tiwanaku)
      // Basado en iconografía histórica:
      // - Corona con RAYOS DEL SOL emanando
      // - LÁGRIMAS cayendo (simbolizan la lluvia)
      // - BARBA (símbolo de divinidad/agua)
      // - THUNDERBOLTS/CETROS en ambas manos
      // Fuente: World History Encyclopedia, Getty CONA
      // ═══════════════════════════════════════════════════════════════════════

      // Paleta sagrada de Wiracocha
      const sunGold = '#FFD700'           // Oro solar
      const sunBright = '#FFF59D'         // Amarillo brillante
      const sunDeep = '#FF8F00'           // Naranja profundo
      const tearBlue = '#1E90FF'          // Azul de lluvia
      const tearLight = '#87CEEB'         // Azul cielo
      const beardSilver = '#C0C0C0'       // Plata de barba
      const staffBrown = '#8B4513'        // Madera de cetro

      // === CORONA DE RAYOS DEL SOL (símbolo principal) ===
      // Rayos emanando en todas direcciones (como en Gateway of the Sun)
      // Rayo central (más alto)
      pixels.push(px(15, 0, 2, 4, sunGold))
      pixels.push(dot(15, 0, '#FFFFFF'))
      pixels.push(dot(16, 0, '#FFFFFF'))

      // Rayos laterales internos
      pixels.push(px(12, 1, 2, 3, sunDeep))
      pixels.push(px(18, 1, 2, 3, sunDeep))
      pixels.push(dot(12, 1, sunBright))
      pixels.push(dot(19, 1, sunBright))

      // Rayos laterales externos
      pixels.push(px(9, 2, 2, 2, sunGold))
      pixels.push(px(21, 2, 2, 2, sunGold))

      // Rayos extremos
      pixels.push(px(6, 3, 2, 2, sunDeep))
      pixels.push(px(24, 3, 2, 2, sunDeep))
      pixels.push(dot(6, 3, sunBright))
      pixels.push(dot(25, 3, sunBright))

      // Banda de la corona
      pixels.push(px(8, 4, 16, 2, sunGold))
      pixels.push(px(9, 5, 14, 1, sunDeep))          // Sombra bajo corona

      // === ROSTRO DEL DIOS CREADOR ===
      pixels.push(px(9, 6, 14, 8, skin.base))
      pixels.push(px(10, 5, 12, 1, skin.base))
      // Volumen facial
      pixels.push(px(10, 7, 4, 3, skin.highlight))
      pixels.push(px(19, 8, 3, 3, skin.shadow))

      // === EXPRESIÓN FACIAL (ojos + lágrimas según expresión) ===
      const amaruExpr = getAmaruExpression(traits.expression, skin, eyes, sunBright, tearBlue, tearLight)
      pixels.push(...amaruExpr.eyes)
      if (amaruExpr.extras) pixels.push(...amaruExpr.extras)

      // Nariz prominente
      pixels.push(px(15, 10, 2, 3, skin.shadow))
      pixels.push(dot(15, 10, skin.highlight))

      // === BARBA LARGA Y ONDULADA (símbolo de dios del agua/sabio) ===
      // Barba blanca/plateada característica
      pixels.push(px(12, 13, 8, 2, '#F5F5F5'))       // Inicio barba (blanco)
      pixels.push(px(11, 15, 10, 2, beardSilver))    // Cuerpo barba
      pixels.push(px(12, 17, 8, 2, '#A9A9A9'))       // Más oscuro abajo
      pixels.push(px(13, 19, 6, 2, '#808080'))       // Punta
      pixels.push(px(14, 21, 4, 1, '#696969'))       // Final

      // Ondas en la barba (textura)
      pixels.push(dot(12, 14, '#FFFFFF'))
      pixels.push(dot(15, 16, '#FFFFFF'))
      pixels.push(dot(18, 15, '#FFFFFF'))
      pixels.push(dot(14, 18, '#D3D3D3'))
      pixels.push(dot(17, 19, '#D3D3D3'))

      // === THUNDERBOLTS/CETROS (símbolo de poder) ===
      // Cetro izquierdo - vara con rayo dorado
      pixels.push(px(3, 7, 2, 12, staffBrown))       // Vara de madera
      pixels.push(px(2, 6, 4, 2, sunGold))           // Cabeza dorada (thunderbolt)
      pixels.push(dot(3, 5, sunBright))              // Punta brillante
      pixels.push(dot(2, 7, sunDeep))                // Rayo emanando
      pixels.push(dot(5, 6, sunDeep))

      // Cetro derecho
      pixels.push(px(27, 7, 2, 12, staffBrown))
      pixels.push(px(26, 6, 4, 2, sunGold))
      pixels.push(dot(28, 5, sunBright))
      pixels.push(dot(29, 7, sunDeep))
      pixels.push(dot(26, 6, sunDeep))
      break
  }

  return pixels
}

// =============================================================================
// RENDER AURA
// =============================================================================

function renderAura(traits: ProTraits): Px[] {
  const evo = EVOLUTION_STYLES[traits.evolutionLevel]
  if (!evo.hasAura || traits.aura === 'none') return []

  const palette = LINEAGE_PALETTES[traits.lineage]
  const pixels: Px[] = []

  const opacities: Record<Aura, string> = {
    none: '00', subtle: '15', radiant: '25', blazing: '40', divine: '60'
  }
  const opacity = opacities[traits.aura]

  // Inner aura
  pixels.push(px(8, 10, 16, 16, palette.glow + opacity))

  // Outer aura for stronger levels
  if (traits.aura === 'blazing' || traits.aura === 'divine') {
    pixels.push(px(5, 7, 22, 22, palette.primary + '15'))
  }

  // Divine particles
  if (traits.aura === 'divine') {
    pixels.push(dot(6, 8, '#FFD700'))
    pixels.push(dot(25, 10, '#FFD700'))
    pixels.push(dot(8, 24, '#FFD700'))
    pixels.push(dot(23, 22, '#FFD700'))
    pixels.push(dot(4, 16, '#FFFFFF'))
    pixels.push(dot(27, 14, '#FFFFFF'))
  }

  return pixels
}

// =============================================================================
// RENDER BODY MARKINGS
// =============================================================================

function renderBodyMarkings(traits: ProTraits): Px[] {
  const evo = EVOLUTION_STYLES[traits.evolutionLevel]
  if (!evo.hasMarking || traits.bodyMarking === 'none') return []

  const palette = LINEAGE_PALETTES[traits.lineage]
  const pixels: Px[] = []

  switch (traits.bodyMarking) {
    case 'tribal':
      pixels.push(px(12, 17, 1, 3, palette.accent))
      pixels.push(px(19, 17, 1, 3, palette.accent))
      pixels.push(px(13, 19, 2, 1, palette.accent))
      pixels.push(px(17, 19, 2, 1, palette.accent))
      break

    case 'sacred_dots':
      pixels.push(dot(13, 18, palette.secondary))
      pixels.push(dot(15, 17, palette.secondary))
      pixels.push(dot(17, 18, palette.secondary))
      pixels.push(dot(14, 20, palette.secondary))
      pixels.push(dot(16, 20, palette.secondary))
      break

    case 'war_paint':
      pixels.push(px(11, 17, 2, 4, palette.accent))
      pixels.push(px(19, 17, 2, 4, palette.accent))
      break

    case 'celestial':
      // Star pattern
      pixels.push(dot(15, 17, '#FFD700'))
      pixels.push(dot(16, 17, '#FFD700'))
      pixels.push(dot(14, 18, '#FFD700'))
      pixels.push(dot(17, 18, '#FFD700'))
      pixels.push(dot(15, 19, '#FFD700'))
      pixels.push(dot(16, 19, '#FFD700'))
      break

    case 'serpent':
      // Wave pattern
      pixels.push(px(12, 18, 2, 1, palette.primary))
      pixels.push(px(14, 17, 2, 1, palette.primary))
      pixels.push(px(16, 18, 2, 1, palette.primary))
      pixels.push(px(18, 17, 2, 1, palette.primary))
      break

    case 'chakana':
      // Andean cross
      pixels.push(px(15, 17, 2, 2, '#FFD700'))
      pixels.push(dot(14, 16, '#FFD700'))
      pixels.push(dot(17, 16, '#FFD700'))
      pixels.push(dot(14, 19, '#FFD700'))
      pixels.push(dot(17, 19, '#FFD700'))
      break
  }

  return pixels
}

// =============================================================================
// RENDER ACCESSORY
// =============================================================================

function renderAccessory(traits: ProTraits): Px[] {
  const evo = EVOLUTION_STYLES[traits.evolutionLevel]
  if (!evo.hasAccessory || traits.accessory === 'none') return []

  const palette = LINEAGE_PALETTES[traits.lineage]
  const pixels: Px[] = []

  switch (traits.accessory) {
    case 'earring_gold':
      pixels.push(dot(9, 9, '#FFD700'))
      pixels.push(dot(9, 10, '#FFD700'))
      break

    case 'earring_gem':
      pixels.push(dot(9, 9, '#FFD700'))
      pixels.push(px(9, 10, 1, 2, palette.accent))
      pixels.push(dot(22, 9, '#FFD700'))
      pixels.push(px(22, 10, 1, 2, palette.accent))
      break

    case 'necklace':
      pixels.push(px(13, 14, 6, 1, '#FFD700'))
      pixels.push(px(15, 15, 2, 1, palette.accent))
      break

    case 'headband':
      pixels.push(px(10, 5, 12, 1, palette.secondary))
      pixels.push(px(15, 5, 2, 1, '#FFFFFF'))
      break

    case 'crown':
      pixels.push(px(12, 2, 8, 2, '#FFD700'))
      pixels.push(px(13, 0, 2, 2, '#FFD700'))
      pixels.push(px(17, 0, 2, 2, '#FFD700'))
      pixels.push(dot(14, 1, '#FF0000'))
      pixels.push(dot(18, 1, '#0000FF'))
      break

    case 'feathers':
      pixels.push(px(8, 2, 2, 5, palette.primary))
      pixels.push(px(22, 2, 2, 5, palette.primary))
      pixels.push(dot(8, 2, '#FFFFFF'))
      pixels.push(dot(23, 2, '#FFFFFF'))
      break

    case 'mask':
      pixels.push(px(11, 6, 10, 4, palette.secondary + 'C0'))
      pixels.push(px(13, 7, 2, 2, '#000000'))
      pixels.push(px(17, 7, 2, 2, '#000000'))
      break

    case 'third_eye':
      pixels.push(px(15, 4, 2, 2, '#9C27B0'))
      pixels.push(dot(15, 4, '#E1BEE7'))
      pixels.push(dot(16, 5, '#4A148C'))
      break
  }

  return pixels
}

// =============================================================================
// RENDER HALO (for mythic)
// =============================================================================

function renderHalo(traits: ProTraits): Px[] {
  if (!traits.hasHalo) return []

  const pixels: Px[] = []

  // Golden halo above head
  pixels.push(px(11, 0, 10, 1, '#FFD70080'))
  pixels.push(px(10, 1, 12, 1, '#FFD70060'))
  pixels.push(px(9, 2, 2, 1, '#FFD70040'))
  pixels.push(px(21, 2, 2, 1, '#FFD70040'))

  return pixels
}

// =============================================================================
// RENDER RARITY EFFECTS - Efectos visuales distintivos por rareza
// =============================================================================

// =============================================================================
// RENDER EYE GLOW - Ojos brillantes para rarezas altas
// =============================================================================

function renderEyeGlow(traits: ProTraits): Px[] {
  if (traits.rarity === 'comun' || traits.rarity === 'raro') return []

  const pixels: Px[] = []
  const palette = LINEAGE_PALETTES[traits.lineage]

  // Posiciones aproximadas de ojos (depende del linaje)
  const eyePositions = {
    ALTUS: [{ x: 12, y: 6 }, { x: 18, y: 6 }],
    UMBRA: [{ x: 12, y: 6 }, { x: 18, y: 6 }],
    IGNIS: [{ x: 11, y: 6 }, { x: 19, y: 6 }],
    LOTUS: [{ x: 12, y: 8 }, { x: 18, y: 8 }],
    AMARU: [{ x: 12, y: 9 }, { x: 19, y: 9 }],
  }

  const eyes = eyePositions[traits.lineage]
  const glowColor = traits.rarity === 'mitico' ? '#FF1744'
    : traits.rarity === 'legendario' ? '#FF6D00'
    : palette.glow

  // Glow sutil alrededor de los ojos
  for (const eye of eyes) {
    // Glow exterior
    if (traits.rarity === 'legendario' || traits.rarity === 'mitico') {
      pixels.push(dot(eye.x - 1, eye.y, glowColor + '40'))
      pixels.push(dot(eye.x + 2, eye.y, glowColor + '40'))
      pixels.push(dot(eye.x, eye.y - 1, glowColor + '40'))
      pixels.push(dot(eye.x, eye.y + 2, glowColor + '40'))
    }
  }

  return pixels
}

// =============================================================================
// RENDER EVOLUTION INDICATOR
// =============================================================================

function renderEvolutionIndicator(traits: ProTraits): Px[] {
  const pixels: Px[] = []

  // Small dots at bottom showing evolution level
  for (let i = 1; i <= 6; i++) {
    const x = 10 + (i - 1) * 2
    const filled = i <= traits.evolutionLevel
    pixels.push(dot(x, 30, filled ? '#FFD700' : '#333333'))
  }

  return pixels
}

// =============================================================================
// CHARACTER ANIMATIONS - Animaciones del personaje (blink, breathe, glow)
// =============================================================================

function renderCharacterAnimations(traits: ProTraits): string {
  const config = CHARACTER_ANIMATIONS[traits.lineage]
  const unlocks = EVOLUTION_ANIMATION_UNLOCKS[traits.evolutionLevel]
  const eyes = EYE_POSITIONS[traits.lineage]
  const skin = SKIN_PALETTES[traits.lineage][traits.skinTone]
  const uid = `g${traits.id}`

  let svg = ''

  // ─────────────────────────────────────────────────────────────────────────
  // BLINK ANIMATION - Párpados que cubren los ojos
  // ─────────────────────────────────────────────────────────────────────────
  if (unlocks.blink && config.blink.enabled) {
    const { interval, style } = config.blink

    // Keyframes según estilo
    let values: string
    let keyTimes: string

    if (style === 'quick') {
      values = `0;${eyes.height};0`
      keyTimes = '0;0.03;0.06'
    } else if (style === 'slow') {
      values = `0;${eyes.height};${eyes.height};0`
      keyTimes = '0;0.04;0.08;0.12'
    } else { // double
      values = `0;${eyes.height};0;${eyes.height};0`
      keyTimes = '0;0.03;0.06;0.09;0.12'
    }

    svg += `
    <rect x="${eyes.left.x}" y="${eyes.left.y}" width="${eyes.width}" height="0" fill="${skin.base}">
      <animate attributeName="height" values="${values}" keyTimes="${keyTimes}" dur="${interval}s" repeatCount="indefinite"/>
    </rect>
    <rect x="${eyes.right.x}" y="${eyes.right.y}" width="${eyes.width}" height="0" fill="${skin.base}">
      <animate attributeName="height" values="${values}" keyTimes="${keyTimes}" dur="${interval}s" repeatCount="indefinite"/>
    </rect>`
  }

  // ─────────────────────────────────────────────────────────────────────────
  // EYE GLOW ANIMATION - Brillo pulsante en los ojos
  // ─────────────────────────────────────────────────────────────────────────
  if (unlocks.eyeGlow && config.eyeGlow.enabled && (traits.rarity !== 'comun')) {
    const { intensity, pulseSpeed, color } = config.eyeGlow
    const minOpacity = intensity * 0.3
    const maxOpacity = intensity

    svg += `
    <rect x="${eyes.left.x - 1}" y="${eyes.left.y - 1}" width="${eyes.width + 2}" height="${eyes.height + 2}" fill="${color}" opacity="${minOpacity}">
      <animate attributeName="opacity" values="${minOpacity};${maxOpacity};${minOpacity}" dur="${pulseSpeed}s" repeatCount="indefinite"/>
    </rect>
    <rect x="${eyes.right.x - 1}" y="${eyes.right.y - 1}" width="${eyes.width + 2}" height="${eyes.height + 2}" fill="${color}" opacity="${minOpacity}">
      <animate attributeName="opacity" values="${minOpacity};${maxOpacity};${minOpacity}" dur="${pulseSpeed}s" repeatCount="indefinite"/>
    </rect>`
  }

  // ─────────────────────────────────────────────────────────────────────────
  // AURA PULSE ANIMATION - Aura personal pulsante
  // ─────────────────────────────────────────────────────────────────────────
  if (unlocks.auraPulse && config.auraPulse.enabled && traits.aura !== 'none') {
    const { intensity, speed } = config.auraPulse
    const palette = LINEAGE_PALETTES[traits.lineage]
    const minOpacity = intensity * 0.2
    const maxOpacity = intensity * 0.6

    // Aura alrededor del cuerpo (rectángulo grande con pulse)
    svg += `
    <rect x="10" y="14" width="12" height="14" fill="${palette.glow}" opacity="${minOpacity}">
      <animate attributeName="opacity" values="${minOpacity};${maxOpacity};${minOpacity}" dur="${speed}s" repeatCount="indefinite"/>
    </rect>`
  }

  return svg
}

// =============================================================================
// RENDER CHARACTER WITH BREATHING - Envuelve el personaje con animación
// =============================================================================

function wrapWithBreathing(traits: ProTraits, content: string): string {
  const config = CHARACTER_ANIMATIONS[traits.lineage]
  const unlocks = EVOLUTION_ANIMATION_UNLOCKS[traits.evolutionLevel]

  if (!unlocks.breathe || !config.breathe.enabled) {
    return content
  }

  const { amplitude, duration } = config.breathe

  // Envolver contenido con transform animado de respiración
  return `<g>
    <animateTransform attributeName="transform" type="translate" values="0,0;0,${-amplitude};0,0" dur="${duration}s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
    ${content}
  </g>`
}

// =============================================================================
// SVG OPTIMIZATION - Post-proceso para reducir tamaño manteniendo animaciones
// =============================================================================

function optimizeSVG(svg: string): string {
  let out = svg

  // 1. Remove XML comments
  out = out.replace(/<!--[\s\S]*?-->/g, '')

  // 2. Remove excessive whitespace
  out = out.replace(/\s+/g, ' ')
  out = out.replace(/> </g, '><')
  out = out.replace(/ >/g, '>')
  out = out.replace(/< /g, '<')

  // 3. Shorten hex colors (#FFFFFF → #FFF)
  out = out.replace(/#([0-9A-Fa-f])\1([0-9A-Fa-f])\2([0-9A-Fa-f])\3/gi, '#$1$2$3')

  // 4. Remove redundant default values
  out = out.replace(/ opacity="1"/g, '')
  out = out.replace(/ fill-opacity="1"/g, '')
  out = out.replace(/ stroke-opacity="1"/g, '')

  // 5. Shorten gradient IDs (biggest savings!)
  // g123_nebula1 → a, g123_nebula2 → b, etc.
  const idMap = new Map<string, string>()
  let idCounter = 0
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'

  // Find all IDs and create short mappings
  const idMatches = out.matchAll(/id="([^"]+)"/g)
  for (const match of idMatches) {
    const fullId = match[1]
    if (!idMap.has(fullId)) {
      // Generate short ID: a, b, ..., z, A, B, ..., Z, aa, ab, ...
      let shortId = ''
      let n = idCounter
      do {
        shortId = chars[n % chars.length] + shortId
        n = Math.floor(n / chars.length) - 1
      } while (n >= 0)
      idMap.set(fullId, shortId)
      idCounter++
    }
  }

  // Replace all ID references
  for (const [fullId, shortId] of idMap) {
    out = out.replace(new RegExp(`id="${fullId}"`, 'g'), `id="${shortId}"`)
    out = out.replace(new RegExp(`url\\(#${fullId}\\)`, 'g'), `url(#${shortId})`)
    out = out.replace(new RegExp(`href="#${fullId}"`, 'g'), `href="#${shortId}"`)
  }

  // 6. Shorten common attribute patterns
  out = out.replace(/repeatCount="indefinite"/g, 'repeatCount="indefinite"')

  // 7. Remove trailing zeros (0.50 → 0.5)
  out = out.replace(/(\d+)\.(\d*?)0+"/g, '$1.$2"')
  out = out.replace(/\.0+"/g, '"')

  // 8. Compact transform attributes
  out = out.replace(/translate\(0, ?0\)/g, 'translate(0,0)')

  // 9. Remove empty groups
  out = out.replace(/<g><\/g>/g, '')

  // 10. Shorten common attribute patterns
  out = out.replace(/stop-color="transparent"/g, 'stop-color="#0000"')
  out = out.replace(/fill="transparent"/g, 'fill="none"')

  // 11. Shorten percentage values
  out = out.replace(/(\d+)\.0+%/g, '$1%')
  out = out.replace(/"0%"/g, '"0"')
  out = out.replace(/"100%"/g, '"100%"')

  // 12. Shorten common animation values
  out = out.replace(/calcMode="spline"/g, 'calcMode="spline"')

  // 13. Remove units where unnecessary (px is default)
  out = out.replace(/ width="(\d+)px"/g, ' width="$1"')
  out = out.replace(/ height="(\d+)px"/g, ' height="$1"')

  // 14. Shorten very common patterns
  out = out.replace(/width="32" height="32"/g, 'width="32" height="32"')

  // 15. Combine consecutive spaces
  out = out.replace(/  +/g, ' ')

  return out.trim()
}

// =============================================================================
// MAIN RENDER FUNCTION
// =============================================================================

export function renderSVG(traits: ProTraits): string {
  const rng = new SeededRandom(traits.id)

  // ═══════════════════════════════════════════════════════════════════════════
  // HYBRID RENDERING: Animated SVG backgrounds + pixel art elements
  // ═══════════════════════════════════════════════════════════════════════════

  // ESTANDARIZADO: Todos los NFT son 36x36 para consistencia
  // El arte de 32x32 siempre está centrado con 2px de padding/borde
  const CANVAS_SIZE = 36
  const CONTENT_OFFSET = 2  // Siempre 2px de offset para centrar el arte de 32x32

  // Border width varía por rareza, pero el canvas siempre es 36x36
  const borderWidth = (traits.rarity === 'legendario' || traits.rarity === 'mitico') ? 2 :
                      (traits.rarity === 'raro' || traits.rarity === 'epico') ? 1 : 0

  // 1. Background with animated effects (returns SVG string with defs, gradients, animations)
  const backgroundSVG = renderBackgroundSVG(traits, rng)

  // 2. Pixel-based elements (body, head, accessories) as Px[] arrays
  const pixelElements: Px[] = [
    ...renderAura(traits),                  // Aura del linaje
    ...renderBody(traits),                  // Cuerpo
    ...renderHead(traits),                  // Cabeza del linaje
    ...renderBodyMarkings(traits),          // Marcas tribales
    ...renderAccessory(traits),             // Accesorios
    ...renderEyeGlow(traits),               // Brillo de ojos (épico+)
    ...renderHalo(traits),                  // Halo (mítico)
    ...renderEvolutionIndicator(traits),    // Indicador de evolución
  ]

  // 3. Outer border (rendered first as background frame)
  const outerBorderSVG = renderOuterBorderSVG(traits, CANVAS_SIZE, borderWidth)

  // 4. Character animations (blink, eye glow pulse, aura pulse)
  const characterAnimationsSVG = renderCharacterAnimations(traits)

  // 5. Pixel content with breathing animation wrapper
  const pixelContent = toSVGRects(pixelElements)
  const animatedPixelContent = wrapWithBreathing(traits, pixelContent)

  // 6. Content siempre offset por 2px para centrar en el canvas de 36x36
  const innerContentSVG = `<g transform="translate(${CONTENT_OFFSET}, ${CONTENT_OFFSET})">${backgroundSVG}${characterAnimationsSVG}${animatedPixelContent}</g>`

  const rawSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}" shape-rendering="crispEdges">${outerBorderSVG}${innerContentSVG}</svg>`

  // 7. Optimize SVG to reduce size while preserving all animations
  return optimizeSVG(rawSVG)
}

export async function renderPNG(
  traits: ProTraits,
  outputPath: string,
  scale: number = 16
): Promise<void> {
  const svg = renderSVG(traits)

  // ESTANDARIZADO: Todos los NFT son 36x36
  const CANVAS_SIZE = 36

  await sharp(Buffer.from(svg))
    .resize(CANVAS_SIZE * scale, CANVAS_SIZE * scale, { kernel: 'nearest' })
    .png()
    .toFile(outputPath)
}

// =============================================================================
// CONVENIENCE FUNCTIONS
// =============================================================================

export async function generateGuardian(id: number, outputPath: string, scale: number = 16): Promise<ProTraits> {
  const traits = parseIdToTraits(id)
  await renderPNG(traits, outputPath, scale)
  return traits
}

export function getTraitNames(traits: ProTraits): Record<string, string> {
  const lineage = LINEAGES[traits.lineage]
  return {
    id: String(traits.id),
    lineage: traits.lineage,
    lineageName: lineage.name,
    creature: lineage.headType,
    element: lineage.element,
    generation: traits.generation === 0 ? 'Genesis' : `Gen-${traits.generation}`,
    evolution: EVOLUTION_NAMES[traits.evolutionLevel],
    skin: traits.skinTone,
    eyes: traits.eyeColor,
    expression: traits.expression,
    accessory: traits.accessory,
    marking: traits.bodyMarking,
    aura: traits.aura,
    rarity: traits.rarity,
    isHybrid: traits.secondaryLineage ? `${traits.lineage}/${traits.secondaryLineage}` : 'Pure',
    isMutant: traits.isMutant ? 'Yes' : 'No',
    isAncient: traits.isAncient ? 'Yes' : 'No',
  }
}

// =============================================================================
// DATA URI FOR ON-CHAIN STORAGE
// =============================================================================

/**
 * Generate a Base64 Data URI optimized for SUI on-chain storage
 * Uses Base64 encoding which has 1.34x expansion (vs 1.7x for URL encoding)
 * All SVGs fit within SUI's 16KB pure argument limit
 */
export function renderDataURI(traits: ProTraits): string {
  const svg = renderSVG(traits)
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

/**
 * Get the size of the Data URI for verification
 */
export function getDataURISize(traits: ProTraits): { svg: number; dataUri: number; fits: boolean } {
  const svg = renderSVG(traits)
  const dataUri = renderDataURI(traits)
  const svgSize = Buffer.byteLength(svg, 'utf8')
  const dataUriSize = Buffer.byteLength(dataUri, 'utf8')
  return { svg: svgSize, dataUri: dataUriSize, fits: dataUriSize <= 16384 }
}
