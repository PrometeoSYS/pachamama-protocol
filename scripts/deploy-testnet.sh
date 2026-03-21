#!/bin/bash
# Pachamama Protocol - Testnet Deployment Script
# Run from project root: ./scripts/deploy-testnet.sh

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}       PACHAMAMA PROTOCOL - TESTNET DEPLOYMENT${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"

# Check SUI CLI
export PATH="$HOME/.sui/bin:$PATH"
if ! command -v sui &> /dev/null; then
    echo -e "${RED}Error: SUI CLI not found. Install from https://docs.sui.io/guides/developer/getting-started/sui-install${NC}"
    exit 1
fi

# Verify we're on testnet
ACTIVE_ENV=$(sui client active-env 2>/dev/null || echo "unknown")
echo -e "\n${YELLOW}Active environment: ${ACTIVE_ENV}${NC}"

if [[ "$ACTIVE_ENV" != "testnet" ]]; then
    echo -e "${RED}Warning: Not on testnet! Switching to testnet...${NC}"
    sui client switch --env testnet || {
        echo -e "${RED}Failed to switch to testnet. Please configure it manually:${NC}"
        echo "  sui client new-env --alias testnet --rpc https://fullnode.testnet.sui.io:443"
        exit 1
    }
fi

# Get active address
DEPLOYER=$(sui client active-address)
echo -e "${BLUE}Deployer address: ${DEPLOYER}${NC}"

# Check balance
echo -e "\n${YELLOW}Checking SUI balance...${NC}"
sui client gas

echo -e "\n${YELLOW}Do you want to proceed with deployment? (y/n)${NC}"
read -r PROCEED
if [[ "$PROCEED" != "y" ]]; then
    echo "Deployment cancelled."
    exit 0
fi

# Build contracts
echo -e "\n${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${YELLOW}Step 1: Building contracts...${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"

cd contracts/pachamama
sui move build

# Deploy package
echo -e "\n${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${YELLOW}Step 2: Deploying package to testnet...${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"

DEPLOY_OUTPUT=$(sui client publish --gas-budget 500000000 --skip-dependency-verification 2>&1)
echo "$DEPLOY_OUTPUT"

# Extract Package ID
PACKAGE_ID=$(echo "$DEPLOY_OUTPUT" | grep -A1 "Published Objects" | grep "PackageID" | awk '{print $NF}' || true)

if [[ -z "$PACKAGE_ID" ]]; then
    # Alternative extraction method
    PACKAGE_ID=$(echo "$DEPLOY_OUTPUT" | grep "Package ID" | awk '{print $NF}' || true)
fi

if [[ -z "$PACKAGE_ID" ]]; then
    echo -e "${RED}Could not extract Package ID. Please find it in the output above.${NC}"
    echo -e "${YELLOW}Look for 'PackageID' or 'Package ID' in the Published Objects section.${NC}"
    echo -e "\n${YELLOW}Enter the Package ID manually:${NC}"
    read -r PACKAGE_ID
fi

echo -e "\n${GREEN}Package ID: ${PACKAGE_ID}${NC}"

# Save deployment info
DEPLOY_FILE="../../deployment-testnet.json"
cd ../..

echo -e "\n${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${YELLOW}Step 3: Finding created objects...${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"

# Query for created objects
echo -e "${YELLOW}Querying created objects (Collection, KawsayTreasury, MintTracker, etc.)...${NC}"
echo -e "${YELLOW}These are created automatically by init functions during deployment.${NC}"

# Get objects owned by deployer
sui client objects --json 2>/dev/null | head -100 || true

echo -e "\n${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${YELLOW}Step 4: Setting up Protocol Treasury...${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"

# Create Protocol Treasury
echo -e "${YELLOW}Creating ProtocolTreasury shared object...${NC}"
sui client call \
    --package "$PACKAGE_ID" \
    --module protocol_treasury \
    --function create_and_share_treasury \
    --gas-budget 50000000

echo -e "\n${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${YELLOW}Step 5: Setting up Marketplace (TransferPolicy + RoyaltyTreasury)...${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"

# Find Publisher object
echo -e "${YELLOW}Finding Publisher object...${NC}"
PUBLISHER_ID=$(sui client objects --json 2>/dev/null | grep -B5 "Publisher" | grep "objectId" | head -1 | awk -F'"' '{print $4}' || true)

if [[ -z "$PUBLISHER_ID" ]]; then
    echo -e "${YELLOW}Could not auto-detect Publisher ID. Please enter it manually:${NC}"
    echo -e "${YELLOW}(You can find it in the deployment output or by running: sui client objects)${NC}"
    read -r PUBLISHER_ID
fi

echo -e "${GREEN}Publisher ID: ${PUBLISHER_ID}${NC}"

# Setup marketplace
echo -e "${YELLOW}Creating TransferPolicy and RoyaltyTreasury...${NC}"
sui client call \
    --package "$PACKAGE_ID" \
    --module kiosk \
    --function setup_marketplace \
    --args "$PUBLISHER_ID" \
    --gas-budget 50000000

echo -e "\n${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}DEPLOYMENT COMPLETE!${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"

echo -e "\n${YELLOW}Next steps:${NC}"
echo -e "1. Find the created object IDs using: sui client objects"
echo -e "2. Update apps/web/src/config/contracts.ts with the new IDs"
echo -e "3. Update .env.local with the new IDs"

echo -e "\n${YELLOW}Required Object IDs to find:${NC}"
echo -e "  - PACKAGE_ID: ${PACKAGE_ID}"
echo -e "  - COLLECTION_ID: (look for Collection object)"
echo -e "  - KAWSAY_TREASURY_ID: (look for KawsayTreasury)"
echo -e "  - MINT_TRACKER_ID: (look for MintTracker)"
echo -e "  - PROTOCOL_TREASURY_ID: (created in Step 4)"
echo -e "  - ROYALTY_TREASURY_ID: (created in Step 5)"
echo -e "  - TRANSFER_POLICY_ID: (created in Step 5)"
echo -e "  - Phase 5 State IDs: PopulationState, DiseaseState, etc."

echo -e "\n${GREEN}Run this to see all objects:${NC}"
echo -e "  sui client objects"
