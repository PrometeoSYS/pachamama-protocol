/**
 * Set Mint Price Script
 *
 * Changes the mint price for Guardian NFTs on testnet
 *
 * Usage:
 *   pnpm set-mint-price [price_in_sui]
 *
 * Example:
 *   pnpm set-mint-price 0.01    # Set to 0.01 SUI
 *   pnpm set-mint-price 0.1     # Set to 0.1 SUI
 */

import { SuiClient, getFullnodeUrl } from '@mysten/sui/client';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { Transaction } from '@mysten/sui/transactions';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

// ============================================================================
// Configuration
// ============================================================================

const CONFIG = {
  PACKAGE_ID: '0xced4ae58e3bdd23f84010933778d42bbd6556e4cb5002119bc3ffb83fa3373d0',
  COLLECTION_ID: '0x80eda0838c0098ff6fe7e840f26b54fd0b0bb80d508db61a219a90df12a6cece',
  // ADMIN_CAP_ID changes with each deployment - set via environment variable
  ADMIN_CAP_ID: process.env.ADMIN_CAP_ID || '',
  NETWORK: 'testnet' as const,
};

const MIST_PER_SUI = 1_000_000_000;

// ============================================================================
// Helper Functions
// ============================================================================

async function getActiveKeypair(): Promise<{ keypair: Ed25519Keypair; address: string }> {
  const address = execSync('sui client active-address', { encoding: 'utf-8' }).trim();
  const homeDir = process.env.HOME || '';
  const keystorePath = path.join(homeDir, '.sui', 'sui_config', 'sui.keystore');

  let keystore: string[];
  try {
    const keystoreContent = fs.readFileSync(keystorePath, 'utf-8');
    keystore = JSON.parse(keystoreContent);
  } catch (error) {
    throw new Error(`Failed to read keystore: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  for (const key of keystore) {
    try {
      const keyBytes = Buffer.from(key, 'base64');
      const secretKey = keyBytes.slice(1, 33);
      const keypair = Ed25519Keypair.fromSecretKey(secretKey);
      const derivedAddress = keypair.getPublicKey().toSuiAddress();
      if (derivedAddress === address) {
        return { keypair, address };
      }
    } catch {
      continue;
    }
  }

  throw new Error(`Could not find keypair for address ${address}`);
}

// ============================================================================
// Main
// ============================================================================

async function main() {
  // Validate ADMIN_CAP_ID is set
  if (!CONFIG.ADMIN_CAP_ID) {
    console.error('Error: ADMIN_CAP_ID environment variable is required.');
    console.error('Set it with: export ADMIN_CAP_ID=0x...');
    process.exit(1);
  }

  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '--help') {
    console.log(`
Set Mint Price Script

Usage:
  pnpm set-mint-price <price_in_sui>

Examples:
  pnpm set-mint-price 0.01    # Set to 0.01 SUI (10,000,000 MIST)
  pnpm set-mint-price 0.1     # Set to 0.1 SUI (100,000,000 MIST)
  pnpm set-mint-price 1       # Set to 1 SUI (1,000,000,000 MIST)
    `);
    process.exit(0);
  }

  const priceInSui = parseFloat(args[0]);
  if (isNaN(priceInSui) || priceInSui < 0) {
    console.error('Error: Invalid price. Must be a positive number.');
    process.exit(1);
  }

  const priceInMist = Math.floor(priceInSui * MIST_PER_SUI);

  console.log('\n=== Set Mint Price ===\n');
  console.log(`Network: ${CONFIG.NETWORK}`);
  console.log(`New Price: ${priceInSui} SUI (${priceInMist.toLocaleString()} MIST)`);

  // Initialize
  const client = new SuiClient({ url: getFullnodeUrl(CONFIG.NETWORK) });
  const { keypair, address } = await getActiveKeypair();

  console.log(`Admin Address: ${address}`);

  // Get current price
  const collection = await client.getObject({
    id: CONFIG.COLLECTION_ID,
    options: { showContent: true },
  });

  const fields = (collection.data?.content as { fields: Record<string, unknown> })?.fields;
  const currentPrice = Number(fields?.mint_price ?? 0);
  console.log(`Current Price: ${currentPrice / MIST_PER_SUI} SUI (${currentPrice.toLocaleString()} MIST)`);

  if (currentPrice === priceInMist) {
    console.log('\nPrice is already set to the requested value. No changes needed.');
    return;
  }

  // Create transaction
  const tx = new Transaction();

  tx.moveCall({
    target: `${CONFIG.PACKAGE_ID}::guardian::set_mint_price`,
    arguments: [
      tx.object(CONFIG.ADMIN_CAP_ID),
      tx.object(CONFIG.COLLECTION_ID),
      tx.pure.u64(priceInMist),
    ],
  });

  tx.setGasBudget(10_000_000);

  console.log('\nExecuting transaction...');

  const result = await client.signAndExecuteTransaction({
    signer: keypair,
    transaction: tx,
    options: { showEffects: true },
  });

  if (result.effects?.status?.status === 'success') {
    console.log(`\n✅ Success! TX: ${result.digest}`);
    console.log(`   View: https://suiscan.xyz/testnet/tx/${result.digest}`);
    console.log(`\nNew mint price: ${priceInSui} SUI`);
  } else {
    console.error(`\n❌ Failed: ${result.effects?.status?.error}`);
    process.exit(1);
  }
}

main().catch(console.error);
