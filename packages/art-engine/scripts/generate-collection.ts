#!/usr/bin/env tsx
// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║              PACHAMAMA GUARDIANS - COLLECTION GENERATOR                   ║
// ║                                                                            ║
// ║  Genera la coleccion completa de 3,333 Pachamama Guardians               ║
// ║  V1 Original - Sistema oficial de generación NFT                          ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

import { mkdir, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import { join } from 'path'
import {
  parseIdToTraits,
  renderSVG,
  renderPNG,
  getTraitNames,
  LINEAGES,
  EVOLUTION_NAMES,
  type ProTraitsV18 as GuardianTraits,
} from '../src/procedural/guardian-renderer'

// =============================================================================
// CONFIG
// =============================================================================

const CONFIG = {
  // Coleccion
  totalSupply: 3333,
  startId: 1,

  // Procesamiento
  batchSize: 50,
  concurrency: 10,

  // Output
  outputDir: 'output/v18-collection',
  imageSize: 512, // Tamano PNG

  // URLs para metadata (opcional - sistema principal es on-demand rendering)
  // NOTA: Las imagenes se renderizan on-demand desde DNA via /api/guardian/{id}
  // Estas URLs son solo para compatibilidad con marketplaces que esperan URLs estaticas
  baseImageUrl: 'https://pachamama.io/api/guardian', // On-demand rendering API
  externalUrl: 'https://pachamama.io/guardian',
  projectUrl: 'https://pachamama.io',
}

// =============================================================================
// TYPES
// =============================================================================

interface CollectionStats {
  total: number
  lineages: Record<string, number>
  rarities: Record<string, number>
  evolutionLevels: Record<string, number>
  skinTones: Record<string, number>
  eyeColors: Record<string, number>
  expressions: Record<string, number>
}

interface NFTMetadata {
  name: string
  description: string
  image: string
  external_url?: string
  attributes: Array<{ trait_type: string; value: string | number; display_type?: string }>
  properties?: {
    files?: Array<{ uri: string; type: string }>
    category?: string
  }
}

// =============================================================================
// METADATA GENERATOR
// =============================================================================

const LINEAGE_DESCRIPTIONS: Record<string, string> = {
  ALTUS: 'El Linaje del Cielo. Guardianes del aire y las alturas, con la sabiduria del Kuntur.',
  UMBRA: 'El Linaje de la Tierra. Guardianes de la noche y los bosques, con el poder del Jaguar.',
  IGNIS: 'El Linaje del Fuego. Guardianes de la transformacion, con la furia del Dragon.',
  LOTUS: 'El Linaje del Eter. Guardianes de la iluminacion, con la pureza del Loto.',
  AMARU: 'El Linaje del Agua. Guardianes de los misterios, con la sabiduria de la Serpiente.',
}

const RARITY_POWER: Record<string, number> = {
  comun: 1, raro: 2, epico: 3, legendario: 4, mitico: 5,
}

function generateNFTMetadata(traits: ProTraitsV18): NFTMetadata {
  const names = getTraitNames(traits)
  const lineageDesc = LINEAGE_DESCRIPTIONS[traits.lineage]
  const evoName = EVOLUTION_NAMES[traits.evolutionLevel]

  const description = `Pachamama Guardian #${traits.id}. ${lineageDesc} Nivel de evolucion: ${evoName}.`

  const attributes = [
    { trait_type: 'Linaje', value: traits.lineage },
    { trait_type: 'Elemento', value: LINEAGES[traits.lineage].element },
    { trait_type: 'Evolucion', value: evoName },
    { trait_type: 'Nivel', value: traits.evolutionLevel + 1, display_type: 'number' },
    { trait_type: 'Rareza', value: traits.rarity },
    { trait_type: 'Poder', value: RARITY_POWER[traits.rarity], display_type: 'number' },
    { trait_type: 'Tono de Piel', value: traits.skinTone },
    { trait_type: 'Color de Ojos', value: traits.eyeColor },
    { trait_type: 'Expresion', value: traits.expression },
    { trait_type: 'Generacion', value: traits.generation, display_type: 'number' },
  ]

  if (traits.secondaryLineage) {
    attributes.push({ trait_type: 'Linaje Secundario', value: traits.secondaryLineage })
  }

  if (traits.aura && traits.aura !== 'none') {
    attributes.push({ trait_type: 'Aura', value: traits.aura })
  }

  if (traits.accessory && traits.accessory !== 'none') {
    attributes.push({ trait_type: 'Accesorio', value: traits.accessory })
  }

  return {
    name: `Pachamama Guardian #${traits.id}`,
    description,
    image: `${CONFIG.baseImageUrl}/guardian_${traits.id}.png`,
    external_url: `${CONFIG.externalUrl}/${traits.id}`,
    attributes,
    properties: {
      files: [
        { uri: `${CONFIG.baseImageUrl}/guardian_${traits.id}.png`, type: 'image/png' },
        { uri: `${CONFIG.baseImageUrl}/guardian_${traits.id}.svg`, type: 'image/svg+xml' },
      ],
      category: 'image',
    },
  }
}

// =============================================================================
// BATCH PROCESSOR
// =============================================================================

async function processBatch(
  startId: number,
  endId: number,
  imagesDir: string,
  metadataDir: string,
  stats: CollectionStats
): Promise<number> {
  const tasks: Promise<void>[] = []
  let processed = 0

  for (let id = startId; id <= endId; id++) {
    tasks.push(
      (async () => {
        const traits = parseIdToTraits(id)

        // PNG
        const pngPath = join(imagesDir, `guardian_${id}.png`)
        await renderPNG(traits, pngPath, CONFIG.imageSize / 32)

        // SVG
        const svgPath = join(imagesDir, `guardian_${id}.svg`)
        await writeFile(svgPath, renderSVG(traits))

        // Metadata
        const metadata = generateNFTMetadata(traits)
        const metaPath = join(metadataDir, `${id}.json`)
        await writeFile(metaPath, JSON.stringify(metadata, null, 2))

        // Stats
        stats.lineages[traits.lineage] = (stats.lineages[traits.lineage] || 0) + 1
        stats.rarities[traits.rarity] = (stats.rarities[traits.rarity] || 0) + 1
        stats.evolutionLevels[EVOLUTION_NAMES[traits.evolutionLevel]] = (stats.evolutionLevels[EVOLUTION_NAMES[traits.evolutionLevel]] || 0) + 1
        stats.skinTones[traits.skinTone] = (stats.skinTones[traits.skinTone] || 0) + 1
        stats.eyeColors[traits.eyeColor] = (stats.eyeColors[traits.eyeColor] || 0) + 1
        stats.expressions[traits.expression] = (stats.expressions[traits.expression] || 0) + 1

        processed++
      })()
    )

    // Control concurrency
    if (tasks.length >= CONFIG.concurrency) {
      await Promise.all(tasks)
      tasks.length = 0
    }
  }

  // Process remaining
  if (tasks.length > 0) {
    await Promise.all(tasks)
  }

  return processed
}

// =============================================================================
// MAIN
// =============================================================================

async function main() {
  const startTime = Date.now()

  console.log('')
  console.log('  ╔═══════════════════════════════════════════════════════════════╗')
  console.log('  ║         PACHAMAMA GUARDIANS - V18 MASTER Collection           ║')
  console.log('  ╚═══════════════════════════════════════════════════════════════╝')
  console.log('')
  console.log(`  Total Supply: ${CONFIG.totalSupply}`)
  console.log(`  Image Size: ${CONFIG.imageSize}x${CONFIG.imageSize}`)
  console.log(`  Batch Size: ${CONFIG.batchSize}`)
  console.log('')

  // Create directories
  const outputDir = join(process.cwd(), CONFIG.outputDir)
  const imagesDir = join(outputDir, 'images')
  const metadataDir = join(outputDir, 'metadata')

  for (const dir of [outputDir, imagesDir, metadataDir]) {
    if (!existsSync(dir)) {
      await mkdir(dir, { recursive: true })
    }
  }

  console.log(`  Output: ${outputDir}`)
  console.log('')

  // Stats
  const stats: CollectionStats = {
    total: CONFIG.totalSupply,
    lineages: {},
    rarities: {},
    evolutionLevels: {},
    skinTones: {},
    eyeColors: {},
    expressions: {},
  }

  // Process in batches
  const endId = CONFIG.startId + CONFIG.totalSupply - 1
  let totalProcessed = 0

  console.log('  Generando...')
  console.log('')

  for (let batchStart = CONFIG.startId; batchStart <= endId; batchStart += CONFIG.batchSize) {
    const batchEnd = Math.min(batchStart + CONFIG.batchSize - 1, endId)

    const processed = await processBatch(batchStart, batchEnd, imagesDir, metadataDir, stats)
    totalProcessed += processed

    // Progress
    const pct = Math.floor((totalProcessed / CONFIG.totalSupply) * 100)
    const bar = '\u2588'.repeat(Math.floor(pct / 5)) + '\u2591'.repeat(20 - Math.floor(pct / 5))
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(0)
    const rate = (totalProcessed / parseFloat(elapsed || '1')).toFixed(1)
    process.stdout.write(`\r  [${bar}] ${pct}% | ${totalProcessed}/${CONFIG.totalSupply} | ${elapsed}s | ${rate}/s`)
  }

  console.log('\n')

  // Save collection info
  const collectionInfo = {
    name: 'Pachamama Guardians',
    description: 'Coleccion genesis de 3,333 guardianes unicos en SUI Network. DNA de 64 bytes, 5 linajes, 6 niveles de evolucion.',
    image: `${CONFIG.baseImageUrl}/banner.png`,
    external_link: CONFIG.projectUrl,
    seller_fee_basis_points: 500, // 5%
    fee_recipient: '0xad26f6731ad00dbecb3e632d5aa5438f333298f5bb050ba09b6e443ccd68dd57',
  }
  await writeFile(join(outputDir, 'collection.json'), JSON.stringify(collectionInfo, null, 2))

  // Save stats
  await writeFile(join(outputDir, 'stats.json'), JSON.stringify(stats, null, 2))

  // Summary
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1)
  const totalFiles = totalProcessed * 3 // PNG + SVG + JSON

  console.log('  ════════════════════════════════════════════════════════════════')
  console.log('  RESUMEN')
  console.log('  ════════════════════════════════════════════════════════════════')
  console.log('')
  console.log(`  Guardians: ${totalProcessed}`)
  console.log(`  Archivos: ${totalFiles}`)
  console.log(`  Tiempo: ${elapsed}s`)
  console.log(`  Velocidad: ${(totalProcessed / parseFloat(elapsed || '1')).toFixed(1)} guardians/s`)
  console.log('')

  // Show distribution
  console.log('  ┌─────────────────────────────────────────────────────────────┐')
  console.log('  │ DISTRIBUCION                                                │')
  console.log('  ├─────────────────────────────────────────────────────────────┤')

  console.log('  │ Linajes:')
  for (const [k, v] of Object.entries(stats.lineages).sort((a, b) => b[1] - a[1])) {
    const pct = ((v / totalProcessed) * 100).toFixed(1)
    const icon = LINEAGES[k as keyof typeof LINEAGES]?.icon || '?'
    console.log(`  │   ${icon} ${k.padEnd(10)} ${v.toString().padStart(5)} (${pct}%)`)
  }

  console.log('  │')
  console.log('  │ Rarezas:')
  const rarityOrder = ['mitico', 'legendario', 'epico', 'raro', 'comun']
  for (const k of rarityOrder) {
    const v = stats.rarities[k] || 0
    const pct = ((v / totalProcessed) * 100).toFixed(1)
    const icon = { comun: '\u2B1C', raro: '\u{1F535}', epico: '\u{1F7E3}', legendario: '\u{1F7E0}', mitico: '\u{1F48E}' }[k]
    console.log(`  │   ${icon} ${k.padEnd(12)} ${v.toString().padStart(5)} (${pct}%)`)
  }

  console.log('  │')
  console.log('  │ Evolucion:')
  for (const [k, v] of Object.entries(stats.evolutionLevels).sort((a, b) => b[1] - a[1])) {
    const pct = ((v / totalProcessed) * 100).toFixed(1)
    console.log(`  │   ${k.padEnd(12)} ${v.toString().padStart(5)} (${pct}%)`)
  }

  console.log('  └─────────────────────────────────────────────────────────────┘')
  console.log('')

  console.log('  Archivos generados:')
  console.log(`    ${imagesDir}/guardian_*.png`)
  console.log(`    ${imagesDir}/guardian_*.svg`)
  console.log(`    ${metadataDir}/*.json`)
  console.log(`    ${outputDir}/collection.json`)
  console.log(`    ${outputDir}/stats.json`)
  console.log('')

  // Generate preview HTML
  await generatePreviewHTML(outputDir, CONFIG.startId, Math.min(100, totalProcessed), stats)
  console.log(`  Preview: ${outputDir}/preview.html`)
  console.log('')

  // Open preview
  const { exec } = await import('child_process')
  exec(`open "${join(outputDir, 'preview.html')}"`)
}

