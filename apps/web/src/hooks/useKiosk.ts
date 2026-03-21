'use client'

import { useState, useCallback, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useDAppKit, useCurrentAccount } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { getOwnedObjects, getObject, queryEvents } from '@/lib/sui-client'
import { CONTRACTS } from '@/config/contracts'

// Fee constants (matching contract)
export const KIOSK_FEES = {
  ROYALTY_BPS: 200,         // 2% creator royalty
  PROTOCOL_FEE_BPS: 100,    // 1% protocol fee
  TOTAL_FEE_BPS: 300,       // 3% total
  MIN_ROYALTY_MIST: 1_000_000,      // 0.001 SUI
  MIN_PROTOCOL_FEE_MIST: 1_000_000, // 0.001 SUI
  BPS_DENOMINATOR: 10_000,
} as const

export type KioskState = 'idle' | 'confirming' | 'signing' | 'pending' | 'success' | 'error'

export interface Listing {
  guardianId: string
  kioskId: string
  price: bigint
  seller: string
  listedAt: number
}

export interface KioskInfo {
  kioskId: string
  owner: string
  itemCount: number
  profits: bigint
}

interface UseKioskOptions {
  onSuccess?: (digest: string) => void
  onError?: (error: Error) => void
}

// ===== Fee Calculation Functions =====

/**
 * Calculate creator royalty (2%)
 */
export function calculateRoyalty(price: bigint): bigint {
  const royalty = (price * BigInt(KIOSK_FEES.ROYALTY_BPS)) / BigInt(KIOSK_FEES.BPS_DENOMINATOR)
  return royalty > BigInt(KIOSK_FEES.MIN_ROYALTY_MIST) ? royalty : BigInt(KIOSK_FEES.MIN_ROYALTY_MIST)
}

/**
 * Calculate protocol fee (1%)
 */
export function calculateProtocolFee(price: bigint): bigint {
  const fee = (price * BigInt(KIOSK_FEES.PROTOCOL_FEE_BPS)) / BigInt(KIOSK_FEES.BPS_DENOMINATOR)
  return fee > BigInt(KIOSK_FEES.MIN_PROTOCOL_FEE_MIST) ? fee : BigInt(KIOSK_FEES.MIN_PROTOCOL_FEE_MIST)
}

/**
 * Calculate total fees for a purchase
 */
export function calculateTotalFees(price: bigint): { royalty: bigint; protocolFee: bigint; total: bigint } {
  const royalty = calculateRoyalty(price)
  const protocolFee = calculateProtocolFee(price)
  return {
    royalty,
    protocolFee,
    total: royalty + protocolFee,
  }
}

/**
 * Format price to human readable SUI
 */
export function formatSuiPrice(mist: bigint): string {
  const sui = Number(mist) / 1_000_000_000
  return sui.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })
}

// ===== Hooks =====

/**
 * Hook to fetch user's kiosk
 */
export function useMyKiosk(address: string | undefined) {
  return useQuery({
    queryKey: ['my-kiosk', address],
    queryFn: async (): Promise<KioskInfo | null> => {
      if (!address) return null

      try {
        // Query for kiosk objects owned by the user
        const response = await getOwnedObjects(
          address,
          '0x2::kiosk::Kiosk'
        )

        if (response.data.length === 0) return null

        // Get the first kiosk
        const kioskData = response.data[0].data
        if (!kioskData?.objectId) return null

        const kioskDetails = await getObject(kioskData.objectId)
        const fields = kioskDetails.data?.content?.fields as Record<string, unknown>

        return {
          kioskId: kioskData.objectId,
          owner: address,
          itemCount: Number(fields?.item_count ?? 0),
          profits: BigInt(String(fields?.profits ?? 0)),
        }
      } catch (error) {
        console.error('Failed to fetch kiosk:', error)
        return null
      }
    },
    enabled: !!address,
    staleTime: 30 * 1000,
  })
}

/**
 * Hook to fetch all marketplace listings
 */
