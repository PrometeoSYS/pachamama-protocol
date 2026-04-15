/// KAWSAY Token - Life Force Currency for Pachamama Protocol
/// Features: NFT Staking, 1% Protocol Fee, Achievements, Multiple Sinks
/// Your Guardian generates KAWSAY passively - use it to unlock features
#[allow(unused_const, unused_field, deprecated_usage, unused_function)]
module pachamama::kawsay {
    use sui::coin::{Self, Coin, TreasuryCap};
    use sui::balance::{Self, Balance};
    use sui::sui::SUI;
    use sui::event;
    use sui::url;
    use pachamama::guardian::AdminCap;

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
    const EMonthlyPoolExhausted: u64 = 13;
    const EMaxSupplyReached: u64 = 14;

    // ===== Constants =====

    /// NO wallet limit - decentralized philosophy
    /// Whales bring value and liquidity to the ecosystem
    const MAX_WALLET_BALANCE: u64 = 18_446_744_073_709_551_615; // u64::MAX - no practical limit

    /// Monthly pool for distribution
    const MONTHLY_POOL: u64 = 10_000_000_000_000_000; // 10,000,000 KAWSAY

    /// Maximum total supply of KAWSAY (1 billion tokens with 9 decimals)
    /// This cap prevents infinite inflation and ensures long-term value
    const MAX_SUPPLY: u64 = 1_000_000_000_000_000_000; // 1,000,000,000 KAWSAY

    /// Protocol fee: 1% on claims (100 basis points)
    const PROTOCOL_FEE_BPS: u64 = 100;

    /// Decay rate: 0.5% per day after 30 days inactivity (lighter)
    const DECAY_RATE_BPS: u64 = 50; // 0.5% (was 1%)

    /// Inactivity threshold (epochs, ~30 days)
    const INACTIVITY_THRESHOLD: u64 = 30;

    /// Decimals for KAWSAY token
    const DECIMALS: u8 = 9;

    /// Minimum claim interval (epochs, ~1 day)
    const MIN_CLAIM_INTERVAL: u64 = 1;

    /// Maximum epochs to claim at once (prevents overflow)
    /// 365 epochs = ~1 year, prevents extreme accumulation
    const MAX_CLAIMABLE_EPOCHS: u64 = 365;

    /// Basis points denominator
    const BPS_DENOMINATOR: u64 = 10_000;

    // ===== SUI Fee Constants (anti-spam + backup revenue) =====
    // All fees in MIST (1 SUI = 1_000_000_000 MIST)
    // Standard 1 SUI fee for all major actions
    const SUI_FEE_BREEDING: u64 = 1_000_000_000;    // 1 SUI
    const SUI_FEE_EVOLUTION: u64 = 1_000_000_000;   // 1 SUI
    const SUI_FEE_RITUAL: u64 = 1_000_000_000;      // 1 SUI
    const SUI_FEE_RENAME: u64 = 1_000_000_000;      // 1 SUI
    const SUI_FEE_ARTIFACT: u64 = 1_000_000_000;    // 1 SUI
    const SUI_FEE_TIME_TRAVEL: u64 = 1_000_000_000; // 1 SUI
    const SUI_FEE_RESCUE_SUPAY: u64 = 1_000_000_000;// 1 SUI
    const SUI_FEE_COSMETIC: u64 = 1_000_000_000;    // 1 SUI
    const SUI_FEE_HEALING: u64 = 1_000_000_000;     // 1 SUI

    // ===== Base Generation Rates (per epoch, with 9 decimals) =====
    // REDUCED 90% - Extreme scarcity, players MUST buy KAWSAY
    const BASE_ALTUS: u64 = 1_000_000_000;  // 1 KAWSAY/day (was 10)
    const BASE_UMBRA: u64 = 1_200_000_000;  // 1.2 KAWSAY/day (was 12)
    const BASE_IGNIS: u64 = 1_500_000_000;  // 1.5 KAWSAY/day (was 15)
    const BASE_LOTUS: u64 = 1_800_000_000;  // 1.8 KAWSAY/day (was 18)
    const BASE_AMARU: u64 = 2_500_000_000;  // 2.5 KAWSAY/day (was 25)

