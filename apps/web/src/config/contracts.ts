/**
 * Pachamama Protocol - Contract Configuration
 * Uses environment variables for deployment flexibility
 */

export type NetworkType = 'testnet' | 'mainnet'

// Network from environment (defaults to testnet)
export const NETWORK = (process.env.NEXT_PUBLIC_NETWORK || 'testnet') as NetworkType

// Contract IDs from environment (testnet deployment - April 2026)
const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID || '0x4ec3ecc05750428464c7c60ce69b102bc0baa602da8f4918dfece5de08924c5e'
const COLLECTION_ID = process.env.NEXT_PUBLIC_COLLECTION_ID || '0x3be128f636308cb5557c4a3e58ea16aac40ba0e0a95ad18f49dfd6bc4775f048'
const KAWSAY_TREASURY_ID = process.env.NEXT_PUBLIC_KAWSAY_TREASURY_ID || '0x367aa7be6d8b9fd8846f1b6920bfb31eea373dbe3320f36d17c4603046977731'
// MintTracker ID - shared object for per-wallet mint limits
const MINT_TRACKER_ID = process.env.NEXT_PUBLIC_MINT_TRACKER_ID || '0x38c376ecc0319b1cfbcb018a324834a93c4c8a19d59c6ed3b4ebd92b66d7b7e3'
// CalendarState ID - calendar module uses pure functions, no shared state (calculations are local)
const CALENDAR_STATE_ID = process.env.NEXT_PUBLIC_CALENDAR_STATE_ID || '0x0'
// Phase 5 Shared Object IDs
const POPULATION_STATE_ID = process.env.NEXT_PUBLIC_POPULATION_STATE_ID || '0xe02d8b1debed1b650293b85d9d0ccfd683ca20288743e4d4b9fa48fdd9658aa3'
const DISEASE_STATE_ID = process.env.NEXT_PUBLIC_DISEASE_STATE_ID || '0xfd6ca902048751a1129e0532a7526e280339e652b58fe492a38aff7f485c86ae'
const CODEX_STATE_ID = process.env.NEXT_PUBLIC_CODEX_STATE_ID || '0x6be6e0ce8c5db72191531f465e7ec4d457f9de3722120fcef06e2fbf4ffe85e5'
const TIME_TRAVEL_STATE_ID = process.env.NEXT_PUBLIC_TIME_TRAVEL_STATE_ID || '0x047eb56b36596c1914374e0938995f15837c0063e06d834c86ebac1246379542'
const REBIRTH_STATE_ID = process.env.NEXT_PUBLIC_REBIRTH_STATE_ID || '0x98bee8bd32e4e973fbcbc8141dca3be96cb68ef5311c02f817bde0a035a53726'
const EPIGENETICS_STATE_ID = process.env.NEXT_PUBLIC_EPIGENETICS_STATE_ID || '0xf61cdf916eb1a72977d84f6a7b0a9c166c3175e6c345289e44c0202546cc9c1e'
// Marketplace Shared Objects (created via setup functions after deployment)
const PROTOCOL_TREASURY_ID = process.env.NEXT_PUBLIC_PROTOCOL_TREASURY_ID || '0xcf5cb3b3b4d3ba47f6ee1bab04642764faf9fab34af54525afc47c6852f69fdb'
const ROYALTY_TREASURY_ID = process.env.NEXT_PUBLIC_ROYALTY_TREASURY_ID || '0xa555fea7d0562a731f0c348a8d7ff10215a9067c3d00d72d333eac47cb7008b3'
// TransferPolicy created via setup_transfer_policy (April 2026 deployment)
const TRANSFER_POLICY_ID = process.env.NEXT_PUBLIC_TRANSFER_POLICY_ID || '0x5447ff1ee5fffb30db5cde98da7e2d84cd59eab089939e052afc25582e576cdd'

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
