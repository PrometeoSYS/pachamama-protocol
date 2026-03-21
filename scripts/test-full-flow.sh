#!/bin/bash
#
# Pachamama Protocol - Full Flow Integration Test
# Tests the complete user journey on testnet
#

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Load environment
source apps/web/.env.local 2>/dev/null || true

# Contract IDs from env or defaults
PACKAGE_ID="${NEXT_PUBLIC_PACKAGE_ID:-0xced4ae58e3bdd23f84010933778d42bbd6556e4cb5002119bc3ffb83fa3373d0}"
COLLECTION_ID="${NEXT_PUBLIC_COLLECTION_ID:-0x80eda0838c0098ff6fe7e840f26b54fd0b0bb80d508db61a219a90df12a6cece}"
KAWSAY_TREASURY_ID="${NEXT_PUBLIC_KAWSAY_TREASURY_ID:-0xc97e3c5d68109f68b077ae4815ed5f7fe5f36557f11ec26f12a86d5887f8a8d7}"
MINT_TRACKER_ID="${NEXT_PUBLIC_MINT_TRACKER_ID:-0x135466bf4ce4ae7a8335c540e78bcd06a8a4cc4d2459160631a9a29fa8ecc862}"
CALENDAR_STATE_ID="${NEXT_PUBLIC_CALENDAR_STATE_ID:-0x0}"

# System objects
SUI_RANDOM="0x0000000000000000000000000000000000000000000000000000000000000008"
SUI_CLOCK="0x0000000000000000000000000000000000000000000000000000000000000006"

# Test state
GUARDIAN_1=""
GUARDIAN_2=""
ADMIN_CAP=""
TEST_RESULTS=()

# Helper functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[PASS]${NC} $1"
    TEST_RESULTS+=("PASS: $1")
}

log_error() {
    echo -e "${RED}[FAIL]${NC} $1"
    TEST_RESULTS+=("FAIL: $1")
}

log_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_section() {
    echo ""
    echo -e "${YELLOW}========================================${NC}"
    echo -e "${YELLOW} $1${NC}"
    echo -e "${YELLOW}========================================${NC}"
}

# Check if sui CLI is available
check_sui_cli() {
    if ! command -v sui &> /dev/null; then
        export PATH="$HOME/.sui/bin:$PATH"
    fi

    if ! command -v sui &> /dev/null; then
        log_error "SUI CLI not found. Please install it first."
        exit 1
    fi

    log_info "Using SUI CLI: $(which sui)"
    log_info "Active address: $(sui client active-address)"
}

# Get current balance
get_balance() {
    sui client gas --json 2>/dev/null | grep -o '"totalBalance":"[0-9]*"' | grep -o '[0-9]*' | head -1
}

# Extract object ID from transaction result
extract_created_object() {
    local result="$1"
    local type_filter="$2"
    echo "$result" | grep -A2 "\"objectType\":.*$type_filter" | grep -o '"objectId": "[^"]*"' | head -1 | grep -o '0x[a-fA-F0-9]*'
}

# Get owned objects of type
get_owned_objects() {
    local type="$1"
    sui client objects --json 2>/dev/null | grep -B5 "\"objectType\":.*$type" | grep -o '"objectId": "[^"]*"' | grep -o '0x[a-fA-F0-9]*'
}

# ==================== TESTS ====================

test_check_config() {
    log_section "1. Checking Configuration"

    log_info "Package ID: $PACKAGE_ID"
    log_info "Collection ID: $COLLECTION_ID"
    log_info "KAWSAY Treasury: $KAWSAY_TREASURY_ID"
    log_info "Mint Tracker: $MINT_TRACKER_ID"
    log_info "Calendar State: $CALENDAR_STATE_ID"

    # Check balance
    local balance=$(get_balance)
    log_info "Balance: $balance MIST ($(echo "scale=4; $balance/1000000000" | bc) SUI)"

    if [ "$balance" -lt 1000000000 ]; then
        log_warning "Low balance! Need at least 1 SUI for testing."
        log_info "Get testnet SUI: sui client faucet"
    fi

    # Check for AdminCap
    ADMIN_CAP=$(get_owned_objects "guardian::AdminCap" | head -1)
    if [ -n "$ADMIN_CAP" ]; then
        log_success "AdminCap found: $ADMIN_CAP"
    else
        log_warning "AdminCap not found - admin functions will fail"
    fi

    log_success "Configuration check complete"
}

