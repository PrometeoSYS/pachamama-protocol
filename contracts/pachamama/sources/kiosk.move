// Copyright (c) Pachamama Protocol
// SPDX-License-Identifier: Apache-2.0

/// Pachamama Kiosk Module - Advanced Marketplace
///
/// Features:
/// - 2% Creator Royalty (split among all previous owners - closer = more)
/// - 1% Protocol Fee (goes to project treasury)
/// - SUI Kiosk integration with TransferPolicy
/// - Ownership history tracking
///
/// Based on SUI Kiosk standard:
/// https://docs.sui.io/standards/kiosk
#[allow(unused_const, unused_field)]
module pachamama::kiosk {
    use sui::kiosk::{Self, Kiosk, KioskOwnerCap};
    use sui::transfer_policy::{Self, TransferPolicy, TransferPolicyCap, TransferRequest};
    use sui::package::{Self, Publisher};
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;
    use sui::balance::{Self, Balance};
    use sui::event;

    use pachamama::guardian::Guardian;
    use pachamama::ownership_history::{Self, OwnershipHistory, RoyaltyShare};
    use pachamama::protocol_treasury::{Self, ProtocolTreasury};

    // ============================================================================
    // Constants
    // ============================================================================

    /// Creator royalty in basis points (200 = 2%)
    const CREATOR_ROYALTY_BPS: u16 = 200;

    /// Protocol fee in basis points (100 = 1%)
    const PROTOCOL_FEE_BPS: u16 = 100;

    /// Total fee: 3% (2% creator + 1% protocol)
    const TOTAL_FEE_BPS: u16 = 300;

    /// Minimum royalty amount in MIST (0.001 SUI)
    const MIN_ROYALTY_MIST: u64 = 1_000_000;

    /// Minimum protocol fee in MIST (0.001 SUI)
    const MIN_PROTOCOL_FEE_MIST: u64 = 1_000_000;

    /// Basis points denominator
    const BPS_DENOMINATOR: u64 = 10_000;

    // ============================================================================
    // Errors
    // ============================================================================

    const EInsufficientRoyalty: u64 = 0;
    const ENotAuthorized: u64 = 1;
    const EInvalidAmount: u64 = 2;
    const EPolicyAlreadyExists: u64 = 3;
    const EInsufficientProtocolFee: u64 = 4;
    const ENoOwnershipHistory: u64 = 5;

    // ============================================================================
    // Structs
    // ============================================================================

    /// Witness for royalty rule
    public struct RoyaltyRule has drop {}

    /// Witness for protocol fee rule
    public struct ProtocolFeeRule has drop {}

    /// Witness for kiosk lock rule
    public struct LockRule has drop {}

    /// Configuration for the royalty rule
    public struct RoyaltyConfig has store, drop {
        /// Royalty in basis points (e.g., 200 = 2%)
        royalty_bps: u16,
        /// Minimum royalty amount in MIST
        min_amount: u64,
    }

    /// Configuration for protocol fee rule
    public struct ProtocolFeeConfig has store, drop {
        /// Fee in basis points (e.g., 100 = 1%)
        fee_bps: u16,
        /// Minimum fee in MIST
        min_amount: u64,
    }

    /// Admin capability for managing the transfer policy
    public struct PolicyAdminCap has key, store {
        id: UID,
        policy_id: ID,
    }

    /// Treasury to collect creator royalties before distribution
    public struct RoyaltyTreasury has key {
        id: UID,
        balance: Balance<SUI>,
        total_collected: u64,
        total_distributed: u64,
        distribution_count: u64,
    }

    /// Pending royalty distribution for a sale
    public struct PendingDistribution has key, store {
        id: UID,
        guardian_id: ID,
        sale_price: u64,
        royalty_amount: u64,
        shares: vector<RoyaltyShare>,
        is_distributed: bool,
    }

    // ============================================================================
    // Events
    // ============================================================================

    public struct PolicyCreated has copy, drop {
        policy_id: ID,
        royalty_bps: u16,
        protocol_fee_bps: u16,
    }

    public struct RoyaltyPaid has copy, drop {
        amount: u64,
        payer: address,
        item_id: ID,
        sale_price: u64,
    }

