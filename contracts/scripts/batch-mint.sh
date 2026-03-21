#!/bin/zsh
#
# Pachamama Protocol - Batch Minting Script
#
# Usage: ./batch-mint.sh [count] [--random|--lineage <0-4>]
#
# Examples:
#   ./batch-mint.sh 10 --random       # Mint 10 random Guardians
#   ./batch-mint.sh 5 --lineage 4     # Mint 5 AMARU Guardians
#   ./batch-mint.sh 100 --random      # Mint 100 with random distribution
#

set -e

# Configuration (use env vars or defaults)
PACKAGE="${PACKAGE_ID:-0xced4ae58e3bdd23f84010933778d42bbd6556e4cb5002119bc3ffb83fa3373d0}"
COLLECTION="${COLLECTION_ID:-0x80eda0838c0098ff6fe7e840f26b54fd0b0bb80d508db61a219a90df12a6cece}"
ADMIN_CAP="${ADMIN_CAP_ID:?Error: ADMIN_CAP_ID environment variable required}"
GAS_BUDGET=50000000

# Rarity weights (must sum to 100)
ALTUS_WEIGHT=35  # Common
UMBRA_WEIGHT=25  # Uncommon
IGNIS_WEIGHT=20  # Rare
LOTUS_WEIGHT=15  # Epic
AMARU_WEIGHT=5   # Legendary

LINEAGE_NAMES=("ALTUS" "UMBRA" "IGNIS" "LOTUS" "AMARU")

# Parse arguments
COUNT=${1:-10}
MODE="random"
SPECIFIC_LINEAGE=""

if [[ "$2" == "--lineage" ]]; then
    MODE="specific"
    SPECIFIC_LINEAGE=$3
    if [[ -z "$SPECIFIC_LINEAGE" ]] || [[ "$SPECIFIC_LINEAGE" -lt 0 ]] || [[ "$SPECIFIC_LINEAGE" -gt 4 ]]; then
        echo "Error: Lineage must be between 0 and 4"
        echo "  0 = ALTUS, 1 = UMBRA, 2 = IGNIS, 3 = LOTUS, 4 = AMARU"
        exit 1
    fi
fi

# Get recipient address
RECIPIENT=$(sui client active-address)

echo ""
echo "=== Pachamama Protocol - Batch Minting ==="
echo ""
echo "Package:    $PACKAGE"
echo "Collection: $COLLECTION"
echo "Recipient:  $RECIPIENT"
echo "Count:      $COUNT"
if [[ "$MODE" == "specific" ]]; then
    echo "Lineage:    ${LINEAGE_NAMES[$SPECIFIC_LINEAGE]} ($SPECIFIC_LINEAGE)"
else
    echo "Mode:       Random distribution"
fi
echo ""

# Function to get random lineage based on weights
get_random_lineage() {
    local roll=$((RANDOM % 100))

    if [ $roll -lt $ALTUS_WEIGHT ]; then
        echo 0
    elif [ $roll -lt $((ALTUS_WEIGHT + UMBRA_WEIGHT)) ]; then
        echo 1
    elif [ $roll -lt $((ALTUS_WEIGHT + UMBRA_WEIGHT + IGNIS_WEIGHT)) ]; then
        echo 2
    elif [ $roll -lt $((ALTUS_WEIGHT + UMBRA_WEIGHT + IGNIS_WEIGHT + LOTUS_WEIGHT)) ]; then
        echo 3
    else
        echo 4
    fi
}

# Initialize counters
minted_altus=0
minted_umbra=0
minted_ignis=0
minted_lotus=0
minted_amaru=0

# Mint loop
echo "Starting minting..."
echo ""

i=1
while [ $i -le $COUNT ]; do
    # Determine lineage
    if [ "$MODE" = "specific" ]; then
        lineage=$SPECIFIC_LINEAGE
    else
        lineage=$(get_random_lineage)
    fi

    lineage_name=${LINEAGE_NAMES[$lineage]}

    printf "[$i/$COUNT] Minting $lineage_name... "

    # Execute mint
    result=$(sui client call \
        --package $PACKAGE \
        --module guardian \
        --function admin_mint \
        --args $ADMIN_CAP $COLLECTION $lineage $RECIPIENT \
        --gas-budget $GAS_BUDGET 2>&1)

    if echo "$result" | grep -q "Status: Success"; then
        token_id=$(echo "$result" | grep -o "token_id.*" | head -1 | awk '{print $3}')
        sacred=$(echo "$result" | grep -o "sacred_number.*" | head -1 | awk '{print $3}')
        echo "Success! Token #$token_id (Sacred: $sacred)"
        case $lineage in
            0) minted_altus=$((minted_altus + 1)) ;;
            1) minted_umbra=$((minted_umbra + 1)) ;;
            2) minted_ignis=$((minted_ignis + 1)) ;;
            3) minted_lotus=$((minted_lotus + 1)) ;;
            4) minted_amaru=$((minted_amaru + 1)) ;;
        esac
    else
        echo "Failed!"
        echo "$result" | grep -i error | head -1
    fi

    # Small delay to avoid rate limiting
    sleep 0.5
    i=$((i + 1))
done

echo ""
echo "=== Minting Complete ==="
echo ""
echo "Distribution:"
if [ $minted_altus -gt 0 ]; then echo "  ALTUS: $minted_altus"; fi
if [ $minted_umbra -gt 0 ]; then echo "  UMBRA: $minted_umbra"; fi
if [ $minted_ignis -gt 0 ]; then echo "  IGNIS: $minted_ignis"; fi
if [ $minted_lotus -gt 0 ]; then echo "  LOTUS: $minted_lotus"; fi
if [ $minted_amaru -gt 0 ]; then echo "  AMARU: $minted_amaru"; fi

total=$((minted_altus + minted_umbra + minted_ignis + minted_lotus + minted_amaru))
echo ""
echo "Total: $total/$COUNT minted successfully"
echo ""