test_public_mint() {
    log_section "2. Testing Public Mint"

    log_info "Minting Guardian with 1 SUI payment..."

    local result=$(sui client call \
        --package "$PACKAGE_ID" \
        --module guardian \
        --function public_mint \
        --args "$COLLECTION_ID" "$MINT_TRACKER_ID" "$SUI_RANDOM" "TestGuardian1" \
        --gas-budget 100000000 \
        --json 2>&1)

    if echo "$result" | grep -q '"status": "success"'; then
        GUARDIAN_1=$(echo "$result" | grep -o '"objectId": "0x[a-fA-F0-9]*"' | head -1 | grep -o '0x[a-fA-F0-9]*')
        log_success "Minted Guardian 1: $GUARDIAN_1"
    else
        log_error "Mint failed: $(echo "$result" | grep -o '"error":.*' | head -1)"
        return 1
    fi
}

test_admin_mint() {
    log_section "3. Testing Admin Mint"

    if [ -z "$ADMIN_CAP" ]; then
        log_warning "Skipping admin mint - no AdminCap"
        return 0
    fi

    log_info "Admin minting Guardian with IGNIS lineage..."

    local result=$(sui client call \
        --package "$PACKAGE_ID" \
        --module guardian \
        --function admin_mint \
        --args "$ADMIN_CAP" "$COLLECTION_ID" "TestGuardian2" 2 \
        --gas-budget 100000000 \
        --json 2>&1)

    if echo "$result" | grep -q '"status": "success"'; then
        GUARDIAN_2=$(echo "$result" | grep -o '"objectId": "0x[a-fA-F0-9]*"' | head -1 | grep -o '0x[a-fA-F0-9]*')
        log_success "Admin minted Guardian 2: $GUARDIAN_2"
    else
        log_error "Admin mint failed"
        return 1
    fi
}

test_admin_level_up() {
    log_section "4. Testing Admin Level Up"

    if [ -z "$ADMIN_CAP" ] || [ -z "$GUARDIAN_1" ]; then
        log_warning "Skipping level up - missing AdminCap or Guardian"
        return 0
    fi

    log_info "Leveling up Guardian 1 to Level 3..."

    local result=$(sui client call \
        --package "$PACKAGE_ID" \
        --module guardian \
        --function admin_level_up \
        --args "$ADMIN_CAP" "$GUARDIAN_1" 3 \
        --gas-budget 50000000 \
        --json 2>&1)

    if echo "$result" | grep -q '"status": "success"'; then
        log_success "Guardian 1 leveled up to Level 3"
    else
        log_error "Level up failed"
        return 1
    fi

    if [ -n "$GUARDIAN_2" ]; then
        log_info "Leveling up Guardian 2 to Level 3..."

        result=$(sui client call \
            --package "$PACKAGE_ID" \
            --module guardian \
            --function admin_level_up \
            --args "$ADMIN_CAP" "$GUARDIAN_2" 3 \
            --gas-budget 50000000 \
            --json 2>&1)

        if echo "$result" | grep -q '"status": "success"'; then
            log_success "Guardian 2 leveled up to Level 3"
        else
            log_error "Guardian 2 level up failed"
        fi
    fi
}

test_initialize_kawsay() {
    log_section "5. Testing KAWSAY Initialization"

    if [ -z "$GUARDIAN_1" ]; then
        log_warning "Skipping KAWSAY init - no Guardian"
        return 0
    fi

    log_info "Initializing KAWSAY tracking for Guardian 1..."

    local result=$(sui client call \
        --package "$PACKAGE_ID" \
        --module kawsay \
        --function initialize_guardian_kawsay \
        --args "$KAWSAY_TREASURY_ID" "$GUARDIAN_1" \
        --gas-budget 50000000 \
        --json 2>&1)

    if echo "$result" | grep -q '"status": "success"'; then
        log_success "KAWSAY initialized for Guardian 1"
    else
        log_error "KAWSAY init failed"
        return 1
    fi
}