    // ===== Level Multipliers (basis points, 10000 = 1x) =====
    const LEVEL_1_MULT: u64 = 10000; // 1.0x
    const LEVEL_2_MULT: u64 = 12500; // 1.25x
    const LEVEL_3_MULT: u64 = 15000; // 1.5x
    const LEVEL_4_MULT: u64 = 17500; // 1.75x
    const LEVEL_5_MULT: u64 = 20000; // 2.0x
    const LEVEL_6_MULT: u64 = 25000; // 2.5x

    // ===== Generation Multipliers (basis points, 10000 = 1x) =====
    // Bred Guardians earn progressively less to control inflation
    const GENERATION_MULT_G0: u64 = 10000; // 100% - Genesis
    const GENERATION_MULT_G1: u64 = 8500;  // 85%
    const GENERATION_MULT_G2: u64 = 7000;  // 70%
    const GENERATION_MULT_G3: u64 = 5500;  // 55%
    const GENERATION_MULT_G4: u64 = 4000;  // 40%
    const GENERATION_MULT_G5: u64 = 2500;  // 25% - Min for G5+

    // ===== Lucky Day Multipliers (basis points) =====
    // Variable ratio reinforcement for engagement
    const LUCK_NORMAL: u64 = 10000;   // 70% chance - 1.0x
    const LUCK_GOOD: u64 = 12500;     // 20% chance - 1.25x
    const LUCK_GREAT: u64 = 15000;    // 8% chance - 1.5x
    const LUCK_LUCKY: u64 = 20000;    // 1.9% chance - 2.0x
    const LUCK_BLESSED: u64 = 30000;  // 0.1% chance - 3.0x

    // ===== Streak Bonuses (basis points) =====
    const STREAK_BONUS_7_DAYS: u64 = 500;   // +5%
    const STREAK_BONUS_14_DAYS: u64 = 1000; // +10%
    const STREAK_BONUS_30_DAYS: u64 = 1500; // +15%
    const STREAK_BONUS_60_DAYS: u64 = 2000; // +20%
    const STREAK_BONUS_90_DAYS: u64 = 2500; // +25% max

    // ===== Emission Reduction (LIGHTER - be friendly to whales) =====
    const QUARTERLY_EPOCHS: u64 = 90;       // ~90 days per quarter
    const QUARTERLY_DECAY_BPS: u64 = 300;   // 3% reduction per quarter (was 5%)
    const MAX_EMISSION_DECAY_QUARTERS: u64 = 8; // Cap at 24% total reduction (was 50%)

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
    // INCREASED 5x - Players must collect/trade KAWSAY

    // Breeding costs (exponential, 5x increase)
    const COST_BREEDING_G0: u64 = 500_000_000_000;      // 500 KAWSAY (was 100)
    const COST_BREEDING_G1: u64 = 1_500_000_000_000;    // 1,500 KAWSAY (was 300)
    const COST_BREEDING_G2: u64 = 4_500_000_000_000;    // 4,500 KAWSAY (was 900)
    const COST_BREEDING_G3: u64 = 13_500_000_000_000;   // 13,500 KAWSAY (was 2,700)
    const COST_BREEDING_G4: u64 = 40_500_000_000_000;   // 40,500 KAWSAY (was 8,100)

    // Ritual costs (breeding enhancement, 5x increase)
    const COST_RITUAL_PACHAMAMA: u64 = 250_000_000_000;    // 250 KAWSAY (was 50)
    const COST_RITUAL_INTI: u64 = 500_000_000_000;         // 500 KAWSAY (was 100)
    const COST_RITUAL_QUILLA: u64 = 1_000_000_000_000;     // 1,000 KAWSAY (was 200)
    const COST_RITUAL_VIRACOCHA: u64 = 2_500_000_000_000;  // 2,500 KAWSAY (was 500)

