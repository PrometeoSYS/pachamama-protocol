#!/usr/bin/env npx tsx
/**
 * Pachamama Protocol - Health Monitor
 *
 * Monitors protocol state and detects issues before they become problems.
 * Run: npx tsx scripts/protocol-health.ts
 */

import { getFullnodeUrl, SuiClient } from '@mysten/sui/client'

// Configuration
const NETWORK = process.env.NETWORK || 'testnet'
const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID || '0xced4ae58e3bdd23f84010933778d42bbd6556e4cb5002119bc3ffb83fa3373d0'
const COLLECTION_ID = process.env.NEXT_PUBLIC_COLLECTION_ID || '0x80eda0838c0098ff6fe7e840f26b54fd0b0bb80d508db61a219a90df12a6cece'
const KAWSAY_TREASURY_ID = process.env.NEXT_PUBLIC_KAWSAY_TREASURY_ID || '0xc97e3c5d68109f68b077ae4815ed5f7fe5f36557f11ec26f12a86d5887f8a8d7'
const CALENDAR_STATE_ID = process.env.NEXT_PUBLIC_CALENDAR_STATE_ID || ''
const POPULATION_STATE_ID = process.env.NEXT_PUBLIC_POPULATION_STATE_ID || '0xbfb7e70b4b8ace8cc9f9ba3926499ee813d41bc59c07f52ccdc83beebb58dd8f'

// Thresholds for warnings
const THRESHOLDS = {
  MAX_SUPPLY: 3333,
  MIN_TREASURY_BALANCE: 1_000_000_000_000, // 1000 KAWSAY minimum
  MAX_GUARDIANS_PER_WALLET: 50,
  WARNING_SUPPLY_PERCENT: 90, // Warn when 90% minted
}

interface HealthStatus {
  component: string
  status: 'healthy' | 'warning' | 'critical' | 'unknown'
  message: string
  value?: string | number
  timestamp: Date
}

interface ProtocolState {
  collection: {
    currentSupply: number
    maxSupply: number
    mintingActive: boolean
    mintPrice: string
  } | null
  treasury: {
    totalSupply: string
    protocolBalance: string
  } | null
  calendar: {
    currentMoon: number
    currentPhase: number
    currentSeason: number
    dayssinceGenesis: number
  } | null
  population: {
    totalBirths: number
    totalDeaths: number
    supayActive: boolean
    pachakutiActive: boolean
  } | null
}

// Colors for terminal output
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
}

function log(status: 'healthy' | 'warning' | 'critical' | 'info', message: string) {
  const color = status === 'healthy' ? colors.green
    : status === 'warning' ? colors.yellow
    : status === 'critical' ? colors.red
    : colors.blue
  const icon = status === 'healthy' ? '✓'
    : status === 'warning' ? '⚠'
    : status === 'critical' ? '✗'
    : 'ℹ'
  console.log(`${color}[${icon}]${colors.reset} ${message}`)
}

async function getObjectFields(client: SuiClient, objectId: string): Promise<Record<string, any> | null> {
  try {
    const obj = await client.getObject({
      id: objectId,
      options: { showContent: true }
    })

    if (obj.data?.content?.dataType === 'moveObject') {
      return obj.data.content.fields as Record<string, any>
    }
    return null
  } catch (error) {
    return null
  }
}

async function checkCollection(client: SuiClient): Promise<HealthStatus> {
  const fields = await getObjectFields(client, COLLECTION_ID)

  if (!fields) {
    return {
      component: 'Collection',
      status: 'critical',
      message: 'Cannot fetch Collection object',
      timestamp: new Date()
    }
  }

  const currentSupply = Number(fields.current_supply || 0)
  const maxSupply = THRESHOLDS.MAX_SUPPLY
  const mintingActive = fields.minting_active
  const supplyPercent = (currentSupply / maxSupply) * 100

  if (!mintingActive && currentSupply < maxSupply) {
    return {
      component: 'Collection',
      status: 'warning',
      message: `Minting is PAUSED (${currentSupply}/${maxSupply} minted)`,
      value: currentSupply,
      timestamp: new Date()
    }
  }

  if (supplyPercent >= THRESHOLDS.WARNING_SUPPLY_PERCENT) {
    return {
      component: 'Collection',
      status: 'warning',
      message: `Supply at ${supplyPercent.toFixed(1)}% (${currentSupply}/${maxSupply})`,
      value: currentSupply,
      timestamp: new Date()
    }
  }

  return {
    component: 'Collection',
    status: 'healthy',
    message: `${currentSupply}/${maxSupply} minted, minting ${mintingActive ? 'active' : 'paused'}`,
    value: currentSupply,
    timestamp: new Date()
  }
}

async function checkTreasury(client: SuiClient): Promise<HealthStatus> {
  const fields = await getObjectFields(client, KAWSAY_TREASURY_ID)

  if (!fields) {
    return {
      component: 'KAWSAY Treasury',
      status: 'critical',
      message: 'Cannot fetch Treasury object',
      timestamp: new Date()
    }
  }

  const totalSupply = BigInt(fields.total_supply || 0)
  const protocolBalance = BigInt(fields.protocol_balance || 0)

  // Check if treasury has enough KAWSAY for rewards
  if (protocolBalance < BigInt(THRESHOLDS.MIN_TREASURY_BALANCE)) {
    return {
      component: 'KAWSAY Treasury',
      status: 'warning',
      message: `Low protocol balance: ${Number(protocolBalance) / 1e9} KAWSAY`,
      value: Number(protocolBalance),
      timestamp: new Date()
    }
  }

  return {
    component: 'KAWSAY Treasury',
    status: 'healthy',
    message: `Total supply: ${Number(totalSupply) / 1e9} KAWSAY, Protocol: ${Number(protocolBalance) / 1e9} KAWSAY`,
    value: Number(totalSupply),
    timestamp: new Date()
  }
}