export function useMarketplaceListings(limit = 50) {
  return useQuery({
    queryKey: ['marketplace-listings', limit],
    queryFn: async (): Promise<Listing[]> => {
      try {
        // Query listing events
        const events = await queryEvents(
          CONTRACTS.PACKAGE_ID,
          'kiosk::GuardianListed',
          limit
        )

        // Parse listings from events
        const listings: Listing[] = events.data
          .map((event) => {
            const parsed = event.parsedJson as {
              guardian_id?: string
              kiosk_id?: string
              price?: string
              seller?: string
            }
            if (!parsed?.guardian_id || !parsed?.price) return null
            // Event object may have timestampMs at runtime
            const eventWithTime = event as typeof event & { timestampMs?: number | string }
            return {
              guardianId: parsed.guardian_id,
              kioskId: parsed.kiosk_id || '',
              price: BigInt(parsed.price),
              seller: parsed.seller || '',
              listedAt: eventWithTime.timestampMs ? Number(eventWithTime.timestampMs) : 0,
            }
          })
          .filter((l): l is Listing => l !== null)

        // Filter out delisted items by checking delisting events
        const delistEvents = await queryEvents(
          CONTRACTS.PACKAGE_ID,
          'kiosk::GuardianDelisted',
          limit
        )

        const delistedIds = new Set(
          delistEvents.data
            .map((e) => (e.parsedJson as { guardian_id?: string })?.guardian_id)
            .filter(Boolean)
        )

        return listings.filter((l) => !delistedIds.has(l.guardianId))
      } catch (error) {
        console.error('Failed to fetch listings:', error)
        return []
      }
    },
    staleTime: 30 * 1000,
  })
}

/**
 * Hook for kiosk operations (list, delist, purchase)
 */
