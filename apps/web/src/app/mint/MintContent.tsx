'use client'

import { useState } from 'react'
import { WalletButton } from '@/components/layout/WalletButton'
import { useCollection } from '@/hooks/useCollection'
import { useCurrentAccount, useDAppKit } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { CONTRACTS, COLLECTION } from '@/config'
import { getExplorerUrl } from '@/lib/utils'
import { TransactionStatus, type TransactionState } from '@/components/ui/TransactionStatus'
import { HelpTooltip, Web3Terms } from '@/components/ui/Tooltip'
import { Button } from '@/components/ui/Button'

// Random object address on SUI (shared object 0x8)
const SUI_RANDOM_OBJECT = '0x0000000000000000000000000000000000000000000000000000000000000008'

export function MintContent() {
  const account = useCurrentAccount()
  const dAppKit = useDAppKit()
  const { data: collection, refetch } = useCollection()

  const [guardianName, setGuardianName] = useState('')
  const [txState, setTxState] = useState<TransactionState>('idle')
  const [txDigest, setTxDigest] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  // Legacy status for UI compatibility
  const status = txState === 'signing' || txState === 'pending' ? 'minting' : txState

  const minted = collection?.currentSupply ?? 0
  const available = COLLECTION.MAX_SUPPLY - minted
  const mintPrice = collection?.mintPrice ?? 1_000_000_000 // 1 SUI default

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

      // Verify transaction status on-chain
      const txResponse = await fetch('https://fullnode.testnet.sui.io:443', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'sui_getTransactionBlock',
          params: [digest, { showEffects: true }],
        }),
      })
      const txData = await txResponse.json()
      const status = txData.result?.effects?.status?.status

      if (status !== 'success') {
        const errorMsg = txData.result?.effects?.status?.error || 'Transaction failed on-chain'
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
    <div className="max-w-lg mx-auto">
      {/* Header */}
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold mb-3">Mint Guardian</h1>
        <p className="text-gray-400">
          {minted} / {COLLECTION.MAX_SUPPLY} minted
        </p>
      </div>

      {/* Mint Card */}
      <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-6">
        {!account ? (
          <div className="text-center py-10">
            <div className="text-5xl mb-4">🔗</div>
            <div className="text-lg font-semibold mb-2">Connect Wallet</div>
            <div className="text-gray-400 mb-6">Connect your SUI wallet to mint</div>
            <WalletButton />
          </div>
        ) : !isMintingActive ? (
          <div className="text-center py-10">
            <div className="text-5xl mb-4">⏳</div>
            <div className="text-lg font-semibold mb-2">Minting Not Active</div>
            <div className="text-gray-400">Minting will open soon. Stay tuned!</div>
          </div>
        ) : available <= 0 ? (
          <div className="text-center py-10">
            <div className="text-5xl mb-4">🎉</div>
            <div className="text-lg font-semibold mb-2">Sold Out!</div>
            <div className="text-gray-400">All Guardians have been minted</div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Mystery Preview */}
            <div className="aspect-square max-w-xs mx-auto bg-gradient-to-br from-emerald-900/20 to-purple-900/20 rounded-2xl flex items-center justify-center border border-white/10">
              <div className="text-center">
                <div className="text-8xl mb-4">?</div>
                <div className="text-gray-400 text-sm">
                  Lineage revealed after mint
                </div>
              </div>
            </div>

            {/* Name Input */}
            <div>
              <label htmlFor="guardian-name" className="block text-sm font-medium mb-2">
                Guardian Name <span className="text-gray-500">(optional)</span>
              </label>
              <input
                id="guardian-name"
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder="Enter a name or leave blank..."
                className="w-full px-4 py-3 bg-[#12121a] border border-white/10 rounded-xl focus:border-emerald-400 focus:outline-none transition-colors"
                maxLength={32}
              />
            </div>

            {/* Lineage Info */}
            <div className="bg-[#12121a] border border-white/10 rounded-xl p-4">
              <div className="text-sm text-gray-400 mb-2 flex items-center gap-1.5">
                Possible Lineages
                <HelpTooltip content={Web3Terms.lineage} />
              </div>
              <div className="grid grid-cols-5 gap-2 text-center text-xs">
                <div>
                  <div className="text-lg">🌤️</div>
                  <div className="text-gray-500">ALTUS</div>
                  <div className="text-emerald-400">30%</div>
                </div>
                <div>
                  <div className="text-lg">🌙</div>
                  <div className="text-gray-500">UMBRA</div>
                  <div className="text-emerald-400">24%</div>
                </div>
                <div>
                  <div className="text-lg">🔥</div>
                  <div className="text-gray-500">IGNIS</div>
                  <div className="text-emerald-400">20%</div>
                </div>
                <div>
                  <div className="text-lg">🌸</div>
                  <div className="text-gray-500">LOTUS</div>
                  <div className="text-emerald-400">16%</div>
                </div>
                <div>
                  <div className="text-lg">🐍</div>
                  <div className="text-gray-500">AMARU</div>
                  <div className="text-emerald-400">10%</div>
                </div>
              </div>
            </div>

            {/* Price & Gas Info */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400 flex items-center gap-1.5">
                  Price
                  <HelpTooltip content={Web3Terms.mint} />
                </span>
                <span className="font-bold text-emerald-400">
                  {(Number(mintPrice) / 1_000_000_000).toFixed(1)} SUI
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400 flex items-center gap-1.5">
                  Estimated Gas
                  <HelpTooltip content={Web3Terms.gas} />
                </span>
                <span className="text-gray-500">~0.01 SUI</span>
              </div>
            </div>

            {/* Mint Button */}
            <Button
              onClick={handleMint}
              disabled={!canMint}
              isLoading={status === 'minting'}
              loadingText={txState === 'signing' ? 'Confirm in Wallet...' : 'Minting Guardian...'}
              size="xl"
              fullWidth
            >
              Mint Random Guardian
            </Button>

            {/* Success Message with CTA */}
            {txState === 'success' && (
              <div className="p-4 bg-emerald-400/10 border border-emerald-400/30 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-400/20 flex items-center justify-center text-emerald-400">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-emerald-400 font-semibold">Guardian Minted!</p>
                    <p className="text-sm text-gray-400">Your new Guardian awaits</p>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <a
                    href="/my-nfts"
                    className="flex-1 px-4 py-2 bg-emerald-400 text-black font-semibold rounded-xl text-center hover:bg-emerald-300 transition-colors"
                  >
                    View My NFTs
                  </a>
                  <a
                    href={getExplorerUrl('tx', txDigest)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="mt-6 space-y-2 text-center text-xs text-gray-500">
        <p className="flex items-center justify-center gap-1">
          Each Guardian has unique 64-byte DNA
          <HelpTooltip content={Web3Terms.dna} />
        </p>
        <p>Max 5 mints per wallet • Gas fees apply</p>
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
