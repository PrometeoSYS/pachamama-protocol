/// Ownership History - Tracks previous owners for royalty distribution
/// When a Guardian is sold, 2% royalty is split among all previous owners
/// Closer to sale = higher percentage (weighted distribution)
#[allow(unused_const)]
module pachamama::ownership_history {
    use sui::event;

    // ============================================================================
    // Errors
    // ============================================================================

    const EHistoryNotFound: u64 = 0;
    const ENoOwnersInHistory: u64 = 1;
    const EInvalidWeight: u64 = 2;
    const EOwnerNotFound: u64 = 3;

    // ============================================================================
    // Constants
    // ============================================================================

    /// Maximum owners to track (for gas efficiency)
    const MAX_OWNERS_TRACKED: u64 = 10;

    /// Weight decay factor (each previous owner gets 60% of next owner's weight)
    /// Example: Owner 3 (most recent) = 100, Owner 2 = 60, Owner 1 = 36
    const WEIGHT_DECAY_PERCENT: u64 = 60;

    /// Basis points for calculations
    const BPS_DENOMINATOR: u64 = 10_000;

    // ============================================================================
    // Structs
    // ============================================================================

    /// Ownership record for a single owner
    public struct OwnerRecord has store, copy, drop {
        /// Owner address
        owner: address,
        /// Epoch when they acquired the Guardian
        acquired_epoch: u64,
        /// Epoch when they sold (0 if current owner)
        sold_epoch: u64,
        /// Purchase price (for statistics)
        purchase_price: u64,
    }

    /// Complete ownership history for a Guardian
    public struct OwnershipHistory has key, store {
        id: UID,
        /// Guardian ID this history belongs to
        guardian_id: ID,
        /// List of previous owners (most recent last)
        owners: vector<OwnerRecord>,
        /// Current owner
        current_owner: address,
        /// Total number of sales
        total_sales: u64,
        /// Total volume traded
        total_volume: u64,
    }

    /// Royalty distribution result
    public struct RoyaltyShare has store, copy, drop {
        owner: address,
        share_bps: u64,  // Share in basis points (out of 10000)
        amount: u64,     // Actual amount to receive
    }

    // ============================================================================
    // Events
    // ============================================================================

    public struct HistoryCreated has copy, drop {
        history_id: ID,
        guardian_id: ID,
        initial_owner: address,
    }

    public struct OwnershipTransferred has copy, drop {
        guardian_id: ID,
        from: address,
        to: address,
        price: u64,
        sale_number: u64,
    }

    public struct RoyaltiesCalculated has copy, drop {
        guardian_id: ID,
        total_royalty: u64,
        num_beneficiaries: u64,
    }

    // ============================================================================
    // Core Functions
    // ============================================================================

    /// Create ownership history for a new Guardian
    public fun create_history(
        guardian_id: ID,
        initial_owner: address,
        ctx: &mut TxContext
    ): OwnershipHistory {
        let history = OwnershipHistory {
            id: object::new(ctx),
            guardian_id,
            owners: vector::empty(),
            current_owner: initial_owner,
            total_sales: 0,
            total_volume: 0,
        };

        event::emit(HistoryCreated {
            history_id: object::id(&history),
            guardian_id,
            initial_owner,
        });

        history
    }

    /// Record a ownership transfer (sale)
    public fun record_transfer(
        history: &mut OwnershipHistory,
        new_owner: address,
        sale_price: u64,
        current_epoch: u64,
    ) {
        let previous_owner = history.current_owner;

        // Create record for the previous owner
        let record = OwnerRecord {
            owner: previous_owner,
            acquired_epoch: if (vector::length(&history.owners) == 0) {
                0 // Genesis owner
            } else {
                let last_idx = vector::length(&history.owners) - 1;
                vector::borrow(&history.owners, last_idx).sold_epoch
            },
            sold_epoch: current_epoch,
            purchase_price: if (history.total_sales == 0) { 0 } else {
                // Get last sale price as their purchase price
                history.total_volume / history.total_sales
            },
        };

        // Add to history
        vector::push_back(&mut history.owners, record);

        // Keep only last MAX_OWNERS_TRACKED owners
        while (vector::length(&history.owners) > MAX_OWNERS_TRACKED) {
            vector::remove(&mut history.owners, 0);
        };

        // Update state
        history.current_owner = new_owner;
        history.total_sales = history.total_sales + 1;
        history.total_volume = history.total_volume + sale_price;

        event::emit(OwnershipTransferred {
            guardian_id: history.guardian_id,
            from: previous_owner,
            to: new_owner,
            price: sale_price,
            sale_number: history.total_sales,
        });
    }

