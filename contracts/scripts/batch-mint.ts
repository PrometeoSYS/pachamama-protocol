/**
 * Pachamama Protocol - Batch Minting Script
 *
 * Mints multiple Guardian NFTs in batches using the admin_mint_batch function
 *
 * Usage:
 *   pnpm batch-mint [options]
 *
 * Options:
 *   --count <number>     Number of Guardians to mint (default: 10)
 *   --lineage <0-4>      Specific lineage to mint (0=ALTUS, 1=UMBRA, 2=IGNIS, 3=LOTUS, 4=AMARU)
 *   --random             Random lineage distribution based on rarity
 *   --recipient <addr>   Recipient address (default: current wallet)
 *   --dry-run            Show what would be minted without executing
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
  // Contract addresses (from deployment)
  PACKAGE_ID: '0xced4ae58e3bdd23f84010933778d42bbd6556e4cb5002119bc3ffb83fa3373d0',
  COLLECTION_ID: '0x80eda0838c0098ff6fe7e840f26b54fd0b0bb80d508db61a219a90df12a6cece',
  // ADMIN_CAP_ID changes with each deployment - set via environment variable
  ADMIN_CAP_ID: process.env.ADMIN_CAP_ID || '',

  // Network
  NETWORK: 'testnet' as const,

  // Batch settings
  MAX_BATCH_SIZE: 50,  // Max guardians per transaction
  GAS_BUDGET: 100_000_000,  // 0.1 SUI per batch

  // Lineage rarity distribution (must sum to 10000 = 100%)
  RARITY_DISTRIBUTION: {
    ALTUS: 3500,  // 35% - Common
    UMBRA: 2500,  // 25% - Uncommon
    IGNIS: 2000,  // 20% - Rare
    LOTUS: 1500,  // 15% - Epic
    AMARU: 500,   // 5%  - Legendary
  }
};

const LINEAGE_NAMES = ['ALTUS', 'UMBRA', 'IGNIS', 'LOTUS', 'AMARU'] as const;

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get a random lineage based on rarity distribution
 */
function getRandomLineage(): number {
  const roll = Math.floor(Math.random() * 10000);
  let cumulative = 0;

  for (let i = 0; i < 5; i++) {
    cumulative += Object.values(CONFIG.RARITY_DISTRIBUTION)[i];
    if (roll < cumulative) {
      return i;
    }
  }

  return 0; // Default to ALTUS
}

/**
 * Generate lineages for minting
 */
function generateLineages(count: number, specificLineage?: number): number[] {
  if (specificLineage !== undefined) {
    return Array(count).fill(specificLineage);
  }

  return Array(count).fill(0).map(() => getRandomLineage());
}

/**
 * Get the current active keypair from SUI CLI
 */
