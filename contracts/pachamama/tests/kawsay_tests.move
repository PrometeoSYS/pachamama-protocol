/// KAWSAY Token Tests - Unit tests for the KAWSAY module
#[test_only]
#[allow(unused_use)]
module pachamama::kawsay_tests {
    use sui::test_scenario::{Self as ts, Scenario};
    use sui::coin::{Self, Coin};
    use pachamama::kawsay::{Self, KAWSAY, KawsayTreasury};

    // Test addresses
    const ADMIN: address = @0xAD;
    const USER1: address = @0x1;

    // Lineage constants (must match kawsay.move)
    const LINEAGE_ALTUS: u8 = 0;
    const LINEAGE_UMBRA: u8 = 1;
    const LINEAGE_IGNIS: u8 = 2;
    const LINEAGE_LOTUS: u8 = 3;
    const LINEAGE_AMARU: u8 = 4;

    // Expected base rates (with 9 decimals) - REDUCED 90%
    const BASE_ALTUS: u64 = 1_000_000_000;   // 1 KAWSAY/day
    const BASE_UMBRA: u64 = 1_200_000_000;   // 1.2 KAWSAY/day
    const BASE_IGNIS: u64 = 1_500_000_000;   // 1.5 KAWSAY/day
    const BASE_LOTUS: u64 = 1_800_000_000;   // 1.8 KAWSAY/day
    const BASE_AMARU: u64 = 2_500_000_000;   // 2.5 KAWSAY/day

    // ===== Helper Functions =====

    fun setup_test(): Scenario {
        let mut scenario = ts::begin(ADMIN);
        {
            kawsay::init_for_testing(ts::ctx(&mut scenario));
        };
        scenario
    }

    // ===== Initialization Tests =====

    #[test]
    fun test_init_creates_treasury() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let treasury = ts::take_shared<KawsayTreasury>(&scenario);

            assert!(kawsay::total_minted(&treasury) == 0, 0);
            assert!(kawsay::total_burned(&treasury) == 0, 1);
            assert!(kawsay::community_pool_balance(&treasury) == 0, 2);