    public struct ProtocolFeePaid has copy, drop {
        amount: u64,
        payer: address,
        item_id: ID,
    }

    public struct RoyaltyDistributed has copy, drop {
        guardian_id: ID,
        total_amount: u64,
        num_recipients: u64,
    }

    public struct RoyaltySharePaid has copy, drop {
        recipient: address,
        amount: u64,
        share_bps: u64,
    }

    public struct RoyaltyWithdrawn has copy, drop {
        amount: u64,
        recipient: address,
    }

    // ============================================================================
    // Initialization
    // ============================================================================

    /// Package initializer - called automatically on publish
    fun init(ctx: &mut TxContext) {
        setup_royalty_treasury(ctx);
    }

    /// Create the royalty treasury
    public fun create_treasury(ctx: &mut TxContext): RoyaltyTreasury {
        RoyaltyTreasury {
            id: object::new(ctx),
            balance: balance::zero(),
            total_collected: 0,
            total_distributed: 0,
            distribution_count: 0,
        }
    }

    /// Initialize transfer policy for Guardian NFTs
    public fun create_transfer_policy(
        publisher: &Publisher,
        ctx: &mut TxContext
    ): (TransferPolicy<Guardian>, TransferPolicyCap<Guardian>, PolicyAdminCap) {
        assert!(package::from_package<Guardian>(publisher), ENotAuthorized);

        let (policy, cap) = transfer_policy::new<Guardian>(publisher, ctx);
        let policy_id = object::id(&policy);

        let admin_cap = PolicyAdminCap {
            id: object::new(ctx),
            policy_id,
        };

        event::emit(PolicyCreated {
            policy_id,
            royalty_bps: CREATOR_ROYALTY_BPS,
            protocol_fee_bps: PROTOCOL_FEE_BPS,
        });

        (policy, cap, admin_cap)
    }

    /// Add royalty rule to the transfer policy
    public fun add_royalty_rule(
        policy: &mut TransferPolicy<Guardian>,
        cap: &TransferPolicyCap<Guardian>,
    ) {
        let config = RoyaltyConfig {
            royalty_bps: CREATOR_ROYALTY_BPS,
            min_amount: MIN_ROYALTY_MIST,
        };

        transfer_policy::add_rule<Guardian, RoyaltyRule, RoyaltyConfig>(
            RoyaltyRule {},
            policy,
            cap,
            config
        );
    }

    /// Add protocol fee rule to the transfer policy
    public fun add_protocol_fee_rule(
        policy: &mut TransferPolicy<Guardian>,
        cap: &TransferPolicyCap<Guardian>,
    ) {
        let config = ProtocolFeeConfig {
            fee_bps: PROTOCOL_FEE_BPS,
            min_amount: MIN_PROTOCOL_FEE_MIST,
        };

        transfer_policy::add_rule<Guardian, ProtocolFeeRule, ProtocolFeeConfig>(
            ProtocolFeeRule {},
            policy,
            cap,
            config
        );
    }

    /// Add lock rule
    public fun add_lock_rule(
        policy: &mut TransferPolicy<Guardian>,
        cap: &TransferPolicyCap<Guardian>,
    ) {
        transfer_policy::add_rule<Guardian, LockRule, bool>(
            LockRule {},
            policy,
            cap,
            true
        );
    }

    // ============================================================================
    // Fee Calculation
    // ============================================================================

    /// Calculate creator royalty amount (2%)
    public fun calculate_royalty(price: u64): u64 {
        let royalty = (price * (CREATOR_ROYALTY_BPS as u64)) / BPS_DENOMINATOR;
        if (royalty > MIN_ROYALTY_MIST) {
            royalty
        } else {
            MIN_ROYALTY_MIST
        }
    }

    /// Calculate protocol fee amount (1%)
    public fun calculate_protocol_fee(price: u64): u64 {
        let fee = (price * (PROTOCOL_FEE_BPS as u64)) / BPS_DENOMINATOR;
        if (fee > MIN_PROTOCOL_FEE_MIST) {
            fee
        } else {
            MIN_PROTOCOL_FEE_MIST
        }
    }

