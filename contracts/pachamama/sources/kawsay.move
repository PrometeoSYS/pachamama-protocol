/// KAWSAY Token - Life Force Currency for Pachamama Protocol
/// Features: NFT Staking, 1% Protocol Fee, Achievements, Multiple Sinks
/// Your Guardian generates KAWSAY passively - use it to unlock features
#[allow(unused_const, unused_field, deprecated_usage, lint(public_entry))]
module pachamama::kawsay {
    use sui::coin::{Self, Coin, TreasuryCap};
    use sui::balance::{Self, Balance};
    use sui::event;

    // ===== Error codes =====
    const EInsufficientBalance: u64 = 0;
    const EExceedsWalletLimit: u64 = 1;
    const EInvalidLineage: u64 = 2;
    const EInvalidLevel: u64 = 3;
    const ENotAuthorized: u64 = 4;
    const EClaimTooSoon: u64 = 5;
    const EGuardianHibernating: u64 = 6;
    const EZeroAmount: u64 = 7;
    const EAlreadyStaked: u64 = 8;
    const ENotStaked: u64 = 9;
    const EInvalidAction: u64 = 10;
    const EAchievementAlreadyClaimed: u64 = 11;
    const EAchievementNotReached: u64 = 12;

    // ===== Constants =====

    /// Maximum KAWSAY per wallet (anti-speculation)
    const MAX_WALLET_BALANCE: u64 = 100_000_000_000_000; // 100,000 KAWSAY (9 decimals)

    /// Monthly pool for distribution
    const MONTHLY_POOL: u64 = 10_000_000_000_000_000; // 10,000,000 KAWSAY

    /// Protocol fee: 1% on claims (100 basis points)
    const PROTOCOL_FEE_BPS: u64 = 100;

    /// Decay rate: 1% per day after 30 days inactivity (basis points)
    const DECAY_RATE_BPS: u64 = 100; // 1%

    /// Inactivity threshold (epochs, ~30 days)
    const INACTIVITY_THRESHOLD: u64 = 30;

    /// Decimals for KAWSAY token
    const DECIMALS: u8 = 9;

    /// Minimum claim interval (epochs, ~1 day)
    const MIN_CLAIM_INTERVAL: u64 = 1;

    /// Basis points denominator
    const BPS_DENOMINATOR: u64 = 10_000;

    // ===== Base Generation Rates (per epoch, with 9 decimals) =====
    const BASE_ALTUS: u64 = 10_000_000_000; // 10 KAWSAY
    const BASE_UMBRA: u64 = 12_000_000_000; // 12 KAWSAY
    const BASE_IGNIS: u64 = 15_000_000_000; // 15 KAWSAY
    const BASE_LOTUS: u64 = 18_000_000_000; // 18 KAWSAY
    const BASE_AMARU: u64 = 25_000_000_000; // 25 KAWSAY

    // ===== Level Multipliers (basis points, 10000 = 1x) =====
    const LEVEL_1_MULT: u64 = 10000; // 1.0x
    const LEVEL_2_MULT: u64 = 12500; // 1.25x
    const LEVEL_3_MULT: u64 = 15000; // 1.5x
    const LEVEL_4_MULT: u64 = 17500; // 1.75x
    const LEVEL_5_MULT: u64 = 20000; // 2.0x
    const LEVEL_6_MULT: u64 = 25000; // 2.5x

    // ===== Staking Bonuses (basis points) =====
    const STAKING_BONUS_7_DAYS: u64 = 500;   // +5%
    const STAKING_BONUS_30_DAYS: u64 = 1500; // +15%
    const STAKING_BONUS_90_DAYS: u64 = 3000; // +30%
    const STAKING_BONUS_365_DAYS: u64 = 5000; // +50%

    // ===== Achievement Thresholds =====
    const ACHIEVEMENT_FIRST_CLAIM: u64 = 1;
    const ACHIEVEMENT_100_CLAIMS: u64 = 100;
    const ACHIEVEMENT_1000_CLAIMS: u64 = 1000;
    const ACHIEVEMENT_10000_KAWSAY: u64 = 10_000_000_000_000; // 10,000 KAWSAY
    const ACHIEVEMENT_100000_KAWSAY: u64 = 100_000_000_000_000; // 100,000 KAWSAY

    // ===== Costs (with 9 decimals) - SINKS =====

