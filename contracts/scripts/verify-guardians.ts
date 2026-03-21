/**
 * Pachamama Protocol - Guardian Verification Script
 *
 * Lists all Guardian NFTs for an address with their details
 *
 * Usage:
 *   pnpm verify-guardians [address]
 */

import { SuiClient, getFullnodeUrl } from '@mysten/sui/client';
import { execSync } from 'child_process';

// ============================================================================
// Configuration
// ============================================================================

const CONFIG = {
  PACKAGE_ID: '0xced4ae58e3bdd23f84010933778d42bbd6556e4cb5002119bc3ffb83fa3373d0',
  NETWORK: 'testnet' as const,
};

const LINEAGE_NAMES = ['ALTUS', 'UMBRA', 'IGNIS', 'LOTUS', 'AMARU'] as const;
const LINEAGE_COLORS = {
  ALTUS: '\x1b[36m',   // Cyan
  UMBRA: '\x1b[35m',   // Magenta
  IGNIS: '\x1b[31m',   // Red
  LOTUS: '\x1b[34m',   // Blue
  AMARU: '\x1b[33m',   // Yellow
};
const RESET = '\x1b[0m';

// ============================================================================
// Types
// ============================================================================

interface GuardianFields {
  lineage: number;
  level: string;
  generation: string;
  token_id: string;
  sacred_number: string;
  birth_epoch: string;
  dna: string;
  name: string;
}

// ============================================================================
// Main
// ============================================================================

async function main() {
  const address = process.argv[2] || execSync('sui client active-address', { encoding: 'utf-8' }).trim();

  console.log('\n=== Pachamama Protocol - Guardian Verification ===\n');
  console.log(`Address: ${address}`);
  console.log(`Network: ${CONFIG.NETWORK}\n`);

  const client = new SuiClient({ url: getFullnodeUrl(CONFIG.NETWORK) });

  // Query all owned objects
  const objects = await client.getOwnedObjects({
    owner: address,
    filter: {
      StructType: `${CONFIG.PACKAGE_ID}::guardian::Guardian`,
    },
    options: {
      showContent: true,
      showType: true,
    },
  });

  const guardians = objects.data.filter(obj =>
    obj.data?.type?.includes('guardian::Guardian')
  );

  if (guardians.length === 0) {
    console.log('No Guardians found for this address.\n');
    return;
  }

  console.log(`Found ${guardians.length} Guardian(s):\n`);
  console.log('─'.repeat(80));

  // Group by lineage for summary
  const lineageCounts: Record<string, number> = {};

  for (const guardian of guardians) {
    const content = guardian.data?.content;
    if (content?.dataType !== 'moveObject') continue;

    const fields = content.fields as unknown as GuardianFields;
    const lineageName = LINEAGE_NAMES[fields.lineage];
    const color = LINEAGE_COLORS[lineageName];

    lineageCounts[lineageName] = (lineageCounts[lineageName] || 0) + 1;

    const dnaHex = fields.dna ? Buffer.from(fields.dna as unknown as number[]).toString('hex').slice(0, 32) + '...' : 'N/A';

    console.log(`
${color}${lineageName}${RESET} Guardian #${fields.token_id}
  Object ID: ${guardian.data?.objectId}
  Level: ${fields.level} | Generation: ${fields.generation}
  Sacred Number: ${fields.sacred_number}
  Birth Epoch: ${fields.birth_epoch}
  DNA: ${dnaHex}
`);
  }

  console.log('─'.repeat(80));
  console.log('\nSummary:');
  for (const [lineage, count] of Object.entries(lineageCounts).sort((a, b) => b[1] - a[1])) {
    const color = LINEAGE_COLORS[lineage as keyof typeof LINEAGE_COLORS];
    console.log(`  ${color}${lineage}${RESET}: ${count}`);
  }
  console.log(`\n  Total: ${guardians.length} Guardian(s)\n`);
}

main().catch(console.error);