async function checkCalendar(client: SuiClient): Promise<HealthStatus> {
  if (!CALENDAR_STATE_ID || CALENDAR_STATE_ID === '0x0') {
    return {
      component: 'Calendar',
      status: 'warning',
      message: 'Calendar not configured',
      timestamp: new Date()
    }
  }

  const fields = await getObjectFields(client, CALENDAR_STATE_ID)

  if (!fields) {
    return {
      component: 'Calendar',
      status: 'critical',
      message: 'Cannot fetch Calendar object',
      timestamp: new Date()
    }
  }

  const moonNames = ['Lobo', 'Hielo', 'Despertar', 'Semillas', 'Flores', 'Miel', 'Sol', 'Trueno', 'Grano', 'Cosecha', 'Sangre', 'Niebla', 'Larga']
  const currentMoon = Number(fields.current_moon || 1)
  const moonName = moonNames[currentMoon - 1] || 'Unknown'

  return {
    component: 'Calendar',
    status: 'healthy',
    message: `Moon: ${currentMoon} (Luna de ${moonName}), Phase: ${fields.current_phase}, Season: ${fields.current_season}`,
    value: currentMoon,
    timestamp: new Date()
  }
}

async function checkPopulation(client: SuiClient): Promise<HealthStatus> {
  if (!POPULATION_STATE_ID || POPULATION_STATE_ID === '0x0') {
    return {
      component: 'Population',
      status: 'warning',
      message: 'Population not configured',
      timestamp: new Date()
    }
  }

  const fields = await getObjectFields(client, POPULATION_STATE_ID)

  if (!fields) {
    return {
      component: 'Population',
      status: 'critical',
      message: 'Cannot fetch Population object',
      timestamp: new Date()
    }
  }

  const supayActive = fields.supay_enabled || false
  const pachakutiActive = fields.pachakuti_enabled || false

  return {
    component: 'Population',
    status: 'healthy',
    message: `Supay: ${supayActive ? 'ON' : 'OFF'}, Pachakuti: ${pachakutiActive ? 'ON' : 'OFF'}`,
    timestamp: new Date()
  }
}

async function checkRecentTransactions(client: SuiClient): Promise<HealthStatus> {
  try {
    const txs = await client.queryTransactionBlocks({
      filter: {
        MoveFunction: {
          package: PACKAGE_ID,
          module: 'guardian',
          function: 'public_mint'
        }
      },
      limit: 10,
      order: 'descending'
    })

    const recentMints = txs.data.length
    const lastMint = txs.data[0]?.timestampMs
      ? new Date(Number(txs.data[0].timestampMs)).toLocaleString()
      : 'Never'

    return {
      component: 'Recent Activity',
      status: 'healthy',
      message: `${recentMints} recent mints, last: ${lastMint}`,
      value: recentMints,
      timestamp: new Date()
    }
  } catch (error) {
    return {
      component: 'Recent Activity',
      status: 'warning',
      message: 'Could not fetch recent transactions',
      timestamp: new Date()
    }
  }
}

async function runHealthCheck(): Promise<HealthStatus[]> {
  console.log('\n' + '='.repeat(60))
  console.log(' PACHAMAMA PROTOCOL - HEALTH CHECK')
  console.log(' Network:', NETWORK)
  console.log(' Time:', new Date().toISOString())
  console.log('='.repeat(60) + '\n')

  const client = new SuiClient({ url: getFullnodeUrl(NETWORK as 'testnet' | 'mainnet') })

  const results: HealthStatus[] = []

  // Run all checks
  log('info', 'Checking Collection...')
  results.push(await checkCollection(client))
  log(results[results.length - 1].status, results[results.length - 1].message)

  log('info', 'Checking KAWSAY Treasury...')
  results.push(await checkTreasury(client))
  log(results[results.length - 1].status, results[results.length - 1].message)

  log('info', 'Checking Calendar...')
  results.push(await checkCalendar(client))
  log(results[results.length - 1].status, results[results.length - 1].message)

  log('info', 'Checking Population...')
  results.push(await checkPopulation(client))
  log(results[results.length - 1].status, results[results.length - 1].message)

  log('info', 'Checking Recent Activity...')
  results.push(await checkRecentTransactions(client))
  log(results[results.length - 1].status, results[results.length - 1].message)

  // Summary
  console.log('\n' + '='.repeat(60))
  const healthy = results.filter(r => r.status === 'healthy').length
  const warnings = results.filter(r => r.status === 'warning').length
  const critical = results.filter(r => r.status === 'critical').length

  if (critical > 0) {
    log('critical', `CRITICAL: ${critical} issues need immediate attention!`)
  } else if (warnings > 0) {
    log('warning', `WARNING: ${warnings} items need review`)
  } else {
    log('healthy', `All ${healthy} checks passed!`)
  }
  console.log('='.repeat(60) + '\n')

  return results
}

// Export for use as module
export { runHealthCheck, HealthStatus }

// Run if called directly
runHealthCheck().catch(console.error)