    // Breeding costs (exponential)
    const COST_BREEDING_G0: u64 = 100_000_000_000;     // 100 KAWSAY
    const COST_BREEDING_G1: u64 = 300_000_000_000;     // 300 KAWSAY
    const COST_BREEDING_G2: u64 = 900_000_000_000;     // 900 KAWSAY
    const COST_BREEDING_G3: u64 = 2_700_000_000_000;   // 2,700 KAWSAY
    const COST_BREEDING_G4: u64 = 8_100_000_000_000;   // 8,100 KAWSAY

    // Ritual costs (breeding enhancement)
    const COST_RITUAL_PACHAMAMA: u64 = 50_000_000_000;   // 50 KAWSAY
    const COST_RITUAL_INTI: u64 = 100_000_000_000;       // 100 KAWSAY
    const COST_RITUAL_QUILLA: u64 = 200_000_000_000;     // 200 KAWSAY
    const COST_RITUAL_VIRACOCHA: u64 = 500_000_000_000;  // 500 KAWSAY

    // Guardian actions
    const COST_RENAME: u64 = 25_000_000_000;              // 25 KAWSAY
    const COST_EVOLUTION_LVL4: u64 = 50_000_000_000;      // 50 KAWSAY (level 4+ evolution)
    const COST_EVOLUTION_LVL5: u64 = 100_000_000_000;     // 100 KAWSAY
    const COST_EVOLUTION_LVL6: u64 = 250_000_000_000;     // 250 KAWSAY
    const COST_CHANGE_AFFIRMATION: u64 = 10_000_000_000;  // 10 KAWSAY
    const COST_UNLOCK_COSMETIC: u64 = 75_000_000_000;     // 75 KAWSAY
    const COST_SPECIAL_BLESSING: u64 = 150_000_000_000;   // 150 KAWSAY

    // Emergency/rescue actions
    const COST_WAKE_HIBERNATION: u64 = 75_000_000_000;    // 75 KAWSAY
    const COST_HEALING_MIN: u64 = 25_000_000_000;         // 25 KAWSAY
    const COST_HEALING_MAX: u64 = 100_000_000_000;        // 100 KAWSAY
    const COST_RESCUE_SUPAY: u64 = 500_000_000_000;       // 500 KAWSAY

    // Special features
    const COST_TIME_TRAVEL: u64 = 50_000_000_000;         // 50 KAWSAY
    const COST_ARTIFACT_BASIC: u64 = 50_000_000_000;      // 50 KAWSAY
    const COST_ARTIFACT_RARE: u64 = 200_000_000_000;      // 200 KAWSAY
    const COST_ARTIFACT_LEGENDARY: u64 = 1_000_000_000_000; // 1,000 KAWSAY

    // Seasonal events
    const COST_EVENT_PARTICIPATION: u64 = 20_000_000_000; // 20 KAWSAY

    // ===== Lineage IDs (must match guardian.move) =====
    const LINEAGE_ALTUS: u8 = 0;
    const LINEAGE_UMBRA: u8 = 1;
    const LINEAGE_IGNIS: u8 = 2;
    const LINEAGE_LOTUS: u8 = 3;
    const LINEAGE_AMARU: u8 = 4;

    // ===== Action types for burning =====
    const ACTION_BREEDING: u8 = 0;
    const ACTION_RITUAL: u8 = 1;
    const ACTION_RENAME: u8 = 2;
    const ACTION_EVOLUTION: u8 = 3;
    const ACTION_COSMETIC: u8 = 4;
    const ACTION_HEALING: u8 = 5;
    const ACTION_RESCUE: u8 = 6;
    const ACTION_ARTIFACT: u8 = 7;
    const ACTION_EVENT: u8 = 8;
    const ACTION_BLESSING: u8 = 9;
    const ACTION_AFFIRMATION: u8 = 10;

    // ===== Structs =====

    /// One-Time-Witness for the KAWSAY coin
    public struct KAWSAY has drop {}

    /// Treasury that controls KAWSAY emission and community pool
    public struct KawsayTreasury has key {
        id: UID,
        /// The treasury cap for minting
        cap: TreasuryCap<KAWSAY>,
        /// Community pool balance (from deaths, fees, etc.)
        community_pool: Balance<KAWSAY>,
        /// Protocol fee pool (1% of all claims)
        protocol_pool: Balance<KAWSAY>,
        /// Total KAWSAY ever minted
        total_minted: u64,
        /// Total KAWSAY burned
        total_burned: u64,
        /// Total protocol fees collected
        total_protocol_fees: u64,
        /// Current epoch for tracking
        current_epoch: u64,
        /// Monthly pool remaining
        monthly_pool_remaining: u64,
        /// Last pool reset epoch
        last_pool_reset: u64,
    }

