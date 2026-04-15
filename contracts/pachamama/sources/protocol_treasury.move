/// Protocol Treasury - Centralized treasury for Pachamama Protocol
/// Collects fees from KAWSAY claims (1%) and marketplace sales (1%)
/// Funds are used for protocol development and sustainability
#[allow(unused_const)]
module pachamama::protocol_treasury {
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;
    use sui::balance::{Self, Balance};
    use sui::event;

    // ============================================================================
    // Errors
    // ============================================================================

    const ENotAuthorized: u64 = 0;
    const EInsufficientBalance: u64 = 1;
    const EZeroAmount: u64 = 2;
    const EInvalidPercentage: u64 = 3;

    // ============================================================================
    // Constants
    // ============================================================================

    /// Protocol fee in basis points (100 = 1%)
    const PROTOCOL_FEE_BPS: u64 = 100;

    /// Basis points denominator
    const BPS_DENOMINATOR: u64 = 10_000;

    // ============================================================================
    // Structs
    // ============================================================================

    /// Admin capability for treasury operations
    public struct TreasuryAdminCap has key, store {
        id: UID,
    }

    /// Protocol Treasury - Shared object that collects all protocol fees
    public struct ProtocolTreasury has key {
        id: UID,
        /// SUI balance from marketplace fees
        balance_sui: Balance<SUI>,
        /// Statistics
        total_sui_collected: u64,
        total_sui_withdrawn: u64,
        /// Fee configuration (can be updated by admin)
        marketplace_fee_bps: u64,  // 1% = 100 bps
        kawsay_fee_bps: u64,       // 1% = 100 bps
        /// Withdrawal tracking
        withdrawal_count: u64,
    }

    // ============================================================================
    // Events
    // ============================================================================

    public struct TreasuryCreated has copy, drop {
        treasury_id: ID,
        marketplace_fee_bps: u64,
        kawsay_fee_bps: u64,
    }

    public struct SUIDeposited has copy, drop {
        amount: u64,
        source: vector<u8>,
        total_collected: u64,
    }

    public struct SUIWithdrawn has copy, drop {
        amount: u64,
        recipient: address,
        remaining: u64,
    }

    public struct FeesUpdated has copy, drop {
        new_marketplace_fee_bps: u64,
        new_kawsay_fee_bps: u64,
    }

    // ============================================================================
    // Initialization
    // ============================================================================

    /// Package initializer - called automatically on publish
    fun init(ctx: &mut TxContext) {
        create_and_share_treasury(ctx);
    }

    /// Create the protocol treasury (one-time setup)
    public fun create_treasury(ctx: &mut TxContext): (ProtocolTreasury, TreasuryAdminCap) {
        let treasury = ProtocolTreasury {
            id: object::new(ctx),
            balance_sui: balance::zero(),
            total_sui_collected: 0,
            total_sui_withdrawn: 0,
            marketplace_fee_bps: PROTOCOL_FEE_BPS,
            kawsay_fee_bps: PROTOCOL_FEE_BPS,
            withdrawal_count: 0,
        };

        let admin_cap = TreasuryAdminCap {
            id: object::new(ctx),
        };

        event::emit(TreasuryCreated {
            treasury_id: object::id(&treasury),
            marketplace_fee_bps: PROTOCOL_FEE_BPS,
            kawsay_fee_bps: PROTOCOL_FEE_BPS,
        });

        (treasury, admin_cap)
    }

    /// Entry function to create and share treasury
    public entry fun create_and_share_treasury(ctx: &mut TxContext) {
        let (treasury, admin_cap) = create_treasury(ctx);
        transfer::share_object(treasury);
        transfer::transfer(admin_cap, tx_context::sender(ctx));
    }

    // ============================================================================
    // Deposit Functions
    // ============================================================================

    /// Deposit SUI from marketplace fees
    public fun deposit_sui(
        treasury: &mut ProtocolTreasury,
        payment: Coin<SUI>,
        source: vector<u8>,
    ) {
        let amount = coin::value(&payment);
        assert!(amount > 0, EZeroAmount);

        balance::join(&mut treasury.balance_sui, coin::into_balance(payment));
        treasury.total_sui_collected = treasury.total_sui_collected + amount;

        event::emit(SUIDeposited {
            amount,
            source,
            total_collected: treasury.total_sui_collected,
        });
    }