async function getActiveKeypair(): Promise<{ keypair: Ed25519Keypair; address: string }> {
  // Get active address
  const address = execSync('sui client active-address', { encoding: 'utf-8' }).trim();

  // Get keystore path
  const configOutput = execSync('sui client active-env', { encoding: 'utf-8' });
  const homeDir = process.env.HOME || '';
  const keystorePath = path.join(homeDir, '.sui', 'sui_config', 'sui.keystore');

  // Read keystore
  let keystore: string[];
  try {
    const keystoreContent = fs.readFileSync(keystorePath, 'utf-8');
    keystore = JSON.parse(keystoreContent);
  } catch (error) {
    throw new Error(`Failed to read keystore at ${keystorePath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  // Find the key for our address
  for (const key of keystore) {
    try {
      // SUI keystore stores keys as base64
      const keyBytes = Buffer.from(key, 'base64');

      // Skip the first byte (scheme flag)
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

/**
 * Parse command line arguments
 */
function parseArgs(): {
  count: number;
  lineage?: number;
  random: boolean;
  recipient?: string;
  dryRun: boolean;
} {
  const args = process.argv.slice(2);
  const result = {
    count: 10,
    lineage: undefined as number | undefined,
    random: false,
    recipient: undefined as string | undefined,
    dryRun: false,
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--count':
        result.count = parseInt(args[++i], 10);
        break;
      case '--lineage':
        result.lineage = parseInt(args[++i], 10);
        if (result.lineage < 0 || result.lineage > 4) {
          throw new Error('Lineage must be between 0 and 4');
        }
        break;
      case '--random':
        result.random = true;
        break;
      case '--recipient':
        result.recipient = args[++i];
        break;
      case '--dry-run':
        result.dryRun = true;
        break;
      case '--help':
        console.log(`
Pachamama Protocol - Batch Minting Script

Usage:
  pnpm batch-mint [options]

Options:
  --count <number>     Number of Guardians to mint (default: 10)
  --lineage <0-4>      Specific lineage (0=ALTUS, 1=UMBRA, 2=IGNIS, 3=LOTUS, 4=AMARU)
  --random             Random lineage distribution based on rarity
  --recipient <addr>   Recipient address (default: current wallet)
  --dry-run            Show what would be minted without executing

Examples:
  pnpm batch-mint --count 100 --random
  pnpm batch-mint --count 50 --lineage 4
  pnpm batch-mint --count 20 --recipient 0x123...
        `);
        process.exit(0);
    }
  }

  return result;
}

/**
 * Count lineages in an array
 */
function countLineages(lineages: number[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const l of lineages) {
    const name = LINEAGE_NAMES[l];
    counts[name] = (counts[name] || 0) + 1;
  }
  return counts;
}

// ============================================================================
// Main Execution
// ============================================================================

async function main() {
  console.log('\n=== Pachamama Protocol - Batch Minting ===\n');

  // Validate ADMIN_CAP_ID is set
  if (!CONFIG.ADMIN_CAP_ID) {
    console.error('Error: ADMIN_CAP_ID environment variable is required.');
    console.error('Set it with: export ADMIN_CAP_ID=0x...');
    process.exit(1);
  }

  const args = parseArgs();

  // Initialize client
  const client = new SuiClient({ url: getFullnodeUrl(CONFIG.NETWORK) });

  // Get keypair
  const { keypair, address } = await getActiveKeypair();
  const recipient = args.recipient || address;

  console.log(`Network: ${CONFIG.NETWORK}`);
  console.log(`Sender: ${address}`);
  console.log(`Recipient: ${recipient}`);
  console.log(`Count: ${args.count}`);
  console.log(`Mode: ${args.lineage !== undefined ? LINEAGE_NAMES[args.lineage] : args.random ? 'Random' : 'Random'}`);

  // Generate lineages
  const lineages = generateLineages(args.count, args.lineage);
  const lineageCounts = countLineages(lineages);

  console.log('\nLineage Distribution:');
  for (const [name, count] of Object.entries(lineageCounts)) {
    const percentage = ((count / args.count) * 100).toFixed(1);
    console.log(`  ${name}: ${count} (${percentage}%)`);
  }

  if (args.dryRun) {
    console.log('\n[DRY RUN] No transactions will be executed.\n');
    return;
  }

  // Check gas balance
  const balance = await client.getBalance({ owner: address });
  const balanceSUI = Number(balance.totalBalance) / 1_000_000_000;
  console.log(`\nGas Balance: ${balanceSUI.toFixed(4)} SUI`);

  const estimatedGas = (Math.ceil(args.count / CONFIG.MAX_BATCH_SIZE) * CONFIG.GAS_BUDGET) / 1_000_000_000;
  console.log(`Estimated Gas: ~${estimatedGas.toFixed(4)} SUI`);

  if (balanceSUI < estimatedGas) {
    console.error('Insufficient gas balance!');
    process.exit(1);
  }

  // Process in batches
  const batches = [];
  for (let i = 0; i < lineages.length; i += CONFIG.MAX_BATCH_SIZE) {
    batches.push(lineages.slice(i, i + CONFIG.MAX_BATCH_SIZE));
  }

  console.log(`\nProcessing ${batches.length} batch(es)...\n`);

  const results: { batch: number; txDigest: string; count: number }[] = [];

  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    const batch = batches[batchIndex];
    console.log(`Batch ${batchIndex + 1}/${batches.length} (${batch.length} guardians)...`);

    // Create transaction
    const tx = new Transaction();

    // Prepare arguments for batch mint
    const batchLineages = tx.pure.vector('u8', batch);
    const batchRecipients = tx.pure.vector('address', Array(batch.length).fill(recipient));

    tx.moveCall({
      target: `${CONFIG.PACKAGE_ID}::guardian::admin_mint_batch`,
      arguments: [
        tx.object(CONFIG.ADMIN_CAP_ID),
        tx.object(CONFIG.COLLECTION_ID),
        batchLineages,
        batchRecipients,
      ],
    });

    tx.setGasBudget(CONFIG.GAS_BUDGET);

    // Execute transaction
    const result = await client.signAndExecuteTransaction({
      signer: keypair,
      transaction: tx,
      options: {
        showEffects: true,
        showEvents: true,
      },
    });

    if (result.effects?.status?.status === 'success') {
      console.log(`  Success! TX: ${result.digest}`);
      results.push({
        batch: batchIndex + 1,
        txDigest: result.digest,
        count: batch.length,
      });
    } else {
      console.error(`  Failed! Error: ${result.effects?.status?.error}`);
    }

    // Small delay between batches
    if (batchIndex < batches.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  // Summary
  console.log('\n=== Minting Complete ===\n');
  console.log(`Total Minted: ${results.reduce((sum, r) => sum + r.count, 0)}/${args.count}`);
  console.log('\nTransactions:');
  for (const r of results) {
    console.log(`  Batch ${r.batch}: ${r.count} guardians - https://suiscan.xyz/testnet/tx/${r.txDigest}`);
  }
  console.log('');
}

main().catch(console.error);