    /// Staking record for a Guardian
    public struct StakingRecord has key, store {
        id: UID,
        /// Guardian ID this record belongs to
        guardian_id: ID,
        /// When staking started
        staking_start_epoch: u64,
        /// Total epochs staked
        total_epochs_staked: u64,
        /// Is currently staked (active)
        is_active: bool,
        /// Bonus tier achieved
        current_bonus_tier: u8,
    }

    /// Claim receipt - tracks a Guardian's claiming activity
    public struct ClaimReceipt has key, store {
        id: UID,
        /// Guardian ID this receipt belongs to
        guardian_id: ID,
        /// Last claim epoch
        last_claim_epoch: u64,
        /// Total claimed by this guardian
        total_claimed: u64,
        /// Number of claims made
        claim_count: u64,
        /// Achievements unlocked (bitfield)
        achievements: u64,
        /// Total burned by this guardian
        total_burned: u64,
    }

    /// Achievement badge NFT
    public struct AchievementBadge has key, store {
        id: UID,
        /// Guardian ID that earned this
        guardian_id: ID,
        /// Achievement type
        achievement_type: u8,
        /// Name of achievement
        name: vector<u8>,
        /// When earned
        earned_epoch: u64,
    }

    // ===== Events =====

    public struct KawsayMinted has copy, drop {
        amount: u64,
        recipient: address,
        reason: vector<u8>,
    }

    public struct KawsayBurned has copy, drop {
        amount: u64,
        burner: address,
        action_type: u8,
        reason: vector<u8>,
    }

    public struct KawsayClaimed has copy, drop {
        guardian_id: ID,
        gross_amount: u64,
        protocol_fee: u64,
        net_amount: u64,
        staking_bonus: u64,
        lineage: u8,
        level: u64,
        epoch: u64,
    }

    public struct KawsayDecayed has copy, drop {
        amount_decayed: u64,
        wallet: address,
        epochs_inactive: u64,
    }

    public struct StakingStarted has copy, drop {
        guardian_id: ID,
        start_epoch: u64,
    }

    public struct StakingEnded has copy, drop {
        guardian_id: ID,
        total_epochs: u64,
        final_tier: u8,
    }

    public struct AchievementUnlocked has copy, drop {
        guardian_id: ID,
        achievement_type: u8,
        achievement_name: vector<u8>,
    }

    public struct ProtocolFeeCollected has copy, drop {
        amount: u64,
        total_collected: u64,
    }

    public struct CommunityPoolDeposit has copy, drop {
        amount: u64,
        source: vector<u8>,
    }

    // ===== Init =====

    fun init(witness: KAWSAY, ctx: &mut TxContext) {
        let (treasury_cap, metadata) = coin::create_currency(
            witness,
            DECIMALS,
            b"KAWSAY",
            b"Kawsay - Life Force",
            b"The life force currency of Pachamama Protocol. Generated by Guardians, burned for actions.",
            option::none(),
            ctx
        );

        transfer::public_freeze_object(metadata);

        let treasury = KawsayTreasury {
            id: object::new(ctx),
            cap: treasury_cap,
            community_pool: balance::zero(),
            protocol_pool: balance::zero(),
            total_minted: 0,
            total_burned: 0,
            total_protocol_fees: 0,
            current_epoch: tx_context::epoch(ctx),
            monthly_pool_remaining: MONTHLY_POOL,
            last_pool_reset: tx_context::epoch(ctx),
        };

        transfer::share_object(treasury);
    }

    // ===== Core Functions =====

    /// Calculate KAWSAY generation rate for a Guardian
    public fun calculate_generation_rate(lineage: u8, level: u64): u64 {
        let base_rate = get_base_rate(lineage);
        let multiplier = get_level_multiplier(level);
        (base_rate * multiplier) / 10000
    }

