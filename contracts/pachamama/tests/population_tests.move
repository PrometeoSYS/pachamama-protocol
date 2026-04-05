/// Tests for population.move - Supay, Pachakuti, and Hibernation systems
#[test_only]
module pachamama::population_tests {
    use sui::test_scenario::{Self as ts, Scenario};
    use sui::clock::{Self, Clock};
    use sui::coin::{Self, Coin};
    use pachamama::population::{Self, PopulationState, PopulationAdminCap};
    use pachamama::kawsay::{Self, KAWSAY, KawsayTreasury};

    // Test addresses
    const ADMIN: address = @0xAD;
    const USER1: address = @0x1;
    const USER2: address = @0x2;

    // Time constants (ms)
    const DAY_MS: u64 = 24 * 60 * 60 * 1000;
    const WEEK_MS: u64 = 7 * DAY_MS;

    // ===== Helper Functions =====

    fun setup_test(): Scenario {
        let mut scenario = ts::begin(ADMIN);
        {
            population::init_for_testing(ts::ctx(&mut scenario));
        };
        scenario
    }

    fun create_test_clock(scenario: &mut Scenario, timestamp_ms: u64): Clock {
        ts::next_tx(scenario, ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(scenario));
        clock::set_for_testing(&mut clock, timestamp_ms);
        clock
    }

    // ===== Init Tests =====

