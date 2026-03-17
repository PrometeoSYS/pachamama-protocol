#!/usr/bin/env tsx
// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║                    PACHAMAMA GUARDIANS - TEST COLLECTION                  ║
// ║                                                                            ║
// ║  V1 Original - Sistema oficial de generación NFT                          ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

import { mkdir, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import { join } from 'path'
import {
  parseIdToTraits,
  renderSVG,
  renderPNG,
  createOffspring,
  evolveGuardian,
  getTraitNames,
  LINEAGES,
  EVOLUTION_NAMES,
  type ProTraitsV18 as GuardianTraits,
  type LineageId,
  type Rarity,
} from '../src/procedural/guardian-renderer'

const OUTPUT_DIR = 'output/v1-original'

async function main() {
  console.log('\n  ╔═══════════════════════════════════════════════════════════════╗')
  console.log('  ║                    V18 MASTER EDITION                         ║')
  console.log('  ║      Lo mejor de V8 + V12 + V13 + V14 + Pixel Art Curado      ║')
  console.log('  ╚═══════════════════════════════════════════════════════════════╝\n')

  const outputDir = join(process.cwd(), OUTPUT_DIR)
  const imagesDir = join(outputDir, 'images')

  if (!existsSync(outputDir)) await mkdir(outputDir, { recursive: true })
  if (!existsSync(imagesDir)) await mkdir(imagesDir, { recursive: true })

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 1: Un guardian de cada linaje en diferentes rarezas
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('  ─── TEST 1: GUARDIANS GENESIS (uno por linaje) ───\n')

  const testIds = [
    // ALTUS (1-1000)
    1, 50, 333, 777, 999,
    // UMBRA (1001-1800)
    1001, 1100, 1234, 1500, 1777,
    // IGNIS (1801-2466)
    1801, 1900, 2100, 2222, 2400,
    // LOTUS (2467-3000)
    2467, 2600, 2700, 2888, 2999,
    // AMARU (3001-3333)
    3001, 3100, 3200, 3300, 3333,
  ]

  const genesisGuardians: ProTraitsV18[] = []

  for (const id of testIds) {
    const traits = parseIdToTraits(id)
    genesisGuardians.push(traits)

    await renderPNG(traits, join(imagesDir, `genesis_${id}.png`), 16)
    await writeFile(join(imagesDir, `genesis_${id}.svg`), renderSVG(traits))

    const lineage = LINEAGES[traits.lineage]
    const rarityIcon = { comun: '⬜', raro: '🔵', epico: '🟣', legendario: '🟠', mitico: '💎' }[traits.rarity]
    const evoName = EVOLUTION_NAMES[traits.evolutionLevel]

    console.log(`  ${lineage.icon} #${String(id).padStart(4)} | ${traits.lineage.padEnd(6)} | ${evoName.padEnd(7)} | ${rarityIcon} ${traits.rarity.padEnd(11)} | ${traits.skinTone.padEnd(6)} | ${traits.eyeColor.padEnd(6)}`)
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 2: Sistema de herencia (offspring)
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('\n  ─── TEST 2: SISTEMA DE HERENCIA (offspring) ───\n')

  const parent1 = parseIdToTraits(1)     // ALTUS
  const parent2 = parseIdToTraits(1001)  // UMBRA

  console.log(`  Padre 1: #${parent1.id} ${LINEAGES[parent1.lineage].icon} ${parent1.lineage}`)
  console.log(`  Padre 2: #${parent2.id} ${LINEAGES[parent2.lineage].icon} ${parent2.lineage}\n`)

  const offspring: ProTraitsV18[] = []
  for (let i = 0; i < 4; i++) {
    const child = createOffspring(parent1, parent2, 10001 + i)
    offspring.push(child)

    await renderPNG(child, join(imagesDir, `offspring_${child.id}.png`), 16)
    await writeFile(join(imagesDir, `offspring_${child.id}.svg`), renderSVG(child))

    const lineage = LINEAGES[child.lineage]
    const hybridLabel = child.secondaryLineage ? `${child.lineage}/${child.secondaryLineage}` : child.lineage
    console.log(`  ${lineage.icon} #${child.id} | Gen-${child.generation} | ${hybridLabel.padEnd(12)} | ${child.skinTone} / ${child.eyeColor}`)
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 3: Sistema de evolución
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('\n  ─── TEST 3: SISTEMA DE EVOLUCIÓN ───\n')

  // Tomar un guardian y evolucionarlo 5 veces
  let evolving = parseIdToTraits(777)
  console.log(`  Guardian base: #${evolving.id} ${LINEAGES[evolving.lineage].icon} ${evolving.lineage}\n`)

  for (let i = 1; i <= 6; i++) {
    await renderPNG(evolving, join(imagesDir, `evo_${i}_${EVOLUTION_NAMES[evolving.evolutionLevel]}.png`), 16)
    await writeFile(join(imagesDir, `evo_${i}_${EVOLUTION_NAMES[evolving.evolutionLevel]}.svg`), renderSVG(evolving))

    const evoName = EVOLUTION_NAMES[evolving.evolutionLevel]
    const evoBar = '█'.repeat(evolving.evolutionLevel) + '░'.repeat(6 - evolving.evolutionLevel)

    console.log(`  [${evoBar}] Nivel ${evolving.evolutionLevel}: ${evoName.padEnd(8)}`)

    if (evolving.evolutionLevel < 6) {
      evolving = evolveGuardian(evolving)
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 4: Todos los linajes lado a lado
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('\n  ─── TEST 4: COMPARACIÓN DE LINAJES ───\n')

  const lineageShowcase: Array<{ lineage: LineageId, traits: ProTraitsV18 }> = [
    { lineage: 'ALTUS', traits: parseIdToTraits(500) },
    { lineage: 'UMBRA', traits: parseIdToTraits(1400) },
    { lineage: 'IGNIS', traits: parseIdToTraits(2150) },
    { lineage: 'LOTUS', traits: parseIdToTraits(2750) },
    { lineage: 'AMARU', traits: parseIdToTraits(3150) },
  ]

  for (const { lineage, traits } of lineageShowcase) {
    await renderPNG(traits, join(imagesDir, `lineage_${lineage}.png`), 16)
    await writeFile(join(imagesDir, `lineage_${lineage}.svg`), renderSVG(traits))

    const info = LINEAGES[lineage]
    console.log(`  ${info.icon} ${lineage.padEnd(6)} | ${info.headType.padEnd(8)} | ${info.element.padEnd(6)} | ${info.name}`)
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 5: Comparación de RAREZAS (efectos visuales)
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('\n  ─── TEST 5: COMPARACIÓN DE RAREZAS ───\n')

  const rarityExamples: Array<{ rarity: Rarity, traits: ProTraitsV18 }> = []

  // Crear ejemplos forzando cada rareza
  const rarities: Rarity[] = ['comun', 'raro', 'epico', 'legendario', 'mitico']
  const baseTraits = parseIdToTraits(500) // ALTUS base

  for (const rarity of rarities) {
    // Crear traits modificados con la rareza específica
    const forcedTraits: ProTraitsV18 = {
      ...baseTraits,
      id: 9000 + rarities.indexOf(rarity),
      rarity,
      evolutionLevel: rarity === 'mitico' ? 6 : rarity === 'legendario' ? 5 : rarity === 'epico' ? 4 : rarity === 'raro' ? 3 : 1,
      aura: rarity === 'mitico' ? 'divine' : rarity === 'legendario' ? 'blazing' : rarity === 'epico' ? 'radiant' : rarity === 'raro' ? 'subtle' : 'none',
      hasHalo: rarity === 'mitico',
      accessory: rarity === 'mitico' ? 'crown' : rarity === 'legendario' ? 'third_eye' : rarity === 'epico' ? 'feathers' : rarity === 'raro' ? 'earring_gem' : 'none',
    }

    rarityExamples.push({ rarity, traits: forcedTraits })

    await renderPNG(forcedTraits, join(imagesDir, `rarity_${rarity}.png`), 16)
    await writeFile(join(imagesDir, `rarity_${rarity}.svg`), renderSVG(forcedTraits))

    const rarityIcon = { comun: '⬜', raro: '🔵', epico: '🟣', legendario: '🟠', mitico: '💎' }[rarity]
    const evoName = EVOLUTION_NAMES[forcedTraits.evolutionLevel]
    console.log(`  ${rarityIcon} ${rarity.padEnd(11)} | Evo: ${evoName.padEnd(8)} | Aura: ${forcedTraits.aura.padEnd(8)} | ${forcedTraits.accessory}`)
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 6: Sistema de EXPRESIONES (NUEVO)
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('\n  ─── TEST 6: SISTEMA DE EXPRESIONES ───\n')

  type Expression = 'serene' | 'fierce' | 'wise' | 'joyful' | 'mystic'
  const expressions: Expression[] = ['serene', 'fierce', 'wise', 'joyful', 'mystic']
  const expressionEmojis: Record<Expression, string> = {
    serene: '😌', fierce: '😠', wise: '🧐', joyful: '😊', mystic: '✨'
  }

  // Lineages para el test de expresiones (TODOS los 5 lineages)
  const expressionTestLineages: Array<{ lineage: LineageId, baseId: number }> = [
    { lineage: 'ALTUS', baseId: 500 },
    { lineage: 'UMBRA', baseId: 1400 },
    { lineage: 'IGNIS', baseId: 2150 },
    { lineage: 'LOTUS', baseId: 2750 },
    { lineage: 'AMARU', baseId: 3150 },
  ]

  const expressionExamples: Array<{ lineage: LineageId, expression: Expression, traits: ProTraitsV18 }> = []

  for (const { lineage, baseId } of expressionTestLineages) {
    const base = parseIdToTraits(baseId)
    console.log(`  ${LINEAGES[lineage].icon} ${lineage}:`)

    for (const expression of expressions) {
      const expressionTraits: ProTraitsV18 = {
        ...base,
        id: baseId + expressions.indexOf(expression) * 100 + 50000,
        expression,
        rarity: 'raro',  // Para ver mejor los detalles
        evolutionLevel: 3,
      }

      expressionExamples.push({ lineage, expression, traits: expressionTraits })

      await renderPNG(expressionTraits, join(imagesDir, `expr_${lineage}_${expression}.png`), 16)
      await writeFile(join(imagesDir, `expr_${lineage}_${expression}.svg`), renderSVG(expressionTraits))

      console.log(`     ${expressionEmojis[expression]} ${expression.padEnd(8)}`)
    }
    console.log('')
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // GENERAR HTML PREVIEW
  // ═══════════════════════════════════════════════════════════════════════════

  const allTraits = [...genesisGuardians, ...offspring, evolving]

  // Agrupar por linaje
  const byLineage: Record<string, ProTraitsV18[]> = {}
  genesisGuardians.forEach(t => {
    if (!byLineage[t.lineage]) byLineage[t.lineage] = []
    byLineage[t.lineage].push(t)
  })

  const lineageSections = Object.entries(LINEAGES).map(([key, info]) => {
    const sprites = byLineage[key] || []
    const cards = sprites.map(t => {
      const evoName = EVOLUTION_NAMES[t.evolutionLevel]
      return `
      <div class="card r-${t.rarity}">
        <img src="images/genesis_${t.id}.png" alt="#${t.id}">
        <div class="info">
          <span class="id">#${t.id}</span>
          <span class="evo">${evoName}</span>
        </div>
        <div class="traits">
          <span class="trait">${t.skinTone}</span>
          <span class="trait">${t.eyeColor}</span>
          <span class="trait">${t.expression}</span>
        </div>
      </div>
      `
    }).join('')

    return `
      <section class="lineage l-${key}">
        <div class="header">
          <h2>${info.icon} ${key}</h2>
          <div class="meta">
            <span class="creature">${info.headType}</span>
            <span class="element">${info.element}</span>
            <span class="name">${info.name}</span>
          </div>
        </div>
        <div class="grid">${cards}</div>
      </section>
    `
  }).join('')

  // Offspring section
  const offspringCards = offspring.map(t => {
    const hybridLabel = t.secondaryLineage ? `${t.lineage}+${t.secondaryLineage}` : t.lineage
    return `
    <div class="card hybrid">
      <img src="images/offspring_${t.id}.png" alt="#${t.id}">
      <div class="info">
        <span class="id">#${t.id}</span>
        <span class="gen">Gen-${t.generation}</span>
      </div>
      <div class="traits">
        <span class="trait">${hybridLabel}</span>
        <span class="trait">${t.eyeColor}</span>
      </div>
    </div>
    `
  }).join('')

  // Evolution section
  const evoCards = Array.from({ length: 6 }, (_, i) => {
    const evoName = EVOLUTION_NAMES[(i + 1) as 1 | 2 | 3 | 4 | 5 | 6]
    return `
    <div class="card evo-${i + 1}">
      <img src="images/evo_${i + 1}_${evoName}.png" alt="Evo ${i + 1}">
      <div class="info">
        <span class="level">Nivel ${i + 1}</span>
        <span class="evo">${evoName}</span>
      </div>
    </div>
    `
  }).join('')

  // Rarity comparison section - embed SVG inline for animations to work
  const rarityCards = rarityExamples.map(({ rarity, traits }) => {
    const rarityIcon = { comun: '⬜', raro: '🔵', epico: '🟣', legendario: '🟠', mitico: '💎' }[rarity]
    const evoName = EVOLUTION_NAMES[traits.evolutionLevel]
    // Get the SVG content directly to embed inline
    const svgContent = renderSVG(traits)
    return `
    <div class="card r-${rarity}">
      <div class="svg-container">${svgContent}</div>
      <div class="info">
        <span class="rarity-icon">${rarityIcon}</span>
        <span class="rarity-name">${rarity.toUpperCase()}</span>
      </div>
      <div class="traits">
        <span class="trait">${evoName}</span>
        <span class="trait">${traits.aura}</span>
        <span class="trait">${traits.accessory}</span>
      </div>
    </div>
    `
  }).join('')

  // Expression comparison section - grouped by lineage
  const expressionSections = expressionTestLineages.map(({ lineage }) => {
    const lineageExprs = expressionExamples.filter(e => e.lineage === lineage)
    const cards = lineageExprs.map(({ expression, traits }) => {
      const emoji = expressionEmojis[expression]
      const svgContent = renderSVG(traits)
      return `
      <div class="card expr-${expression}">
        <div class="svg-container">${svgContent}</div>
        <div class="info">
          <span class="expr-icon">${emoji}</span>
          <span class="expr-name">${expression}</span>
        </div>
      </div>
      `
    }).join('')

    return `
    <div class="expression-lineage l-${lineage}">
      <h4>${LINEAGES[lineage].icon} ${lineage}</h4>
      <div class="expression-grid">${cards}</div>
    </div>
    `
  }).join('')

  await writeFile(join(outputDir, 'preview.html'), `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>V18 MASTER - Pachamama Guardians</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #050508;
      color: #fff;
      font-family: 'Segoe UI', system-ui, sans-serif;
      padding: 2rem;
      min-height: 100vh;
    }

    h1 {
      text-align: center;
      font-size: 2.5rem;
      background: linear-gradient(90deg, #FFD700, #FF5722, #F48FB1, #26C6DA, #69F0AE);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 0.5rem;
    }

    .subtitle {
      text-align: center;
      color: #888;
      margin-bottom: 1rem;
      font-size: 1.1rem;
    }

    .features {
      display: flex;
      justify-content: center;
      gap: 2rem;
      flex-wrap: wrap;
      margin-bottom: 3rem;
      padding: 1rem;
      background: #0a0a15;
      border-radius: 12px;
      max-width: 900px;
      margin-left: auto;
      margin-right: auto;
    }

    .feature {
      text-align: center;
    }

    .feature h4 {
      color: #FFD700;
      font-size: 0.8rem;
      margin-bottom: 0.25rem;
    }

    .feature p {
      color: #666;
      font-size: 0.75rem;
    }

    /* Sections */
    .section-title {
      font-size: 1.5rem;
      margin: 2rem 0 1rem;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid #222;
      color: #FFD700;
    }

    .lineage {
      margin-bottom: 2rem;
      padding: 1.5rem;
      border-radius: 12px;
    }

    .header {
      margin-bottom: 1rem;
    }

    .header h2 {
      font-size: 1.8rem;
      margin-bottom: 0.25rem;
    }

    .meta {
      display: flex;
      gap: 1rem;
      color: #888;
      font-size: 0.9rem;
    }

    .meta .element {
      color: #FFD700;
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 1rem;
    }

    .card {
      background: #0a0a15;
      border-radius: 10px;
      overflow: hidden;
      border: 2px solid #222;
      transition: all 0.2s ease;
    }

    .card:hover {
      transform: scale(1.05) translateY(-4px);
      z-index: 10;
    }

    .card img {
      width: 100%;
      image-rendering: pixelated;
      display: block;
    }

    .card .info {
      padding: 0.5rem;
      display: flex;
      justify-content: space-between;
      font-size: 0.75rem;
      border-top: 1px solid #222;
    }

    .card .id { font-weight: bold; color: #fff; }
    .card .evo { color: #FFD700; }
    .card .gen { color: #69F0AE; }

    .card .traits {
      padding: 0.25rem 0.5rem 0.5rem;
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
    }

    .card .trait {
      font-size: 0.6rem;
      color: #666;
      background: #1a1a2e;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
    }

    /* Lineage themes */
    .l-ALTUS { background: linear-gradient(180deg, rgba(255,215,0,0.08), transparent 60%); }
    .l-ALTUS h2 { color: #FFD700; }
    .l-ALTUS .card { border-color: #FFD700; }

    .l-UMBRA { background: linear-gradient(180deg, rgba(255,143,0,0.08), transparent 60%); }
    .l-UMBRA h2 { color: #FF8F00; }
    .l-UMBRA .card { border-color: #FF8F00; }

    .l-IGNIS { background: linear-gradient(180deg, rgba(255,87,34,0.08), transparent 60%); }
    .l-IGNIS h2 { color: #FF5722; }
    .l-IGNIS .card { border-color: #FF5722; }

    .l-LOTUS { background: linear-gradient(180deg, rgba(248,187,217,0.08), transparent 60%); }
    .l-LOTUS h2 { color: #F8BBD9; }
    .l-LOTUS .card { border-color: #F8BBD9; }

    .l-AMARU { background: linear-gradient(180deg, rgba(38,166,154,0.08), transparent 60%); }
    .l-AMARU h2 { color: #26A69A; }
    .l-AMARU .card { border-color: #26A69A; }

    /* Rarity effects */
    .r-raro { box-shadow: 0 0 15px rgba(33,150,243,0.3); }
    .r-epico { box-shadow: 0 0 20px rgba(156,39,176,0.4); }
    .r-legendario { box-shadow: 0 0 25px rgba(255,109,0,0.5); }
    .r-mitico {
      box-shadow: 0 0 30px rgba(233,30,99,0.6);
      animation: mythic 2s ease-in-out infinite;
    }

    .hybrid {
      border-color: #69F0AE !important;
      box-shadow: 0 0 15px rgba(105,240,174,0.3);
    }

    .evo-6 {
      border-color: #FFD700 !important;
      box-shadow: 0 0 25px rgba(255,215,0,0.5);
    }

    @keyframes mythic {
      0%, 100% { box-shadow: 0 0 30px rgba(233,30,99,0.6); }
      50% { box-shadow: 0 0 40px rgba(255,215,0,0.8); }
    }

    /* Evolution section */
    .evolution-grid {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 1rem;
      margin: 1rem 0;
    }

    .offspring-section,
    .evolution-section,
    .rarity-section {
      background: #0a0a12;
      padding: 1.5rem;
      border-radius: 12px;
      margin-bottom: 2rem;
    }

    .rarity-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 1rem;
      margin: 1rem 0;
    }

    .rarity-section .card .rarity-icon {
      font-size: 1.2rem;
    }

    .rarity-section .card .rarity-name {
      font-weight: bold;
      font-size: 0.7rem;
    }

    /* Expression section styles */
    .expression-section {
      background: #0a0a12;
      padding: 1.5rem;
      border-radius: 12px;
      margin-bottom: 2rem;
    }

    .expression-lineage {
      margin-bottom: 1.5rem;
      padding: 1rem;
      border-radius: 8px;
    }

    .expression-lineage h4 {
      margin-bottom: 0.75rem;
      font-size: 1.2rem;
    }

    .expression-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 1rem;
    }

    .expression-section .card .expr-icon {
      font-size: 1.2rem;
    }

    .expression-section .card .expr-name {
      font-weight: bold;
      font-size: 0.7rem;
      text-transform: capitalize;
    }

    .expr-joyful { border-color: #69F0AE !important; }
    .expr-serene { border-color: #64B5F6 !important; }
    .expr-fierce { border-color: #FF5252 !important; }
    .expr-wise { border-color: #FFD54F !important; }
    .expr-mystic { border-color: #E040FB !important; }

    .animated-svg {
      width: 100%;
      height: auto;
      image-rendering: pixelated;
      image-rendering: -moz-crisp-edges;
      image-rendering: crisp-edges;
    }

    .svg-container {
      width: 100%;
      aspect-ratio: 1;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .svg-container svg {
      width: 100%;
      height: 100%;
      image-rendering: pixelated;
      image-rendering: -moz-crisp-edges;
      image-rendering: crisp-edges;
    }

    footer {
      text-align: center;
      color: #444;
      margin-top: 3rem;
      padding-top: 2rem;
      border-top: 1px solid #222;
    }

    .stats {
      display: flex;
      justify-content: center;
      gap: 2rem;
      margin-top: 1rem;
    }

    .stat {
      text-align: center;
    }

    .stat .value {
      font-size: 2rem;
      color: #FFD700;
      font-weight: bold;
    }

    .stat .label {
      color: #666;
      font-size: 0.8rem;
    }
  </style>
</head>
<body>
  <h1>V18 MASTER</h1>
  <p class="subtitle">Lo mejor de todas las versiones anteriores</p>

  <div class="features">
    <div class="feature">
      <h4>V8</h4>
      <p>Siluetas Únicas</p>
    </div>
    <div class="feature">
      <h4>V12</h4>
      <p>Fondos por Rareza</p>
    </div>
    <div class="feature">
      <h4>V13</h4>
      <p>Sistema de Traits</p>
    </div>
    <div class="feature">
      <h4>V14</h4>
      <p>Ciclo de Vida</p>
    </div>
    <div class="feature">
      <h4>NEW</h4>
      <p>Pixel Art Curado</p>
    </div>
  </div>

  <h3 class="section-title">GUARDIANS GENESIS</h3>
  ${lineageSections}

  <div class="offspring-section">
    <h3 class="section-title">OFFSPRING (Herencia)</h3>
    <p style="color:#666;margin-bottom:1rem;">Hijos de ALTUS #1 × UMBRA #1001</p>
    <div class="grid">
      ${offspringCards}
    </div>
  </div>

  <div class="evolution-section">
    <h3 class="section-title">EVOLUCIÓN</h3>
    <p style="color:#666;margin-bottom:1rem;">Guardian #777 evolucionando de Semilla a Bosque</p>
    <div class="evolution-grid">
      ${evoCards}
    </div>
  </div>

  <div class="rarity-section">
    <h3 class="section-title">⭐ COMPARACIÓN DE RAREZAS</h3>
    <p style="color:#666;margin-bottom:1rem;">Efectos visuales distintivos por nivel de rareza</p>
    <div class="rarity-grid">
      ${rarityCards}
    </div>
  </div>

  <div class="expression-section">
    <h3 class="section-title">😊 SISTEMA DE EXPRESIONES (NUEVO)</h3>
    <p style="color:#666;margin-bottom:1rem;">5 expresiones por lineage: serene, fierce, wise, joyful, mystic</p>
    ${expressionSections}
  </div>

  <footer>
    <h3 style="color:#FFD700;margin-bottom:1rem;">PACHAMAMA GUARDIANS V18</h3>
    <div class="stats">
      <div class="stat">
        <div class="value">5</div>
        <div class="label">Linajes</div>
      </div>
      <div class="stat">
        <div class="value">6</div>
        <div class="label">Evoluciones</div>
      </div>
      <div class="stat">
        <div class="value">∞</div>
        <div class="label">Combinaciones</div>
      </div>
      <div class="stat">
        <div class="value">3,333</div>
        <div class="label">Genesis</div>
      </div>
    </div>
    <p style="margin-top:2rem;font-size:0.8rem;color:#333;">
      Generado: ${new Date().toISOString()}
    </p>
  </footer>
</body>
</html>`)

  console.log('\n  ═══════════════════════════════════════════════════════════════')
  console.log(`  ✅ ${testIds.length + offspring.length + 6 + 5 + rarityExamples.length} sprites generados`)
  console.log(`  📁 ${outputDir}/preview.html`)
  console.log('  ═══════════════════════════════════════════════════════════════\n')

  const { exec } = await import('child_process')
  exec(`open "${join(outputDir, 'preview.html')}"`)
}

main().catch(console.error)