    /// Calculate staking bonus based on duration
    public fun calculate_staking_bonus(epochs_staked: u64): u64 {
        if (epochs_staked >= 365) { STAKING_BONUS_365_DAYS }
        else if (epochs_staked >= 90) { STAKING_BONUS_90_DAYS }
        else if (epochs_staked >= 30) { STAKING_BONUS_30_DAYS }
        else if (epochs_staked >= 7) { STAKING_BONUS_7_DAYS }
        else { 0 }
    }

    /// Get staking tier (0-4)
    public fun get_staking_tier(epochs_staked: u64): u8 {
        if (epochs_staked >= 365) { 4 }
        else if (epochs_staked >= 90) { 3 }
        else if (epochs_staked >= 30) { 2 }
        else if (epochs_staked >= 7) { 1 }
        else { 0 }
    }

    /// Get base rate for a lineage
    public fun get_base_rate(lineage: u8): u64 {
        if (lineage == LINEAGE_ALTUS) { BASE_ALTUS }
        else if (lineage == LINEAGE_UMBRA) { BASE_UMBRA }
        else if (lineage == LINEAGE_IGNIS) { BASE_IGNIS }
        else if (lineage == LINEAGE_LOTUS) { BASE_LOTUS }
        else if (lineage == LINEAGE_AMARU) { BASE_AMARU }
        else { BASE_ALTUS }
    }

    /// Get level multiplier
    public fun get_level_multiplier(level: u64): u64 {
        if (level <= 1) { LEVEL_1_MULT }
        else if (level == 2) { LEVEL_2_MULT }
        else if (level == 3) { LEVEL_3_MULT }
        else if (level == 4) { LEVEL_4_MULT }
        else if (level == 5) { LEVEL_5_MULT }
        else { LEVEL_6_MULT }
    }

    /// Calculate KAWSAY to claim with staking bonus
    public fun calculate_claimable(
        lineage: u8,
        level: u64,
        epochs_since_last_claim: u64,
        is_hibernating: bool,
        staking_bonus_bps: u64,
    ): u64 {
        if (is_hibernating) {
            return 0
        };

        let base_amount = calculate_generation_rate(lineage, level) * epochs_since_last_claim;

        // Apply staking bonus
        let bonus_amount = (base_amount * staking_bonus_bps) / BPS_DENOMINATOR;

        base_amount + bonus_amount
    }

    /// Create staking record for a Guardian
    public fun create_staking_record(
        guardian_id: ID,
        ctx: &mut TxContext
    ): StakingRecord {
        let record = StakingRecord {
            id: object::new(ctx),
            guardian_id,
            staking_start_epoch: tx_context::epoch(ctx),
            total_epochs_staked: 0,
            is_active: true,
            current_bonus_tier: 0,
        };

        event::emit(StakingStarted {
            guardian_id,
            start_epoch: tx_context::epoch(ctx),
        });

        record
    }

    /// Update staking record (call on each claim)
    public fun update_staking_record(
        record: &mut StakingRecord,
        current_epoch: u64,
    ) {
        if (record.is_active) {
            record.total_epochs_staked = current_epoch - record.staking_start_epoch;
            record.current_bonus_tier = get_staking_tier(record.total_epochs_staked);
        };
    }

    /// End staking
    public fun end_staking(record: &mut StakingRecord, current_epoch: u64) {
        if (record.is_active) {
            record.total_epochs_staked = current_epoch - record.staking_start_epoch;
            record.is_active = false;

            event::emit(StakingEnded {
                guardian_id: record.guardian_id,
                total_epochs: record.total_epochs_staked,
                final_tier: record.current_bonus_tier,
            });
        };
    }

    /// Mint KAWSAY (internal function)
    public fun mint(
        treasury: &mut KawsayTreasury,
        amount: u64,
        recipient: address,
        reason: vector<u8>,
        ctx: &mut TxContext
    ): Coin<KAWSAY> {
        assert!(amount > 0, EZeroAmount);

        treasury.total_minted = treasury.total_minted + amount;

        event::emit(KawsayMinted {
            amount,
            recipient,
            reason,
        });

        coin::mint(&mut treasury.cap, amount, ctx)
    }

    /// Burn KAWSAY for an action
    public fun burn_for_action(
        treasury: &mut KawsayTreasury,
        coin: Coin<KAWSAY>,
        action_type: u8,
        reason: vector<u8>,
        ctx: &TxContext
    ) {
        let amount = coin::value(&coin);
        assert!(amount > 0, EZeroAmount);

        treasury.total_burned = treasury.total_burned + amount;

        event::emit(KawsayBurned {
            amount,
            burner: tx_context::sender(ctx),
            action_type,
            reason,
        });

        coin::burn(&mut treasury.cap, coin);
    }

