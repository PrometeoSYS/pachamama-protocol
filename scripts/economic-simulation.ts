#!/usr/bin/env npx tsx
/**
 * Pachamama Protocol - Economic Simulation
 *
 * Simulates KAWSAY token economy to verify sustainability.
 * Tests: generation rates, decay, breeding costs, market scenarios.
 *
 * Run: npx tsx scripts/economic-simulation.ts
 */

// ===== KAWSAY TOKENOMICS CONSTANTS (from kawsay.move) =====
const KAWSAY = {
  // Generation rates per epoch (in KAWSAY, 9 decimals)
  BASE_GENERATION_RATE: 1_000_000_000, // 1 KAWSAY per epoch

  // Level multipliers (basis points, 10000 = 1x)
  LEVEL_MULTIPLIERS: {
    1: 10000,  // 1.0x - Semilla
    2: 12000,  // 1.2x - Brote
    3: 15000,  // 1.5x - Flor
    4: 20000,  // 2.0x - Arbol
    5: 30000,  // 3.0x - Bosque
    6: 50000,  // 5.0x - Pachamama
  },

  // Lineage generation bonuses
  LINEAGE_BONUSES: {
    ALTUS: 10000,  // 1.0x - Air
    UMBRA: 11000,  // 1.1x - Shadow
    IGNIS: 12000,  // 1.2x - Fire
    LOTUS: 11500,  // 1.15x - Nature
    AMARU: 15000,  // 1.5x - Serpent (highest)
  },

  // Decay parameters
  DECAY_START_EPOCHS: 30,        // Start decay after 30 days
  DECAY_RATE_PER_EPOCH: 100,     // 1% per epoch after threshold
  MAX_DECAY_RATE: 5000,          // Max 50% decay

  // Staking bonuses
  HIBERNATION_BONUS: 2000,       // 20% bonus while hibernating

  // Protocol fee
  CLAIM_FEE_BPS: 100,            // 1% fee on claims

  // Costs (in KAWSAY)
  EVOLUTION_COSTS: {
    2: 100_000_000_000,    // 100 KAWSAY to level 2
    3: 500_000_000_000,    // 500 KAWSAY to level 3
    4: 2_000_000_000_000,  // 2,000 KAWSAY to level 4
    5: 10_000_000_000_000, // 10,000 KAWSAY to level 5
    6: 50_000_000_000_000, // 50,000 KAWSAY to level 6
  },

  // Breeding ritual costs
  RITUAL_COSTS: {
    NONE: 0,
    PACHAMAMA: 50_000_000_000,   // 50 KAWSAY
    INTI: 100_000_000_000,       // 100 KAWSAY
    QUILLA: 200_000_000_000,     // 200 KAWSAY
    VIRACOCHA: 500_000_000_000,  // 500 KAWSAY
  },
}

// ===== SIMULATION PARAMETERS =====
interface SimulationConfig {
  totalGuardians: number
  simulationDays: number
  levelDistribution: number[]  // % at each level
  lineageDistribution: number[] // % of each lineage
  hibernationRate: number      // % hibernating
  dailyClaimRate: number       // % claiming daily
  breedingRate: number         // % breeding per day
  avgRitualLevel: number       // Average ritual level (0-4)
}

interface DailyMetrics {
  day: number
  totalGenerated: bigint
  totalClaimed: bigint
  totalBurned: bigint  // Rituals, evolution
  circulatingSupply: bigint
  protocolFees: bigint
  avgGenerationRate: number
  inflationRate: number
}

// ===== SIMULATION ENGINE =====

function calculateDailyGeneration(
  guardians: number,
  levelDist: number[],
  lineageDist: number[],
  hibernationRate: number
): bigint {
  let totalGeneration = 0n

  // For each guardian archetype
  for (let level = 1; level <= 6; level++) {
    const guardiansAtLevel = Math.floor(guardians * (levelDist[level - 1] / 100))

    for (let lineage = 0; lineage < 5; lineage++) {
      const guardiansWithLineage = Math.floor(guardiansAtLevel * (lineageDist[lineage] / 100))

      // Split between hibernating and active
      const hibernating = Math.floor(guardiansWithLineage * hibernationRate)
      const active = guardiansWithLineage - hibernating

      const levelMult = BigInt(KAWSAY.LEVEL_MULTIPLIERS[level as keyof typeof KAWSAY.LEVEL_MULTIPLIERS])
      const lineageBonus = BigInt(Object.values(KAWSAY.LINEAGE_BONUSES)[lineage])

      // Active guardians generate base rate
      const activeGeneration = BigInt(active) *
        BigInt(KAWSAY.BASE_GENERATION_RATE) *
        levelMult / 10000n *
        lineageBonus / 10000n

      // Hibernating guardians get bonus but can't claim
      const hibernatingGeneration = BigInt(hibernating) *
        BigInt(KAWSAY.BASE_GENERATION_RATE) *
        levelMult / 10000n *
        lineageBonus / 10000n *
        BigInt(10000 + KAWSAY.HIBERNATION_BONUS) / 10000n

      totalGeneration += activeGeneration + hibernatingGeneration
    }
  }

  return totalGeneration
}

