// Collection & Guardians
export { useCollection, type CollectionData } from './useCollection'
export { useMyGuardians, useGuardian, useAllGuardians } from './useGuardians'

// Wallet
export { useWalletBalances, useSuiBalance, formatSui, formatKawsayCompact, formatTokenAmount } from './useWalletBalances'

// KAWSAY Token
export {
  useKawsayBalance,
  useKawsayTreasury,
  calculateDailyRate,
  calculateEstimatedEarnings,
  getStakingTierInfo,
  getGenerationMultiplier,
  getStreakBonusInfo,
  getLuckMultiplier,
  getEmissionMultiplier,
  getBreedingCost,
  formatKawsay,
  KAWSAY_COSTS,
  STAKING_BONUSES,
  STREAK_BONUSES,
  GENERATION_MULTIPLIERS,
  LUCK_TYPES,
  type KawsayTreasuryStats,
  type KawsayBalance,
} from './useKawsay'

// KAWSAY Claiming
export {
  useKawsayClaim,
  LINEAGE_IDS,
  getLineageId,
  type ClaimState,
} from './useKawsayClaim'

// KAWSAY Receipts & Records
export {
  useClaimReceipts,
  useStakingRecords,
  useGuardiansKawsayState,
  type ClaimReceipt,
  type StakingRecord,
  type GuardianKawsayState,
} from './useKawsayReceipts'

// Tinkuy (Breeding)
export {
  useTinkuy,
  RITUAL_TYPES,
  type TinkuyState,
} from './useTinkuy'

// Staking (Hibernation)
export {
  useStaking,
  getHibernationTierInfo,
  getTierColor,
  type StakingState,
} from './useStaking'

// Calendar
export {
  useCalendar,
  getPhaseInfo,
  getSeasonInfo,
  LUNAR_PHASES,
  SEASONS,
  PHASE_INFO,
  SEASON_INFO,
  type CalendarState,
} from './useCalendar'

// Navigation
export { useScrollSpy } from './useScrollSpy'

// Utility
export { useIsMounted } from './useIsMounted'

// Network Status
export {
  useNetworkStatus,
  NetworkError,
  type NetworkStatus,
} from './useNetworkStatus'

// ========== PHASE 5 MODULES ==========

// Population
export {
  usePopulation,
  getEraInfo as getPopulationEraInfo,
  calculateGrowthRate,
  isAtCapacity,
  POPULATION_ERAS,
  ERA_INFO as POPULATION_ERA_INFO,
  type PopulationState,
  type PopulationEra,
} from './usePopulation'

// Artifacts
export {
  useArtifacts,
  useArtifactActions,
  getRarityInfo,
  calculatePowerBonus,
  ARTIFACT_RARITY,
  RARITY_INFO,
  type Artifact,
  type ArtifactRarity,
  type ArtifactState,
} from './useArtifacts'

// Rebirth
export {
  useRebirth,
  getOutcomeInfo,
  calculateRebirthCost,
  isEligibleForRebirth,
  REBIRTH_OUTCOMES,
  OUTCOME_INFO,
  type RebirthOutcome,
  type RebirthState,
} from './useRebirth'

// Diseases
export {
  useGuardianHealth,
  useTreatment,
  getDiseaseInfo,
  getSeverityInfo,
  calculateTreatmentCost,
  isDiseasesCurable,
  DISEASE_TYPES,
  SEVERITY_LEVELS,
  DISEASE_INFO,
  SEVERITY_INFO,
  type Disease,
  type DiseaseType,
  type SeverityLevel,
  type GuardianHealth,
  type DiseaseState,
} from './useDiseases'

// Epigenetics
export {
  useEpigeneticProfile,
  useEpigeneticModification,
  getMutationInfo,
  getTargetInfo,
  calculateMutationCost,
  calculateMutationChance,
  MUTATION_TYPES,
  DNA_TARGETS,
  MUTATION_INFO,
  TARGET_INFO,
  type Mutation,
  type MutationType,
  type DnaTarget,
  type EpigeneticProfile,
  type EpigeneticState,
} from './useEpigenetics'

// Codex Kawsay
export {
  useCodexEntries,
  useCodexProgress,
  useCodexInteraction,
  getCategoryInfo,
  calculateSubmissionCost,
  calculateWisdomPoints,
  WISDOM_CATEGORIES,
  CATEGORY_INFO,
  type WisdomEntry,
  type WisdomCategory,
  type CodexProgress,
  type CodexState,
} from './useCodex'

// Time Travel
export {
  useTimeTravelRecord,
  useTimeTravel,
  getEraInfo as getTimeEraInfo,
  calculateTravelCost,
  calculateParadoxRisk,
  isEraAccessible,
  TIME_ERAS,
  ERA_INFO as TIME_ERA_INFO,
  type TimeEra,
  type TimeTravelRecord,
  type TemporalArtifact,
  type TimeTravelState,
} from './useTimeTravel'

// ========== MARKETPLACE ==========

// Kiosk (Marketplace)
export {
  useKiosk,
  useMyKiosk,
  useMarketplaceListings,
  calculateRoyalty,
  calculateProtocolFee,
  calculateTotalFees,
  formatSuiPrice,
  getFeeBreakdown,
  KIOSK_FEES,
  type KioskState,
  type Listing,
  type KioskInfo,
} from './useKiosk'

// Ownership History (Royalty Distribution)
export {
  useOwnershipHistory,
  useGuardianTransfers,
  calculateRoyaltyDistribution,
  calculateWeightedShares,
  getOwnerShareBps,
  formatRoyaltyAmount,
  OWNERSHIP_HISTORY,
  type RoyaltyShare,
  type OwnershipRecord,
  type TransferEvent,
} from './useOwnershipHistory'

// Affirmations (Wisdom System)
export {
  useAffirmations,
  getLineageAffirmation,
  getTraditionAffirmation,
  getTraditionFrequency,
  getContributionReward,
  getTraditionName,
  getContributionTypeName,
  getAllTraditions,
  AFFIRMATIONS,
  type TraditionId,
  type ContributionType,
} from './useAffirmations'