    // Guardian actions (5x increase)
    const COST_RENAME: u64 = 100_000_000_000;             // 100 KAWSAY (was 25)
    const COST_EVOLUTION_LVL4: u64 = 250_000_000_000;     // 250 KAWSAY (was 50)
    const COST_EVOLUTION_LVL5: u64 = 500_000_000_000;     // 500 KAWSAY (was 100)
    const COST_EVOLUTION_LVL6: u64 = 1_250_000_000_000;   // 1,250 KAWSAY (was 250)
    const COST_CHANGE_AFFIRMATION: u64 = 50_000_000_000;  // 50 KAWSAY (was 10)
    const COST_UNLOCK_COSMETIC: u64 = 300_000_000_000;    // 300 KAWSAY (was 75)
    const COST_SPECIAL_BLESSING: u64 = 750_000_000_000;   // 750 KAWSAY (was 150)

    // Emergency/rescue actions (5x increase)
    const COST_WAKE_HIBERNATION: u64 = 300_000_000_000;   // 300 KAWSAY (was 75)
    const COST_HEALING_MIN: u64 = 100_000_000_000;        // 100 KAWSAY (was 25)
    const COST_HEALING_MAX: u64 = 500_000_000_000;        // 500 KAWSAY (was 100)
    const COST_RESCUE_SUPAY: u64 = 2_500_000_000_000;     // 2,500 KAWSAY (was 500)

    // Special features (5x increase)
    const COST_TIME_TRAVEL: u64 = 250_000_000_000;        // 250 KAWSAY (was 50)
    const COST_ARTIFACT_BASIC: u64 = 250_000_000_000;     // 250 KAWSAY (was 50)
    const COST_ARTIFACT_RARE: u64 = 1_000_000_000_000;    // 1,000 KAWSAY (was 200)
    const COST_ARTIFACT_LEGENDARY: u64 = 5_000_000_000_000; // 5,000 KAWSAY (was 1,000)

    // Seasonal events (5x increase)
    const COST_EVENT_PARTICIPATION: u64 = 100_000_000_000; // 100 KAWSAY (was 20)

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
        /// SUI fee pool (anti-spam fees, backup revenue)
        sui_pool: Balance<SUI>,
        /// Total KAWSAY ever minted
        total_minted: u64,
        /// Total KAWSAY burned
        total_burned: u64,
        /// Total protocol fees collected (KAWSAY)
        total_protocol_fees: u64,
        /// Total SUI fees collected
        total_sui_fees: u64,
        /// Current epoch for tracking
        current_epoch: u64,
        /// Monthly pool remaining
        monthly_pool_remaining: u64,
        /// Last pool reset epoch
        last_pool_reset: u64,
        /// Launch epoch for emission reduction calculation
        launch_epoch: u64,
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
        /// Current claim streak (days)
        current_streak: u64,
        /// Longest streak ever achieved
        longest_streak: u64,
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

    public struct CommunityPoolWithdrawn has copy, drop {
        amount: u64,
        remaining: u64,
    }

    public struct ProtocolFeesWithdrawn has copy, drop {
        amount: u64,
        remaining: u64,
        recipient: address,
    }

    public struct LuckyDayTriggered has copy, drop {
        guardian_id: ID,
        luck_type: u8,  // 0=normal, 1=good, 2=great, 3=lucky, 4=blessed
        multiplier: u64,
        epoch: u64,
    }

    public struct StreakUpdated has copy, drop {
        guardian_id: ID,
        current_streak: u64,
        longest_streak: u64,
        streak_bonus_bps: u64,
    }

    public struct SuiFeeCollected has copy, drop {
        amount: u64,
        action: vector<u8>,
        total_collected: u64,
    }

    public struct SuiFeesWithdrawn has copy, drop {
        amount: u64,
        remaining: u64,
        recipient: address,
    }

    // ===== Init =====

    /// Package initializer - called automatically on publish
    fun init(witness: KAWSAY, ctx: &mut TxContext) {
        init_kawsay(witness, ctx);
    }

