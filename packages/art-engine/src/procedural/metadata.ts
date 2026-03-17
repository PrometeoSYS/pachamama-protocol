// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║                    METADATA GENERATOR                                      ║
// ║                                                                            ║
// ║  Genera metadata JSON compatible con:                                      ║
// ║  • OpenSea / Magic Eden / BlueMove                                        ║
// ║  • SUI Network Display Standard                                           ║
// ║  • Dual format: GIF (thumbnail) + SVG (animation_url)                     ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

import {
  ProTraits,
  parseIdToTraits,
  getTraitNames,
  LINEAGES,
  EVOLUTION_NAMES,
  LineageId,
  Rarity,
} from './guardian-renderer'

// =============================================================================
// TYPES
// =============================================================================

export interface NFTAttribute {
  trait_type: string
  value: string | number
  display_type?: 'number' | 'boost_number' | 'boost_percentage' | 'date'
}

export interface NFTMetadata {
  name: string
  description: string
  image: string // GIF for auto-play in thumbnails
  animation_url: string // SVG for full quality on click
  external_url?: string
  attributes: NFTAttribute[]
  properties?: {
    files?: Array<{ uri: string; type: string }>
    category?: string
    creators?: Array<{ address: string; share: number }>
    dna?: string
  }
}

// =============================================================================
// DESCRIPTIONS
// =============================================================================

const LINEAGE_DESCRIPTIONS: Record<LineageId, string> = {
  ALTUS:
    'ALTUS, el Linaje del Cielo, representa el ave cósmica que conecta el mundo terrenal con el celestial. Sus guardianes portan la sabiduría del viento y la libertad del vuelo.',
  UMBRA:
    'UMBRA, el Linaje de la Tierra, encarna al felino nocturno que guarda los secretos de la oscuridad. Sus guardianes dominan las sombras y la intuición primordial.',
  IGNIS:
    'IGNIS, el Linaje del Fuego, manifiesta la serpiente emplumada que une el fuego y el agua. Sus guardianes transforman la energía y renacen de las cenizas.',
  LOTUS:
    'LOTUS, el Linaje del Éter, florece como la flor del despertar que trasciende lo material. Sus guardianes canalizan la energía espiritual pura.',
  AMARU:
    'AMARU, el Linaje del Agua, serpentea como la serpiente cósmica que conecta los mundos. Sus guardianes fluyen con la sabiduría ancestral de las aguas.',
}

const RARITY_DESCRIPTIONS: Record<Rarity, string> = {
  comun: 'Un guardián que camina el sendero del aprendizaje.',
  raro: 'Un guardián que ha despertado poderes únicos.',
  epico: 'Un guardián cuya energía resuena con los antiguos.',
  legendario: 'Un guardián que ha alcanzado la iluminación parcial.',
  mitico: 'Un guardián transcendido, canal directo de la Pachamama.',
}

const RARITY_SCORES: Record<Rarity, number> = {
  comun: 1,
  raro: 2,
  epico: 3,
  legendario: 4,
  mitico: 5,
}

const KAWSAY_GENERATION: Record<LineageId, number> = {
  ALTUS: 30,
  UMBRA: 35,
  IGNIS: 40,
  LOTUS: 50,
  AMARU: 62,
}

// =============================================================================
// GENERATOR (from ID)
// =============================================================================

export function generateMetadataFromId(
  id: number,
  baseUrl: string,
  externalUrl?: string
): NFTMetadata {
  const traits = parseIdToTraits(id)
  return generateMetadataFromTraits(id, traits, baseUrl, externalUrl)
}

// =============================================================================
// GENERATOR (from Traits)
// =============================================================================

