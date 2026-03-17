import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { NETWORK } from '@/config'

// Classname utility for Tailwind
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Format SUI address for display
export function formatAddress(address: string, chars = 4): string {
  if (!address) return ''
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`
}

// Format SUI balance (MIST to SUI)
export function formatSui(mist: string | number | bigint): string {
  const value = BigInt(mist)
  const sui = Number(value) / 1_000_000_000
  return sui.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4
  })
}

// Generate random DNA (64 bytes as hex string)
export function generateDNA(): string {
  const bytes = new Uint8Array(64)
  crypto.getRandomValues(bytes)
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('')
}

// Parse DNA to extract traits
export function parseDNA(dnaHex: string | undefined | null) {
  if (!dnaHex || dnaHex.length < 10) {
    return { element: 0, power: 0, wisdom: 0, harmony: 0, spirit: 0, rarity: 0 }
  }
  const matches = dnaHex.match(/.{2}/g)
  if (!matches) {
    return { element: 0, power: 0, wisdom: 0, harmony: 0, spirit: 0, rarity: 0 }
  }
  const bytes = new Uint8Array(matches.map(b => parseInt(b, 16)))
  return {
    element: bytes[0] % 5,
    power: bytes[1] ?? 0,
    wisdom: bytes[2] ?? 0,
    harmony: bytes[3] ?? 0,
    spirit: bytes[4] ?? 0,
    rarity: calculateRarity(bytes),
  }
}

// Calculate rarity score from DNA
function calculateRarity(dna: Uint8Array): number {
  const sum = dna.slice(0, 8).reduce((a, b) => a + b, 0)
  return Math.floor(sum / 8)
}

// Explorer URLs - uses NETWORK from config
export function getExplorerUrl(type: 'object' | 'tx' | 'address', id: string): string {
  const base = `https://suiscan.xyz/${NETWORK}`
  const paths = {
    object: 'object',
    tx: 'tx',
    address: 'account',
  }
  return `${base}/${paths[type]}/${id}`
}

// Available genesis images (samples until full collection is generated)
const AVAILABLE_GENESIS = new Set([
  1, 50, 333, 777, 999,
  1001, 1100, 1234, 1500, 1777,
  1801, 1900, 2100, 2222, 2400,
  2467, 2600, 2700, 2888, 2999,
  3001, 3100, 3200, 3300, 3333,
])

// Get guardian image URL - returns specific image if available, otherwise lineage fallback
export function getGuardianImageUrl(tokenId: number, lineage: string): string {
  if (AVAILABLE_GENESIS.has(tokenId)) {
    return `/images/guardians/genesis_${tokenId}.png`
  }
  return `/images/lineages/lineage_${lineage}.png`
}

// Get dynamic guardian image URL from API (renders from on-chain DNA)
export function getDynamicGuardianImageUrl(objectId: string): string {
  return `/api/guardian/${objectId}`
}

// Get guardian traits JSON URL from API
export function getGuardianTraitsUrl(objectId: string): string {
  return `/api/guardian/${objectId}?format=json`
}

// Get evolution stage image URL
export function getEvolutionImageUrl(stage: number): string {
  const stageNames = ['', 'Semilla', 'Brote', 'Flor', 'Fruto', 'Árbol', 'Bosque']
  const name = stageNames[stage] || 'Semilla'
  return `/images/evolutions/evo_${stage}_${name}.png`
}

// Get rarity image URL
export function getRarityImageUrl(rarity: string): string {
  return `/images/rarities/rarity_${rarity.toLowerCase()}.png`
}
