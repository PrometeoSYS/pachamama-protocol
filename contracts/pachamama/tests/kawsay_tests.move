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
}