function calculateDailyBurn(
  guardians: number,
  breedingRate: number,
  avgRitualLevel: number,
  levelDist: number[]
): bigint {
  let totalBurn = 0n

  // Breeding costs (rituals)
  const breedingPairs = Math.floor((guardians * breedingRate) / 2)
  const ritualCosts = Object.values(KAWSAY.RITUAL_COSTS)
  const avgRitualCost = BigInt(ritualCosts[Math.floor(avgRitualLevel)] || 0)
  totalBurn += BigInt(breedingPairs) * avgRitualCost

  // Evolution costs (assume 1% of guardians evolve per day)
  const evolvers = Math.floor(guardians * 0.01)
  const evolutionCosts = Object.values(KAWSAY.EVOLUTION_COSTS)
  const avgEvolutionCost = BigInt(evolutionCosts.reduce((a, b) => a + b, 0) / evolutionCosts.length)
  totalBurn += BigInt(evolvers) * avgEvolutionCost / 5n // Spread across levels

  return totalBurn
}

function runSimulation(config: SimulationConfig): DailyMetrics[] {
  const metrics: DailyMetrics[] = []
  let circulatingSupply = 0n
  let totalProtocolFees = 0n

  console.log('\n' + '='.repeat(70))
  console.log(' KAWSAY ECONOMIC SIMULATION')
  console.log('='.repeat(70))
  console.log(`Guardians: ${config.totalGuardians}`)
  console.log(`Simulation: ${config.simulationDays} days`)
  console.log(`Hibernation Rate: ${config.hibernationRate * 100}%`)
  console.log(`Daily Claim Rate: ${config.dailyClaimRate * 100}%`)
  console.log(`Breeding Rate: ${config.breedingRate * 100}%`)
  console.log('='.repeat(70) + '\n')

  for (let day = 1; day <= config.simulationDays; day++) {
    // Calculate daily generation
    const generated = calculateDailyGeneration(
      config.totalGuardians,
      config.levelDistribution,
      config.lineageDistribution,
      config.hibernationRate
    )

    // Calculate claims (only active guardians can claim)
    const claimableGuardians = config.totalGuardians * (1 - config.hibernationRate) * config.dailyClaimRate
    const claimed = generated * BigInt(Math.floor(claimableGuardians * 100)) / BigInt(config.totalGuardians * 100)

    // Protocol fees from claims
    const fees = claimed * BigInt(KAWSAY.CLAIM_FEE_BPS) / 10000n
    totalProtocolFees += fees

    // Calculate burns
    const burned = calculateDailyBurn(
      config.totalGuardians,
      config.breedingRate,
      config.avgRitualLevel,
      config.levelDistribution
    )

    // Update circulating supply
    const netChange = claimed - fees - burned
    circulatingSupply += netChange

    // Calculate metrics
    const avgGenRate = Number(generated / BigInt(config.totalGuardians)) / 1e9
    const inflationRate = circulatingSupply > 0n
      ? Number(netChange * 10000n / circulatingSupply) / 100
      : 0

    metrics.push({
      day,
      totalGenerated: generated,
      totalClaimed: claimed,
      totalBurned: burned,
      circulatingSupply,
      protocolFees: totalProtocolFees,
      avgGenerationRate: avgGenRate,
      inflationRate,
    })

    // Log milestones
    if (day === 1 || day === 7 || day === 30 || day === 90 || day === 180 || day === 365 || day === config.simulationDays) {
      console.log(`Day ${day}:`)
      console.log(`  Generated:   ${(Number(generated) / 1e9).toLocaleString()} KAWSAY`)
      console.log(`  Claimed:     ${(Number(claimed) / 1e9).toLocaleString()} KAWSAY`)
      console.log(`  Burned:      ${(Number(burned) / 1e9).toLocaleString()} KAWSAY`)
      console.log(`  Circulating: ${(Number(circulatingSupply) / 1e9).toLocaleString()} KAWSAY`)
      console.log(`  Protocol:    ${(Number(totalProtocolFees) / 1e9).toLocaleString()} KAWSAY (fees)`)
      console.log(`  Inflation:   ${inflationRate.toFixed(2)}% daily`)
      console.log('')
    }
  }

  return metrics
}

