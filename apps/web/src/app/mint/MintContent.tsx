'use client'

import { useState } from 'react'
import { WalletButton } from '@/components/layout/WalletButton'
import { useCollection } from '@/hooks/useCollection'
import { useCurrentAccount, useDAppKit } from '@mysten/dapp-kit-react'
import { Transaction } from '@mysten/sui/transactions'
import { CONTRACTS, COLLECTION } from '@/config'
import { getExplorerUrl } from '@/lib/utils'

// Random object address on SUI (shared object 0x8)
const SUI_RANDOM_OBJECT = '0x0000000000000000000000000000000000000000000000000000000000000008'

export function MintContent() {
  const account = useCurrentAccount()
  const dAppKit = useDAppKit()
  const { data: collection, refetch } = useCollection()

  const [guardianName, setGuardianName] = useState('')
  const [status, setStatus] = useState<'idle' | 'minting' | 'success' | 'error'>('idle')
  const [txDigest, setTxDigest] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const minted = collection?.currentSupply ?? 0
  const available = COLLECTION.MAX_SUPPLY - minted
  const mintPrice = collection?.mintPrice ?? 1_000_000_000 // 1 SUI default

  const handleMint = async () => {
    if (!account?.address) return

    try {
      setStatus('minting')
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
          tx.object(CONTRACTS.MINT_TRACKER_ID), // Need to add this to config
          tx.object(SUI_RANDOM_OBJECT),
          payment,
          tx.pure.string(guardianName.trim() || 'Guardian'),
        ],
      })

      const result = await dAppKit.signAndExecuteTransaction({ transaction: tx })

      const digest = result.$kind === 'Transaction'
        ? result.Transaction.digest
        : result.FailedTransaction?.digest

      if (!digest) throw new Error('Transaction failed')
      setTxDigest(digest)
      setStatus('success')
      setGuardianName('')
      refetch()
    } catch (error) {
      console.error('Mint failed:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Unknown error')
      setStatus('error')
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
              <div className="text-sm text-gray-400 mb-2">Possible Lineages</div>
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

            {/* Price */}
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-400">Price</span>
              <span className="font-bold text-emerald-400">
                {(Number(mintPrice) / 1_000_000_000).toFixed(1)} SUI
              </span>
            </div>

            {/* Mint Button */}
            <button
              onClick={handleMint}
              disabled={!canMint}
              className={`w-full py-4 rounded-xl font-semibold text-lg transition-all ${
                canMint
                  ? 'bg-emerald-400 text-black hover:bg-emerald-300'
                  : 'bg-gray-700 text-gray-400 cursor-not-allowed'
              }`}
            >
              {status === 'minting' ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="animate-spin">⏳</span>
                  Minting...
                </span>
              ) : (
                'Mint Random Guardian'
              )}
            </button>

            {/* Status Messages */}
            {status === 'success' && (
              <div className="p-4 bg-emerald-400/20 border border-emerald-400/30 rounded-xl text-center">
                <p className="text-emerald-400 font-medium mb-2">Guardian minted!</p>
                <p className="text-sm text-gray-400 mb-2">Check My NFTs to see your new Guardian</p>
                <a
                  href={getExplorerUrl('tx', txDigest)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-300 text-sm hover:underline"
                >
                  View transaction →
                </a>
              </div>
            )}

            {status === 'error' && (
              <div className="p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-center">
                <p className="text-red-400 font-medium">Mint failed</p>
                {errorMessage && (
                  <p className="text-sm text-gray-400 mt-1">{errorMessage}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="mt-6 space-y-2 text-center text-xs text-gray-500">
        <p>Lineage is determined randomly on-chain using secure randomness</p>
        <p>Max 5 mints per wallet • Gas fees apply</p>
      </div>
    </div>
  )
}