    /// Calculate royalty distribution among previous owners
    /// Returns a vector of (address, amount) pairs
    /// Uses weighted distribution: closer to sale = higher share
    public fun calculate_royalty_distribution(
        history: &OwnershipHistory,
        total_royalty: u64,
    ): vector<RoyaltyShare> {
        let mut shares = vector::empty<RoyaltyShare>();
        let num_owners = vector::length(&history.owners);

        if (num_owners == 0 || total_royalty == 0) {
            return shares
        };

        // Calculate weights (most recent = highest weight)
        // Weight formula: weight_n = 100, weight_n-1 = 60, weight_n-2 = 36, etc.
        let mut weights = vector::empty<u64>();
        let mut total_weight = 0u64;
        let mut current_weight = 100u64;

        // Start from most recent (last in vector) to oldest
        let mut i = num_owners;
        while (i > 0) {
            i = i - 1;
            vector::push_back(&mut weights, current_weight);
            total_weight = total_weight + current_weight;
            // Decay weight for next (older) owner
            current_weight = (current_weight * WEIGHT_DECAY_PERCENT) / 100;
            // Minimum weight of 1
            if (current_weight == 0) {
                current_weight = 1;
            };
        };

        // Reverse weights to match owner order
        let mut reversed_weights = vector::empty<u64>();
        let weight_len = vector::length(&weights);
        i = weight_len;
        while (i > 0) {
            i = i - 1;
            vector::push_back(&mut reversed_weights, *vector::borrow(&weights, i));
        };

        // Calculate shares based on weights
        let mut distributed = 0u64;
        i = 0;
        while (i < num_owners) {
            let owner_record = vector::borrow(&history.owners, i);
            let weight = *vector::borrow(&reversed_weights, i);

            // Calculate share: (weight / total_weight) * total_royalty
            let share_bps = (weight * BPS_DENOMINATOR) / total_weight;
            let amount = if (i == num_owners - 1) {
                // Last owner gets remainder to avoid rounding errors
                // Protect against underflow if rounding accumulated more than total
                if (total_royalty > distributed) { total_royalty - distributed } else { 0u64 }
            } else {
                (total_royalty * weight) / total_weight
            };

            distributed = distributed + amount;

            vector::push_back(&mut shares, RoyaltyShare {
                owner: owner_record.owner,
                share_bps,
                amount,
            });

            i = i + 1;
        };

        event::emit(RoyaltiesCalculated {
            guardian_id: history.guardian_id,
            total_royalty,
            num_beneficiaries: num_owners,
        });

        shares
    }

    /// Calculate royalty share for a specific owner
    public fun get_owner_share(
        history: &OwnershipHistory,
        owner: address,
        total_royalty: u64,
    ): u64 {
        let shares = calculate_royalty_distribution(history, total_royalty);
        let len = vector::length(&shares);

        let mut i = 0;
        while (i < len) {
            let share = vector::borrow(&shares, i);
            if (share.owner == owner) {
                return share.amount
            };
            i = i + 1;
        };

        0 // Owner not found in history
    }

    // ============================================================================
    // View Functions
    // ============================================================================

    public fun guardian_id(history: &OwnershipHistory): ID {
        history.guardian_id
    }

    public fun current_owner(history: &OwnershipHistory): address {
        history.current_owner
    }

    public fun total_sales(history: &OwnershipHistory): u64 {
        history.total_sales
    }

    public fun total_volume(history: &OwnershipHistory): u64 {
        history.total_volume
    }

    public fun num_previous_owners(history: &OwnershipHistory): u64 {
        vector::length(&history.owners)
    }

    public fun get_previous_owners(history: &OwnershipHistory): vector<address> {
        let mut owners = vector::empty<address>();
        let len = vector::length(&history.owners);
        let mut i = 0;
        while (i < len) {
            let record = vector::borrow(&history.owners, i);
            vector::push_back(&mut owners, record.owner);
            i = i + 1;
        };
        owners
    }

    /// Check if an address was ever an owner
    public fun was_owner(history: &OwnershipHistory, addr: address): bool {
        if (history.current_owner == addr) {
            return true
        };

        let len = vector::length(&history.owners);
        let mut i = 0;
        while (i < len) {
            if (vector::borrow(&history.owners, i).owner == addr) {
                return true
            };
            i = i + 1;
        };
        false
    }

    /// Get ownership position (0 = oldest tracked, higher = more recent)
    public fun get_ownership_position(history: &OwnershipHistory, addr: address): Option<u64> {
        let len = vector::length(&history.owners);
        let mut i = 0;
        while (i < len) {
            if (vector::borrow(&history.owners, i).owner == addr) {
                return option::some(i)
            };
            i = i + 1;
        };
        option::none()
    }

    // RoyaltyShare accessors
    public fun share_owner(share: &RoyaltyShare): address { share.owner }
    public fun share_bps(share: &RoyaltyShare): u64 { share.share_bps }
    public fun share_amount(share: &RoyaltyShare): u64 { share.amount }

    // Constants
    public fun max_owners_tracked(): u64 { MAX_OWNERS_TRACKED }
    public fun weight_decay_percent(): u64 { WEIGHT_DECAY_PERCENT }

    // ============================================================================
    // Test Functions
    // ============================================================================

    #[test_only]
    public fun create_history_for_testing(
        guardian_id: ID,
        initial_owner: address,
        ctx: &mut TxContext
    ): OwnershipHistory {
        create_history(guardian_id, initial_owner, ctx)
    }
}