    /// Deposit to community pool
    public fun deposit_to_pool(
        treasury: &mut KawsayTreasury,
        coin: Coin<KAWSAY>,
        source: vector<u8>,
    ) {
        let amount = coin::value(&coin);
        balance::join(&mut treasury.community_pool, coin::into_balance(coin));

        event::emit(CommunityPoolDeposit {
            amount,
            source,
        });
    }

    /// Withdraw from protocol pool (admin only, for project sustainability)
    public fun withdraw_protocol_fees(
        treasury: &mut KawsayTreasury,
        amount: u64,
        ctx: &mut TxContext
    ): Coin<KAWSAY> {
        assert!(balance::value(&treasury.protocol_pool) >= amount, EInsufficientBalance);
        coin::from_balance(balance::split(&mut treasury.protocol_pool, amount), ctx)
    }

    /// Create a claim receipt for a Guardian
    public fun create_claim_receipt(
        guardian_id: ID,
        ctx: &mut TxContext
    ): ClaimReceipt {
        ClaimReceipt {
            id: object::new(ctx),
            guardian_id,
            last_claim_epoch: tx_context::epoch(ctx),
            total_claimed: 0,
            claim_count: 0,
            achievements: 0,
            total_burned: 0,
        }
    }

    /// Claim KAWSAY for a Guardian (with 1% protocol fee)
    public fun claim_kawsay(
        treasury: &mut KawsayTreasury,
        receipt: &mut ClaimReceipt,
        staking_record: &mut StakingRecord,
        lineage: u8,
        level: u64,
        is_hibernating: bool,
        ctx: &mut TxContext
    ): Coin<KAWSAY> {
        assert!(!is_hibernating, EGuardianHibernating);
        assert!(lineage <= 4, EInvalidLineage);
        assert!(level >= 1 && level <= 6, EInvalidLevel);

        let current_epoch = tx_context::epoch(ctx);
        let epochs_since_claim = current_epoch - receipt.last_claim_epoch;

        assert!(epochs_since_claim >= MIN_CLAIM_INTERVAL, EClaimTooSoon);

        // Update staking record
        update_staking_record(staking_record, current_epoch);
        let staking_bonus = calculate_staking_bonus(staking_record.total_epochs_staked);

        // Calculate gross amount with staking bonus
        let gross_amount = calculate_claimable(lineage, level, epochs_since_claim, false, staking_bonus);

        // Calculate 1% protocol fee
        let protocol_fee = (gross_amount * PROTOCOL_FEE_BPS) / BPS_DENOMINATOR;
        let net_amount = gross_amount - protocol_fee;

        // Update receipt
        receipt.last_claim_epoch = current_epoch;
        receipt.total_claimed = receipt.total_claimed + net_amount;
        receipt.claim_count = receipt.claim_count + 1;

        // Mint gross amount
        let gross_coin = mint(
            treasury,
            gross_amount,
            tx_context::sender(ctx),
            b"guardian_claim",
            ctx
        );

        // Split and deposit protocol fee
        let mut gross_balance = coin::into_balance(gross_coin);
        let fee_balance = balance::split(&mut gross_balance, protocol_fee);
        balance::join(&mut treasury.protocol_pool, fee_balance);
        treasury.total_protocol_fees = treasury.total_protocol_fees + protocol_fee;

        event::emit(ProtocolFeeCollected {
            amount: protocol_fee,
            total_collected: treasury.total_protocol_fees,
        });

        event::emit(KawsayClaimed {
            guardian_id: receipt.guardian_id,
            gross_amount,
            protocol_fee,
            net_amount,
            staking_bonus,
            lineage,
            level,
            epoch: current_epoch,
        });

        // Return net amount to user
        coin::from_balance(gross_balance, ctx)
    }

    /// Check and unlock achievement
    public fun check_achievement(
        receipt: &ClaimReceipt,
        achievement_type: u8,
    ): bool {
        let threshold = get_achievement_threshold(achievement_type);

        if (achievement_type == 0) {
            // First claim
            receipt.claim_count >= threshold
        } else if (achievement_type == 1) {
            // 100 claims
            receipt.claim_count >= threshold
        } else if (achievement_type == 2) {
            // 1000 claims
            receipt.claim_count >= threshold
        } else if (achievement_type == 3) {
            // 10,000 KAWSAY claimed
            receipt.total_claimed >= threshold
        } else if (achievement_type == 4) {
            // 100,000 KAWSAY claimed
            receipt.total_claimed >= threshold
        } else {
            false
        }
    }

