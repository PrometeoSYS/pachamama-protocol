/**
 * Centralized Configuration Exports
 * Import all config from '@/config'
 */

// Contract configuration
export {
  NETWORK,
  RPC_URL,
  CONTRACTS,
  COLLECTION,
  NETWORK_URLS,
} from './contracts'
export type { NetworkType } from './contracts'

// Lineage configuration
export {
  LINEAGES,
  LINEAGES_ARRAY,
  LINEAGE_NAMES,
  LINEAGE_FILTERS,
  getLineageById,
  getLineageByName,
  getLineageColor,
  getLineageIcon,
} from './lineages'
export type { LineageId, LineageConfig } from './lineages'

// Navigation configuration
export { NAV_LINKS, PRIMARY_NAV, SECONDARY_NAV, NAV_GROUPS, FOOTER_LINKS } from './navigation'
export type { NavLink, NavGroup } from './navigation'

// DNA traits configuration
export { DNA_TRAITS, DNA_TRAITS_ARRAY } from './dna'
export type { TraitConfig } from './dna'
