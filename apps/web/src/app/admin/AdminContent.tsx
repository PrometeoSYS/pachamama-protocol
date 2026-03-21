'use client'

import { useState, useMemo, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useCurrentAccount, useDAppKit, useCurrentClient } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { CONTRACTS } from '@/config'
import { getTransactionBlock, getOwnedObjects } from '@/lib/sui-client'
import { getExplorerUrl } from '@/lib/utils'
import { PixelButton, PixelCard, PixelInput, PixelBadge } from '@/components/ui/pixel'
import { WalletButton } from '@/components/layout/WalletButton'
import { useMyGuardians } from '@/hooks/useGuardians'
import { useCollection } from '@/hooks/useCollection'
import { useIsMounted } from '@/hooks/useIsMounted'
import type { Guardian } from '@/types/guardian'
import Link from 'next/link'

// ========== CONSTANTS ==========
const SUI_RANDOM_OBJECT = '0x0000000000000000000000000000000000000000000000000000000000000008'
const CLOCK_OBJECT = '0x0000000000000000000000000000000000000000000000000000000000000006'

// AdminCap type strings for ownership check
const ADMIN_CAP_TYPE = `${CONTRACTS.PACKAGE_ID}::guardian::AdminCap`

// Lineage IDs matching contract
const LINEAGE_NAMES = ['ALTUS', 'UMBRA', 'IGNIS', 'LOTUS', 'AMARU'] as const
const LINEAGE_EMOJIS: Record<string, string> = {
  'ALTUS': '🌤️', 'UMBRA': '🌙', 'IGNIS': '🔥', 'LOTUS': '🌸', 'AMARU': '🐍'
}

// Ritual types for breeding
const RITUAL_TYPES = [
  { id: 0, name: 'None', bonus: '0%' },
  { id: 1, name: 'Pachamama', bonus: '+10%' },
  { id: 2, name: 'Inti', bonus: '+15%' },
  { id: 3, name: 'Quilla', bonus: '+20%' },
  { id: 4, name: 'Viracocha', bonus: '+50%' },
] as const

type TxState = 'idle' | 'signing' | 'pending' | 'success' | 'error'
type TabCategory = 'public' | 'admin' | 'history'

interface TxLog {
  id: string
  action: string
  status: 'success' | 'error'
  digest?: string
  message: string
  timestamp: Date
}

// ========== PANEL CONFIGURATION ==========
interface PanelConfig {
  id: string
  title: string
  icon: string
  description: string
  category: 'public' | 'admin'
}

const PANELS: PanelConfig[] = [
  // Public functions
  { id: 'mint', title: 'Mint', icon: '🎯', description: 'Create new Guardians', category: 'public' },
  { id: 'kawsay-init', title: 'KAWSAY Init', icon: '✨', description: 'Initialize tracking', category: 'public' },
  { id: 'claim-kawsay', title: 'Claim KAWSAY', icon: '💎', description: 'Harvest tokens', category: 'public' },
  { id: 'hibernation', title: 'Hibernation', icon: '😴', description: 'Start/End sleep', category: 'public' },
  { id: 'tinkuy', title: 'Tinkuy', icon: '💕', description: 'Breed Guardians', category: 'public' },
  // Admin functions (require AdminCap)
  { id: 'admin-mint', title: 'Admin Mint', icon: '👑', description: 'Mint without limits', category: 'admin' },
  { id: 'level-up', title: 'Level Up', icon: '⬆️', description: 'Set guardian level', category: 'admin' },
  { id: 'toggle-minting', title: 'Toggle Mint', icon: '🔒', description: 'Enable/disable minting', category: 'admin' },
  { id: 'set-price', title: 'Set Price', icon: '💰', description: 'Change mint price', category: 'admin' },
  { id: 'advance-calendar', title: 'Calendar', icon: '📅', description: 'Advance time', category: 'admin' },
  { id: 'population', title: 'Population', icon: '🌍', description: 'Supay/Pachakuti', category: 'admin' },
]

// ========== CUSTOM HOOKS ==========

/**
 * Hook to check if current wallet owns AdminCap
 * Following SUI Capability Pattern best practice
 */
function useHasAdminCap() {
  const account = useCurrentAccount()

  const { data: ownedObjects } = useQuery({
    queryKey: ['adminCap', account?.address],
    queryFn: async () => {
      if (!account?.address) return null
      return getOwnedObjects(account.address, ADMIN_CAP_TYPE)
    },
    enabled: !!account?.address,
    staleTime: 30000,
  })

  return useMemo(() => {
    if (!ownedObjects?.data || ownedObjects.data.length === 0) {
      return { hasAdminCap: false, adminCapId: null }
    }
    const adminCap = ownedObjects.data[0]
    return {
      hasAdminCap: !!adminCap,
      adminCapId: adminCap?.data?.objectId || null,
    }
  }, [ownedObjects])
}

// ========== DEBUG HELPER ==========
const debugLog = (...args: unknown[]) => {
  if (process.env.NODE_ENV === 'development') {
    console.log('[Admin]', ...args);
  }
};