export function generateMetadataFromTraits(
  id: number,
  traits: ProTraits,
  baseUrl: string,
  externalUrl?: string
): NFTMetadata {
  const names = getTraitNames(traits)
  const lineageInfo = LINEAGES[traits.lineage]

  // Construir descripción
  const lineageDesc = LINEAGE_DESCRIPTIONS[traits.lineage]
  const rarityDesc = RARITY_DESCRIPTIONS[traits.rarity]
  const evolutionName = EVOLUTION_NAMES[traits.evolutionLevel]

  const description = `Pachamama Guardian #${id}

${lineageDesc}

${rarityDesc}

Elemento: ${lineageInfo.element}
Generación: ${traits.generation === 0 ? 'Genesis (Gen-0)' : `Gen-${traits.generation}`}
Evolución: ${evolutionName} (Nivel ${traits.evolutionLevel})
$KAWSAY base: ${KAWSAY_GENERATION[traits.lineage]}/día`

  // Construir atributos
  const attributes: NFTAttribute[] = [
    { trait_type: 'Linaje', value: traits.lineage },
    { trait_type: 'Nombre del Linaje', value: lineageInfo.name },
    { trait_type: 'Símbolo', value: lineageInfo.symbol },
    { trait_type: 'Elemento', value: lineageInfo.element },
    { trait_type: 'Rareza', value: names.rarity },
    {
      trait_type: 'Nivel de Poder',
      value: RARITY_SCORES[traits.rarity],
      display_type: 'number',
    },
    { trait_type: 'Tono de Piel', value: names.skin },
    { trait_type: 'Color de Ojos', value: names.eyes },
    { trait_type: 'Expresión', value: names.expression },
    { trait_type: 'Accesorio', value: names.accessory },
    { trait_type: 'Marcas Corporales', value: names.marking },
    { trait_type: 'Aura', value: names.aura },
    {
      trait_type: 'Nivel de Evolución',
      value: traits.evolutionLevel,
      display_type: 'number',
    },
    { trait_type: 'Estado de Evolución', value: evolutionName },
    {
      trait_type: 'Generación',
      value: traits.generation,
      display_type: 'number',
    },
    {
      trait_type: '$KAWSAY/día',
      value: KAWSAY_GENERATION[traits.lineage],
      display_type: 'number',
    },
  ]

  // Agregar atributos especiales
  if (traits.isMutant) {
    attributes.push({ trait_type: 'Especial', value: 'Mutante' })
  }
  if (traits.isAncient) {
    attributes.push({ trait_type: 'Especial', value: 'Ancestral' })
  }
  if (traits.hasHalo) {
    attributes.push({ trait_type: 'Especial', value: 'Aureola Divina' })
  }
  if (traits.secondaryLineage) {
    attributes.push({ trait_type: 'Linaje Secundario', value: traits.secondaryLineage })
  }

  return {
    name: `Pachamama Guardian #${id}`,
    description,
    // GIF for auto-play thumbnails in marketplaces
    image: `${baseUrl}/gif/guardian_${id}.gif`,
    // SVG for full quality animation on click
    animation_url: `${baseUrl}/svg/guardian_${id}.svg`,
    external_url: externalUrl ? `${externalUrl}/guardian/${id}` : undefined,
    attributes,
    properties: {
      files: [
        { uri: `${baseUrl}/gif/guardian_${id}.gif`, type: 'image/gif' },
        { uri: `${baseUrl}/svg/guardian_${id}.svg`, type: 'image/svg+xml' },
        { uri: `${baseUrl}/png/guardian_${id}_512.png`, type: 'image/png' },
      ],
      category: 'image',
    },
  }
}

// =============================================================================
// BATCH GENERATOR
// =============================================================================

export function generateCollectionMetadata(
  startId: number,
  endId: number,
  baseUrl: string,
  externalUrl?: string
): Map<number, NFTMetadata> {
  const collection = new Map<number, NFTMetadata>()

  for (let id = startId; id <= endId; id++) {
    collection.set(id, generateMetadataFromId(id, baseUrl, externalUrl))
  }

  return collection
}

// =============================================================================
// COLLECTION INFO
// =============================================================================

export interface CollectionInfo {
  name: string
  description: string
  image: string
  external_link?: string
  seller_fee_basis_points?: number
  fee_recipient?: string
}

