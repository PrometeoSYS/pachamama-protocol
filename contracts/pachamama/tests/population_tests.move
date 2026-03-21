/// Tests for population.move - Supay, Pachakuti, and Hibernation systems
#[test_only]
module pachamama::population_tests {
    use sui::test_scenario::{Self as ts, Scenario};
    use sui::clock::{Self, Clock};
    use sui::coin::{Self, Coin};
    use pachamama::population::{Self, PopulationState, PopulationAdminCap, UkuPachaHold, HibernationRecord};
    use pachamama::kawsay::{Self, KAWSAY};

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
}
