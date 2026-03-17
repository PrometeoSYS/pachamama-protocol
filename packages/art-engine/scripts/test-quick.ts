#!/usr/bin/env tsx
// Quick test - 10 guardians

import { mkdir, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import { join } from 'path'
import {
  parseIdToTraits,
  renderSVG,
  renderPNG,
  LINEAGES,
  EVOLUTION_NAMES,
} from '../src/procedural/guardian-renderer'

const OUTPUT_DIR = 'output/quick-test'

async function main() {
  console.log('\n  GUARDIAN QUICK TEST - 10 guardians\n')

  const outputDir = join(process.cwd(), OUTPUT_DIR)
  const imagesDir = join(outputDir, 'images')

  if (!existsSync(outputDir)) await mkdir(outputDir, { recursive: true })
  if (!existsSync(imagesDir)) await mkdir(imagesDir, { recursive: true })

  // Test IDs: one from each lineage + some specials
  const testIds = [1, 137, 1001, 1801, 2467, 3001, 3333, 108, 260, 584]

  for (const id of testIds) {
    const traits = parseIdToTraits(id)

    // Generate PNG and SVG
    await renderPNG(traits, join(imagesDir, `guardian_${id}.png`), 16)
    await writeFile(join(imagesDir, `guardian_${id}.svg`), renderSVG(traits))

    const lineage = LINEAGES[traits.lineage]
    const evoName = EVOLUTION_NAMES[traits.evolutionLevel]
    console.log(`  ${lineage.icon} #${String(id).padStart(4)} | ${traits.lineage.padEnd(6)} | ${evoName.padEnd(7)} | ${traits.rarity.padEnd(11)}`)
  }

  console.log(`\n  Output: ${outputDir}`)
  console.log('  Done!\n')
}

main().catch(console.error)