export function generateCollectionInfo(
  bannerImageUrl: string,
  externalLink?: string,
  feeRecipient?: string
): CollectionInfo {
  return {
    name: 'Pachamama Guardians',
    description: `Pachamama Guardians es una colección de 3,333 espíritus guardianes únicos generados on-chain en SUI Network.

Cada guardián es generado a través de un sistema procedural que determina todos sus atributos visuales y propiedades únicas.

5 LINAJES SAGRADOS:
🦜 ALTUS (30%) - Linaje del Cielo - Aire
🐆 UMBRA (24%) - Linaje de la Tierra - Tierra
🐉 IGNIS (20%) - Linaje del Fuego - Fuego + Agua
🪷 LOTUS (16%) - Linaje del Éter - Éter
🐍 AMARU (10%) - Linaje del Agua - Agua

SISTEMA DE EVOLUCIÓN:
• 6 niveles: Semilla → Brote → Flor → Fruto → Árbol → Bosque
• Evolución cada 7 días de staking activo
• 365 días para alcanzar nivel máximo

RAREZAS CON EFECTOS ANIMADOS:
• Común: Estrellas brillantes
• Raro: Constelaciones + Estrellas fugaces
• Épico: Chakana sagrada + Rayos de poder
• Legendario: Espiral de fuego + Aura ardiente
• Mítico: Cosmos infinito + Aurora boreal

ECONOMÍA $KAWSAY:
• Generación diaria de 30-62 $KAWSAY según linaje
• Breeding system con costos exponenciales
• Burn mechanics para deflación

Cada Guardian es pixel art de 32x32 con animaciones SVG que se muestran en GIF para compatibilidad con marketplaces.`,
    image: bannerImageUrl,
    external_link: externalLink,
    seller_fee_basis_points: 500, // 5%
    fee_recipient: feeRecipient,
  }
}

// =============================================================================
// SUI DISPLAY METADATA
// =============================================================================

export interface SUIDisplayMetadata {
  name: string
  description: string
  image_url: string
  animation_url?: string
  project_url?: string
  creator?: string
  attributes: Record<string, string | number>
}

export function generateSUIMetadata(
  id: number,
  baseUrl: string,
  projectUrl?: string,
  creator?: string
): SUIDisplayMetadata {
  const traits = parseIdToTraits(id)
  const lineageInfo = LINEAGES[traits.lineage]

  return {
    name: `Pachamama Guardian #${id}`,
    description: `${lineageInfo.name} - ${traits.rarity}`,
    image_url: `${baseUrl}/gif/guardian_${id}.gif`,
    animation_url: `${baseUrl}/svg/guardian_${id}.svg`,
    project_url: projectUrl,
    creator,
    attributes: {
      lineage: traits.lineage,
      element: lineageInfo.element,
      rarity: traits.rarity,
      power: RARITY_SCORES[traits.rarity],
      evolution: traits.evolutionLevel,
      generation: traits.generation,
      kawsay_per_day: KAWSAY_GENERATION[traits.lineage],
    },
  }
}

// =============================================================================
// STATS CALCULATOR
// =============================================================================

export function calculateCollectionStats(startId: number, endId: number) {
  const stats = {
    total: endId - startId + 1,
    lineages: {} as Record<string, number>,
    elements: {} as Record<string, number>,
    rarities: {} as Record<string, number>,
    evolutions: {} as Record<number, number>,
    specials: {
      mutants: 0,
      ancients: 0,
      halos: 0,
      hybrids: 0,
    },
    totalKawsayPerDay: 0,
  }

  for (let id = startId; id <= endId; id++) {
    const traits = parseIdToTraits(id)
    const lineageInfo = LINEAGES[traits.lineage]

    stats.lineages[traits.lineage] = (stats.lineages[traits.lineage] || 0) + 1
    stats.elements[lineageInfo.element] = (stats.elements[lineageInfo.element] || 0) + 1
    stats.rarities[traits.rarity] = (stats.rarities[traits.rarity] || 0) + 1
    stats.evolutions[traits.evolutionLevel] = (stats.evolutions[traits.evolutionLevel] || 0) + 1

    if (traits.isMutant) stats.specials.mutants++
    if (traits.isAncient) stats.specials.ancients++
    if (traits.hasHalo) stats.specials.halos++
    if (traits.secondaryLineage) stats.specials.hybrids++

    stats.totalKawsayPerDay += KAWSAY_GENERATION[traits.lineage]
  }

  return stats
}

// Types are exported with their definitions above
