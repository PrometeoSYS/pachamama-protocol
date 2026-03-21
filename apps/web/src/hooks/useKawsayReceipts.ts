'use client'

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getOwnedObjects } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'

export interface ClaimReceipt {
  objectId: string
  guardianId: string
  lastClaimEpoch: number
  totalClaimed: bigint
  claimCount: number
  currentStreak: number
  longestStreak: number
}

export interface StakingRecord {
  objectId: string
  guardianId: string
  stakingStartEpoch: number
  totalEpochsStaked: number
  isActive: boolean
  bonusTier: number
}

export interface GuardianKawsayState {
  guardianId: string
  claimReceipt: ClaimReceipt | null
  stakingRecord: StakingRecord | null
  canClaim: boolean
  needsInitialization: boolean
}

/**
 * Parse ClaimReceipt from on-chain object fields
 */
function parseClaimReceipt(objectId: string, fields: Record<string, unknown>): ClaimReceipt {
  return {
    objectId,
    guardianId: String(fields.guardian_id || ''),
    lastClaimEpoch: Number(fields.last_claim_epoch) || 0,
    totalClaimed: BigInt(String(fields.total_claimed || '0')),
    claimCount: Number(fields.claim_count) || 0,
    currentStreak: Number(fields.current_streak) || 0,
    longestStreak: Number(fields.longest_streak) || 0,
  }
}

/**
 * Parse StakingRecord from on-chain object fields
 */
function parseStakingRecord(objectId: string, fields: Record<string, unknown>): StakingRecord {
  return {
    objectId,
    guardianId: String(fields.guardian_id || ''),
    stakingStartEpoch: Number(fields.staking_start_epoch) || 0,
    totalEpochsStaked: Number(fields.total_epochs_staked) || 0,
    isActive: Boolean(fields.is_active),
    bonusTier: Number(fields.current_bonus_tier) || 0,
  }
}

/**
 * Hook to fetch ClaimReceipts owned by a user
 */
export function useClaimReceipts(ownerAddress?: string) {
  return useQuery({
    queryKey: ['claim-receipts', ownerAddress],
    queryFn: async (): Promise<ClaimReceipt[]> => {
      if (!ownerAddress) return []

      const response = await getOwnedObjects(
        ownerAddress,
        `${CONTRACTS.PACKAGE_ID}::kawsay::ClaimReceipt`
      )

      return response.data
        .filter((obj): obj is typeof obj & { data: { objectId: string; content: { fields: Record<string, unknown> } } } =>
          obj.data?.content?.fields !== undefined
        )
        .map(obj => parseClaimReceipt(
          obj.data.objectId,
          obj.data.content.fields
        ))
    },
    enabled: !!ownerAddress,
    staleTime: 30 * 1000,
    retry: 2,
  })
}

/**
 * Hook to fetch StakingRecords owned by a user
 */
export function useStakingRecords(ownerAddress?: string) {
  return useQuery({
    queryKey: ['staking-records', ownerAddress],
    queryFn: async (): Promise<StakingRecord[]> => {
      if (!ownerAddress) return []

      const response = await getOwnedObjects(
        ownerAddress,
        `${CONTRACTS.PACKAGE_ID}::kawsay::StakingRecord`
      )

      return response.data
        .filter((obj): obj is typeof obj & { data: { objectId: string; content: { fields: Record<string, unknown> } } } =>
          obj.data?.content?.fields !== undefined
        )
        .map(obj => parseStakingRecord(
          obj.data.objectId,
          obj.data.content.fields
        ))
    },
    enabled: !!ownerAddress,
    staleTime: 30 * 1000,
    retry: 2
  })
}

/**
 * Hook to get KAWSAY state for all user's Guardians
 * Matches ClaimReceipts and StakingRecords to Guardians by guardian_id
 */
export function useGuardiansKawsayState(
  ownerAddress?: string,
  guardianIds?: string[]
) {
  const { data: claimReceipts, isLoading: receiptsLoading } = useClaimReceipts(ownerAddress)
  const { data: stakingRecords, isLoading: recordsLoading } = useStakingRecords(ownerAddress)

  const isLoading = receiptsLoading || recordsLoading

  // Memoize lookup maps to prevent recreation on every render
  const receiptsByGuardian = useMemo(() => {
    const map = new Map<string, ClaimReceipt>()
    claimReceipts?.forEach(receipt => {
      map.set(receipt.guardianId, receipt)
    })
    return map
  }, [claimReceipts])

  const recordsByGuardian = useMemo(() => {
    const map = new Map<string, StakingRecord>()
    stakingRecords?.forEach(record => {
      map.set(record.guardianId, record)
    })
    return map
  }, [stakingRecords])

  // Memoize state for each Guardian
  const kawsayStates = useMemo((): GuardianKawsayState[] => {
    return (guardianIds || []).map(guardianId => {
      const claimReceipt = receiptsByGuardian.get(guardianId) || null
      const stakingRecord = recordsByGuardian.get(guardianId) || null

      return {
        guardianId,
        claimReceipt,
        stakingRecord,
        canClaim: claimReceipt !== null && stakingRecord !== null,
        needsInitialization: claimReceipt === null || stakingRecord === null,
      }
    })
  }, [guardianIds, receiptsByGuardian, recordsByGuardian])

  return {
    data: kawsayStates,
    isLoading,
    receiptsByGuardian,
    recordsByGuardian,
  }
}