    #[test]
    fun test_init_creates_state() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            assert!(ts::has_most_recent_shared<PopulationState>(), 0);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_init_creates_admin_cap() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);
            ts::return_to_sender(&scenario, admin_cap);
        };

        ts::end(scenario);
    }

    // ===== Population State Tests =====

    #[test]
    fun test_register_guardian_birth() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);

            population::register_guardian_birth(&mut state);
            population::register_guardian_birth(&mut state);
            population::register_guardian_birth(&mut state);

            let (created, alive, hibernating, dead, captured) = population::get_stats(&state);
            assert!(created == 3, 0);
            assert!(alive == 3, 1);
            assert!(hibernating == 0, 2);
            assert!(dead == 0, 3);
            assert!(captured == 0, 4);

            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_register_guardian_death() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);

            // Birth 3 guardians
            population::register_guardian_birth(&mut state);
            population::register_guardian_birth(&mut state);
            population::register_guardian_birth(&mut state);

            // Kill 1 guardian with 100 KAWSAY energy
            population::register_guardian_death(&mut state, 100_000_000_000);

            let (created, alive, hibernating, dead, captured) = population::get_stats(&state);
            assert!(created == 3, 0);
            assert!(alive == 2, 1);
            assert!(dead == 1, 2);

            // Check pool received 50% of energy
            let pool = population::get_community_pool(&state);
            assert!(pool == 50_000_000_000, 3); // 50 KAWSAY

            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    // ===== Supay Tests =====

    #[test]
    fun test_supay_hunt_timing() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let state = ts::take_shared<PopulationState>(&scenario);
            let clock = create_test_clock(&mut scenario, 0);

            // Can hunt at time 0 (never hunted)
            assert!(population::can_supay_hunt(&state, &clock), 0);

            clock::destroy_for_testing(clock);
            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_supay_hunt_cooldown() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);
            let mut clock = create_test_clock(&mut scenario, DAY_MS * 10);

            // Start hunt
            population::start_supay_hunt(
                &admin_cap,
                &mut state,
                &clock,
                ts::ctx(&mut scenario),
            );

            // Advance 10 days - still in cooldown (need 52 days)
            clock::set_for_testing(&mut clock, DAY_MS * 20);
            assert!(!population::can_supay_hunt(&state, &clock), 0);

            // Advance to 52 days after hunt
            clock::set_for_testing(&mut clock, DAY_MS * 10 + DAY_MS * 52);
            assert!(population::can_supay_hunt(&state, &clock), 1);

            clock::destroy_for_testing(clock);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_capture_guardian() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);
            let clock = create_test_clock(&mut scenario, DAY_MS * 100);

            // Register some guardians
            population::register_guardian_birth(&mut state);
            population::register_guardian_birth(&mut state);

            // Capture one
            let guardian_id = object::id_from_address(@0x123);
            let hold = population::capture_guardian(
                &admin_cap,
                &mut state,
                guardian_id,
                USER1,
                &clock,
                ts::ctx(&mut scenario),
            );

            // Check state updated
            let (_, alive, _, _, captured) = population::get_stats(&state);
            assert!(alive == 1, 0);
            assert!(captured == 1, 1);

            // Check hold info
            let (held_id, owner, captured_at, release_at, cost) = population::get_hold_info(&hold);
            assert!(held_id == guardian_id, 2);
            assert!(owner == USER1, 3);
            assert!(captured_at == DAY_MS * 100, 4);
            assert!(release_at == DAY_MS * 100 + WEEK_MS, 5);
            assert!(cost == 500_000_000_000, 6); // 500 KAWSAY

            // Transfer hold to test cleanup
            transfer::public_transfer(hold, ADMIN);

            clock::destroy_for_testing(clock);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_capture_protection_when_hibernating() {
        // Test that hibernating guardians have protection
        let protected = !population::can_be_captured(true, 8000, 5000);
        assert!(protected, 0);

        // 80% protection means random < 8000 = protected
        assert!(!population::can_be_captured(true, 8000, 7999), 1);
        assert!(population::can_be_captured(true, 8000, 8001), 2);

        // Non-hibernating always capturable
        assert!(population::can_be_captured(false, 8000, 0), 3);
    }

    #[test]
    fun test_auto_release() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);
            let mut clock = create_test_clock(&mut scenario, DAY_MS * 100);

            population::register_guardian_birth(&mut state);

            // Capture
            let guardian_id = object::id_from_address(@0x456);
            let hold = population::capture_guardian(
                &admin_cap,
                &mut state,
                guardian_id,
                USER1,
                &clock,
                ts::ctx(&mut scenario),
            );

            // Advance past release time (7 days)
            clock::set_for_testing(&mut clock, DAY_MS * 100 + WEEK_MS + DAY_MS);

            // Auto-release
            population::auto_release_guardian(&mut state, hold, &clock);

            // Check state
            let (_, alive, _, _, captured) = population::get_stats(&state);
            assert!(alive == 1, 0);
            assert!(captured == 0, 1);

            clock::destroy_for_testing(clock);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    // ===== Pachakuti Tests =====

    #[test]
    fun test_pachakuti_execution() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);
            let clock = create_test_clock(&mut scenario, DAY_MS * 365);

            // Register 100 guardians
            let mut i = 0;
            while (i < 100) {
                population::register_guardian_birth(&mut state);
                i = i + 1;
            };

            // Execute Pachakuti at autumn (season 2)
            population::execute_pachakuti(
                &admin_cap,
                &mut state,
                2,  // Autumn
                100, // Affected
                5000, // Random seed
                &clock,
            );

            let (_, alive, _, dead, _) = population::get_stats(&state);
            // ~70% survival rate ± variance
            assert!(alive >= 60 && alive <= 80, 0);
            assert!(dead >= 20 && dead <= 40, 1);

            // Check Pachakuti stats
            let (_, survivors, count, _) = population::get_pachakuti_stats(&state);
            assert!(count == 1, 2);
            assert!(survivors >= 60 && survivors <= 80, 3);

            // Check energy released to pool
            let pool = population::get_community_pool(&state);
            assert!(pool > 0, 4); // Some energy from deaths

            clock::destroy_for_testing(clock);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = population::EPachakutiNotTime)]
    fun test_pachakuti_wrong_season() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);
            let clock = create_test_clock(&mut scenario, DAY_MS * 100);

            // Try Pachakuti in summer (should fail)
            population::execute_pachakuti(
                &admin_cap,
                &mut state,
                1,  // Summer - wrong season
                50,
                5000,
                &clock,
            );

            clock::destroy_for_testing(clock);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    // ===== Hibernation Tests =====

    #[test]
    fun test_hibernation_start() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let clock = create_test_clock(&mut scenario, DAY_MS * 50);

            population::register_guardian_birth(&mut state);

            let guardian_id = object::id_from_address(@0x789);
            let record = population::start_hibernation(
                &mut state,
                guardian_id,
                USER1,
                30 * DAY_MS, // 30 days
                &clock,
                ts::ctx(&mut scenario),
            );

            // Check state
            let (_, _, hibernating, _, _) = population::get_stats(&state);
            assert!(hibernating == 1, 0);

            // Check record
            let (rec_id, owner, started, wake, protection) = population::get_hibernation_info(&record);
            assert!(rec_id == guardian_id, 1);
            assert!(owner == USER1, 2);
            assert!(started == DAY_MS * 50, 3);
            assert!(wake == DAY_MS * 80, 4);
            assert!(protection == 8000, 5); // 80% protection

            assert!(population::is_protected(&record), 6);

            transfer::public_transfer(record, ADMIN);
            clock::destroy_for_testing(clock);
            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_wake_from_hibernation() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let mut clock = create_test_clock(&mut scenario, DAY_MS * 50);

            population::register_guardian_birth(&mut state);

            let guardian_id = object::id_from_address(@0xABC);
            let record = population::start_hibernation(
                &mut state,
                guardian_id,
                USER1,
                30 * DAY_MS,
                &clock,
                ts::ctx(&mut scenario),
            );

            // Advance past minimum duration (7 days)
            clock::set_for_testing(&mut clock, DAY_MS * 60);

            // Wake up
            let (woken_id, total_time) = population::wake_guardian(&mut state, record, &clock);

            assert!(woken_id == guardian_id, 0);
            assert!(total_time == DAY_MS * 10, 1); // 10 days hibernation

            // Check state
            let (_, _, hibernating, _, _) = population::get_stats(&state);
            assert!(hibernating == 0, 2);

            clock::destroy_for_testing(clock);
            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_hibernation_cooldown_check() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut clock = create_test_clock(&mut scenario, DAY_MS * 100);

            // First hibernation always allowed
            assert!(population::can_hibernate(0, &clock), 0);

            // After hibernation ended at day 100, need 30 day cooldown
            let last_end = DAY_MS * 100;

            // Day 110 - not enough cooldown
            clock::set_for_testing(&mut clock, DAY_MS * 110);
            assert!(!population::can_hibernate(last_end, &clock), 1);

            // Day 130 - exactly at cooldown
            clock::set_for_testing(&mut clock, DAY_MS * 130);
            assert!(population::can_hibernate(last_end, &clock), 2);

            // Day 150 - past cooldown
            clock::set_for_testing(&mut clock, DAY_MS * 150);
            assert!(population::can_hibernate(last_end, &clock), 3);

            clock::destroy_for_testing(clock);
        };

        ts::end(scenario);
    }

    // ===== Toggle Tests =====

    #[test]
    fun test_toggle_supay() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);
            let clock = create_test_clock(&mut scenario, 0);

            // Initially enabled
            assert!(population::can_supay_hunt(&state, &clock), 0);

            // Disable
            population::toggle_supay(&admin_cap, &mut state, false);

            // Now cannot hunt
            assert!(!population::can_supay_hunt(&state, &clock), 1);

            // Re-enable
            population::toggle_supay(&admin_cap, &mut state, true);
            assert!(population::can_supay_hunt(&state, &clock), 2);

            clock::destroy_for_testing(clock);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_toggle_pachakuti() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);

            let (_, _, _, enabled) = population::get_pachakuti_stats(&state);
            assert!(enabled, 0);

            population::toggle_pachakuti(&admin_cap, &mut state, false);

            let (_, _, _, enabled) = population::get_pachakuti_stats(&state);
            assert!(!enabled, 1);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    // ===== Community Pool Tests =====

    #[test]
    fun test_community_pool_accumulation() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);

            // Death adds 50% of energy to pool
            population::register_guardian_birth(&mut state);
            population::register_guardian_death(&mut state, 200_000_000_000); // 200 KAWSAY

            let pool = population::get_community_pool(&state);
            assert!(pool == 100_000_000_000, 0); // 100 KAWSAY (50%)

            // Another death
            population::register_guardian_birth(&mut state);
            population::register_guardian_death(&mut state, 100_000_000_000); // 100 KAWSAY

            let pool = population::get_community_pool(&state);
            assert!(pool == 150_000_000_000, 1); // 100 + 50 = 150 KAWSAY

            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    // ===== Additional View Function Tests =====

    #[test]
    fun test_get_supay_stats() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let state = ts::take_shared<PopulationState>(&scenario);

            let (total_captured, total_rescued, total_perished, enabled) =
                population::get_supay_stats(&state);

            assert!(total_captured == 0, 0);
            assert!(total_rescued == 0, 1);
            assert!(total_perished == 0, 2);
            assert!(enabled, 3);

            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_get_pachakuti_stats() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let state = ts::take_shared<PopulationState>(&scenario);

            let (total_events, total_survivors, total_victims, enabled) =
                population::get_pachakuti_stats(&state);

            assert!(total_events == 0, 0);
            assert!(total_survivors == 0, 1);
            assert!(total_victims == 0, 2);
            assert!(enabled, 3);

            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_can_hibernate_basic() {
        let mut scenario = setup_test();
        let clock = create_test_clock(&mut scenario, DAY_MS);

        ts::next_tx(&mut scenario, ADMIN);
        {
            // With last_hibernation_end = 0, should always be able to hibernate
            let can = population::can_hibernate(0, &clock);
            assert!(can, 0);

            // With recent hibernation, should not be able to hibernate
            let can_recent = population::can_hibernate(DAY_MS - 1000, &clock);
            assert!(!can_recent, 1);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_initial_state_stats() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let state = ts::take_shared<PopulationState>(&scenario);

            let (created, alive, _hibernating, dead, captured) = population::get_stats(&state);

            // Initial stats should be all zeros
            assert!(created == 0, 0);
            assert!(alive == 0, 1);
            assert!(dead == 0, 2);
            assert!(captured == 0, 3);

            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    // ===== Can Be Captured Tests =====

    #[test]
    fun test_can_be_captured_not_hibernating() {
        // Non-hibernating guardians can always be captured
        let can = population::can_be_captured(false, 0, 5000);
        assert!(can, 0);

        let can2 = population::can_be_captured(false, 8000, 1000);
        assert!(can2, 1);
    }

    #[test]
    fun test_can_be_captured_hibernating_protected() {
        // Hibernating with 80% protection (8000 bps)
        // random_value < 8000 means protected
        let protected = population::can_be_captured(true, 8000, 5000);
        assert!(!protected, 0);

        let protected2 = population::can_be_captured(true, 8000, 7999);
        assert!(!protected2, 1);
    }

    #[test]
    fun test_can_be_captured_hibernating_not_protected() {
        // Hibernating with 80% protection (8000 bps)
        // random_value >= 8000 means not protected
        let not_protected = population::can_be_captured(true, 8000, 8000);
        assert!(not_protected, 0);

        let not_protected2 = population::can_be_captured(true, 8000, 10000);
        assert!(not_protected2, 1);
    }

    #[test]
    fun test_can_be_captured_hibernating_full_protection() {
        // With 100% protection (10000 bps), always protected
        let protected = population::can_be_captured(true, 10000, 9999);
        assert!(!protected, 0);
    }

    #[test]
    fun test_can_be_captured_hibernating_no_protection() {
        // With 0% protection, never protected (same as not hibernating)
        let not_protected = population::can_be_captured(true, 0, 0);
        assert!(not_protected, 0);
    }

    // ===== Hold Info Tests =====

    #[test]
    fun test_get_hold_info() {
        let mut scenario = setup_test();
        let clock = create_test_clock(&mut scenario, DAY_MS * 52); // After hunt cooldown

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);

            // Register a guardian and capture it
            population::register_guardian_birth(&mut state);
            let guardian_id = object::id_from_address(@0x100);

            let hold = population::capture_guardian(
                &admin_cap,
                &mut state,
                guardian_id,
                USER1,
                &clock,
                ts::ctx(&mut scenario),
            );

            // Get hold info
            let (id, owner, captured_at, release_at, rescue_cost) =
                population::get_hold_info(&hold);

            assert!(id == guardian_id, 0);
            assert!(owner == USER1, 1);
            assert!(captured_at == DAY_MS * 52, 2);
            assert!(release_at > captured_at, 3);
            assert!(rescue_cost > 0, 4);

            // Clean up
            transfer::public_transfer(hold, USER1);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Hibernation Info Tests =====

    #[test]
    fun test_get_hibernation_info() {
        let mut scenario = setup_test();
        let clock = create_test_clock(&mut scenario, DAY_MS);

        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let guardian_id = object::id_from_address(@0x200);

            // Start hibernation (min duration is 7 days)
            let record = population::start_hibernation(
                &mut state,
                guardian_id,
                USER1,
                WEEK_MS * 2, // 2 weeks duration
                &clock,
                ts::ctx(&mut scenario),
            );

            // Get hibernation info
            let (id, owner, started_at, wake_at, protection) =
                population::get_hibernation_info(&record);

            assert!(id == guardian_id, 0);
            assert!(owner == USER1, 1);
            assert!(started_at == DAY_MS, 2);
            assert!(wake_at > started_at, 3);
            assert!(protection > 0, 4);

            // Clean up
            transfer::public_transfer(record, USER1);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Is Protected Test =====

    #[test]
    fun test_is_protected() {
        let mut scenario = setup_test();
        let clock = create_test_clock(&mut scenario, DAY_MS);

        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let guardian_id = object::id_from_address(@0x300);

            // Start hibernation
            let record = population::start_hibernation(
                &mut state,
                guardian_id,
                USER1,
                WEEK_MS * 2,
                &clock,
                ts::ctx(&mut scenario),
            );

            // Should be protected while hibernating
            let protected = population::is_protected(&record);
            assert!(protected, 0);

            // Clean up
            transfer::public_transfer(record, USER1);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Rescue from Supay Tests =====

    #[test]
    fun test_rescue_from_supay() {
        let mut scenario = ts::begin(ADMIN);

        // Initialize both modules
        {
            population::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, ADMIN);
        {
            kawsay::init_for_testing(ts::ctx(&mut scenario));
        };

        ts::next_tx(&mut scenario, ADMIN);
        let clock = create_test_clock(&mut scenario, DAY_MS * 100);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);

            // Register and capture a guardian
            population::register_guardian_birth(&mut state);
            let guardian_id = object::id_from_address(@0x999);
            let hold = population::capture_guardian(
                &admin_cap,
                &mut state,
                guardian_id,
                USER1,
                &clock,
                ts::ctx(&mut scenario),
            );

            // Get rescue cost
            let (_, _, _, _, rescue_cost) = population::get_hold_info(&hold);

            // Mint KAWSAY for rescue
            let payment = kawsay::mint(
                &mut treasury,
                rescue_cost,
                USER1,
                b"rescue_payment",
                ts::ctx(&mut scenario),
            );

            // Rescue the guardian
            let rescued_id = population::rescue_from_supay(
                &mut state,
                hold,
                payment,
                &clock,
                ts::ctx(&mut scenario),
            );

            assert!(rescued_id == guardian_id, 0);

            // Check stats - should be alive again
            let (_, alive, _, _, captured) = population::get_stats(&state);
            assert!(alive == 1, 1);
            assert!(captured == 0, 2);

            // Check community pool increased
            let pool = population::get_community_pool(&state);
            assert!(pool == rescue_cost, 3);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = population::EInsufficientRescuePayment)]
    fun test_rescue_insufficient_payment() {
        let mut scenario = ts::begin(ADMIN);

        // Initialize both modules
        {
            population::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, ADMIN);
        {
            kawsay::init_for_testing(ts::ctx(&mut scenario));
        };

        ts::next_tx(&mut scenario, ADMIN);
        let clock = create_test_clock(&mut scenario, DAY_MS * 100);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);

            // Register and capture a guardian
            population::register_guardian_birth(&mut state);
            let guardian_id = object::id_from_address(@0x888);
            let hold = population::capture_guardian(
                &admin_cap,
                &mut state,
                guardian_id,
                USER1,
                &clock,
                ts::ctx(&mut scenario),
            );

            // Mint insufficient KAWSAY (only 1, need 500)
            let payment = kawsay::mint(
                &mut treasury,
                1_000_000_000, // 1 KAWSAY (need 500)
                USER1,
                b"insufficient",
                ts::ctx(&mut scenario),
            );

            // Try to rescue - should fail
            let _rescued_id = population::rescue_from_supay(
                &mut state,
                hold,
                payment,
                &clock,
                ts::ctx(&mut scenario),
            );

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = population::ERescueExpired)]
    fun test_rescue_expired() {
        let mut scenario = ts::begin(ADMIN);

        // Initialize both modules
        {
            population::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, ADMIN);
        {
            kawsay::init_for_testing(ts::ctx(&mut scenario));
        };

        ts::next_tx(&mut scenario, ADMIN);
        let mut clock = create_test_clock(&mut scenario, DAY_MS * 100);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);

            // Register and capture a guardian
            population::register_guardian_birth(&mut state);
            let guardian_id = object::id_from_address(@0x777);
            let hold = population::capture_guardian(
                &admin_cap,
                &mut state,
                guardian_id,
                USER1,
                &clock,
                ts::ctx(&mut scenario),
            );

            // Get rescue cost
            let (_, _, _, _, rescue_cost) = population::get_hold_info(&hold);

            // Advance clock past release time (7+ days)
            clock::set_for_testing(&mut clock, DAY_MS * 100 + WEEK_MS + DAY_MS);

            // Mint KAWSAY for rescue
            let payment = kawsay::mint(
                &mut treasury,
                rescue_cost,
                USER1,
                b"rescue_payment",
                ts::ctx(&mut scenario),
            );

            // Try to rescue - should fail (expired)
            let _rescued_id = population::rescue_from_supay(
                &mut state,
                hold,
                payment,
                &clock,
                ts::ctx(&mut scenario),
            );

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = population::EInvalidOwnerAddress)]
    fun test_capture_invalid_owner() {
        let mut scenario = setup_test();
        let clock = create_test_clock(&mut scenario, DAY_MS * 100);

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);

            population::register_guardian_birth(&mut state);
            let guardian_id = object::id_from_address(@0x666);

            // Try to capture with zero address owner - should fail
            let hold = population::capture_guardian(
                &admin_cap,
                &mut state,
                guardian_id,
                @0x0, // Invalid zero address
                &clock,
                ts::ctx(&mut scenario),
            );

            // This line won't execute due to expected failure
            transfer::public_transfer(hold, ADMIN);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = population::EMaxVictimsReached)]
    fun test_capture_max_victims_reached() {
        let mut scenario = setup_test();
        let clock = create_test_clock(&mut scenario, DAY_MS * 100);

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut state = ts::take_shared<PopulationState>(&scenario);
            let admin_cap = ts::take_from_sender<PopulationAdminCap>(&scenario);

            // Register enough guardians
            let mut i = 0u64;
            while (i < 15) {
                population::register_guardian_birth(&mut state);
                i = i + 1;
            };

            // Capture 13 guardians (max per hunt)
            let mut j = 0u64;
            while (j < 13) {
                let guardian_id = object::id_from_address(
                    sui::address::from_u256((j as u256) + 1000)
                );
                let hold = population::capture_guardian(
                    &admin_cap,
                    &mut state,
                    guardian_id,
                    USER1,
                    &clock,
                    ts::ctx(&mut scenario),
                );
                transfer::public_transfer(hold, ADMIN);
                j = j + 1;
            };

            // Try to capture 14th - should fail
            let guardian_id = object::id_from_address(@0x1100);
            let hold = population::capture_guardian(
                &admin_cap,
                &mut state,
                guardian_id,
                USER1,
                &clock,
                ts::ctx(&mut scenario),
            );

            // This line won't execute due to expected failure
            transfer::public_transfer(hold, ADMIN);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }
}