function analyzeResults(metrics: DailyMetrics[]) {
  console.log('\n' + '='.repeat(70))
  console.log(' SIMULATION ANALYSIS')
  console.log('='.repeat(70) + '\n')

  const finalDay = metrics[metrics.length - 1]
  const day30 = metrics[29] || metrics[metrics.length - 1]
  const day365 = metrics[364] || metrics[metrics.length - 1]

  // Supply Analysis
  console.log('📊 SUPPLY METRICS:')
  console.log(`  Final Circulating: ${(Number(finalDay.circulatingSupply) / 1e9).toLocaleString()} KAWSAY`)
  console.log(`  Protocol Fees:     ${(Number(finalDay.protocolFees) / 1e9).toLocaleString()} KAWSAY`)
  console.log('')

  // Inflation Analysis
  const avgInflation = metrics.reduce((sum, m) => sum + m.inflationRate, 0) / metrics.length
  console.log('📈 INFLATION:')
  console.log(`  Average Daily: ${avgInflation.toFixed(4)}%`)
  console.log(`  Monthly (30d):  ${(avgInflation * 30).toFixed(2)}%`)
  console.log(`  Yearly Est:    ${(avgInflation * 365).toFixed(2)}%`)
  console.log('')

  // Health Checks
  console.log('🔍 HEALTH CHECKS:')

  // Check 1: Is inflation sustainable?
  const yearlyInflation = avgInflation * 365
  if (yearlyInflation > 100) {
    console.log('  ⚠️  HIGH INFLATION: Economy may be unsustainable')
  } else if (yearlyInflation > 50) {
    console.log('  ⚡ MODERATE INFLATION: Monitor closely')
  } else {
    console.log('  ✅ INFLATION: Within healthy range')
  }

  // Check 2: Is there enough burn?
  const totalBurned = metrics.reduce((sum, m) => sum + m.totalBurned, 0n)
  const totalGenerated = metrics.reduce((sum, m) => sum + m.totalGenerated, 0n)
  const burnRate = Number(totalBurned * 10000n / totalGenerated) / 100

  if (burnRate < 10) {
    console.log('  ⚠️  LOW BURN RATE: Consider adding more sinks')
  } else if (burnRate < 30) {
    console.log('  ⚡ MODERATE BURN: Could use more utility')
  } else {
    console.log('  ✅ BURN RATE: Good token sink mechanics')
  }

  // Check 3: Protocol sustainability
  const feeRate = Number(finalDay.protocolFees * 10000n / finalDay.circulatingSupply) / 100
  if (feeRate < 1) {
    console.log('  ⚠️  LOW PROTOCOL FEES: Consider fee adjustments')
  } else {
    console.log('  ✅ PROTOCOL FEES: Sustainable revenue')
  }

  console.log('')
  console.log('='.repeat(70))
}

// ===== RUN SIMULATIONS =====

// Scenario 1: Launch (1000 guardians, early game)
console.log('\n🚀 SCENARIO 1: LAUNCH PHASE')
const launchConfig: SimulationConfig = {
  totalGuardians: 1000,
  simulationDays: 90,
  levelDistribution: [60, 25, 10, 4, 1, 0], // Mostly low level
  lineageDistribution: [25, 25, 20, 20, 10],  // Even distribution
  hibernationRate: 0.1,    // 10% hibernating
  dailyClaimRate: 0.3,     // 30% claim daily
  breedingRate: 0.05,      // 5% breed daily
  avgRitualLevel: 1,       // Low ritual usage
}
const launchMetrics = runSimulation(launchConfig)
analyzeResults(launchMetrics)

// Scenario 2: Growth (2500 guardians, mid game)
console.log('\n📈 SCENARIO 2: GROWTH PHASE')
const growthConfig: SimulationConfig = {
  totalGuardians: 2500,
  simulationDays: 180,
  levelDistribution: [30, 30, 25, 10, 4, 1],
  lineageDistribution: [22, 22, 22, 22, 12],
  hibernationRate: 0.2,    // 20% hibernating
  dailyClaimRate: 0.5,     // 50% claim daily
  breedingRate: 0.08,      // 8% breed daily
  avgRitualLevel: 2,
}
const growthMetrics = runSimulation(growthConfig)
analyzeResults(growthMetrics)

// Scenario 3: Maturity (3333 guardians, late game)
console.log('\n🌟 SCENARIO 3: MATURITY PHASE')
const maturityConfig: SimulationConfig = {
  totalGuardians: 3333,
  simulationDays: 365,
  levelDistribution: [10, 20, 30, 25, 10, 5],
  lineageDistribution: [20, 20, 20, 20, 20],
  hibernationRate: 0.3,    // 30% hibernating
  dailyClaimRate: 0.7,     // 70% claim daily
  breedingRate: 0.1,       // 10% breed daily
  avgRitualLevel: 3,       // High ritual usage
}
const maturityMetrics = runSimulation(maturityConfig)
analyzeResults(maturityMetrics)

console.log('\n✅ Economic simulation complete!')
console.log('Review results above to verify KAWSAY economy is balanced.\n')