            ts::return_shared(treasury);
        };

        ts::end(scenario);
    }

    // ===== Base Rate Tests =====

    #[test]
    fun test_base_rates_by_lineage() {
        assert!(kawsay::get_base_rate(LINEAGE_ALTUS) == BASE_ALTUS, 0);
        assert!(kawsay::get_base_rate(LINEAGE_UMBRA) == BASE_UMBRA, 1);
        assert!(kawsay::get_base_rate(LINEAGE_IGNIS) == BASE_IGNIS, 2);
        assert!(kawsay::get_base_rate(LINEAGE_LOTUS) == BASE_LOTUS, 3);
        assert!(kawsay::get_base_rate(LINEAGE_AMARU) == BASE_AMARU, 4);
    }

    #[test]
    fun test_level_multipliers() {
        // Level 1: 1.0x (10000 bps)
        assert!(kawsay::get_level_multiplier(1) == 10000, 0);
        // Level 2: 1.25x
        assert!(kawsay::get_level_multiplier(2) == 12500, 1);
        // Level 3: 1.5x
        assert!(kawsay::get_level_multiplier(3) == 15000, 2);
        // Level 4: 1.75x
        assert!(kawsay::get_level_multiplier(4) == 17500, 3);
        // Level 5: 2.0x
        assert!(kawsay::get_level_multiplier(5) == 20000, 4);
        // Level 6: 2.5x
        assert!(kawsay::get_level_multiplier(6) == 25000, 5);
    }

    // ===== Generation Rate Tests =====

    #[test]
    fun test_calculate_generation_rate_level_1() {
        // ALTUS Level 1: 10 * 1.0 = 10 KAWSAY
        let rate = kawsay::calculate_generation_rate(LINEAGE_ALTUS, 1);
        assert!(rate == BASE_ALTUS, 0);

        // AMARU Level 1: 25 * 1.0 = 25 KAWSAY
        let rate_amaru = kawsay::calculate_generation_rate(LINEAGE_AMARU, 1);
        assert!(rate_amaru == BASE_AMARU, 1);
    }

    #[test]
    fun test_calculate_generation_rate_level_6() {
        // ALTUS Level 6: 1 * 2.5 = 2.5 KAWSAY
        let rate = kawsay::calculate_generation_rate(LINEAGE_ALTUS, 6);
        assert!(rate == 2_500_000_000, 0);

        // AMARU Level 6: 2.5 * 2.5 = 6.25 KAWSAY
        let rate_amaru = kawsay::calculate_generation_rate(LINEAGE_AMARU, 6);
        assert!(rate_amaru == 6_250_000_000, 1);
    }

    #[test]
    fun test_calculate_claimable_hibernating() {
        // Hibernating guardians generate 0
        let amount = kawsay::calculate_claimable(LINEAGE_ALTUS, 3, 10, true, 0);
        assert!(amount == 0, 0);
    }

    #[test]
    fun test_calculate_claimable_active() {
        // ALTUS Level 3 (1.5x multiplier) for 5 epochs
        // Rate = 1 * 1.5 = 1.5 KAWSAY per epoch
        // Total = 1.5 * 5 = 7.5 KAWSAY
        let amount = kawsay::calculate_claimable(LINEAGE_ALTUS, 3, 5, false, 0);
        let expected = 1_500_000_000 * 5;
        assert!(amount == expected, 0);
    }

    #[test]
    fun test_calculate_claimable_with_staking_bonus() {
        // ALTUS Level 3 with 15% staking bonus (30 days)
        // Rate = 1 * 1.5 = 1.5 KAWSAY per epoch
        // Base = 1.5 * 5 = 7.5 KAWSAY
        // Bonus = 7.5 * 0.15 = 1.125 KAWSAY
        // Total = 8.625 KAWSAY
        let amount = kawsay::calculate_claimable(LINEAGE_ALTUS, 3, 5, false, 1500);
        let base = 1_500_000_000 * 5;
        let bonus = (base * 1500) / 10000;
        let expected = base + bonus;
        assert!(amount == expected, 0);
    }

    // ===== Decay Tests =====

    #[test]
    fun test_decay_within_threshold() {
        // No decay if within 30 days
        let decay = kawsay::calculate_decay(1000_000_000_000, 29);
        assert!(decay == 0, 0);

        let decay_at_threshold = kawsay::calculate_decay(1000_000_000_000, 30);
        assert!(decay_at_threshold == 0, 1);
    }

    #[test]
    fun test_decay_after_threshold() {
        // 0.5% per day after 30 days (lighter decay)
        // Balance: 1000 KAWSAY, 31 epochs (1 day over)
        // Decay = 1000 * 0.005 * 1 = 5 KAWSAY
        let balance = 1000_000_000_000;
        let decay = kawsay::calculate_decay(balance, 31);
        let expected = (balance * 50 * 1) / 10000; // 0.5% * 1 day
        assert!(decay == expected, 0);
    }

    #[test]
    fun test_decay_max_cap() {
        // Decay is capped at 50%
        // 100 days over threshold would be 100% decay, but capped at 50%
        let balance = 1000_000_000_000;
        let decay = kawsay::calculate_decay(balance, 130); // 100 days over
        let max_expected = balance / 2; // 50% cap
        assert!(decay == max_expected, 0);
    }

    // ===== Wallet Limit Tests =====

    #[test]
    fun test_max_wallet_balance_constant() {
        let max_balance = kawsay::max_wallet_balance();
        // u64::MAX - no practical wallet limit (decentralized philosophy)
        assert!(max_balance == 18_446_744_073_709_551_615, 0);
    }

    // ===== Cost Tests =====

    #[test]
    fun test_breeding_costs_exponential() {
        let g0 = kawsay::get_breeding_cost(0);
        let g1 = kawsay::get_breeding_cost(1);
        let g2 = kawsay::get_breeding_cost(2);
        let g3 = kawsay::get_breeding_cost(3);

        // Verify costs are exponential (3x growth, 5x base increase)
        assert!(g0 == 500_000_000_000, 0);     // 500 KAWSAY
        assert!(g1 == 1_500_000_000_000, 1);   // 1,500 KAWSAY
        assert!(g2 == 4_500_000_000_000, 2);   // 4,500 KAWSAY
        assert!(g3 == 13_500_000_000_000, 3);  // 13,500 KAWSAY
    }

    #[test]
    fun test_other_costs() {
        // All costs increased 5x
        assert!(kawsay::get_time_travel_cost() == 250_000_000_000, 0);     // 250 KAWSAY
        assert!(kawsay::get_healing_cost_min() == 100_000_000_000, 1);     // 100 KAWSAY
        assert!(kawsay::get_healing_cost_max() == 500_000_000_000, 2);     // 500 KAWSAY
        assert!(kawsay::get_wake_hibernation_cost() == 300_000_000_000, 3);// 300 KAWSAY
        assert!(kawsay::get_rescue_supay_cost() == 2_500_000_000_000, 4);  // 2,500 KAWSAY
        assert!(kawsay::get_artifact_basic_cost() == 250_000_000_000, 5);  // 250 KAWSAY
    }

    #[test]
    fun test_evolution_costs_by_level() {
        // All costs increased 5x
        // Level 4: 250 KAWSAY
        assert!(kawsay::get_evolution_cost(4) == 250_000_000_000, 0);
        // Level 5: 500 KAWSAY
        assert!(kawsay::get_evolution_cost(5) == 500_000_000_000, 1);
        // Level 6: 1,250 KAWSAY
        assert!(kawsay::get_evolution_cost(6) == 1_250_000_000_000, 2);
        // Invalid level: 0
        assert!(kawsay::get_evolution_cost(3) == 0, 3);
    }

    // ===== Constants Tests =====

    #[test]
    fun test_constants() {
        assert!(kawsay::decimals() == 9, 0);
        assert!(kawsay::inactivity_threshold() == 30, 1);
        assert!(kawsay::decay_rate_bps() == 50, 2); // 0.5% (lighter decay)
        assert!(kawsay::max_wallet_balance() == 18_446_744_073_709_551_615, 3); // u64::MAX - no limit
        assert!(kawsay::protocol_fee_bps() == 100, 4); // 1% protocol fee
    }

    // ===== Ritual Costs Tests =====

    #[test]
    fun test_ritual_costs() {
        // All costs increased 5x
        // Pachamama: 250 KAWSAY
        assert!(kawsay::get_ritual_cost(1) == 250_000_000_000, 0);
        // Inti: 500 KAWSAY
        assert!(kawsay::get_ritual_cost(2) == 500_000_000_000, 1);
        // Quilla: 1,000 KAWSAY
        assert!(kawsay::get_ritual_cost(3) == 1_000_000_000_000, 2);
        // Viracocha: 2,500 KAWSAY
        assert!(kawsay::get_ritual_cost(4) == 2_500_000_000_000, 3);
        // No ritual: 0
        assert!(kawsay::get_ritual_cost(0) == 0, 4);
    }

    // ===== Achievement Tests =====

    #[test]
    fun test_achievement_thresholds() {
        // First claim
        assert!(kawsay::get_achievement_threshold(0) == 1, 0);
        // 100 claims
        assert!(kawsay::get_achievement_threshold(1) == 100, 1);
        // 1000 claims
        assert!(kawsay::get_achievement_threshold(2) == 1000, 2);
        // 10,000 KAWSAY (with 9 decimals)
        assert!(kawsay::get_achievement_threshold(3) == 10_000_000_000_000, 3);
        // 100,000 KAWSAY (with 9 decimals)
        assert!(kawsay::get_achievement_threshold(4) == 100_000_000_000_000, 4);
    }

    #[test]
    fun test_achievement_names() {
        assert!(kawsay::get_achievement_name(0) == b"First Harvest", 0);
        assert!(kawsay::get_achievement_name(1) == b"Devoted Guardian", 1);
        assert!(kawsay::get_achievement_name(2) == b"Eternal Harvester", 2);
        assert!(kawsay::get_achievement_name(3) == b"Wealthy Spirit", 3);
        assert!(kawsay::get_achievement_name(4) == b"KAWSAY Master", 4);
    }

    // ===== Mint and Burn Tests =====

    #[test]
    fun test_mint_kawsay() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);

            let coins = kawsay::mint(
                &mut treasury,
                1000_000_000_000, // 1000 KAWSAY
                USER1,
                b"test_mint",
                ts::ctx(&mut scenario)
            );

            assert!(coin::value(&coins) == 1000_000_000_000, 0);
            assert!(kawsay::total_minted(&treasury) == 1000_000_000_000, 1);

            transfer::public_transfer(coins, USER1);
            ts::return_shared(treasury);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_burn_kawsay() {
        let mut scenario = setup_test();

        // First mint some KAWSAY
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);

            let coins = kawsay::mint(
                &mut treasury,
                1000_000_000_000,
                USER1,
                b"test_mint",
                ts::ctx(&mut scenario)
            );

            transfer::public_transfer(coins, USER1);
            ts::return_shared(treasury);
        };

        // Then burn it for an action
        ts::next_tx(&mut scenario, USER1);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            let coins = ts::take_from_sender<Coin<KAWSAY>>(&scenario);

            kawsay::burn_for_action(
                &mut treasury,
                coins,
                kawsay::action_breeding(), // action type
                b"test_burn",
                ts::ctx(&mut scenario)
            );

            assert!(kawsay::total_burned(&treasury) == 1000_000_000_000, 0);

            ts::return_shared(treasury);
        };

        ts::end(scenario);
    }

    // ===== Community Pool Tests =====

    #[test]
    fun test_community_pool_deposit() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);

            let coins = kawsay::mint(
                &mut treasury,
                500_000_000_000,
                ADMIN,
                b"pool_deposit",
                ts::ctx(&mut scenario)
            );

            kawsay::deposit_to_pool(&mut treasury, coins, b"death_energy");

            assert!(kawsay::community_pool_balance(&treasury) == 500_000_000_000, 0);

            ts::return_shared(treasury);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_staking_bonus_calculation() {
        // No bonus for < 7 days
        assert!(kawsay::calculate_staking_bonus(6) == 0, 0);

        // 5% bonus for 7+ days (500 bps)
        assert!(kawsay::calculate_staking_bonus(7) == 500, 1);
        assert!(kawsay::calculate_staking_bonus(29) == 500, 2);

        // 15% bonus for 30+ days (1500 bps)
        assert!(kawsay::calculate_staking_bonus(30) == 1500, 3);
        assert!(kawsay::calculate_staking_bonus(89) == 1500, 4);

        // 30% bonus for 90+ days (3000 bps)
        assert!(kawsay::calculate_staking_bonus(90) == 3000, 5);
        assert!(kawsay::calculate_staking_bonus(364) == 3000, 6);

        // 50% bonus for 365+ days (5000 bps)
        assert!(kawsay::calculate_staking_bonus(365) == 5000, 7);
        assert!(kawsay::calculate_staking_bonus(1000) == 5000, 8);
    }

    #[test]
    fun test_staking_tiers() {
        assert!(kawsay::get_staking_tier(0) == 0, 0);
        assert!(kawsay::get_staking_tier(6) == 0, 1);
        assert!(kawsay::get_staking_tier(7) == 1, 2);
        assert!(kawsay::get_staking_tier(30) == 2, 3);
        assert!(kawsay::get_staking_tier(90) == 3, 4);
        assert!(kawsay::get_staking_tier(365) == 4, 5);
    }

    // ===== Claim Receipt Tests =====

    #[test]
    fun test_create_claim_receipt() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let receipt = kawsay::create_claim_receipt(guardian_id, ts::ctx(&mut scenario));

            assert!(kawsay::receipt_guardian_id(&receipt) == guardian_id, 0);
            assert!(kawsay::receipt_total_claimed(&receipt) == 0, 1);

            transfer::public_transfer(receipt, USER1);
        };

        ts::end(scenario);
    }

    // ===== Generation Multiplier Tests =====

    #[test]
    fun test_generation_multipliers() {
        // G0 (Genesis): 100%
        assert!(kawsay::get_generation_multiplier(0) == 10000, 0);
        // G1: 85%
        assert!(kawsay::get_generation_multiplier(1) == 8500, 1);
        // G2: 70%
        assert!(kawsay::get_generation_multiplier(2) == 7000, 2);
        // G3: 55%
        assert!(kawsay::get_generation_multiplier(3) == 5500, 3);
        // G4: 40%
        assert!(kawsay::get_generation_multiplier(4) == 4000, 4);
        // G5+: 25% minimum
        assert!(kawsay::get_generation_multiplier(5) == 2500, 5);
        assert!(kawsay::get_generation_multiplier(10) == 2500, 6);
    }

    // ===== Luck Multiplier Tests =====

    #[test]
    fun test_luck_multiplier() {
        let guardian_id = object::id_from_address(@0x123);

        // Luck is deterministic based on epoch and guardian_id
        // Just verify it returns a valid multiplier (10000-30000 range)
        let luck = kawsay::get_luck_multiplier(100, &guardian_id);
        assert!(luck >= 10000 && luck <= 30000, 0);

        let luck2 = kawsay::get_luck_multiplier(200, &guardian_id);
        assert!(luck2 >= 10000 && luck2 <= 30000, 1);
    }

    // ===== Streak Bonus Tests =====

    #[test]
    fun test_streak_bonus() {
        // No bonus for < 7 days
        assert!(kawsay::get_streak_bonus(0) == 0, 0);
        assert!(kawsay::get_streak_bonus(6) == 0, 1);

        // +5% for 7+ days
        assert!(kawsay::get_streak_bonus(7) == 500, 2);
        assert!(kawsay::get_streak_bonus(13) == 500, 3);

        // +10% for 14+ days
        assert!(kawsay::get_streak_bonus(14) == 1000, 4);
        assert!(kawsay::get_streak_bonus(29) == 1000, 5);

        // +15% for 30+ days
        assert!(kawsay::get_streak_bonus(30) == 1500, 6);
        assert!(kawsay::get_streak_bonus(59) == 1500, 7);

        // +20% for 60+ days
        assert!(kawsay::get_streak_bonus(60) == 2000, 8);
        assert!(kawsay::get_streak_bonus(89) == 2000, 9);

        // +25% for 90+ days (max)
        assert!(kawsay::get_streak_bonus(90) == 2500, 10);
        assert!(kawsay::get_streak_bonus(1000) == 2500, 11);
    }

    // ===== Emission Multiplier Tests =====

    #[test]
    fun test_emission_multiplier() {
        // No reduction in first quarter (epoch 0-89)
        let mult = kawsay::get_emission_multiplier(0, 50);
        assert!(mult == 10000, 0);

        // Test that emission multiplier decreases over time
        let mult_later = kawsay::get_emission_multiplier(0, 500);
        assert!(mult_later < 10000, 1); // Should be reduced

        // After 8 quarters (max decay): (0.95)^8 ≈ 0.6634 = 6634 bps
        // Verify it doesn't go below the calculated minimum
        let mult_max = kawsay::get_emission_multiplier(0, 2000);
        assert!(mult_max >= 6600, 2); // Allow small margin
        assert!(mult_max <= 7000, 3);
    }

    // ===== Calculate Claimable Advanced Tests =====

    #[test]
    fun test_calculate_claimable_advanced() {
        // ALTUS, Level 2, G1, 5 epochs, not hibernating, 500 bps staking bonus
        // calculate_claimable_advanced(lineage, level, generation, epochs, is_hibernating, staking_bonus_bps, streak_days, luck_multiplier, emission_multiplier)
        let amount = kawsay::calculate_claimable_advanced(
            LINEAGE_ALTUS,  // lineage
            2,              // level (1.25x)
            1,              // generation (G1: 85%)
            5,              // epochs
            false,          // not hibernating
            500,            // staking bonus bps
            7,              // streak_days (7 = +5%)
            10000,          // luck_multiplier (1.0x)
            10000,          // emission_multiplier (1.0x)
        );

        // Base: 1 KAWSAY * 1.25 (level) * 0.85 (gen) = 1.0625 KAWSAY/epoch
        // For 5 epochs: 5.3125 KAWSAY
        // With staking bonus (+5%): * 1.05 = ~5.58 KAWSAY
        // With streak bonus (+5%): included in calculation
        assert!(amount > 0, 0);
    }

    #[test]
    fun test_calculate_claimable_advanced_hibernating() {
        // Hibernating guardian generates 0
        let amount = kawsay::calculate_claimable_advanced(
            LINEAGE_AMARU,
            6,
            0,
            100,
            true, // hibernating
            5000,
            90,     // streak_days
            10000,  // luck_multiplier
            10000,  // emission_multiplier
        );
        assert!(amount == 0, 0);
    }

    // ===== Staking Record Tests =====

    #[test]
    fun test_staking_record_lifecycle() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, USER1);
        {
            let guardian_id = object::id_from_address(@0x456);
            let mut record = kawsay::create_staking_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Verify initial state
            assert!(kawsay::staking_guardian_id(&record) == guardian_id, 0);
            // staking_start_epoch is set from tx_context::epoch, which is 0 in tests
            assert!(kawsay::staking_start_epoch(&record) == 0, 1);
            assert!(kawsay::staking_is_active(&record), 2);
            assert!(kawsay::staking_total_epochs(&record) == 0, 3);
            assert!(kawsay::staking_bonus_tier(&record) == 0, 4);

            // Update staking (30 epochs later)
            kawsay::update_staking_record(&mut record, 30);
            assert!(kawsay::staking_total_epochs(&record) == 30, 5);
            assert!(kawsay::staking_bonus_tier(&record) == 2, 6); // 30 days = tier 2

            // End staking
            kawsay::end_staking(&mut record, 40);
            assert!(!kawsay::staking_is_active(&record), 7);
            assert!(kawsay::staking_total_epochs(&record) == 40, 8); // 30 + 10 more

            transfer::public_transfer(record, USER1);
        };

        ts::end(scenario);
    }

    // ===== Action Type Tests =====

    #[test]
    fun test_action_types() {
        assert!(kawsay::action_breeding() == 0, 0);
        assert!(kawsay::action_ritual() == 1, 1);
        assert!(kawsay::action_rename() == 2, 2);
        assert!(kawsay::action_evolution() == 3, 3);
        assert!(kawsay::action_cosmetic() == 4, 4);
        assert!(kawsay::action_healing() == 5, 5);
        assert!(kawsay::action_rescue() == 6, 6);
        assert!(kawsay::action_artifact() == 7, 7);
        assert!(kawsay::action_event() == 8, 8);
        assert!(kawsay::action_blessing() == 9, 9);
        assert!(kawsay::action_affirmation() == 10, 10);
    }

    // ===== SUI Fee Tests =====

    #[test]
    fun test_sui_fee_constants() {
        // All fees are 1 SUI (1_000_000_000 MIST)
        assert!(kawsay::get_sui_fee_breeding() == 1_000_000_000, 0);
        assert!(kawsay::get_sui_fee_evolution() == 1_000_000_000, 1);
        assert!(kawsay::get_sui_fee_ritual() == 1_000_000_000, 2);
        assert!(kawsay::get_sui_fee_rename() == 1_000_000_000, 3);
        assert!(kawsay::get_sui_fee_artifact() == 1_000_000_000, 4);
        assert!(kawsay::get_sui_fee_time_travel() == 1_000_000_000, 5);
        assert!(kawsay::get_sui_fee_rescue_supay() == 1_000_000_000, 6);
        assert!(kawsay::get_sui_fee_cosmetic() == 1_000_000_000, 7);
        assert!(kawsay::get_sui_fee_healing() == 1_000_000_000, 8);
    }

    // ===== Additional Cost Tests =====

    #[test]
    fun test_additional_costs() {
        assert!(kawsay::get_rename_cost() == 100_000_000_000, 0);
        assert!(kawsay::get_affirmation_cost() == 50_000_000_000, 1);
        assert!(kawsay::get_cosmetic_cost() == 300_000_000_000, 2);
        assert!(kawsay::get_blessing_cost() == 750_000_000_000, 3);
        assert!(kawsay::get_artifact_rare_cost() == 1_000_000_000_000, 4);
        assert!(kawsay::get_artifact_legendary_cost() == 5_000_000_000_000, 5);
        assert!(kawsay::get_event_participation_cost() == 100_000_000_000, 6);
    }

    // ===== Treasury View Functions Tests =====

    #[test]
    fun test_treasury_view_functions() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let treasury = ts::take_shared<KawsayTreasury>(&scenario);

            assert!(kawsay::total_protocol_fees(&treasury) == 0, 0);
            assert!(kawsay::protocol_pool_balance(&treasury) == 0, 1);
            assert!(kawsay::monthly_pool_remaining(&treasury) == 10_000_000_000_000_000, 2);
            assert!(kawsay::sui_pool_balance(&treasury) == 0, 3);
            assert!(kawsay::total_sui_fees(&treasury) == 0, 4);
            assert!(kawsay::treasury_launch_epoch(&treasury) == 0, 5);

            ts::return_shared(treasury);
        };

        ts::end(scenario);
    }

    // ===== Record Burn Tests =====

    #[test]
    fun test_record_burn() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, USER1);
        {
            let guardian_id = object::id_from_address(@0x789);
            let mut receipt = kawsay::create_claim_receipt(guardian_id, ts::ctx(&mut scenario));

            assert!(kawsay::receipt_total_burned(&receipt) == 0, 0);

            kawsay::record_burn(&mut receipt, 100_000_000_000);
            assert!(kawsay::receipt_total_burned(&receipt) == 100_000_000_000, 1);

            kawsay::record_burn(&mut receipt, 50_000_000_000);
            assert!(kawsay::receipt_total_burned(&receipt) == 150_000_000_000, 2);

            transfer::public_transfer(receipt, USER1);
        };

        ts::end(scenario);
    }

    // ===== Claim Receipt View Functions Tests =====

    #[test]
    fun test_claim_receipt_view_functions() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, USER1);
        {
            let guardian_id = object::id_from_address(@0xABC);
            let receipt = kawsay::create_claim_receipt(guardian_id, ts::ctx(&mut scenario));

            assert!(kawsay::receipt_guardian_id(&receipt) == guardian_id, 0);
            assert!(kawsay::receipt_last_claim(&receipt) == 0, 1);
            assert!(kawsay::receipt_total_claimed(&receipt) == 0, 2);
            assert!(kawsay::receipt_claim_count(&receipt) == 0, 3);
            assert!(kawsay::receipt_achievements(&receipt) == 0, 4);
            assert!(kawsay::receipt_total_burned(&receipt) == 0, 5);
            assert!(kawsay::receipt_current_streak(&receipt) == 0, 6);
            assert!(kawsay::receipt_longest_streak(&receipt) == 0, 7);

            transfer::public_transfer(receipt, USER1);
        };

        ts::end(scenario);
    }

    // ===== Unknown Achievement Tests =====

    #[test]
    fun test_achievement_unknown_type() {
        // Unknown achievement types return 0 threshold
        assert!(kawsay::get_achievement_threshold(99) == 0, 0);

        // Unknown achievement names return "Unknown"
        assert!(kawsay::get_achievement_name(99) == b"Unknown", 1);
    }

    // ===== Invalid Level Multiplier Tests =====

    #[test]
    fun test_invalid_level_multiplier() {
        // Level 0 or beyond 6 should still return something reasonable
        assert!(kawsay::get_level_multiplier(0) == 10000, 0); // Default to level 1
        assert!(kawsay::get_level_multiplier(7) == 25000, 1); // Cap at level 6
    }

    // ===== Invalid Lineage Rate Tests =====

    #[test]
    #[expected_failure(abort_code = kawsay::EInvalidLineage)]
    fun test_invalid_lineage_rate() {
        // Invalid lineage should abort
        let _ = kawsay::get_base_rate(5);
    }

    // ===== Community Pool Withdrawal Tests =====

    #[test]
    fun test_community_pool_withdraw() {
        let mut scenario = ts::begin(ADMIN);
        {
            kawsay::init_for_testing(ts::ctx(&mut scenario));
            pachamama::guardian::init_for_testing(ts::ctx(&mut scenario));
        };

        // Deposit to community pool
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);

            let coins = kawsay::mint(
                &mut treasury,
                500_000_000_000, // 500 KAWSAY
                ADMIN,
                b"pool_deposit",
                ts::ctx(&mut scenario)
            );

            kawsay::deposit_to_pool(&mut treasury, coins, b"death_energy");
            assert!(kawsay::community_pool_balance(&treasury) == 500_000_000_000, 0);

            ts::return_shared(treasury);
        };

        // Withdraw from community pool using AdminCap
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            let admin_cap = ts::take_from_sender<pachamama::guardian::AdminCap>(&scenario);

            let withdrawn = kawsay::withdraw_from_community_pool(
                &admin_cap,
                &mut treasury,
                200_000_000_000, // 200 KAWSAY
                ts::ctx(&mut scenario)
            );

            assert!(coin::value(&withdrawn) == 200_000_000_000, 1);
            assert!(kawsay::community_pool_balance(&treasury) == 300_000_000_000, 2);

            // Clean up
            kawsay::burn_for_action(&mut treasury, withdrawn, 0, b"test_cleanup", ts::ctx(&mut scenario));
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
        };

        ts::end(scenario);
    }

    // ===== MAX_SUPPLY Tests =====

    #[test]
    fun test_max_supply_constant() {
        // MAX_SUPPLY = 1 billion KAWSAY with 9 decimals
        assert!(kawsay::max_supply() == 1_000_000_000_000_000_000, 0);
    }

    #[test]
    fun test_circulating_supply() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);

            // Initially 0 circulating
            assert!(kawsay::circulating_supply(&treasury) == 0, 0);

            // Mint some KAWSAY
            let mut coins = kawsay::mint(
                &mut treasury,
                1000_000_000_000, // 1000 KAWSAY
                USER1,
                b"test_mint",
                ts::ctx(&mut scenario)
            );

            assert!(kawsay::circulating_supply(&treasury) == 1000_000_000_000, 1);

            // Burn half
            let half = coin::split(&mut coins, 500_000_000_000, ts::ctx(&mut scenario));
            kawsay::burn_for_action(&mut treasury, half, 0, b"test_burn", ts::ctx(&mut scenario));

            assert!(kawsay::circulating_supply(&treasury) == 500_000_000_000, 2);

            // Clean up
            transfer::public_transfer(coins, USER1);
            ts::return_shared(treasury);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = kawsay::EMaxSupplyReached)]
    fun test_mint_exceeds_max_supply() {
        let mut scenario = setup_test();

        // First, mint almost all KAWSAY to fill up the supply
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);

            // Mint 999,999,999 KAWSAY (just under MAX_SUPPLY)
            let coins = kawsay::mint(
                &mut treasury,
                999_999_999_000_000_000, // 999,999,999 KAWSAY
                ADMIN,
                b"fill_supply",
                ts::ctx(&mut scenario)
            );

            // Now try to mint 2 more KAWSAY - should exceed MAX_SUPPLY
            let overflow = kawsay::mint(
                &mut treasury,
                2_000_000_000, // 2 KAWSAY - would exceed 1 billion
                USER1,
                b"overflow_test",
                ts::ctx(&mut scenario)
            );

            // Clean up (won't reach here)
            kawsay::burn_for_action(&mut treasury, coins, 0, b"cleanup", ts::ctx(&mut scenario));
            kawsay::burn_for_action(&mut treasury, overflow, 0, b"cleanup", ts::ctx(&mut scenario));
            ts::return_shared(treasury);
        };

        ts::end(scenario);
    }
}
