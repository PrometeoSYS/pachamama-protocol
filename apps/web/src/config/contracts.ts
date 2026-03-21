/**
 * Pachamama Protocol - Contract Configuration
 * Uses environment variables for deployment flexibility
 */

export type NetworkType = 'testnet' | 'mainnet'

// Network from environment (defaults to testnet)
export const NETWORK = (process.env.NEXT_PUBLIC_NETWORK || 'testnet') as NetworkType

// Contract IDs from environment (testnet deployment)
const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID || '0xced4ae58e3bdd23f84010933778d42bbd6556e4cb5002119bc3ffb83fa3373d0'
const COLLECTION_ID = process.env.NEXT_PUBLIC_COLLECTION_ID || '0x80eda0838c0098ff6fe7e840f26b54fd0b0bb80d508db61a219a90df12a6cece'
const KAWSAY_TREASURY_ID = process.env.NEXT_PUBLIC_KAWSAY_TREASURY_ID || '0xc97e3c5d68109f68b077ae4815ed5f7fe5f36557f11ec26f12a86d5887f8a8d7'
// MintTracker ID - shared object for per-wallet mint limits
const MINT_TRACKER_ID = process.env.NEXT_PUBLIC_MINT_TRACKER_ID || '0x135466bf4ce4ae7a8335c540e78bcd06a8a4cc4d2459160631a9a29fa8ecc862'
// CalendarState ID - calendar module uses pure functions, no shared state (calculations are local)
const CALENDAR_STATE_ID = process.env.NEXT_PUBLIC_CALENDAR_STATE_ID || '0x0'
// Phase 5 Shared Object IDs
const POPULATION_STATE_ID = process.env.NEXT_PUBLIC_POPULATION_STATE_ID || '0xbfb7e70b4b8ace8cc9f9ba3926499ee813d41bc59c07f52ccdc83beebb58dd8f'
const DISEASE_STATE_ID = process.env.NEXT_PUBLIC_DISEASE_STATE_ID || '0xe4914fd92fd95f580a1899840a9d7a945613c31646628866990eb1b304fa2d00'
const CODEX_STATE_ID = process.env.NEXT_PUBLIC_CODEX_STATE_ID || '0x54b7359962a42f8b45edbf68dc813230d80fd15e5ef1294b1514fc045480032f'
const TIME_TRAVEL_STATE_ID = process.env.NEXT_PUBLIC_TIME_TRAVEL_STATE_ID || '0x097d43bd05b0153e90b8e4cc432e2afddae53906174bf183f60cf4fd8cbd64cc'
const REBIRTH_STATE_ID = process.env.NEXT_PUBLIC_REBIRTH_STATE_ID || '0x28e37d10989c930ca709c7e235894f50b1631bcff1633499484de14442e4d2aa'
const EPIGENETICS_STATE_ID = process.env.NEXT_PUBLIC_EPIGENETICS_STATE_ID || '0x5bc8ecb792d9973b49f1ae282afe82d814b8182e7112589021720a5c71fe8d15'
// Marketplace Shared Objects (created via setup functions after deployment)
const PROTOCOL_TREASURY_ID = process.env.NEXT_PUBLIC_PROTOCOL_TREASURY_ID || '0xad26f6731ad00dbecb3e632d5aa5438f333298f5bb050ba09b6e443ccd68dd57'
const ROYALTY_TREASURY_ID = process.env.NEXT_PUBLIC_ROYALTY_TREASURY_ID || '0x7bb7c364b8810d5aebac310e365351dfb1cf9baf50827d3f60ed575a342e5c27'
const TRANSFER_POLICY_ID = process.env.NEXT_PUBLIC_TRANSFER_POLICY_ID || '0xf87e3ecaf6ca9161e0e98532e397dad2b34cd6fcce0adf6454d1f31ed1d543bd'

// Network URLs
export const NETWORK_URLS: Record<NetworkType, string> = {
  testnet: process.env.NEXT_PUBLIC_RPC_TESTNET || 'https://fullnode.testnet.sui.io:443',
  mainnet: process.env.NEXT_PUBLIC_RPC_MAINNET || 'https://fullnode.mainnet.sui.io:443',
}

export const RPC_URL = NETWORK_URLS[NETWORK]

export const CONTRACTS = {
  // Package ID
  PACKAGE_ID,

  // Core Object IDs
  COLLECTION_ID,
  KAWSAY_TREASURY_ID,
  MINT_TRACKER_ID,
  CALENDAR_STATE_ID,

  // Phase 5 State IDs
  POPULATION_STATE_ID,
  DISEASE_STATE_ID,
  CODEX_STATE_ID,
  TIME_TRAVEL_STATE_ID,
  REBIRTH_STATE_ID,
  EPIGENETICS_STATE_ID,

  // Marketplace IDs
  PROTOCOL_TREASURY_ID,
  ROYALTY_TREASURY_ID,
  TRANSFER_POLICY_ID,
  // Note: ADMIN_CAP_ID removed - admin capabilities should never be in frontend code

  // Module names
  MODULES: {
    GUARDIAN: 'guardian',
    KAWSAY: 'kawsay',
    BREEDING: 'breeding',
    CALENDAR: 'calendar',
    KIOSK: 'kiosk',
    NUMBERS: 'numbers',
    AFFIRMATIONS: 'affirmations',
    OWNERSHIP_HISTORY: 'ownership_history',
    PROTOCOL_TREASURY: 'protocol_treasury',
    // Phase 5 modules
    POPULATION: 'population',
    ARTIFACTS: 'artifacts',
    REBIRTH: 'rebirth',
    DISEASES: 'diseases',
    EPIGENETICS: 'epigenetics',
    CODEX: 'codex',
    TIME_TRAVEL: 'time_travel',
  },

  // Type strings (derived from package ID)
  TYPES: {
    GUARDIAN: `${PACKAGE_ID}::guardian::Guardian`,
    COLLECTION: `${PACKAGE_ID}::guardian::Collection`,
    KAWSAY: `${PACKAGE_ID}::kawsay::KAWSAY`,
  },
} as const

// Collection constants
export const COLLECTION = {
  MAX_SUPPLY: 3333,
  NAME: 'Pachamama Guardians',
  DESCRIPTION: 'Genesis collection of 3,333 unique Guardians with sacred DNA',
} as const

// Re-export lineages from centralized config
export { LINEAGES, LINEAGES_ARRAY, getLineageById, getLineageByName } from './lineages'
export type { LineageId, LineageConfig } from './lineages'
