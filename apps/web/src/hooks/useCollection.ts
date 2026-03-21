'use client'

import { useQuery } from '@tanstack/react-query'
import { getObject } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'

export interface CollectionData {
  currentSupply: number
  maxSupply: number
  mintPrice: string
  mintingActive: boolean
  name: string
  description: string
  lineageCounts: {
    altus: number
    umbra: number
    ignis: number
    lotus: number
    amaru: number
  }
}

export function useCollection() {
  return useQuery({
    queryKey: ['collection'],
    queryFn: async (): Promise<CollectionData> => {
      const response = await getObject(CONTRACTS.COLLECTION_ID)
      const fields = response.data.content?.fields

      if (!fields) {
        throw new Error('Invalid collection data')
      }

      return {
        currentSupply: Number(fields.current_supply ?? 0),
        maxSupply: Number(fields.max_supply ?? 3333),
        mintPrice: String(fields.mint_price ?? '1000000000'),
        mintingActive: Boolean(fields.minting_active),
        name: String(fields.name ?? ''),
        description: String(fields.description ?? ''),
        lineageCounts: {
          altus: Number(fields.altus_minted ?? 0),
          umbra: Number(fields.umbra_minted ?? 0),
          ignis: Number(fields.ignis_minted ?? 0),
          lotus: Number(fields.lotus_minted ?? 0),
          amaru: Number(fields.amaru_minted ?? 0),
        },
      }
    },
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000, // Match staleTime for consistent data freshness
  })
}