test_hibernation() {
    log_section "6. Testing Hibernation"

    if [ -z "$GUARDIAN_1" ]; then
        log_warning "Skipping hibernation - no Guardian"
        return 0
    fi

    log_info "Starting hibernation for Guardian 1..."

    local result=$(sui client call \
        --package "$PACKAGE_ID" \
        --module guardian \
        --function start_hibernation \
        --args "$GUARDIAN_1" \
        --gas-budget 50000000 \
        --json 2>&1)

    if echo "$result" | grep -q '"status": "success"'; then
        log_success "Hibernation started"
    else
        log_error "Start hibernation failed"
        return 1
    fi

    log_info "Ending hibernation for Guardian 1..."

    result=$(sui client call \
        --package "$PACKAGE_ID" \
        --module guardian \
        --function end_hibernation \
        --args "$GUARDIAN_1" \
        --gas-budget 50000000 \
        --json 2>&1)

    if echo "$result" | grep -q '"status": "success"'; then
        log_success "Hibernation ended"
    else
        log_error "End hibernation failed"
        return 1
    fi
}

test_tinkuy() {
    log_section "7. Testing Tinkuy (Breeding)"

    if [ -z "$GUARDIAN_1" ] || [ -z "$GUARDIAN_2" ]; then
        log_warning "Skipping Tinkuy - need 2 Guardians"
        return 0
    fi

    log_info "Initiating Tinkuy between Guardian 1 and Guardian 2..."

    local result=$(sui client call \
        --package "$PACKAGE_ID" \
        --module guardian \
        --function initiate_tinkuy \
        --args "$COLLECTION_ID" "$GUARDIAN_1" "$GUARDIAN_2" "$CALENDAR_STATE_ID" "$SUI_RANDOM" 0 \
        --gas-budget 100000000 \
        --json 2>&1)

    if echo "$result" | grep -q '"status": "success"'; then
        log_success "Tinkuy initiated successfully!"
    else
        log_error "Tinkuy failed: $(echo "$result" | grep -o '"error":.*' | head -1)"
        return 1
    fi
}

test_advance_calendar() {
    log_section "8. Testing Calendar Advance"

    if [ -z "$CALENDAR_STATE_ID" ] || [ "$CALENDAR_STATE_ID" = "0x0" ]; then
        log_warning "Skipping calendar - not configured"
        return 0
    fi

    log_info "Advancing calendar..."

    local result=$(sui client call \
        --package "$PACKAGE_ID" \
        --module calendar \
        --function advance_calendar \
        --args "$CALENDAR_STATE_ID" \
        --gas-budget 50000000 \
        --json 2>&1)

    if echo "$result" | grep -q '"status": "success"'; then
        log_success "Calendar advanced"
    else
        log_warning "Calendar advance skipped (epoch unchanged or error)"
    fi
}

# ==================== MAIN ====================

main() {
    echo ""
    echo "=============================================="
    echo "  PACHAMAMA PROTOCOL - FULL FLOW TEST"
    echo "=============================================="
    echo ""

    check_sui_cli

    # Run all tests
    test_check_config
    test_public_mint
    test_admin_mint
    test_admin_level_up
    test_initialize_kawsay
    test_hibernation
    test_tinkuy
    test_advance_calendar

    # Summary
    log_section "TEST SUMMARY"

    local passed=0
    local failed=0

    for result in "${TEST_RESULTS[@]}"; do
        if [[ "$result" == PASS:* ]]; then
            ((passed++))
            echo -e "${GREEN}$result${NC}"
        else
            ((failed++))
            echo -e "${RED}$result${NC}"
        fi
    done

    echo ""
    echo "========================================"
    echo -e "Total: $((passed + failed)) | ${GREEN}Passed: $passed${NC} | ${RED}Failed: $failed${NC}"
    echo "========================================"

    if [ "$failed" -gt 0 ]; then
        exit 1
    fi
}

# Run main
main "$@"