    /// Calculate total fees (3%)
    public fun calculate_total_fees(price: u64): (u64, u64) {
        let royalty = calculate_royalty(price);
        let protocol_fee = calculate_protocol_fee(price);
        (royalty, protocol_fee)
    }

    // ============================================================================
    // Royalty Payment and Distribution
    // ============================================================================

    /// Pay royalty for a transfer (2% to previous owners)
    public fun pay_royalty(
        _policy: &TransferPolicy<Guardian>,
        request: &mut TransferRequest<Guardian>,
        payment: Coin<SUI>,
        history: &OwnershipHistory,
        treasury: &mut RoyaltyTreasury,
        ctx: &mut TxContext
    ): PendingDistribution {
        let paid_amount = coin::value(&payment);
        let price = transfer_policy::paid(request);
        let required = calculate_royalty(price);

        assert!(paid_amount >= required, EInsufficientRoyalty);

        // Calculate distribution shares
        let shares = ownership_history::calculate_royalty_distribution(history, paid_amount);

        // Store payment temporarily
        let payment_balance = coin::into_balance(payment);
        balance::join(&mut treasury.balance, payment_balance);
        treasury.total_collected = treasury.total_collected + paid_amount;

        // Add receipt
        transfer_policy::add_receipt<Guardian, RoyaltyRule>(
            RoyaltyRule {},
            request
        );

        let item_id = transfer_policy::item(request);

        event::emit(RoyaltyPaid {
            amount: paid_amount,
            payer: ctx.sender(),
            item_id,
            sale_price: price,
        });

        // Create pending distribution
        PendingDistribution {
            id: object::new(ctx),
            guardian_id: ownership_history::guardian_id(history),
            sale_price: price,
            royalty_amount: paid_amount,
            shares,
            is_distributed: false,
        }
    }

    /// Pay protocol fee (1% to project)
    public fun pay_protocol_fee(
        _policy: &TransferPolicy<Guardian>,
        request: &mut TransferRequest<Guardian>,
        payment: Coin<SUI>,
        protocol_treasury: &mut ProtocolTreasury,
        ctx: &mut TxContext
    ) {
        let paid_amount = coin::value(&payment);
        let price = transfer_policy::paid(request);
        let required = calculate_protocol_fee(price);

        assert!(paid_amount >= required, EInsufficientProtocolFee);

        // Deposit to protocol treasury
        protocol_treasury::deposit_sui(protocol_treasury, payment, b"marketplace_fee");

        // Add receipt
        transfer_policy::add_receipt<Guardian, ProtocolFeeRule>(
            ProtocolFeeRule {},
            request
        );

        event::emit(ProtocolFeePaid {
            amount: paid_amount,
            payer: ctx.sender(),
            item_id: transfer_policy::item(request),
        });
    }

    /// Distribute royalties to previous owners
    public fun distribute_royalties(
        pending: &mut PendingDistribution,
        treasury: &mut RoyaltyTreasury,
        ctx: &mut TxContext
    ) {
        assert!(!pending.is_distributed, EInvalidAmount);

        let num_shares = vector::length(&pending.shares);
        let mut i = 0;

        while (i < num_shares) {
            let share = vector::borrow(&pending.shares, i);
            let recipient = ownership_history::share_owner(share);
            let amount = ownership_history::share_amount(share);

            // Validate recipient is non-zero and we have sufficient balance
            if (amount > 0 && recipient != @0x0 && balance::value(&treasury.balance) >= amount) {
                let payment = coin::take(&mut treasury.balance, amount, ctx);
                transfer::public_transfer(payment, recipient);

                event::emit(RoyaltySharePaid {
                    recipient,
                    amount,
                    share_bps: ownership_history::share_bps(share),
                });
            };

            i = i + 1;
        };

        pending.is_distributed = true;
        treasury.total_distributed = treasury.total_distributed + pending.royalty_amount;
        treasury.distribution_count = treasury.distribution_count + 1;

        event::emit(RoyaltyDistributed {
            guardian_id: pending.guardian_id,
            total_amount: pending.royalty_amount,
            num_recipients: num_shares,
        });
    }

