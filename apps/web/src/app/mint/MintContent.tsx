'use client'

import { useState } from 'react'
import { WalletButton } from '@/components/layout/WalletButton'
import { useCollection } from '@/hooks/useCollection'
import { useCurrentAccount, useDAppKit } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { CONTRACTS, COLLECTION } from '@/config'
import { getTransactionBlock } from '@/lib/sui-client'
import { getExplorerUrl } from '@/lib/utils'
import { TransactionStatus, type TransactionState } from '@/components/ui/TransactionStatus'
import { HelpTooltip, Web3Terms } from '@/components/ui/Tooltip'
import { PixelButton, PixelCard, PixelInput, PixelProgress, PixelBadge } from '@/components/ui/pixel'
import { useIsMounted } from '@/hooks/useIsMounted'
import Link from 'next/link'

// Random object address on SUI (shared object 0x8)
const SUI_RANDOM_OBJECT = '0x0000000000000000000000000000000000000000000000000000000000000008'

export function MintContent() {
  const isMounted = useIsMounted()
  const account = useCurrentAccount()
  const dAppKit = useDAppKit()
  const { data: collection, refetch } = useCollection()

  const [guardianName, setGuardianName] = useState('')
  const [txState, setTxState] = useState<TransactionState>('idle')
  const [txDigest, setTxDigest] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  // Legacy status for UI compatibility
  const status = txState === 'signing' || txState === 'pending' ? 'minting' : txState

  // Wait for client-side mount to avoid SSR hydration issues with wallet hooks
  if (!isMounted) {
    return (
      <div className="max-w-lg mx-auto text-center py-20">
        <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-gray-400 mt-4">Loading...</p>
      </div>
    )
  }

  const minted = collection?.currentSupply ?? 0
  const available = COLLECTION.MAX_SUPPLY - minted
  const mintPrice = BigInt(collection?.mintPrice ?? '1000000000') // 1 SUI default

  const handleMint = async () => {
    if (!account?.address) return

    try {
      setTxState('signing')
      setErrorMessage('')

      const tx = new Transaction()

      // Split coin for payment (1 SUI = 1_000_000_000 MIST)
      const [payment] = tx.splitCoins(tx.gas, [mintPrice])

      // Call public_mint with secure randomness
      // public_mint(collection, tracker, random, payment, name)
      tx.moveCall({
        target: `${CONTRACTS.PACKAGE_ID}::guardian::public_mint`,
        arguments: [
          tx.object(CONTRACTS.COLLECTION_ID),
          tx.object(CONTRACTS.MINT_TRACKER_ID),
          tx.object(SUI_RANDOM_OBJECT),
          payment,
          tx.pure.string(guardianName.trim() || 'Guardian'),
        ],
      })

      // Update state to pending after signing
      setTxState('pending')

      const result = await dAppKit.signAndExecuteTransaction({ transaction: tx })

      // Check if transaction was successful
      if (result.$kind === 'FailedTransaction') {
        throw new Error('Transaction was rejected or failed')
      }

      const digest = result.$kind === 'Transaction'
        ? result.Transaction.digest
        : null

      if (!digest) throw new Error('Transaction failed - no digest received')

      // Verify transaction status on-chain using centralized client with retry/timeout
      const txData = await getTransactionBlock(digest)
      const txStatus = txData.effects?.status?.status

      if (txStatus !== 'success') {
        const errorMsg = txData.effects?.status?.error || 'Transaction failed on-chain'
        throw new Error(errorMsg)
      }

      setTxDigest(digest)
      setTxState('success')
      setGuardianName('')
      refetch()
    } catch (error) {
      console.error('Mint failed:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Unknown error')
      setTxState('error')
    }
  }

  const canMint = account && status !== 'minting' && available > 0
  const isMintingActive = collection?.mintingActive ?? false

  return (
    <div className="max-w-lg mx-auto px-2 sm:px-0">
      {/* Header */}
      <div className="text-center mb-6 sm:mb-10">
        <h1 className="font-[var(--font-pixel)] text-[14px] sm:text-[16px] md:text-[20px] uppercase tracking-wider text-[var(--ui-bone)] mb-2 sm:mb-3">
          Mint Guardian
        </h1>
        <p className="font-[var(--font-pixel)] text-[8px] sm:text-[10px] text-[var(--esmeralda-bright)]">
          {minted} / {COLLECTION.MAX_SUPPLY} minted
        </p>
      </div>

      {/* Mint Card */}
      <PixelCard variant="elevated">
        {!account ? (
          <div className="text-center py-10">
            <div className="text-5xl mb-4">🔗</div>
            <div className="font-[var(--font-pixel)] text-[12px] uppercase tracking-wider text-[var(--ui-bone)] mb-2">
              Connect Wallet
            </div>
            <div className="font-[var(--font-pixel-alt)] text-sm text-[var(--ui-ash)] mb-6">
              Connect your SUI wallet to mint
            </div>
            <WalletButton />
          </div>
        ) : !isMintingActive ? (
          <div className="text-center py-10">
            <div className="text-5xl mb-4 pixel-bounce">⏳</div>
            <div className="font-[var(--font-pixel)] text-[12px] uppercase tracking-wider text-[var(--ui-bone)] mb-2">
              Minting Not Active
            </div>
            <div className="font-[var(--font-pixel-alt)] text-sm text-[var(--ui-ash)]">
              Minting will open soon. Stay tuned!
            </div>
          </div>
        ) : available <= 0 ? (
          <div className="text-center py-10">
            <div className="text-5xl mb-4">🎉</div>
            <div className="font-[var(--font-pixel)] text-[12px] uppercase tracking-wider text-[var(--oro-sun)] mb-2">
              Sold Out!
            </div>
            <div className="font-[var(--font-pixel-alt)] text-sm text-[var(--ui-ash)]">
              All Guardians have been minted
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Mystery Preview - Pixel Style */}
            <div className="aspect-square max-w-[200px] sm:max-w-xs mx-auto border-2 sm:border-4 border-[var(--ui-slate)] bg-[var(--ui-night)] flex items-center justify-center">
              <div className="text-center">
                <div className="font-[var(--font-pixel)] text-4xl sm:text-6xl md:text-8xl text-[var(--esmeralda-bright)] pixel-blink mb-2 sm:mb-4">?</div>
                <div className="font-[var(--font-pixel)] text-[6px] sm:text-[8px] text-[var(--ui-ash)] uppercase px-2">
                  Lineage revealed after mint
                </div>
              </div>
            </div>

            {/* Name Input */}
            <div>
              <label htmlFor="guardian-name" className="block font-[var(--font-pixel)] text-[8px] uppercase tracking-wider text-[var(--ui-bone)] mb-2">
                Guardian Name <span className="text-[var(--ui-ash)]">(optional)</span>
              </label>
              <PixelInput
                id="guardian-name"
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder="Enter a name..."
                inputSize="md"
              />
            </div>

            {/* Lineage Info - Pixel Style */}
            <PixelCard variant="inset" noPadding>
              <div className="p-3 sm:p-4">
                <div className="font-[var(--font-pixel)] text-[6px] sm:text-[8px] text-[var(--ui-ash)] mb-2 sm:mb-3 uppercase flex items-center gap-1.5">
                  Possible Lineages
                  <HelpTooltip content={Web3Terms.lineage} />
                </div>
                <div className="grid grid-cols-5 gap-1 sm:gap-2 text-center">
                  {[
                    { icon: '🌤️', name: 'ALTUS', prob: '30%', color: 'var(--lineage-altus)' },
                    { icon: '🌙', name: 'UMBRA', prob: '24%', color: 'var(--lineage-umbra)' },
                    { icon: '🔥', name: 'IGNIS', prob: '20%', color: 'var(--lineage-ignis)' },
                    { icon: '🌸', name: 'LOTUS', prob: '16%', color: 'var(--lineage-lotus)' },
                    { icon: '🐍', name: 'AMARU', prob: '10%', color: 'var(--lineage-amaru)' },
                  ].map((l) => (
                    <div key={l.name}>
                      <div className="text-sm sm:text-lg">{l.icon}</div>
                      <div className="font-[var(--font-pixel)] text-[5px] sm:text-[6px] text-[var(--ui-ash)]">{l.name}</div>
                      <div className="font-[var(--font-pixel)] text-[6px] sm:text-[8px]" style={{ color: l.color }}>{l.prob}</div>
                    </div>
                  ))}
                </div>
              </div>
            </PixelCard>

            {/* Price & Gas Info */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)] uppercase flex items-center gap-1.5">
                  Price
                  <HelpTooltip content={Web3Terms.mint} />
                </span>
                <span className="font-[var(--font-pixel)] text-[10px] text-[var(--esmeralda-bright)]">
                  {(Number(mintPrice) / 1_000_000_000).toFixed(1)} SUI
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)] uppercase flex items-center gap-1.5">
                  Est. Gas
                  <HelpTooltip content={Web3Terms.gas} />
                </span>
                <span className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)]">~0.01 SUI</span>
              </div>
            </div>

            {/* Mint Button */}
            <PixelButton
              onClick={handleMint}
              disabled={!canMint}
              isLoading={status === 'minting'}
              loadingText={txState === 'signing' ? 'Confirm...' : 'Minting...'}
              variant="primary"
              size="xl"
              fullWidth
            >
              Mint Random Guardian
            </PixelButton>

            {/* Success Message with CTA */}
            {txState === 'success' && (
              <PixelCard variant="glow" className="!border-[var(--esmeralda-sacred)]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 border-4 border-[var(--esmeralda-bright)] bg-[var(--esmeralda-sacred)]/20 flex items-center justify-center text-[var(--esmeralda-bright)]">
                    {/* Pixel checkmark */}
                    <svg className="w-5 h-5" viewBox="0 0 16 16" fill="currentColor">
                      <rect x="3" y="8" width="2" height="2" />
                      <rect x="5" y="10" width="2" height="2" />
                      <rect x="7" y="8" width="2" height="2" />
                      <rect x="9" y="6" width="2" height="2" />
                      <rect x="11" y="4" width="2" height="2" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="font-[var(--font-pixel)] text-[10px] uppercase text-[var(--esmeralda-bright)]">Guardian Minted!</p>
                    <p className="font-[var(--font-pixel-alt)] text-xs text-[var(--ui-ash)]">Your new Guardian awaits</p>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Link href="/my-nfts" className="flex-1">
                    <PixelButton variant="primary" size="md" fullWidth>
                      View My NFTs
                    </PixelButton>
                  </Link>
                  <a
                    href={getExplorerUrl('tx', txDigest)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <PixelButton variant="secondary" size="md">
                      <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor">
                        <rect x="2" y="6" width="8" height="8" fill="none" stroke="currentColor" strokeWidth="2" />
                        <rect x="6" y="2" width="8" height="8" fill="none" stroke="currentColor" strokeWidth="2" />
                        <rect x="10" y="6" width="2" height="2" />
                      </svg>
                    </PixelButton>
                  </a>
                </div>
              </PixelCard>
            )}
          </div>
        )}
      </PixelCard>

      {/* Info */}
      <div className="mt-6 space-y-2 text-center">
        <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)] uppercase flex items-center justify-center gap-1">
          Each Guardian has unique 64-byte DNA
          <HelpTooltip content={Web3Terms.dna} />
        </div>
        <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)] uppercase">
          Max 5 mints per wallet • Gas fees apply
        </div>
      </div>

      {/* Transaction Status Overlay */}
      <TransactionStatus
        state={txState}
        digest={txDigest}
        error={errorMessage}
        onClose={() => setTxState('idle')}
      />
    </div>
  )
}
