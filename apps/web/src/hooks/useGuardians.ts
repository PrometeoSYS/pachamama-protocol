'use client'

import { useQuery } from '@tanstack/react-query'
import { getObject, getOwnedObjects, queryEvents, multiGetObjects } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'
import type { Guardian } from '@/types/guardian'
import { LINEAGE_MAP } from '@/types/guardian'

function parseGuardian(objectId: string, fields: Record<string, unknown>): Guardian {
  const dnaArray = fields.dna as number[] | undefined
  const dnaHex = dnaArray
    ? dnaArray.map((b: number) => b.toString(16).padStart(2, '0')).join('')
    : ''

  return {
    objectId,
    // Contract uses token_id, not number
    number: Number(fields.token_id ?? fields.number ?? 0),
    name: String(fields.name ?? ''),
    lineage: LINEAGE_MAP[Number(fields.lineage ?? 0)] ?? 'ALTUS',
    dna: dnaHex,
    birthTimestamp: Number(fields.birth_timestamp ?? 0),
    generation: Number(fields.generation ?? 0),
    // Contract uses parent1_id/parent2_id, not parent_a/parent_b
    parentA: fields.parent1_id ? String(fields.parent1_id) : null,
    parentB: fields.parent2_id ? String(fields.parent2_id) : null,
    kawsayGenerated: BigInt(String(fields.kawsay_generated ?? 0)),
    lastClaimTime: Number(fields.last_claim_time ?? fields.last_interaction ?? 0),
    isStaked: Boolean(fields.is_staked ?? fields.is_hibernating),
    evolutionStage: Number(fields.evolution_stage ?? fields.level ?? 0),
  }
}

export function useMyGuardians(address: string | undefined) {
  return useQuery({
    queryKey: ['my-guardians', address],
    queryFn: async (): Promise<Guardian[]> => {
      if (!address) return []

      const response = await getOwnedObjects(address, CONTRACTS.TYPES.GUARDIAN)

      return response.data
        .filter((obj): obj is typeof obj & { data: { content: { fields: Record<string, unknown> } } } =>
          obj.data?.content?.fields !== undefined
        )
        .map((obj) =>
          parseGuardian(
            obj.data.objectId,
            obj.data.content.fields as Record<string, unknown>
          )
        )
    },
    enabled: !!address,
    staleTime: 30 * 1000,
  })
}

export function useGuardian(objectId: string | undefined) {
  return useQuery({
    queryKey: ['guardian', objectId],
    queryFn: async (): Promise<Guardian | null> => {
      if (!objectId) return null

      const response = await getObject(objectId)
      const fields = response.data.content?.fields

      if (!fields) return null

      return parseGuardian(objectId, fields as Record<string, unknown>)
    },
    enabled: !!objectId,
    staleTime: 60 * 1000,
    retry: 2,
  })
}

export function useAllGuardians(limit = 50) {
  return useQuery({
    queryKey: ['all-guardians', limit],
    queryFn: async (): Promise<Guardian[]> => {
      // Query mint events to get guardian IDs
      const events = await queryEvents(
        CONTRACTS.PACKAGE_ID,
        'guardian::GuardianMinted',
        limit
      )

      const guardianIds = events.data
        .map((event) => event.parsedJson?.guardian_id as string)
        .filter(Boolean)

      if (guardianIds.length === 0) return []

      // Fetch all guardians
      const objects = await multiGetObjects(guardianIds)

      return objects
        .filter((obj): obj is typeof obj & { data: { objectId: string; content: { fields: Record<string, unknown> } } } =>
          obj.data?.content?.fields !== undefined
        )
        .map((obj) =>
          parseGuardian(
            obj.data.objectId,
            obj.data.content.fields as Record<string, unknown>
          )
        )
    },
    staleTime: 60 * 1000,
    retry: 2,
  })
}