// =============================================================================
// PREVIEW HTML
// =============================================================================

async function generatePreviewHTML(
  outputDir: string,
  startId: number,
  count: number,
  stats: CollectionStats
) {
  const cards: string[] = []

  for (let id = startId; id < startId + count; id++) {
    const traits = parseIdToTraits(id)
    const names = getTraitNames(traits)
    const lineage = LINEAGES[traits.lineage]
    const evoName = EVOLUTION_NAMES[traits.evolutionLevel]

    cards.push(`
      <div class="card rarity-${traits.rarity}" data-lineage="${traits.lineage}" data-rarity="${traits.rarity}">
        <img src="images/guardian_${id}.png" alt="Guardian #${id}" loading="lazy">
        <div class="info">
          <span class="id">#${id}</span>
          <span class="lineage">${lineage.icon} ${traits.lineage}</span>
        </div>
        <div class="traits">
          <div>${evoName} | ${traits.rarity}</div>
          <div>${traits.skinTone} | ${traits.eyeColor}</div>
        </div>
      </div>
    `)
  }

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pachamama Guardians - V18 MASTER Collection</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 100%);
      color: #eee;
      font-family: 'Segoe UI', system-ui, sans-serif;
      min-height: 100vh;
      padding: 2rem;
    }
    h1 { text-align: center; color: #FFD700; margin-bottom: 2rem; }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 1rem;
      max-width: 1400px;
      margin: 0 auto;
    }
    .card {
      background: rgba(20,20,30,0.8);
      border-radius: 12px;
      overflow: hidden;
      border: 2px solid rgba(255,255,255,0.1);
      transition: transform 0.3s;
    }
    .card:hover { transform: translateY(-5px); }
    .card img { width: 100%; image-rendering: pixelated; display: block; }
    .info {
      padding: 0.75rem;
      display: flex;
      justify-content: space-between;
      border-top: 1px solid rgba(255,255,255,0.1);
    }
    .id { font-weight: bold; color: #FFD700; }
    .lineage { font-size: 0.9rem; }
    .traits { padding: 0.5rem 0.75rem; font-size: 0.75rem; color: #888; }
    .rarity-comun { border-color: rgba(158,158,158,0.5); }
    .rarity-raro { border-color: rgba(33,150,243,0.6); }
    .rarity-epico { border-color: rgba(156,39,176,0.6); box-shadow: 0 0 15px rgba(156,39,176,0.2); }
    .rarity-legendario { border-color: rgba(255,152,0,0.7); box-shadow: 0 0 20px rgba(255,152,0,0.3); }
    .rarity-mitico { border-color: #E91E63; box-shadow: 0 0 25px rgba(233,30,99,0.4); }
  </style>
</head>
<body>
  <h1>PACHAMAMA GUARDIANS - V18 MASTER</h1>
  <div class="grid">${cards.join('')}</div>
</body>
</html>`

  await writeFile(join(outputDir, 'preview.html'), html)
}

main().catch(console.error)