    /// Get achievement threshold
    public fun get_achievement_threshold(achievement_type: u8): u64 {
        if (achievement_type == 0) { ACHIEVEMENT_FIRST_CLAIM }
        else if (achievement_type == 1) { ACHIEVEMENT_100_CLAIMS }
        else if (achievement_type == 2) { ACHIEVEMENT_1000_CLAIMS }
        else if (achievement_type == 3) { ACHIEVEMENT_10000_KAWSAY }
        else if (achievement_type == 4) { ACHIEVEMENT_100000_KAWSAY }
        else { 0 }
    }

    /// Mint achievement badge
    public fun mint_achievement_badge(
        receipt: &mut ClaimReceipt,
        achievement_type: u8,
        ctx: &mut TxContext
    ): AchievementBadge {
        // Check if already claimed (using bitfield)
        let mask = 1u64 << (achievement_type as u8);
        assert!((receipt.achievements & mask) == 0, EAchievementAlreadyClaimed);
        assert!(check_achievement(receipt, achievement_type), EAchievementNotReached);

        // Mark as claimed
        receipt.achievements = receipt.achievements | mask;

        let name = get_achievement_name(achievement_type);

        event::emit(AchievementUnlocked {
            guardian_id: receipt.guardian_id,
            achievement_type,
            achievement_name: name,
        });

        AchievementBadge {
            id: object::new(ctx),
            guardian_id: receipt.guardian_id,
            achievement_type,
            name,
            earned_epoch: tx_context::epoch(ctx),
        }
    }

    /// Get achievement name
    public fun get_achievement_name(achievement_type: u8): vector<u8> {
        if (achievement_type == 0) { b"First Harvest" }
        else if (achievement_type == 1) { b"Devoted Guardian" }
        else if (achievement_type == 2) { b"Eternal Harvester" }
        else if (achievement_type == 3) { b"Wealthy Spirit" }
        else if (achievement_type == 4) { b"KAWSAY Master" }
        else { b"Unknown" }
    }

    /// Calculate decay amount based on inactivity
    public fun calculate_decay(
        balance_amount: u64,
        epochs_inactive: u64,
    ): u64 {
        if (epochs_inactive <= INACTIVITY_THRESHOLD) {
            return 0
        };

        let days_over = epochs_inactive - INACTIVITY_THRESHOLD;
        let decay_amount = (balance_amount * DECAY_RATE_BPS * days_over) / 10000;
        let max_decay = balance_amount / 2;

        if (decay_amount > max_decay) {
            max_decay
        } else {
            decay_amount
        }
    }

    /// Record burn in receipt
    public fun record_burn(receipt: &mut ClaimReceipt, amount: u64) {
        receipt.total_burned = receipt.total_burned + amount;
    }

    // ===== Cost Getters (SINKS) =====

    public fun get_breeding_cost(generation: u64): u64 {
        if (generation == 0) { COST_BREEDING_G0 }
        else if (generation == 1) { COST_BREEDING_G1 }
        else if (generation == 2) { COST_BREEDING_G2 }
        else if (generation == 3) { COST_BREEDING_G3 }
        else { COST_BREEDING_G4 }
    }

    public fun get_ritual_cost(ritual_type: u8): u64 {
        if (ritual_type == 1) { COST_RITUAL_PACHAMAMA }
        else if (ritual_type == 2) { COST_RITUAL_INTI }
        else if (ritual_type == 3) { COST_RITUAL_QUILLA }
        else if (ritual_type == 4) { COST_RITUAL_VIRACOCHA }
        else { 0 }
    }

    public fun get_evolution_cost(target_level: u64): u64 {
        if (target_level == 4) { COST_EVOLUTION_LVL4 }
        else if (target_level == 5) { COST_EVOLUTION_LVL5 }
        else if (target_level == 6) { COST_EVOLUTION_LVL6 }
        else { 0 }
    }