// ========== MAIN COMPONENT ==========
export function AdminContent() {
  const isMounted = useIsMounted()
  const account = useCurrentAccount()
  const dAppKit = useDAppKit()
  const suiClient = useCurrentClient()
  const { data: guardians, refetch: refetchGuardians } = useMyGuardians(account?.address)
  const { data: collection, refetch: refetchCollection } = useCollection()
  const { hasAdminCap, adminCapId } = useHasAdminCap()

  // UI State
  const [activeTab, setActiveTab] = useState<TabCategory>('public')
  const [activePanel, setActivePanel] = useState('mint')
  const [txState, setTxState] = useState<TxState>('idle')
  const [txLogs, setTxLogs] = useState<TxLog[]>([])

  // Form State
  const [guardianName, setGuardianName] = useState('')
  const [selectedGuardian, setSelectedGuardian] = useState('')
  const [parentA, setParentA] = useState('')
  const [parentB, setParentB] = useState('')
  const [ritualType, setRitualType] = useState(0)
  const [selectedLineage, setSelectedLineage] = useState(0)
  const [mintPrice, setMintPrice] = useState('1')
  const [levelToSet, setLevelToSet] = useState(3)
  const [xpToAdd, setXpToAdd] = useState(1000)

  // Filter panels by category
  const publicPanels = PANELS.filter(p => p.category === 'public')
  const adminPanels = PANELS.filter(p => p.category === 'admin')

  // ========== TRANSACTION EXECUTION ==========
  const addLog = useCallback((log: Omit<TxLog, 'id' | 'timestamp'>) => {
    setTxLogs(prev => [{
      ...log,
      id: crypto.randomUUID(),
      timestamp: new Date(),
    }, ...prev].slice(0, 20))
  }, [])

  const executeTransaction = useCallback(async (
    tx: Transaction,
    actionName: string
  ): Promise<{ success: boolean; digest?: string }> => {
    let step = 'init'
    try {
      // Verify wallet is connected
      if (!account?.address) {
        throw new Error('Wallet not connected')
      }

      // Verify SUI client is available
      if (!suiClient) {
        throw new Error('SUI client not initialized')
      }

      // Set sender explicitly (required for simulation and some wallets)
      tx.setSender(account.address)

      // Step 0: Simulate transaction first to catch errors early
      step = 'simulating'
      setTxState('signing')
      debugLog(`${actionName}: Simulating transaction...`)
      addLog({ action: actionName, status: 'success', message: '🔍 Simulating transaction...' })

      try {
        // Simulate the transaction using SDK v2.8.0 method
        const simResult = await suiClient.simulateTransaction({
          transaction: tx,
          include: {
            effects: true,
            balanceChanges: true,
          },
        })

        debugLog(`${actionName}: Simulation result:`, simResult)

        // Check if simulation failed
        if (simResult.$kind === 'FailedTransaction') {
          const failedTx = simResult.FailedTransaction
          console.error(`[Admin] ${actionName}: Simulation failed:`, JSON.stringify(failedTx, null, 2))

          // Extract error message from status - handle SDK v2.8.0 structure
          interface MoveAbortError {
            $kind: 'MoveAbort'
            message?: string
            MoveAbort?: {
              abortCode: string
              location?: {
                package: string
                module: string
                function: number
                functionName?: string
              }
            }
          }

          const status = failedTx?.status as {
            success?: boolean
            error?: string | MoveAbortError
          } | undefined

          let errorMsg = 'Unknown simulation error'

          // Abort codes from guardian.move (lines 19-35)
          const abortMessages: Record<string, string> = {
            '0': 'Invalid lineage (EInvalidLineage)',
            '1': 'Invalid element (EInvalidElement)',
            '2': 'Not authorized (ENotAuthorized)',
            '3': 'Max supply reached - collection sold out (EMaxSupplyReached)',
            '4': 'Lineage supply reached (ELineageSupplyReached)',
            '5': 'Minting not active (EMintingNotActive)',
            '6': 'Invalid level (EInvalidLevel)',
            '7': 'Guardian is hibernating (EGuardianHibernating)',
            '8': 'Insufficient payment (EInsufficientPayment)',
            '9': 'Max mints per wallet reached (EMaxMintsPerWallet)',
            '10': 'Mint cooldown active - wait before minting again (EMintCooldown)',
            '11': 'Already hibernating (EAlreadyHibernating)',
            '12': 'Not hibernating (ENotHibernating)',
            '13': 'Same guardian - cannot breed with self (ESameGuardian)',
            '14': 'Level too low (ELevelTooLow)',
            '15': 'Max generation reached (EMaxGenerationReached)',
            '16': 'Zero address not allowed (EZeroAddress)',
          }

          if (status?.error) {
            if (typeof status.error === 'string') {
              errorMsg = status.error
            } else if (typeof status.error === 'object') {
              // Check for MoveAbort with structured data (preferred)
              if (status.error.$kind === 'MoveAbort' && status.error.MoveAbort?.abortCode) {
                const abortCode = status.error.MoveAbort.abortCode
                const functionName = status.error.MoveAbort.location?.functionName || 'unknown'
                const moduleName = status.error.MoveAbort.location?.module || 'unknown'
                errorMsg = abortMessages[abortCode] || `Move abort code ${abortCode} in ${moduleName}::${functionName}`
              }
              // Fallback to message field
              else if (status.error.message) {
                // Try to extract abort code from message using specific pattern
                const abortMatch = status.error.message.match(/abort code:\s*(\d+)/i)
                if (abortMatch) {
                  const abortCode = abortMatch[1]
                  errorMsg = abortMessages[abortCode] || `Move abort code: ${abortCode}`
                } else {
                  errorMsg = status.error.message
                }
              } else {
                errorMsg = JSON.stringify(status.error)
              }
            }
          }

          throw new Error(errorMsg)
        }

        // Log gas estimate from simulation
        const effects = simResult.Transaction?.effects
        if (effects?.gasUsed) {
          const gasUsed = effects.gasUsed
          const totalGas = BigInt(gasUsed.computationCost) + BigInt(gasUsed.storageCost) - BigInt(gasUsed.storageRebate)
          debugLog(`${actionName}: Estimated gas: ${totalGas} MIST`)
          addLog({ action: actionName, status: 'success', message: `⛽ Gas estimate: ${(Number(totalGas) / 1_000_000_000).toFixed(6)} SUI` })
        }

        // Check balance changes
        const balanceChanges = simResult.Transaction?.balanceChanges
        if (balanceChanges && balanceChanges.length > 0) {
          debugLog(`${actionName}: Balance changes:`, balanceChanges)
        }
      } catch (simError) {
        console.error(`[Admin] ${actionName}: Simulation error:`, simError)
        const simErrorMsg = simError instanceof Error ? simError.message : String(simError)

        // Extract Move abort info if present
        if (simErrorMsg.includes('MoveAbort') || simErrorMsg.includes('abort')) {
          throw new Error(`Move contract error: ${simErrorMsg}`)
        }
        // Check for common errors
        if (simErrorMsg.includes('InsufficientGas') || simErrorMsg.includes('gas')) {
          throw new Error(`Insufficient gas: ${simErrorMsg}`)
        }
        if (simErrorMsg.includes('InsufficientCoin') || simErrorMsg.includes('balance')) {
          throw new Error(`Insufficient balance: ${simErrorMsg}`)
        }
        throw new Error(`Simulation failed: ${simErrorMsg}`)
      }

      // Step 1: Request wallet signature (simulation passed)
      step = 'signing'
      debugLog(`${actionName}: Simulation passed! Requesting wallet signature...`)
      debugLog(`${actionName}: Sender:`, account.address)
      addLog({ action: actionName, status: 'success', message: '✅ Simulation passed! Waiting for wallet...' })

      // Step 2: Execute transaction
      step = 'executing'
      setTxState('pending')
      debugLog(`${actionName}: Executing transaction...`)

      let result
      try {
        result = await dAppKit.signAndExecuteTransaction({ transaction: tx })
      } catch (walletError) {
        // Extract more info from wallet error
        console.error(`[Admin] ${actionName}: Wallet SDK error:`, walletError)
        const err = walletError as Error & { cause?: unknown; details?: unknown; code?: string }
        const details = []
        if (err.message) details.push(`Message: ${err.message}`)
        if (err.cause) details.push(`Cause: ${JSON.stringify(err.cause)}`)
        if (err.details) details.push(`Details: ${JSON.stringify(err.details)}`)
        if (err.code) details.push(`Code: ${err.code}`)
        throw new Error(`Wallet error: ${details.join(' | ') || 'Unknown wallet error'}`)
      }
      debugLog(`${actionName}: Result kind:`, result.$kind, result)

      // Step 3: Check wallet response
      step = 'checking_wallet_response'
      if (result.$kind === 'FailedTransaction') {
        const failedTx = result.FailedTransaction
        console.error(`[Admin] ${actionName}: Wallet rejected`, failedTx)
        throw new Error(`Wallet rejected transaction`)
      }

      // Step 4: Extract digest
      step = 'extracting_digest'
      const digest = result.$kind === 'Transaction' ? result.Transaction.digest : null
      if (!digest) {
        console.error(`[Admin] ${actionName}: No digest in result`, result)
        throw new Error('No transaction digest received from wallet')
      }
      debugLog(`${actionName}: Got digest:`, digest)

      // Step 5: Verify on-chain
      step = 'verifying_onchain'
      debugLog(`${actionName}: Verifying on-chain...`)
      const txData = await getTransactionBlock(digest)
      const status = txData.effects?.status?.status
      const onChainError = txData.effects?.status?.error

      debugLog(`${actionName}: On-chain status:`, status, onChainError)

      if (status !== 'success') {
        const errorMsg = onChainError || 'Transaction failed on-chain (no error message)'
        console.error(`[Admin] ${actionName}: On-chain error:`, errorMsg, txData.effects)
        throw new Error(`On-chain: ${errorMsg}`)
      }

      // Step 6: Success
      step = 'success'
      setTxState('success')
      addLog({ action: actionName, status: 'success', digest, message: '✅ Transaction successful!' })
      debugLog(`${actionName}: SUCCESS!`, digest)

      // Refresh data
      refetchGuardians()
      refetchCollection()

      return { success: true, digest }
    } catch (error) {
      console.error(`[Admin] ${actionName} FAILED at step "${step}":`, error)

      let message = `[${step}] `
      if (error instanceof Error) {
        message += error.message
        // Check for nested error info
        const anyError = error as unknown as Record<string, unknown>
        if (anyError.cause) message += ` | Cause: ${JSON.stringify(anyError.cause)}`
        if (anyError.code) message += ` | Code: ${anyError.code}`
        if (anyError.data) message += ` | Data: ${JSON.stringify(anyError.data)}`
      } else if (typeof error === 'object' && error !== null) {
        message += JSON.stringify(error)
      } else {
        message += String(error)
      }

      setTxState('error')
      addLog({ action: actionName, status: 'error', message })
      return { success: false }
    }
  }, [account?.address, suiClient, dAppKit, addLog, refetchGuardians, refetchCollection])

  // ========== PUBLIC FUNCTIONS ==========

  /**
   * Public mint with SUI payment
   * Uses secure randomness for lineage selection
   */
  const handlePublicMint = async () => {
    // Log all parameters for debugging
    const params = {
      package: CONTRACTS.PACKAGE_ID,
      collection: CONTRACTS.COLLECTION_ID,
      mintTracker: CONTRACTS.MINT_TRACKER_ID,
      random: SUI_RANDOM_OBJECT,
      price: collection?.mintPrice ?? '1000000000',
      name: guardianName.trim() || 'Guardian',
    }
    debugLog('Public Mint params:', params)
    addLog({ action: 'Public Mint', status: 'success', message: `📋 Params: Collection=${params.collection.slice(0,10)}... Price=${params.price}` })

    const tx = new Transaction()
    const price = BigInt(params.price)
    const [payment] = tx.splitCoins(tx.gas, [price])

    tx.moveCall({
      target: `${params.package}::guardian::public_mint`,
      arguments: [
        tx.object(params.collection),
        tx.object(params.mintTracker),
        tx.object(params.random),
        payment,
        tx.pure.string(params.name),
      ],
    })

    const result = await executeTransaction(tx, 'Public Mint')
    if (result.success) setGuardianName('')
  }

  /**
   * Initialize KAWSAY tracking for a Guardian
   * Creates ClaimReceipt and StakingRecord objects
   */
  const handleInitializeKawsay = async () => {
    if (!selectedGuardian) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::kawsay::initialize_guardian_kawsay`,
      arguments: [
        tx.pure.address(selectedGuardian),
      ],
    })

    await executeTransaction(tx, 'Initialize KAWSAY')
  }

  /**
   * Start Guardian hibernation
   */
  const handleStartHibernation = async () => {
    if (!selectedGuardian) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::guardian::start_hibernation`,
      arguments: [
        tx.object(selectedGuardian),
      ],
    })

    await executeTransaction(tx, 'Start Hibernation')
  }

  /**
   * End Guardian hibernation
   */
  const handleEndHibernation = async () => {
    if (!selectedGuardian) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::guardian::end_hibernation`,
      arguments: [
        tx.object(selectedGuardian),
      ],
    })

    await executeTransaction(tx, 'End Hibernation')
  }

  /**
   * Initiate Tinkuy (breeding) between two Guardians
   * Requires: Level 3+, not hibernating, generation < 7
   */
  const handleInitiateTinkuy = async () => {
    if (!parentA || !parentB || parentA === parentB) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::guardian::initiate_tinkuy`,
      arguments: [
        tx.object(parentA),
        tx.object(parentB),
        tx.object(CONTRACTS.CALENDAR_STATE_ID),
        tx.object(SUI_RANDOM_OBJECT),
        tx.pure.u8(ritualType),
      ],
    })

    await executeTransaction(tx, `Initiate Tinkuy (Ritual: ${RITUAL_TYPES[ritualType].name})`)
  }

  // ========== ADMIN FUNCTIONS (Require AdminCap) ==========

  /**
   * Admin mint - free mint with specific lineage
   */
  const handleAdminMint = async () => {
    if (!adminCapId) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::guardian::admin_mint`,
      arguments: [
        tx.object(adminCapId),
        tx.object(CONTRACTS.COLLECTION_ID),
        tx.pure.u8(selectedLineage),
        tx.pure.address(account!.address),
      ],
    })

    await executeTransaction(tx, `Admin Mint (${LINEAGE_NAMES[selectedLineage]})`)
  }

  /**
   * Toggle minting on/off
   */
  const handleToggleMinting = async () => {
    if (!adminCapId) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::guardian::toggle_minting`,
      arguments: [
        tx.object(adminCapId),
        tx.object(CONTRACTS.COLLECTION_ID),
      ],
    })

    await executeTransaction(tx, collection?.mintingActive ? 'Pause Minting' : 'Enable Minting')
  }

  /**
   * Set new mint price
   */
  const handleSetMintPrice = async () => {
    if (!adminCapId) return
    const tx = new Transaction()
    const priceInMist = Math.floor(parseFloat(mintPrice) * 1_000_000_000)

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::guardian::set_mint_price`,
      arguments: [
        tx.object(adminCapId),
        tx.object(CONTRACTS.COLLECTION_ID),
        tx.pure.u64(priceInMist),
      ],
    })

    await executeTransaction(tx, `Set Price: ${mintPrice} SUI`)
  }

  /**
   * Admin level up - set guardian to specific level (for testing)
   */
  const handleAdminLevelUp = async (guardianId: string, newLevel: number) => {
    if (!adminCapId || !guardianId) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::guardian::admin_level_up`,
      arguments: [
        tx.object(adminCapId),
        tx.object(guardianId),
        tx.pure.u64(newLevel),
      ],
    })

    await executeTransaction(tx, `Level Up to ${newLevel}`)
  }

  /**
   * Admin add XP - add experience points (for testing)
   */
  const handleAdminAddXP = async (guardianId: string, xpAmount: number) => {
    if (!adminCapId || !guardianId) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::guardian::admin_add_xp`,
      arguments: [
        tx.object(adminCapId),
        tx.object(guardianId),
        tx.pure.u64(xpAmount),
      ],
    })

    await executeTransaction(tx, `Add ${xpAmount} XP`)
  }

  /**
   * Claim KAWSAY - harvest accumulated tokens
   * Requires: ClaimReceipt and StakingRecord (from initialize)
   */
  const handleClaimKawsay = async (
    guardianId: string,
    receiptId: string,
    stakingRecordId: string,
    lineage: number,
    level: number,
    isHibernating: boolean
  ) => {
    if (!receiptId || !stakingRecordId) {
      addLog({ action: 'Claim KAWSAY', status: 'error', message: 'Missing ClaimReceipt or StakingRecord. Initialize KAWSAY first.' })
      return
    }
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::kawsay::claim_kawsay_entry`,
      arguments: [
        tx.object(CONTRACTS.KAWSAY_TREASURY_ID),
        tx.object(receiptId),
        tx.object(stakingRecordId),
        tx.pure.u8(lineage),
        tx.pure.u64(level),
        tx.pure.bool(isHibernating),
      ],
    })

    await executeTransaction(tx, 'Claim KAWSAY')
  }

  /**
   * Advance Calendar - update time-based state (admin)
   */
  const handleAdvanceCalendar = async () => {
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::calendar::advance_calendar`,
      arguments: [
        tx.object(CONTRACTS.CALENDAR_STATE_ID),
      ],
    })

    await executeTransaction(tx, 'Advance Calendar')
  }

  /**
   * Toggle Supay - enable/disable Supay hunting system
   */
  const handleToggleSupay = async (enabled: boolean) => {
    if (!adminCapId) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::population::toggle_supay`,
      arguments: [
        tx.object(adminCapId),
        tx.object(CONTRACTS.POPULATION_STATE_ID),
        tx.pure.bool(enabled),
      ],
    })

    await executeTransaction(tx, `${enabled ? 'Enable' : 'Disable'} Supay`)
  }

  /**
   * Toggle Pachakuti - enable/disable cataclysmic events
   */
  const handleTogglePachakuti = async (enabled: boolean) => {
    if (!adminCapId) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::population::toggle_pachakuti`,
      arguments: [
        tx.object(adminCapId),
        tx.object(CONTRACTS.POPULATION_STATE_ID),
        tx.pure.bool(enabled),
      ],
    })

    await executeTransaction(tx, `${enabled ? 'Enable' : 'Disable'} Pachakuti`)
  }

  /**
   * Start Supay Hunt - initiate a demon hunting event
   */
  const handleStartSupayHunt = async () => {
    if (!adminCapId) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::population::start_supay_hunt`,
      arguments: [
        tx.object(adminCapId),
        tx.object(CONTRACTS.POPULATION_STATE_ID),
        tx.object(CLOCK_OBJECT),
      ],
    })

    await executeTransaction(tx, 'Start Supay Hunt')
  }

  /**
   * Execute Pachakuti - trigger a cataclysmic world reset event
   */
  const handleExecutePachakuti = async (season: number, affectedCount: number) => {
    if (!adminCapId) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${CONTRACTS.PACKAGE_ID}::population::execute_pachakuti`,
      arguments: [
        tx.object(adminCapId),
        tx.object(CONTRACTS.POPULATION_STATE_ID),
        tx.pure.u8(season),
        tx.pure.u64(affectedCount),
        tx.object(SUI_RANDOM_OBJECT),
        tx.object(CLOCK_OBJECT),
      ],
    })

    await executeTransaction(tx, `Execute Pachakuti (Season ${season})`)
  }

  // ========== RENDER HELPERS ==========

  if (!isMounted) {
    return (
      <div className="text-center py-10">
        <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    )
  }

  if (!account) {
    return (
      <PixelCard variant="elevated" className="max-w-md mx-auto">
        <div className="text-center py-10">
          <div className="text-5xl mb-4">🔗</div>
          <div className="font-[var(--font-pixel)] text-[12px] uppercase tracking-wider text-[var(--ui-bone)] mb-2">
            Connect Wallet
          </div>
          <div className="font-[var(--font-pixel-alt)] text-sm text-[var(--ui-ash)] mb-6">
            Connect your SUI wallet to access testing panel
          </div>
          <WalletButton />
        </div>
      </PixelCard>
    )
  }

  const isLoading = txState === 'signing' || txState === 'pending'
  const currentPanel = PANELS.find(p => p.id === activePanel)

  // Get selected guardian data for display
  const selectedGuardianData = guardians?.find(g => g.objectId === selectedGuardian)
  const parentAData = guardians?.find(g => g.objectId === parentA)
  const parentBData = guardians?.find(g => g.objectId === parentB)

  const renderPanelContent = () => {
    switch (activePanel) {
      // ========== PUBLIC PANELS ==========
      case 'mint':
        return (
          <div className="space-y-4">
            <StatusBadge label="Supply" value={`${collection?.currentSupply ?? 0} / 3,333`} />
            <StatusBadge
              label="Minting"
              value={collection?.mintingActive ? 'Active' : 'Paused'}
              variant={collection?.mintingActive ? 'success' : 'warning'}
            />
            <StatusBadge
              label="Price"
              value={`${(Number(collection?.mintPrice ?? 1_000_000_000) / 1_000_000_000).toFixed(1)} SUI`}
            />
            <PixelInput
              value={guardianName}
              onChange={(e) => setGuardianName(e.target.value)}
              placeholder="Guardian name (optional)"
              inputSize="md"
            />
            <PixelButton
              onClick={handlePublicMint}
              disabled={isLoading || !collection?.mintingActive}
              isLoading={isLoading}
              variant="primary"
              fullWidth
            >
              Mint Guardian
            </PixelButton>
            <InfoText>
              Lineage is randomly selected using SUI's secure randomness.
              DNA (64 bytes) is cryptographically generated.
            </InfoText>
          </div>
        )

      case 'kawsay-init':
        return (
          <div className="space-y-4">
            <GuardianSelector guardians={guardians} value={selectedGuardian} onChange={setSelectedGuardian} />
            {selectedGuardianData && (
              <StatusBadge
                label="Selected"
                value={`${selectedGuardianData.name || `#${selectedGuardianData.number}`} (${selectedGuardianData.lineage})`}
              />
            )}
            <PixelButton
              onClick={handleInitializeKawsay}
              disabled={isLoading || !selectedGuardian}
              isLoading={isLoading}
              variant="primary"
              fullWidth
            >
              Initialize KAWSAY Tracking
            </PixelButton>
            <InfoText>
              Creates ClaimReceipt and StakingRecord objects for this Guardian.
              Required before claiming KAWSAY rewards. Only needs to be done once per Guardian.
            </InfoText>
          </div>
        )

      case 'claim-kawsay':
        return (
          <div className="space-y-4">
            <GuardianSelector guardians={guardians} value={selectedGuardian} onChange={setSelectedGuardian} />
            {selectedGuardianData && (
              <>
                <StatusBadge
                  label="Guardian"
                  value={`${selectedGuardianData.name || `#${selectedGuardianData.number}`}`}
                />
                <StatusBadge
                  label="Level / Lineage"
                  value={`Lvl ${selectedGuardianData.evolutionStage} ${selectedGuardianData.lineage}`}
                />
                <StatusBadge
                  label="Status"
                  value={selectedGuardianData.isStaked ? 'Hibernating' : 'Active'}
                  variant={selectedGuardianData.isStaked ? 'warning' : 'success'}
                />
              </>
            )}
            <PixelButton
              onClick={() => {
                if (!selectedGuardianData) return
                // TODO: Need to fetch ClaimReceipt and StakingRecord IDs for this guardian
                // For now, show instructions
                addLog({
                  action: 'Claim KAWSAY',
                  status: 'error',
                  message: 'Claiming requires ClaimReceipt & StakingRecord object IDs. Use "sui client objects" to find them.'
                })
              }}
              disabled={isLoading || !selectedGuardian || selectedGuardianData?.isStaked}
              isLoading={isLoading}
              variant="primary"
              fullWidth
            >
              Claim KAWSAY
            </PixelButton>
            <InfoText>
              Claim accumulated KAWSAY tokens from your Guardian.
              Guardian must not be hibernating. 1% protocol fee is deducted.
              Higher level = more KAWSAY. AMARU lineage generates the most.
            </InfoText>
          </div>
        )

      case 'hibernation':
        return (
          <div className="space-y-4">
            <GuardianSelector guardians={guardians} value={selectedGuardian} onChange={setSelectedGuardian} />
            {selectedGuardianData && (
              <StatusBadge
                label="Status"
                value={selectedGuardianData.isStaked ? 'Hibernating' : 'Active'}
                variant={selectedGuardianData.isStaked ? 'warning' : 'success'}
              />
            )}
            <div className="grid grid-cols-2 gap-2">
              <PixelButton
                onClick={handleStartHibernation}
                disabled={isLoading || !selectedGuardian || selectedGuardianData?.isStaked}
                isLoading={isLoading && !selectedGuardianData?.isStaked}
                variant="secondary"
                fullWidth
              >
                Start Sleep
              </PixelButton>
              <PixelButton
                onClick={handleEndHibernation}
                disabled={isLoading || !selectedGuardian || !selectedGuardianData?.isStaked}
                isLoading={isLoading && selectedGuardianData?.isStaked}
                variant="primary"
                fullWidth
              >
                Wake Up
              </PixelButton>
            </div>
            <InfoText>
              Hibernating Guardians earn staking bonuses but cannot generate or claim KAWSAY.
            </InfoText>
          </div>
        )

      case 'tinkuy':
        return (
          <div className="space-y-4">
            <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--ui-ash)] mb-1">Parent A</div>
            <GuardianSelector guardians={guardians} value={parentA} onChange={setParentA} />
            {parentAData && (
              <StatusBadge
                label="Parent A"
                value={`${parentAData.lineage} Lvl ${parentAData.evolutionStage} Gen ${parentAData.generation}`}
              />
            )}

            <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--ui-ash)] mb-1">Parent B</div>
            <GuardianSelector guardians={guardians} value={parentB} onChange={setParentB} />
            {parentBData && (
              <StatusBadge
                label="Parent B"
                value={`${parentBData.lineage} Lvl ${parentBData.evolutionStage} Gen ${parentBData.generation}`}
              />
            )}

            <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--ui-ash)] mb-1">Ritual Type</div>
            <select
              value={ritualType}
              onChange={(e) => setRitualType(parseInt(e.target.value))}
              className="w-full p-3 bg-[var(--ui-night)] border-2 border-[var(--ui-slate)] text-[var(--ui-bone)] font-[var(--font-pixel)] text-[10px] focus:border-[var(--esmeralda-sacred)] outline-none"
            >
              {RITUAL_TYPES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.bonus} success bonus)
                </option>
              ))}
            </select>

            <PixelButton
              onClick={handleInitiateTinkuy}
              disabled={isLoading || !parentA || !parentB || parentA === parentB}
              isLoading={isLoading}
              variant="primary"
              fullWidth
            >
              Initiate Tinkuy
            </PixelButton>
            <InfoText>
              Requirements: Both parents Level 3+, not hibernating, Generation &lt; 7.
              Different lineages have bonus combinations (Steam, Storm, etc.)
            </InfoText>
          </div>
        )

      // ========== ADMIN PANELS ==========
      case 'admin-mint':
        return (
          <div className="space-y-4">
            <StatusBadge
              label="AdminCap"
              value={hasAdminCap ? 'Owned' : 'Not Found'}
              variant={hasAdminCap ? 'success' : 'error'}
            />

            <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--ui-ash)] mb-1">Select Lineage</div>
            <div className="grid grid-cols-5 gap-2">
              {LINEAGE_NAMES.map((name, idx) => (
                <button
                  key={name}
                  onClick={() => setSelectedLineage(idx)}
                  className={`p-2 border-2 text-center transition-all ${
                    selectedLineage === idx
                      ? 'border-[var(--esmeralda-bright)] bg-[var(--esmeralda-sacred)]/20'
                      : 'border-[var(--ui-slate)] hover:border-[var(--ui-ash)]'
                  }`}
                >
                  <div className="text-lg">{LINEAGE_EMOJIS[name]}</div>
                  <div className="font-[var(--font-pixel)] text-[6px] text-[var(--ui-ash)]">{name}</div>
                </button>
              ))}
            </div>

            <PixelButton
              onClick={handleAdminMint}
              disabled={isLoading || !hasAdminCap}
              isLoading={isLoading}
              variant="primary"
              fullWidth
            >
              Admin Mint ({LINEAGE_NAMES[selectedLineage]}) - Free
            </PixelButton>
            <InfoText>
              Admin mint bypasses payment and per-wallet limits.
              Lineage is selected manually (not random).
            </InfoText>
          </div>
        )

      case 'toggle-minting':
        return (
          <div className="space-y-4">
            <StatusBadge
              label="Current State"
              value={collection?.mintingActive ? 'Minting Active' : 'Minting Paused'}
              variant={collection?.mintingActive ? 'success' : 'warning'}
            />
            <PixelButton
              onClick={handleToggleMinting}
              disabled={isLoading || !hasAdminCap}
              isLoading={isLoading}
              variant={collection?.mintingActive ? 'danger' : 'primary'}
              fullWidth
            >
              {collection?.mintingActive ? 'Pause Minting' : 'Enable Minting'}
            </PixelButton>
            <InfoText>
              When paused, public_mint will fail. Admin mint still works.
            </InfoText>
          </div>
        )

      case 'set-price':
        return (
          <div className="space-y-4">
            <StatusBadge
              label="Current Price"
              value={`${(Number(collection?.mintPrice ?? 1_000_000_000) / 1_000_000_000).toFixed(2)} SUI`}
            />
            <div className="flex gap-2 items-center">
              <PixelInput
                type="number"
                value={mintPrice}
                onChange={(e) => setMintPrice(e.target.value)}
                placeholder="Price in SUI"
                inputSize="md"
                className="flex-1"
                min="0"
                step="0.1"
              />
              <span className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-ash)]">SUI</span>
            </div>
            <PixelButton
              onClick={handleSetMintPrice}
              disabled={isLoading || !hasAdminCap || !mintPrice || parseFloat(mintPrice) < 0}
              isLoading={isLoading}
              variant="primary"
              fullWidth
            >
              Set Price to {mintPrice || '0'} SUI
            </PixelButton>
            <InfoText>
              Price is stored in MIST (1 SUI = 1,000,000,000 MIST).
            </InfoText>
          </div>
        )

      case 'level-up':
        return (
          <div className="space-y-4">
            <StatusBadge
              label="AdminCap"
              value={hasAdminCap ? 'Owned' : 'Not Found'}
              variant={hasAdminCap ? 'success' : 'error'}
            />

            <GuardianSelector guardians={guardians} value={selectedGuardian} onChange={setSelectedGuardian} />
            {selectedGuardianData && (
              <StatusBadge
                label="Current Level"
                value={`Level ${selectedGuardianData.evolutionStage} (${selectedGuardianData.name || `#${selectedGuardianData.number}`})`}
              />
            )}

            <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--ui-ash)] mb-1">Set Level</div>
            <div className="grid grid-cols-6 gap-2">
              {[1, 2, 3, 4, 5, 6].map((level) => (
                <button
                  key={level}
                  onClick={() => setLevelToSet(level)}
                  className={`p-2 border-2 text-center transition-all ${
                    levelToSet === level
                      ? 'border-[var(--esmeralda-bright)] bg-[var(--esmeralda-sacred)]/20'
                      : 'border-[var(--ui-slate)] hover:border-[var(--ui-ash)]'
                  }`}
                >
                  <div className="font-[var(--font-pixel)] text-[12px] text-[var(--ui-bone)]">{level}</div>
                </button>
              ))}
            </div>

            <PixelButton
              onClick={() => handleAdminLevelUp(selectedGuardian, levelToSet)}
              disabled={isLoading || !hasAdminCap || !selectedGuardian}
              isLoading={isLoading}
              variant="primary"
              fullWidth
            >
              Set to Level {levelToSet}
            </PixelButton>

            <div className="border-t-2 border-[var(--ui-slate)] pt-4 mt-4">
              <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--ui-ash)] mb-2">Or Add XP</div>
              <div className="flex gap-2 items-center">
                <PixelInput
                  type="number"
                  value={xpToAdd.toString()}
                  onChange={(e) => setXpToAdd(parseInt(e.target.value) || 0)}
                  placeholder="XP Amount"
                  inputSize="md"
                  className="flex-1"
                  min="0"
                />
                <span className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-ash)]">XP</span>
              </div>
              <PixelButton
                onClick={() => handleAdminAddXP(selectedGuardian, xpToAdd)}
                disabled={isLoading || !hasAdminCap || !selectedGuardian || xpToAdd <= 0}
                isLoading={isLoading}
                variant="secondary"
                fullWidth
                className="mt-2"
              >
                Add {xpToAdd} XP
              </PixelButton>
            </div>

            <InfoText>
              Level up: Sets Guardian directly to specified level (1-6).
              Add XP: Adds experience points, may trigger level up if threshold reached.
              Use Level 3+ for Tinkuy testing.
            </InfoText>
          </div>
        )

      case 'advance-calendar':
        return (
          <div className="space-y-4">
            <StatusBadge
              label="AdminCap"
              value={hasAdminCap ? 'Owned' : 'Not Found'}
              variant={hasAdminCap ? 'success' : 'error'}
            />
            <StatusBadge
              label="Calendar State"
              value={CONTRACTS.CALENDAR_STATE_ID ? 'Configured' : 'Not Set'}
              variant={CONTRACTS.CALENDAR_STATE_ID ? 'success' : 'error'}
            />

            <PixelButton
              onClick={handleAdvanceCalendar}
              disabled={isLoading || !CONTRACTS.CALENDAR_STATE_ID}
              isLoading={isLoading}
              variant="primary"
              fullWidth
            >
              Advance Calendar
            </PixelButton>

            <InfoText>
              Updates lunar phase, moon, and season based on epoch changes.
              Affects breeding bonuses, Supay activity, and Pachakuti timing.
              Can be called by anyone - advances only if epoch changed.
            </InfoText>
          </div>
        )

      case 'population':
        return (
          <div className="space-y-4">
            <StatusBadge
              label="AdminCap"
              value={hasAdminCap ? 'Owned' : 'Not Found'}
              variant={hasAdminCap ? 'success' : 'error'}
            />
            <StatusBadge
              label="Population State"
              value={CONTRACTS.POPULATION_STATE_ID ? 'Configured' : 'Not Set'}
              variant={CONTRACTS.POPULATION_STATE_ID ? 'success' : 'error'}
            />

            <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--ui-ash)] mb-2">System Toggles</div>
            <div className="grid grid-cols-2 gap-2">
              <PixelButton
                onClick={() => handleToggleSupay(true)}
                disabled={isLoading || !hasAdminCap || !CONTRACTS.POPULATION_STATE_ID}
                isLoading={isLoading}
                variant="secondary"
                fullWidth
              >
                Enable Supay
              </PixelButton>
              <PixelButton
                onClick={() => handleToggleSupay(false)}
                disabled={isLoading || !hasAdminCap || !CONTRACTS.POPULATION_STATE_ID}
                isLoading={isLoading}
                variant="ghost"
                fullWidth
              >
                Disable Supay
              </PixelButton>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <PixelButton
                onClick={() => handleTogglePachakuti(true)}
                disabled={isLoading || !hasAdminCap || !CONTRACTS.POPULATION_STATE_ID}
                isLoading={isLoading}
                variant="secondary"
                fullWidth
              >
                Enable Pachakuti
              </PixelButton>
              <PixelButton
                onClick={() => handleTogglePachakuti(false)}
                disabled={isLoading || !hasAdminCap || !CONTRACTS.POPULATION_STATE_ID}
                isLoading={isLoading}
                variant="ghost"
                fullWidth
              >
                Disable Pachakuti
              </PixelButton>
            </div>

            <div className="border-t-2 border-[var(--ui-slate)] pt-4 mt-4">
              <div className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--ui-ash)] mb-2">Events</div>
              <div className="grid grid-cols-2 gap-2">
                <PixelButton
                  onClick={handleStartSupayHunt}
                  disabled={isLoading || !hasAdminCap || !CONTRACTS.POPULATION_STATE_ID}
                  isLoading={isLoading}
                  variant="primary"
                  fullWidth
                >
                  Start Supay Hunt
                </PixelButton>
                <PixelButton
                  onClick={() => handleExecutePachakuti(0, 10)}
                  disabled={isLoading || !hasAdminCap || !CONTRACTS.POPULATION_STATE_ID}
                  isLoading={isLoading}
                  variant="primary"
                  fullWidth
                >
                  Execute Pachakuti
                </PixelButton>
              </div>
            </div>

            <InfoText>
              Supay: Demon hunting events that can trap Guardians.
              Pachakuti: World reset cataclysm affecting multiple Guardians.
              Both systems require AdminCap to control.
            </InfoText>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      {/* Wallet Status */}
      <div className="flex flex-wrap gap-2">
        <PixelBadge variant={hasAdminCap ? 'esmeralda' : 'default'}>
          {hasAdminCap ? '👑 Admin' : '👤 User'}
        </PixelBadge>
        <PixelBadge variant="default">
          {guardians?.length ?? 0} Guardians
        </PixelBadge>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b-2 border-[var(--ui-slate)]">
        {(['public', 'admin', 'history'] as TabCategory[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 font-[var(--font-pixel)] text-[10px] uppercase border-b-2 -mb-[2px] transition-colors ${
              activeTab === tab
                ? 'border-[var(--esmeralda-bright)] text-[var(--esmeralda-bright)]'
                : 'border-transparent text-[var(--ui-ash)] hover:text-[var(--ui-bone)]'
            }`}
          >
            {tab === 'public' ? '🔓 Public' : tab === 'admin' ? '👑 Admin' : '📋 History'}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'history' ? (
        <PixelCard variant="inset">
          <div className="font-[var(--font-pixel)] text-[10px] uppercase text-[var(--ui-bone)] mb-4">
            Transaction History
          </div>
          {txLogs.length === 0 ? (
            <div className="text-center py-8">
              <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)]">
                No transactions yet. Start testing above!
              </div>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {txLogs.map((log) => (
                <div
                  key={log.id}
                  className={`p-2 border-l-4 ${
                    log.status === 'success'
                      ? 'border-[var(--esmeralda-sacred)] bg-[var(--esmeralda-sacred)]/10'
                      : 'border-red-500 bg-red-500/10'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-bone)]">{log.action}</div>
                    <div className="font-[var(--font-pixel)] text-[6px] text-[var(--ui-ash)]">
                      {log.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                  {log.digest && (
                    <a
                      href={getExplorerUrl('tx', log.digest)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-[var(--font-pixel)] text-[6px] text-[var(--esmeralda-bright)] underline"
                    >
                      {log.digest.slice(0, 20)}...
                    </a>
                  )}
                  {log.status === 'error' && (
                    <div className="font-[var(--font-pixel)] text-[6px] text-red-400 mt-1">{log.message}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </PixelCard>
      ) : (
        <>
          {/* Panel Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(activeTab === 'public' ? publicPanels : adminPanels).map((panel) => (
              <button
                key={panel.id}
                onClick={() => setActivePanel(panel.id)}
                disabled={panel.category === 'admin' && !hasAdminCap}
                className={`p-3 border-2 transition-all ${
                  activePanel === panel.id
                    ? 'border-[var(--esmeralda-bright)] bg-[var(--esmeralda-sacred)]/20'
                    : panel.category === 'admin' && !hasAdminCap
                    ? 'border-[var(--ui-slate)] opacity-50 cursor-not-allowed'
                    : 'border-[var(--ui-slate)] hover:border-[var(--ui-ash)]'
                }`}
              >
                <div className="text-xl text-center">{panel.icon}</div>
                <div className="font-[var(--font-pixel)] text-[6px] text-center text-[var(--ui-ash)] uppercase mt-1">
                  {panel.title}
                </div>
              </button>
            ))}
          </div>

          {/* Active Panel */}
          <PixelCard variant="elevated">
            <div className="flex items-center gap-3 mb-4 pb-4 border-b-2 border-[var(--ui-slate)]">
              <div className="text-2xl">{currentPanel?.icon}</div>
              <div>
                <div className="font-[var(--font-pixel)] text-[12px] uppercase text-[var(--ui-bone)]">
                  {currentPanel?.title}
                </div>
                <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)]">
                  {currentPanel?.description}
                </div>
              </div>
              {currentPanel?.category === 'admin' && (
                <PixelBadge variant="oro" className="ml-auto">Requires AdminCap</PixelBadge>
              )}
            </div>

            {renderPanelContent()}

            {/* Transaction Status */}
            {txState === 'success' && (
              <div className="mt-4 p-3 border-2 border-[var(--esmeralda-sacred)] bg-[var(--esmeralda-sacred)]/10">
                <div className="font-[var(--font-pixel)] text-[10px] text-[var(--esmeralda-bright)] uppercase">
                  Transaction successful!
                </div>
              </div>
            )}

            {txState === 'error' && txLogs[0]?.status === 'error' && (
              <div className="mt-4 p-3 border-2 border-red-500 bg-red-500/10">
                <div className="font-[var(--font-pixel)] text-[10px] text-red-400 uppercase">Error</div>
                <div className="font-[var(--font-pixel-alt)] text-xs text-[var(--ui-ash)] mt-1">
                  {txLogs[0]?.message}
                </div>
              </div>
            )}
          </PixelCard>
        </>
      )}

      {/* Quick View: My Guardians */}
      <PixelCard variant="default">
        <div className="flex items-center justify-between mb-4">
          <div className="font-[var(--font-pixel)] text-[10px] uppercase text-[var(--ui-bone)]">
            My Guardians ({guardians?.length ?? 0})
          </div>
          <Link href="/my-nfts">
            <PixelButton variant="ghost" size="sm">View All</PixelButton>
          </Link>
        </div>

        {guardians && guardians.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {guardians.slice(0, 5).map((g) => (
              <div key={g.objectId} className="p-2 border-2 border-[var(--ui-slate)] text-center">
                <div className="text-xl mb-1">
                  {LINEAGE_EMOJIS[g.lineage] || '?'}
                </div>
                <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-bone)] truncate">
                  {g.name || `#${g.number}`}
                </div>
                <div className="font-[var(--font-pixel)] text-[6px] text-[var(--ui-ash)]">
                  Lvl {g.evolutionStage} | Gen {g.generation}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-4">
            <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)]">
              No Guardians yet. Mint one above!
            </div>
          </div>
        )}
      </PixelCard>
    </div>
  )
}