    /// Confirm lock rule
    public fun confirm_lock_rule(
        request: &mut TransferRequest<Guardian>,
    ) {
        transfer_policy::add_receipt<Guardian, LockRule>(
            LockRule {},
            request
        );
    }

    // ============================================================================
    // Kiosk Helpers
    // ============================================================================

    /// Create a new kiosk for a user
    public fun create_kiosk(ctx: &mut TxContext): (Kiosk, KioskOwnerCap) {
        kiosk::new(ctx)
    }

    /// Place a Guardian into a kiosk
    public fun place_in_kiosk(
        kiosk: &mut Kiosk,
        cap: &KioskOwnerCap,
        guardian: Guardian,
    ) {
        kiosk::place(kiosk, cap, guardian);
    }

    /// Lock a Guardian in a kiosk
    public fun lock_in_kiosk(
        kiosk: &mut Kiosk,
        cap: &KioskOwnerCap,
        policy: &TransferPolicy<Guardian>,
        guardian: Guardian,
    ) {
        kiosk::lock(kiosk, cap, policy, guardian);
    }

    /// List a Guardian for sale
    public fun list_guardian(
        kiosk: &mut Kiosk,
        cap: &KioskOwnerCap,
        guardian_id: ID,
        price: u64,
    ) {
        kiosk::list<Guardian>(kiosk, cap, guardian_id, price);
    }

    /// Delist a Guardian
    public fun delist_guardian(
        kiosk: &mut Kiosk,
        cap: &KioskOwnerCap,
        guardian_id: ID,
    ) {
        kiosk::delist<Guardian>(kiosk, cap, guardian_id);
    }

    /// Purchase a Guardian from a kiosk
    public fun purchase_guardian(
        kiosk: &mut Kiosk,
        guardian_id: ID,
        payment: Coin<SUI>,
    ): (Guardian, TransferRequest<Guardian>) {
        kiosk::purchase(kiosk, guardian_id, payment)
    }

    // ============================================================================
    // Complete Sale Flow (convenience function)
    // ============================================================================

    /// Complete a sale with all fees paid
    /// Returns the Guardian and a pending royalty distribution
    public fun complete_sale(
        kiosk: &mut Kiosk,
        guardian_id: ID,
        main_payment: Coin<SUI>,
        royalty_payment: Coin<SUI>,
        protocol_payment: Coin<SUI>,
        policy: &TransferPolicy<Guardian>,
        history: &OwnershipHistory,
        royalty_treasury: &mut RoyaltyTreasury,
        protocol_treasury: &mut ProtocolTreasury,
        ctx: &mut TxContext
    ): (Guardian, TransferRequest<Guardian>, PendingDistribution) {
        // Purchase
        let (guardian, mut request) = purchase_guardian(kiosk, guardian_id, main_payment);

        // Pay royalty (2% split among previous owners)
        let pending = pay_royalty(policy, &mut request, royalty_payment, history, royalty_treasury, ctx);

        // Pay protocol fee (1% to project)
        pay_protocol_fee(policy, &mut request, protocol_payment, protocol_treasury, ctx);

        // Confirm lock
        confirm_lock_rule(&mut request);

        (guardian, request, pending)
    }

    // ============================================================================
    // Treasury Management
    // ============================================================================

    /// Get treasury balance
    public fun treasury_balance(treasury: &RoyaltyTreasury): u64 {
        balance::value(&treasury.balance)
    }

    /// Get total collected royalties
    public fun total_collected(treasury: &RoyaltyTreasury): u64 {
        treasury.total_collected
    }

    /// Get total distributed royalties
    public fun total_distributed(treasury: &RoyaltyTreasury): u64 {
        treasury.total_distributed
    }

    /// Get distribution count
    public fun distribution_count(treasury: &RoyaltyTreasury): u64 {
        treasury.distribution_count
    }

    // ============================================================================
    // View Functions
    // ============================================================================

    /// Get creator royalty percentage in basis points
    public fun royalty_bps(): u16 {
        CREATOR_ROYALTY_BPS
    }