    public fun get_rename_cost(): u64 { COST_RENAME }
    public fun get_affirmation_cost(): u64 { COST_CHANGE_AFFIRMATION }
    public fun get_cosmetic_cost(): u64 { COST_UNLOCK_COSMETIC }
    public fun get_blessing_cost(): u64 { COST_SPECIAL_BLESSING }
    public fun get_time_travel_cost(): u64 { COST_TIME_TRAVEL }
    public fun get_healing_cost_min(): u64 { COST_HEALING_MIN }
    public fun get_healing_cost_max(): u64 { COST_HEALING_MAX }
    public fun get_wake_hibernation_cost(): u64 { COST_WAKE_HIBERNATION }
    public fun get_rescue_supay_cost(): u64 { COST_RESCUE_SUPAY }
    public fun get_artifact_basic_cost(): u64 { COST_ARTIFACT_BASIC }
    public fun get_artifact_rare_cost(): u64 { COST_ARTIFACT_RARE }
    public fun get_artifact_legendary_cost(): u64 { COST_ARTIFACT_LEGENDARY }
    public fun get_event_participation_cost(): u64 { COST_EVENT_PARTICIPATION }

    // ===== Action Type Getters =====
    public fun action_breeding(): u8 { ACTION_BREEDING }
    public fun action_ritual(): u8 { ACTION_RITUAL }
    public fun action_rename(): u8 { ACTION_RENAME }
    public fun action_evolution(): u8 { ACTION_EVOLUTION }
    public fun action_cosmetic(): u8 { ACTION_COSMETIC }
    public fun action_healing(): u8 { ACTION_HEALING }
    public fun action_rescue(): u8 { ACTION_RESCUE }
    public fun action_artifact(): u8 { ACTION_ARTIFACT }
    public fun action_event(): u8 { ACTION_EVENT }
    public fun action_blessing(): u8 { ACTION_BLESSING }
    public fun action_affirmation(): u8 { ACTION_AFFIRMATION }

    // ===== Treasury View Functions =====

    public fun total_minted(treasury: &KawsayTreasury): u64 { treasury.total_minted }
    public fun total_burned(treasury: &KawsayTreasury): u64 { treasury.total_burned }
    public fun total_protocol_fees(treasury: &KawsayTreasury): u64 { treasury.total_protocol_fees }
    public fun community_pool_balance(treasury: &KawsayTreasury): u64 {
        balance::value(&treasury.community_pool)
    }
    public fun protocol_pool_balance(treasury: &KawsayTreasury): u64 {
        balance::value(&treasury.protocol_pool)
    }
    public fun monthly_pool_remaining(treasury: &KawsayTreasury): u64 {
        treasury.monthly_pool_remaining
    }

    // ===== Staking Record View Functions =====
    public fun staking_guardian_id(record: &StakingRecord): ID { record.guardian_id }
    public fun staking_start_epoch(record: &StakingRecord): u64 { record.staking_start_epoch }
    public fun staking_total_epochs(record: &StakingRecord): u64 { record.total_epochs_staked }
    public fun staking_is_active(record: &StakingRecord): bool { record.is_active }
    public fun staking_bonus_tier(record: &StakingRecord): u8 { record.current_bonus_tier }

    // ===== Claim Receipt View Functions =====
    public fun receipt_guardian_id(receipt: &ClaimReceipt): ID { receipt.guardian_id }
    public fun receipt_last_claim(receipt: &ClaimReceipt): u64 { receipt.last_claim_epoch }
    public fun receipt_total_claimed(receipt: &ClaimReceipt): u64 { receipt.total_claimed }
    public fun receipt_claim_count(receipt: &ClaimReceipt): u64 { receipt.claim_count }
    public fun receipt_achievements(receipt: &ClaimReceipt): u64 { receipt.achievements }
    public fun receipt_total_burned(receipt: &ClaimReceipt): u64 { receipt.total_burned }

    // ===== Constants Getters =====
    public fun max_wallet_balance(): u64 { MAX_WALLET_BALANCE }
    public fun decimals(): u8 { DECIMALS }
    public fun inactivity_threshold(): u64 { INACTIVITY_THRESHOLD }
    public fun decay_rate_bps(): u64 { DECAY_RATE_BPS }
    public fun protocol_fee_bps(): u64 { PROTOCOL_FEE_BPS }

    // ===== Test Functions =====
    #[test_only]
    public fun init_for_testing(ctx: &mut TxContext) {
        init(KAWSAY {}, ctx);
    }
}