export function useKiosk(options: UseKioskOptions = {}) {
  const { onSuccess, onError } = options
  const queryClient = useQueryClient()
  const dAppKit = useDAppKit()
  const account = useCurrentAccount()
  const [state, setState] = useState<KioskState>('idle')
  const [error, setError] = useState<string | null>(null)
  const operationIdRef = useRef(0)

  const invalidateQueries = useCallback(() => {
    if (account?.address) {
      queryClient.invalidateQueries({ queryKey: ['my-kiosk', account.address] })
      queryClient.invalidateQueries({ queryKey: ['my-guardians', account.address] })
      queryClient.invalidateQueries({ queryKey: ['marketplace-listings'] })
    }
  }, [queryClient, account?.address])

  /**
   * Create a new kiosk for the user
   */
  const createKiosk = useCallback(
    async (): Promise<string | null> => {
      if (!account?.address) {
        setState('error')
        setError('Wallet not connected')
        onError?.(new Error('Wallet not connected'))
        return null
      }

      const currentOpId = ++operationIdRef.current
      setState('signing')
      setError(null)

      try {
        const tx = new Transaction()

        // Create kiosk using the SUI framework
        tx.moveCall({
          target: '0x2::kiosk::new',
          arguments: [],
        })

        setState('pending')
        const response = await dAppKit.signAndExecuteTransaction({ transaction: tx })

        if (operationIdRef.current !== currentOpId) return null

        const digest = response.$kind === 'Transaction'
          ? response.Transaction.digest
          : response.FailedTransaction?.digest

        if (!digest) throw new Error('Transaction failed')

        setState('success')
        invalidateQueries()
        onSuccess?.(digest)
        return digest
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return null
        const errorMessage = err instanceof Error ? err.message : 'Failed to create kiosk'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return null
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  /**
   * List a Guardian for sale
   */
  const listGuardian = useCallback(
    async (kioskId: string, guardianId: string, price: bigint): Promise<boolean> => {
      if (!account?.address) {
        setState('error')
        setError('Wallet not connected')
        onError?.(new Error('Wallet not connected'))
        return false
      }

      const currentOpId = ++operationIdRef.current
      setState('signing')
      setError(null)

      try {
        const tx = new Transaction()

        // First place the Guardian in the kiosk, then list it
        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.KIOSK}::list_guardian`,
          arguments: [
            tx.object(kioskId),
            tx.object(guardianId + '::KioskOwnerCap'), // KioskOwnerCap
            tx.pure.address(guardianId),
            tx.pure.u64(price.toString()),
          ],
        })

        setState('pending')
        const response = await dAppKit.signAndExecuteTransaction({ transaction: tx })

        if (operationIdRef.current !== currentOpId) return false

        const digest = response.$kind === 'Transaction'
          ? response.Transaction.digest
          : response.FailedTransaction?.digest

        if (!digest) throw new Error('Transaction failed')

        setState('success')
        invalidateQueries()
        onSuccess?.(digest)
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to list Guardian'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  /**
   * Delist a Guardian from sale
   */
  const delistGuardian = useCallback(
    async (kioskId: string, guardianId: string): Promise<boolean> => {
      if (!account?.address) {
        setState('error')
        setError('Wallet not connected')
        onError?.(new Error('Wallet not connected'))
        return false
      }

      const currentOpId = ++operationIdRef.current
      setState('signing')
      setError(null)

      try {
        const tx = new Transaction()

        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.KIOSK}::delist_guardian`,
          arguments: [
            tx.object(kioskId),
            tx.object(kioskId + '::KioskOwnerCap'),
            tx.pure.address(guardianId),
          ],
        })

        setState('pending')
        const response = await dAppKit.signAndExecuteTransaction({ transaction: tx })

        if (operationIdRef.current !== currentOpId) return false

        const digest = response.$kind === 'Transaction'
          ? response.Transaction.digest
          : response.FailedTransaction?.digest

        if (!digest) throw new Error('Transaction failed')

        setState('success')
        invalidateQueries()
        onSuccess?.(digest)
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to delist Guardian'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  /**
   * Purchase a Guardian from a kiosk
   * Requires price + royalty + protocol fee
   */
  const purchaseGuardian = useCallback(
    async (
      kioskId: string,
      guardianId: string,
      price: bigint,
      paymentCoinId: string
    ): Promise<boolean> => {
      if (!account?.address) {
        setState('error')
        setError('Wallet not connected')
        onError?.(new Error('Wallet not connected'))
        return false
      }

      const currentOpId = ++operationIdRef.current
      setState('signing')
      setError(null)

      try {
        const fees = calculateTotalFees(price)
        const totalRequired = price + fees.total

        const tx = new Transaction()

        // Split payment coin for main payment, royalty, and protocol fee
        const [mainPayment, royaltyPayment, protocolPayment] = tx.splitCoins(
          tx.object(paymentCoinId),
          [price.toString(), fees.royalty.toString(), fees.protocolFee.toString()]
        )

        // Complete the sale with all payments
        tx.moveCall({
          target: `${CONTRACTS.PACKAGE_ID}::${CONTRACTS.MODULES.KIOSK}::complete_sale`,
          arguments: [
            tx.object(kioskId),
            tx.pure.address(guardianId),
            mainPayment,
            royaltyPayment,
            protocolPayment,
            // These would need to be passed - simplified for now
          ],
        })

        setState('pending')
        const response = await dAppKit.signAndExecuteTransaction({ transaction: tx })

        if (operationIdRef.current !== currentOpId) return false

        const digest = response.$kind === 'Transaction'
          ? response.Transaction.digest
          : response.FailedTransaction?.digest

        if (!digest) throw new Error('Transaction failed')

        setState('success')
        invalidateQueries()
        onSuccess?.(digest)
        return true
      } catch (err) {
        if (operationIdRef.current !== currentOpId) return false
        const errorMessage = err instanceof Error ? err.message : 'Failed to purchase Guardian'
        setState('error')
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return false
      }
    },
    [account, dAppKit, invalidateQueries, onSuccess, onError]
  )

  const reset = useCallback(() => {
    setState('idle')
    setError(null)
  }, [])

  return {
    // State
    state,
    error,
    isLoading: state === 'signing' || state === 'pending',
    isSuccess: state === 'success',
    isError: state === 'error',

    // Actions
    createKiosk,
    listGuardian,
    delistGuardian,
    purchaseGuardian,
    reset,
  }
}

// ===== Utility Functions =====

/**
 * Get fee breakdown for display
 */
export function getFeeBreakdown(price: bigint) {
  const fees = calculateTotalFees(price)
  return {
    price: formatSuiPrice(price),
    royalty: formatSuiPrice(fees.royalty),
    protocolFee: formatSuiPrice(fees.protocolFee),
    total: formatSuiPrice(price + fees.total),
    royaltyPercent: KIOSK_FEES.ROYALTY_BPS / 100,
    protocolFeePercent: KIOSK_FEES.PROTOCOL_FEE_BPS / 100,
  }
}
