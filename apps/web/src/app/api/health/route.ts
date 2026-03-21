/**
 * Pachamama Protocol - Health Check API
 *
 * Monitors protocol state and returns health status.
 * GET /api/health → Full health check
 * GET /api/health?component=collection → Single component check
 */

import { NextRequest, NextResponse } from 'next/server'
import { getObject } from '@/lib/sui-client'
import { CONTRACTS, COLLECTION } from '@/config/contracts'

// Thresholds for health status
const THRESHOLDS = {
  MAX_SUPPLY: COLLECTION.MAX_SUPPLY,
  MIN_TREASURY_BALANCE: 1_000_000_000_000, // 1000 KAWSAY minimum
  WARNING_SUPPLY_PERCENT: 90,
}

interface HealthStatus {
  component: string
  status: 'healthy' | 'warning' | 'critical' | 'unknown'
  message: string
  value?: string | number
  timestamp: string
}

interface HealthResponse {
  overall: 'healthy' | 'warning' | 'critical'
  timestamp: string
  network: string
  checks: HealthStatus[]
  summary: {
    healthy: number
    warning: number
    critical: number
  }
}

async function checkCollection(): Promise<HealthStatus> {
  try {
    const response = await getObject(CONTRACTS.COLLECTION_ID)

    if (!response.data?.content?.fields) {
      return {
        component: 'Collection',
        status: 'critical',
        message: 'Cannot fetch Collection object',
        timestamp: new Date().toISOString(),
      }
    }

    const fields = response.data.content.fields as Record<string, unknown>
    const currentSupply = Number(fields.current_supply || 0)
    const maxSupply = THRESHOLDS.MAX_SUPPLY
    const mintingActive = fields.minting_active as boolean
    const supplyPercent = (currentSupply / maxSupply) * 100

    if (!mintingActive && currentSupply < maxSupply) {
      return {
        component: 'Collection',
        status: 'warning',
        message: `Minting is PAUSED (${currentSupply}/${maxSupply} minted)`,
        value: currentSupply,
        timestamp: new Date().toISOString(),
      }
    }

    if (supplyPercent >= THRESHOLDS.WARNING_SUPPLY_PERCENT) {
      return {
        component: 'Collection',
        status: 'warning',
        message: `Supply at ${supplyPercent.toFixed(1)}% (${currentSupply}/${maxSupply})`,
        value: currentSupply,
        timestamp: new Date().toISOString(),
      }
    }

    return {
      component: 'Collection',
      status: 'healthy',
      message: `${currentSupply}/${maxSupply} minted, minting ${mintingActive ? 'active' : 'paused'}`,
      value: currentSupply,
      timestamp: new Date().toISOString(),
    }
  } catch (error) {
    return {
      component: 'Collection',
      status: 'critical',
      message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      timestamp: new Date().toISOString(),
    }
  }
}

async function checkTreasury(): Promise<HealthStatus> {
  try {
    const response = await getObject(CONTRACTS.KAWSAY_TREASURY_ID)

    if (!response.data?.content?.fields) {
      return {
        component: 'KAWSAY Treasury',
        status: 'critical',
        message: 'Cannot fetch Treasury object',
        timestamp: new Date().toISOString(),
      }
    }

    const fields = response.data.content.fields as Record<string, unknown>
    const totalSupply = BigInt(String(fields.total_supply || 0))
    const protocolBalance = BigInt(String(fields.protocol_balance || 0))

    if (protocolBalance < BigInt(THRESHOLDS.MIN_TREASURY_BALANCE)) {
      return {
        component: 'KAWSAY Treasury',
        status: 'warning',
        message: `Low protocol balance: ${Number(protocolBalance) / 1e9} KAWSAY`,
        value: Number(protocolBalance),
        timestamp: new Date().toISOString(),
      }
    }

    return {
      component: 'KAWSAY Treasury',
      status: 'healthy',
      message: `Total supply: ${Number(totalSupply) / 1e9} KAWSAY, Protocol: ${Number(protocolBalance) / 1e9} KAWSAY`,
      value: Number(totalSupply),
      timestamp: new Date().toISOString(),
    }
  } catch (error) {
    return {
      component: 'KAWSAY Treasury',
      status: 'critical',
      message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      timestamp: new Date().toISOString(),
    }
  }
}

