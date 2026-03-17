/**
 * Pachamama Protocol - Contract Configuration
 * Uses environment variables for deployment flexibility
 */

export type NetworkType = 'testnet' | 'mainnet'

// Network from environment (defaults to testnet)
export const NETWORK = (process.env.NEXT_PUBLIC_NETWORK || 'testnet') as NetworkType

// Contract IDs from environment (updated for secure mint deployment)
const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID || '0xd0a875c52c50934cb70c9a97f389309a29e6ab841e956812eae9ddf5b0ae9660'
const COLLECTION_ID = process.env.NEXT_PUBLIC_COLLECTION_ID || '0xef0822419d878204e1f8767a760ed06e49c1b0378624bb7c890413fcaade0d7e'
const KAWSAY_TREASURY_ID = process.env.NEXT_PUBLIC_KAWSAY_TREASURY_ID || '0xf3149ba2f7c7a8a210c89becc4cbba99111fe85df0c02a9ac281fc20a416d409'
// MintTracker ID - shared object for per-wallet mint limits
const MINT_TRACKER_ID = process.env.NEXT_PUBLIC_MINT_TRACKER_ID || '0xc96ddefa793bcdc61454d6513085a4be7317cc29de43890fef4769d61689df45'

// Network URLs
export const NETWORK_URLS: Record<NetworkType, string> = {
  testnet: process.env.NEXT_PUBLIC_RPC_TESTNET || 'https://fullnode.testnet.sui.io:443',
  mainnet: process.env.NEXT_PUBLIC_RPC_MAINNET || 'https://fullnode.mainnet.sui.io:443',
}

export const RPC_URL = NETWORK_URLS[NETWORK]

export const CONTRACTS = {
  // Package ID
  PACKAGE_ID,

  // Object IDs
  COLLECTION_ID,
  KAWSAY_TREASURY_ID,
  MINT_TRACKER_ID,
  ADMIN_CAP_ID: '0x4dccdf39dae0d4b92c8c041433521571d2b271f56167eb6cc995201a6e5250ea',

  // Module names
  MODULES: {
    GUARDIAN: 'guardian',
    KAWSAY: 'kawsay',
    BREEDING: 'breeding',
    CALENDAR: 'calendar',
    KIOSK: 'kiosk',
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