// ========== HELPER COMPONENTS ==========

function GuardianSelector({
  guardians,
  value,
  onChange,
}: {
  guardians: Guardian[] | undefined
  value: string
  onChange: (value: string) => void
}) {
  if (!guardians || guardians.length === 0) {
    return (
      <div className="p-3 border-2 border-[var(--ui-slate)] text-center">
        <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)]">
          No Guardians. Mint one first!
        </div>
      </div>
    )
  }

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full p-3 bg-[var(--ui-night)] border-2 border-[var(--ui-slate)] text-[var(--ui-bone)] font-[var(--font-pixel)] text-[10px] focus:border-[var(--esmeralda-sacred)] outline-none"
    >
      <option value="">Select Guardian...</option>
      {guardians.map((g) => (
        <option key={g.objectId} value={g.objectId}>
          {g.name || `Guardian #${g.number}`} - {g.lineage} Lvl {g.evolutionStage}
        </option>
      ))}
    </select>
  )
}

function StatusBadge({
  label,
  value,
  variant = 'default'
}: {
  label: string
  value: string
  variant?: 'default' | 'success' | 'warning' | 'error'
}) {
  const colors = {
    default: 'text-[var(--ui-ash)]',
    success: 'text-[var(--esmeralda-bright)]',
    warning: 'text-[var(--oro-sun)]',
    error: 'text-red-400',
  }

  return (
    <div className="flex justify-between items-center p-2 bg-[var(--ui-night)] border-2 border-[var(--ui-slate)]">
      <span className="font-[var(--font-pixel)] text-[8px] uppercase text-[var(--ui-ash)]">{label}</span>
      <span className={`font-[var(--font-pixel)] text-[10px] ${colors[variant]}`}>{value}</span>
    </div>
  )
}

function InfoText({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)] p-2 bg-[var(--ui-night)]/50 border-l-2 border-[var(--ui-slate)]">
      {children}
    </div>
  )
}