async function checkPopulation(): Promise<HealthStatus> {
  try {
    if (!CONTRACTS.POPULATION_STATE_ID || CONTRACTS.POPULATION_STATE_ID === '0x0') {
      return {
        component: 'Population',
        status: 'warning',
        message: 'Population not configured',
        timestamp: new Date().toISOString(),
      }
    }

    const response = await getObject(CONTRACTS.POPULATION_STATE_ID)

    if (!response.data?.content?.fields) {
      return {
        component: 'Population',
        status: 'critical',
        message: 'Cannot fetch Population object',
        timestamp: new Date().toISOString(),
      }
    }

    const fields = response.data.content.fields as Record<string, unknown>
    const supayActive = fields.supay_enabled as boolean || false
    const pachakutiActive = fields.pachakuti_enabled as boolean || false

    return {
      component: 'Population',
      status: 'healthy',
      message: `Supay: ${supayActive ? 'ON' : 'OFF'}, Pachakuti: ${pachakutiActive ? 'ON' : 'OFF'}`,
      timestamp: new Date().toISOString(),
    }
  } catch (error) {
    return {
      component: 'Population',
      status: 'critical',
      message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      timestamp: new Date().toISOString(),
    }
  }
}

async function checkRPC(): Promise<HealthStatus> {
  const startTime = Date.now()
  try {
    // Simple RPC call to check connectivity
    const response = await getObject(CONTRACTS.COLLECTION_ID)
    const latency = Date.now() - startTime

    if (response.data) {
      return {
        component: 'RPC Connection',
        status: latency > 5000 ? 'warning' : 'healthy',
        message: `Connected (${latency}ms latency)`,
        value: latency,
        timestamp: new Date().toISOString(),
      }
    }

    return {
      component: 'RPC Connection',
      status: 'warning',
      message: 'RPC responded but no data',
      timestamp: new Date().toISOString(),
    }
  } catch (error) {
    return {
      component: 'RPC Connection',
      status: 'critical',
      message: `RPC Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      value: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    }
  }
}

export async function GET(request: NextRequest) {
  const component = request.nextUrl.searchParams.get('component')

  try {
    // If specific component requested
    if (component) {
      let result: HealthStatus

      switch (component.toLowerCase()) {
        case 'collection':
          result = await checkCollection()
          break
        case 'treasury':
          result = await checkTreasury()
          break
        case 'population':
          result = await checkPopulation()
          break
        case 'rpc':
          result = await checkRPC()
          break
        default:
          return NextResponse.json(
            { error: `Unknown component: ${component}` },
            { status: 400 }
          )
      }

      return NextResponse.json(result, {
        headers: { 'Cache-Control': 'no-cache, no-store' },
      })
    }

    // Full health check
    const checks = await Promise.all([
      checkRPC(),
      checkCollection(),
      checkTreasury(),
      checkPopulation(),
    ])

    const summary = {
      healthy: checks.filter(c => c.status === 'healthy').length,
      warning: checks.filter(c => c.status === 'warning').length,
      critical: checks.filter(c => c.status === 'critical').length,
    }

    const overall: 'healthy' | 'warning' | 'critical' =
      summary.critical > 0 ? 'critical' :
      summary.warning > 0 ? 'warning' : 'healthy'

    const response: HealthResponse = {
      overall,
      timestamp: new Date().toISOString(),
      network: process.env.NEXT_PUBLIC_NETWORK || 'testnet',
      checks,
      summary,
    }

    return NextResponse.json(response, {
      headers: { 'Cache-Control': 'no-cache, no-store' },
    })
  } catch (error) {
    return NextResponse.json(
      {
        overall: 'critical',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500, headers: { 'Cache-Control': 'no-cache, no-store' } }
    )
  }
}