    /// Calculate protocol fee for a given amount
    public fun calculate_protocol_fee(amount: u64, fee_bps: u64): u64 {
        (amount * fee_bps) / BPS_DENOMINATOR
    }

    /// Calculate marketplace protocol fee
    public fun calculate_marketplace_fee(treasury: &ProtocolTreasury, sale_price: u64): u64 {
        calculate_protocol_fee(sale_price, treasury.marketplace_fee_bps)
    }

    /// Calculate KAWSAY claim protocol fee
    public fun calculate_kawsay_fee(treasury: &ProtocolTreasury, claim_amount: u64): u64 {
        calculate_protocol_fee(claim_amount, treasury.kawsay_fee_bps)
    }

    // ============================================================================
    // Withdrawal Functions (Admin Only)
    // ============================================================================

    /// Withdraw SUI from treasury
    public fun withdraw_sui(
        treasury: &mut ProtocolTreasury,
        _admin: &TreasuryAdminCap,
        amount: u64,
        ctx: &mut TxContext
    ): Coin<SUI> {
        assert!(amount > 0, EZeroAmount);
        assert!(balance::value(&treasury.balance_sui) >= amount, EInsufficientBalance);

        treasury.total_sui_withdrawn = treasury.total_sui_withdrawn + amount;
        treasury.withdrawal_count = treasury.withdrawal_count + 1;

        let withdrawn = coin::take(&mut treasury.balance_sui, amount, ctx);

        event::emit(SUIWithdrawn {
            amount,
            recipient: tx_context::sender(ctx),
            remaining: balance::value(&treasury.balance_sui),
        });

        withdrawn
    }

    /// Withdraw all SUI from treasury
    public entry fun withdraw_all_sui(
        treasury: &mut ProtocolTreasury,
        admin: &TreasuryAdminCap,
        recipient: address,
        ctx: &mut TxContext
    ) {
        let amount = balance::value(&treasury.balance_sui);
        if (amount > 0) {
            let coin = withdraw_sui(treasury, admin, amount, ctx);
            transfer::public_transfer(coin, recipient);
        }
    }

    // ============================================================================
    // Admin Functions
    // ============================================================================

    /// Update fee percentages (max 5% = 500 bps each)
    public entry fun update_fees(
        treasury: &mut ProtocolTreasury,
        _admin: &TreasuryAdminCap,
        new_marketplace_fee_bps: u64,
        new_kawsay_fee_bps: u64,
    ) {
        assert!(new_marketplace_fee_bps <= 500, EInvalidPercentage);
        assert!(new_kawsay_fee_bps <= 500, EInvalidPercentage);

        treasury.marketplace_fee_bps = new_marketplace_fee_bps;
        treasury.kawsay_fee_bps = new_kawsay_fee_bps;

        event::emit(FeesUpdated {
            new_marketplace_fee_bps,
            new_kawsay_fee_bps,
        });
    }

    // ============================================================================
    // View Functions
    // ============================================================================

    public fun sui_balance(treasury: &ProtocolTreasury): u64 {
        balance::value(&treasury.balance_sui)
    }

    public fun total_sui_collected(treasury: &ProtocolTreasury): u64 {
        treasury.total_sui_collected
    }

    public fun total_sui_withdrawn(treasury: &ProtocolTreasury): u64 {
        treasury.total_sui_withdrawn
    }

    public fun marketplace_fee_bps(treasury: &ProtocolTreasury): u64 {
        treasury.marketplace_fee_bps
    }

    public fun kawsay_fee_bps(treasury: &ProtocolTreasury): u64 {
        treasury.kawsay_fee_bps
    }

    public fun protocol_fee_bps(): u64 {
        PROTOCOL_FEE_BPS
    }

    // ============================================================================
    // Test Functions
    // ============================================================================

    #[test_only]
    public fun create_treasury_for_testing(ctx: &mut TxContext): (ProtocolTreasury, TreasuryAdminCap) {
        create_treasury(ctx)
    }

    #[test_only]
    public fun share_treasury_for_testing(treasury: ProtocolTreasury) {
        transfer::share_object(treasury);
    }
}