    /// Get protocol fee percentage in basis points
    public fun protocol_fee_bps(): u16 {
        PROTOCOL_FEE_BPS
    }

    /// Get total fee percentage in basis points
    public fun total_fee_bps(): u16 {
        TOTAL_FEE_BPS
    }

    /// Get minimum royalty amount
    public fun min_royalty(): u64 {
        MIN_ROYALTY_MIST
    }

    /// Get minimum protocol fee amount
    public fun min_protocol_fee(): u64 {
        MIN_PROTOCOL_FEE_MIST
    }

    /// Get royalty percentage as human-readable (2 for 2%)
    public fun royalty_percent(): u64 {
        (CREATOR_ROYALTY_BPS as u64) / 100
    }

    /// Get protocol fee percentage as human-readable (1 for 1%)
    public fun protocol_fee_percent(): u64 {
        (PROTOCOL_FEE_BPS as u64) / 100
    }

    // PendingDistribution views
    public fun pending_guardian_id(pending: &PendingDistribution): ID { pending.guardian_id }
    public fun pending_sale_price(pending: &PendingDistribution): u64 { pending.sale_price }
    public fun pending_royalty_amount(pending: &PendingDistribution): u64 { pending.royalty_amount }
    public fun pending_is_distributed(pending: &PendingDistribution): bool { pending.is_distributed }
    public fun pending_num_shares(pending: &PendingDistribution): u64 { vector::length(&pending.shares) }

    // ============================================================================
    // Entry Functions for Setup (call after package deployment)
    // ============================================================================

    /// Entry function to create and share the RoyaltyTreasury
    /// Call this once after package deployment
    public entry fun setup_royalty_treasury(ctx: &mut TxContext) {
        let treasury = create_treasury(ctx);
        transfer::share_object(treasury);
    }

    /// Entry function to create transfer policy with all rules
    /// Call this once after package deployment with the Publisher object
    public entry fun setup_transfer_policy(
        publisher: &Publisher,
        ctx: &mut TxContext
    ) {
        let (mut policy, cap, admin_cap) = create_transfer_policy(publisher, ctx);

        // Add all rules
        add_royalty_rule(&mut policy, &cap);
        add_protocol_fee_rule(&mut policy, &cap);
        add_lock_rule(&mut policy, &cap);

        // Share the policy, transfer caps to sender
        transfer::public_share_object(policy);
        transfer::public_transfer(cap, tx_context::sender(ctx));
        transfer::public_transfer(admin_cap, tx_context::sender(ctx));
    }

    /// Entry function for complete marketplace setup
    /// Creates both RoyaltyTreasury and TransferPolicy
    public entry fun setup_marketplace(
        publisher: &Publisher,
        ctx: &mut TxContext
    ) {
        // Create and share RoyaltyTreasury
        let treasury = create_treasury(ctx);
        transfer::share_object(treasury);

        // Create TransferPolicy with rules
        let (mut policy, cap, admin_cap) = create_transfer_policy(publisher, ctx);
        add_royalty_rule(&mut policy, &cap);
        add_protocol_fee_rule(&mut policy, &cap);
        add_lock_rule(&mut policy, &cap);

        transfer::public_share_object(policy);
        transfer::public_transfer(cap, tx_context::sender(ctx));
        transfer::public_transfer(admin_cap, tx_context::sender(ctx));
    }

    // ============================================================================
    // Test Functions
    // ============================================================================

    #[test_only]
    public fun create_treasury_for_testing(ctx: &mut TxContext): RoyaltyTreasury {
        create_treasury(ctx)
    }

    #[test_only]
    public fun share_treasury_for_testing(treasury: RoyaltyTreasury) {
        transfer::share_object(treasury);
    }

    #[test_only]
    public fun create_pending_distribution_for_testing(
        guardian_id: ID,
        sale_price: u64,
        royalty_amount: u64,
        shares: vector<RoyaltyShare>,
        ctx: &mut TxContext
    ): PendingDistribution {
        PendingDistribution {
            id: object::new(ctx),
            guardian_id,
            sale_price,
            royalty_amount,
            shares,
            is_distributed: false,
        }
    }
}