    public fun init_kawsay(witness: KAWSAY, ctx: &mut TxContext) {
        // KAWSAY icon: emerald green circle with "K" for life force
        let icon_url = url::new_unsafe_from_bytes(
            b"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='128' height='128'%3E%3Ccircle cx='64' cy='64' r='60' fill='%2334D399'/%3E%3Ctext x='64' y='82' font-size='72' text-anchor='middle' fill='white' font-weight='bold'%3EK%3C/text%3E%3C/svg%3E"
        );
        let (treasury_cap, metadata) = coin::create_currency(
            witness,
            DECIMALS,
            b"KAWSAY",
            b"Kawsay - Life Force",
            b"The life force currency of Pachamama Protocol. Generated by Guardians, burned for actions.",
            option::some(icon_url),
            ctx
        );

        transfer::public_freeze_object(metadata);

        let treasury = KawsayTreasury {
            id: object::new(ctx),
            cap: treasury_cap,
            community_pool: balance::zero(),
            protocol_pool: balance::zero(),
            sui_pool: balance::zero(),
            total_minted: 0,
            total_burned: 0,
            total_protocol_fees: 0,
            total_sui_fees: 0,
            current_epoch: tx_context::epoch(ctx),
            monthly_pool_remaining: MONTHLY_POOL,
            last_pool_reset: tx_context::epoch(ctx),
            launch_epoch: tx_context::epoch(ctx),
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
        assert!(lineage <= LINEAGE_AMARU, EInvalidLineage);

        if (lineage == LINEAGE_ALTUS) { BASE_ALTUS }
        else if (lineage == LINEAGE_UMBRA) { BASE_UMBRA }
        else if (lineage == LINEAGE_IGNIS) { BASE_IGNIS }
        else if (lineage == LINEAGE_LOTUS) { BASE_LOTUS }
        else { BASE_AMARU } // lineage == LINEAGE_AMARU (validated above)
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

    /// Get generation multiplier (bred Guardians earn less)
    public fun get_generation_multiplier(generation: u64): u64 {
        if (generation == 0) { GENERATION_MULT_G0 }
        else if (generation == 1) { GENERATION_MULT_G1 }
        else if (generation == 2) { GENERATION_MULT_G2 }
        else if (generation == 3) { GENERATION_MULT_G3 }
        else if (generation == 4) { GENERATION_MULT_G4 }
        else { GENERATION_MULT_G5 } // G5+ all get minimum
    }

    /// Get luck multiplier for a given epoch and guardian
    /// Uses deterministic randomness based on epoch + guardian bytes
    public fun get_luck_multiplier(epoch: u64, guardian_id: &ID): u64 {
        // Create pseudo-random seed from epoch and guardian ID
        let id_bytes = object::id_to_bytes(guardian_id);
        let seed = epoch + (*vector::borrow(&id_bytes, 0) as u64);
        let roll = seed % 1000; // 0-999

        if (roll < 1) { LUCK_BLESSED }       // 0.1% - Blessed Day (3x)
        else if (roll < 20) { LUCK_LUCKY }   // 1.9% - Lucky Day (2x)
        else if (roll < 100) { LUCK_GREAT }  // 8% - Great Day (1.5x)
        else if (roll < 300) { LUCK_GOOD }   // 20% - Good Day (1.25x)
        else { LUCK_NORMAL }                  // 70% - Normal Day (1x)
    }

    /// Get streak bonus based on consecutive claim days
    public fun get_streak_bonus(streak_days: u64): u64 {
        if (streak_days >= 90) { STREAK_BONUS_90_DAYS }
        else if (streak_days >= 60) { STREAK_BONUS_60_DAYS }
        else if (streak_days >= 30) { STREAK_BONUS_30_DAYS }
        else if (streak_days >= 14) { STREAK_BONUS_14_DAYS }
        else if (streak_days >= 7) { STREAK_BONUS_7_DAYS }
        else { 0 }
    }

    /// Get emission multiplier based on quarters since launch
    /// Decreases by 5% each quarter, capped at 50% total reduction
    public fun get_emission_multiplier(launch_epoch: u64, current_epoch: u64): u64 {
        if (current_epoch <= launch_epoch) {
            return 10000 // 100%
        };

        let epochs_since_launch = current_epoch - launch_epoch;
        let quarters = epochs_since_launch / QUARTERLY_EPOCHS;

        // Cap at MAX_EMISSION_DECAY_QUARTERS
        let capped_quarters = if (quarters > MAX_EMISSION_DECAY_QUARTERS) {
            MAX_EMISSION_DECAY_QUARTERS
        } else {
            quarters
        };

        // Calculate: 10000 * (0.95)^quarters
        // Using iterative multiplication to avoid overflow
        let mut multiplier = 10000u64;
        let mut i = 0;
        while (i < capped_quarters) {
            multiplier = (multiplier * 9500) / 10000;
            i = i + 1;
        };
        multiplier
    }

    /// Update streak on claim
    fun update_streak(receipt: &mut ClaimReceipt, current_epoch: u64) {
        let epochs_since_last = current_epoch - receipt.last_claim_epoch;

        if (epochs_since_last <= 2) {
            // Claim within 2 epochs - streak continues
            receipt.current_streak = receipt.current_streak + 1;
        } else {
            // Streak broken - reset to 1
            receipt.current_streak = 1;
        };

        // Update longest streak if needed
        if (receipt.current_streak > receipt.longest_streak) {
            receipt.longest_streak = receipt.current_streak;
        };
    }

    /// Calculate KAWSAY to claim with all multipliers
    /// Note: epochs_since_last_claim is capped at MAX_CLAIMABLE_EPOCHS to prevent overflow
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

        // Cap epochs to prevent overflow in multiplication
        // Max: 62.5B * 365 * 1.5 (with bonus) = ~34T < u64 max
        let capped_epochs = if (epochs_since_last_claim > MAX_CLAIMABLE_EPOCHS) {
            MAX_CLAIMABLE_EPOCHS
        } else {
            epochs_since_last_claim
        };

        let base_amount = calculate_generation_rate(lineage, level) * capped_epochs;

        // Apply staking bonus
        let bonus_amount = (base_amount * staking_bonus_bps) / BPS_DENOMINATOR;

        base_amount + bonus_amount
    }

    /// Calculate KAWSAY with all advanced multipliers (generation, luck, streak, emission)
    public fun calculate_claimable_advanced(
        lineage: u8,
        level: u64,
        generation: u64,
        epochs_since_last_claim: u64,
        is_hibernating: bool,
        staking_bonus_bps: u64,
        streak_days: u64,
        luck_multiplier: u64,
        emission_multiplier: u64,
    ): u64 {
        if (is_hibernating) {
            return 0
        };

        // Cap epochs to prevent overflow
        let capped_epochs = if (epochs_since_last_claim > MAX_CLAIMABLE_EPOCHS) {
            MAX_CLAIMABLE_EPOCHS
        } else {
            epochs_since_last_claim
        };

        // Base rate with level multiplier
        let base_rate = calculate_generation_rate(lineage, level);

        // Apply generation penalty
        let gen_multiplier = get_generation_multiplier(generation);
        let gen_adjusted = (base_rate * gen_multiplier) / BPS_DENOMINATOR;

        // Apply emission reduction (quarterly decay)
        let emission_adjusted = (gen_adjusted * emission_multiplier) / BPS_DENOMINATOR;

        // Apply luck multiplier
        let luck_adjusted = (emission_adjusted * luck_multiplier) / BPS_DENOMINATOR;

        // Calculate base amount for epochs
        let base_amount = if (luck_adjusted > 0 && capped_epochs > 18446744073709551615 / luck_adjusted) {
            18446744073709551615
        } else {
            luck_adjusted * capped_epochs
        };

        // Calculate all additive bonuses
        let streak_bonus = get_streak_bonus(streak_days);
        let total_bonus_bps = staking_bonus_bps + streak_bonus;

        // Apply bonuses
        let bonus_amount = (base_amount * total_bonus_bps) / BPS_DENOMINATOR;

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
        // Enforce max supply cap - prevents infinite inflation
        let circulating = treasury.total_minted - treasury.total_burned;
        assert!(circulating + amount <= MAX_SUPPLY, EMaxSupplyReached);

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
    /// IMPORTANT: Requires AdminCap from guardian module for security
    public fun withdraw_protocol_fees(
        _admin: &AdminCap,
        treasury: &mut KawsayTreasury,
        amount: u64,
        ctx: &mut TxContext
    ): Coin<KAWSAY> {
        assert!(amount > 0, EZeroAmount);
        assert!(balance::value(&treasury.protocol_pool) >= amount, EInsufficientBalance);

        let remaining = balance::value(&treasury.protocol_pool) - amount;

        event::emit(ProtocolFeesWithdrawn {
            amount,
            remaining,
            recipient: ctx.sender(),
        });

        coin::from_balance(balance::split(&mut treasury.protocol_pool, amount), ctx)
    }

    /// Withdraw from community pool (admin only, for community initiatives and rewards)
    /// IMPORTANT: Requires AdminCap from guardian module for security
    public fun withdraw_from_community_pool(
        _admin: &AdminCap,
        treasury: &mut KawsayTreasury,
        amount: u64,
        ctx: &mut TxContext
    ): Coin<KAWSAY> {
        assert!(amount > 0, EZeroAmount);
        assert!(balance::value(&treasury.community_pool) >= amount, EInsufficientBalance);

        let remaining = balance::value(&treasury.community_pool) - amount;

        event::emit(CommunityPoolWithdrawn {
            amount,
            remaining,
        });

        coin::from_balance(balance::split(&mut treasury.community_pool, amount), ctx)
    }

    /// Collect SUI fee for an action (anti-spam + backup revenue)
    public fun collect_sui_fee(
        treasury: &mut KawsayTreasury,
        payment: Coin<SUI>,
        action: vector<u8>,
    ) {
        let amount = coin::value(&payment);
        assert!(amount > 0, EZeroAmount);

        balance::join(&mut treasury.sui_pool, coin::into_balance(payment));
        treasury.total_sui_fees = treasury.total_sui_fees + amount;

        event::emit(SuiFeeCollected {
            amount,
            action,
            total_collected: treasury.total_sui_fees,
        });
    }

    /// Withdraw SUI fees (admin only, for project sustainability)
    public fun withdraw_sui_fees(
        _admin: &AdminCap,
        treasury: &mut KawsayTreasury,
        amount: u64,
        ctx: &mut TxContext
    ): Coin<SUI> {
        assert!(amount > 0, EZeroAmount);
        assert!(balance::value(&treasury.sui_pool) >= amount, EInsufficientBalance);

        let remaining = balance::value(&treasury.sui_pool) - amount;

        event::emit(SuiFeesWithdrawn {
            amount,
            remaining,
            recipient: ctx.sender(),
        });

        coin::from_balance(balance::split(&mut treasury.sui_pool, amount), ctx)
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
            current_streak: 0,
            longest_streak: 0,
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

        // Reset monthly pool if a new month has started (every ~30 epochs)
        let epochs_since_reset = current_epoch - treasury.last_pool_reset;
        if (epochs_since_reset >= 30) {
            treasury.monthly_pool_remaining = MONTHLY_POOL;
            treasury.last_pool_reset = current_epoch;
        };

        // Update staking record
        update_staking_record(staking_record, current_epoch);
        let staking_bonus = calculate_staking_bonus(staking_record.total_epochs_staked);

        // Calculate gross amount with staking bonus
        let mut gross_amount = calculate_claimable(lineage, level, epochs_since_claim, false, staking_bonus);

        // Enforce monthly pool limit - cap claim to remaining pool
        if (gross_amount > treasury.monthly_pool_remaining) {
            gross_amount = treasury.monthly_pool_remaining;
        };
        assert!(gross_amount > 0, EMonthlyPoolExhausted);

        // Deduct from monthly pool
        treasury.monthly_pool_remaining = treasury.monthly_pool_remaining - gross_amount;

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
    /// Note: days_over is capped to prevent overflow in multiplication
    public fun calculate_decay(
        balance_amount: u64,
        epochs_inactive: u64,
    ): u64 {
        if (epochs_inactive <= INACTIVITY_THRESHOLD) {
            return 0
        };

        let days_over = epochs_inactive - INACTIVITY_THRESHOLD;

        // Cap days_over to prevent overflow
        // Max: 100T * 100 * 365 = 3.65e18 < u64 max
        let capped_days = if (days_over > 365) { 365 } else { days_over };

        let decay_amount = (balance_amount * DECAY_RATE_BPS * capped_days) / 10000;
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

    // ===== SUI Fee Getters =====
    public fun get_sui_fee_breeding(): u64 { SUI_FEE_BREEDING }
    public fun get_sui_fee_evolution(): u64 { SUI_FEE_EVOLUTION }
    public fun get_sui_fee_ritual(): u64 { SUI_FEE_RITUAL }
    public fun get_sui_fee_rename(): u64 { SUI_FEE_RENAME }
    public fun get_sui_fee_artifact(): u64 { SUI_FEE_ARTIFACT }
    public fun get_sui_fee_time_travel(): u64 { SUI_FEE_TIME_TRAVEL }
    public fun get_sui_fee_rescue_supay(): u64 { SUI_FEE_RESCUE_SUPAY }
    public fun get_sui_fee_cosmetic(): u64 { SUI_FEE_COSMETIC }
    public fun get_sui_fee_healing(): u64 { SUI_FEE_HEALING }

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

    public fun max_supply(): u64 { MAX_SUPPLY }
    public fun circulating_supply(treasury: &KawsayTreasury): u64 {
        treasury.total_minted - treasury.total_burned
    }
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
    public fun sui_pool_balance(treasury: &KawsayTreasury): u64 {
        balance::value(&treasury.sui_pool)
    }
    public fun total_sui_fees(treasury: &KawsayTreasury): u64 {
        treasury.total_sui_fees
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
    public fun receipt_current_streak(receipt: &ClaimReceipt): u64 { receipt.current_streak }
    public fun receipt_longest_streak(receipt: &ClaimReceipt): u64 { receipt.longest_streak }

    // ===== Treasury Additional View Functions =====
    public fun treasury_launch_epoch(treasury: &KawsayTreasury): u64 { treasury.launch_epoch }

    // ===== Constants Getters =====
    public fun max_wallet_balance(): u64 { MAX_WALLET_BALANCE }
    public fun decimals(): u8 { DECIMALS }
    public fun inactivity_threshold(): u64 { INACTIVITY_THRESHOLD }
    public fun decay_rate_bps(): u64 { DECAY_RATE_BPS }
    public fun protocol_fee_bps(): u64 { PROTOCOL_FEE_BPS }

    // ===== Entry Functions for User Transactions =====

    /// Initialize KAWSAY tracking for a Guardian (creates ClaimReceipt and StakingRecord)
    /// Call this once per Guardian before claiming
    entry fun initialize_guardian_kawsay(
        guardian_id: ID,
        ctx: &mut TxContext
    ) {
        let receipt = create_claim_receipt(guardian_id, ctx);
        let staking_record = create_staking_record(guardian_id, ctx);

        // Transfer to sender (owner of Guardian)
        transfer::public_transfer(receipt, tx_context::sender(ctx));
        transfer::public_transfer(staking_record, tx_context::sender(ctx));
    }

    /// Claim KAWSAY entry point - requires initialized ClaimReceipt and StakingRecord
    /// Guardian must not be hibernating
    entry fun claim_kawsay_entry(
        treasury: &mut KawsayTreasury,
        receipt: &mut ClaimReceipt,
        staking_record: &mut StakingRecord,
        lineage: u8,
        level: u64,
        is_hibernating: bool,
        ctx: &mut TxContext
    ) {
        let kawsay_coin = claim_kawsay(
            treasury,
            receipt,
            staking_record,
            lineage,
            level,
            is_hibernating,
            ctx
        );

        // Transfer claimed KAWSAY to user
        transfer::public_transfer(kawsay_coin, tx_context::sender(ctx));
    }

    // ===== Test Functions =====
    #[test_only]
    public fun init_for_testing(ctx: &mut TxContext) {
        init_kawsay(KAWSAY {}, ctx);
    }
}
