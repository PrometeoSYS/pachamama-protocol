/// Tests for Time Travel module
#[test_only]
module pachamama::time_travel_tests {
    use sui::test_scenario::{Self as ts, Scenario};
    use sui::clock::{Self, Clock};
    use pachamama::time_travel::{Self, TimeTravelState, TimeTravelAdminCap, CrononautRecord, HistoricalEvent, TemporalParadox};

    // Test addresses
    const ADMIN: address = @0xAD;
    const USER: address = @0xB0B;
    const USER2: address = @0xC0C;

    // ===== Helper Functions =====

    fun setup_test(): Scenario {
        let mut scenario = ts::begin(ADMIN);
        {
            time_travel::init_for_testing(ts::ctx(&mut scenario));
        };
        scenario
    }

    fun get_clock(scenario: &mut Scenario): Clock {
        ts::next_tx(scenario, ADMIN);
        clock::create_for_testing(ts::ctx(scenario))
    }

    // ===== Init Tests =====

    #[test]
    fun test_init_creates_admin_cap() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            assert!(ts::has_most_recent_for_sender<TimeTravelAdminCap>(&scenario), 0);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_init_creates_state() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            let state = ts::take_shared<TimeTravelState>(&scenario);
            let (jumps, witnesses, events, paradoxes, spent) = time_travel::get_state_stats(&state);

            assert!(jumps == 0, 0);
            assert!(witnesses == 0, 1);
            assert!(events == 0, 2);
            assert!(paradoxes == 0, 3);
            assert!(spent == 0, 4);

            ts::return_shared(state);
        };
        ts::end(scenario);
    }

    // ===== Crononaut Record Tests =====

    #[test]
    fun test_create_crononaut_record() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let guardian_id = object::id_from_address(@0x123);

            let record = time_travel::create_crononaut_record(
                guardian_id,
                0, // ALTUS lineage
                false, // not master
                &clock,
                ts::ctx(&mut scenario),
            );

            let (gid, lineage, jumps, current_era, is_master, rewards) =
                time_travel::get_crononaut_info(&record);

            assert!(gid == guardian_id, 0);
            assert!(lineage == 0, 1);
            assert!(jumps == 0, 2);
            assert!(current_era == time_travel::era_awakening(), 3);
            assert!(!is_master, 4);
            assert!(rewards == 0, 5);

            transfer::public_transfer(record, USER);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_create_master_crononaut() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let guardian_id = object::id_from_address(@0x456);

            let record = time_travel::create_crononaut_record(
                guardian_id,
                2, // IGNIS lineage
                true, // is master
                &clock,
                ts::ctx(&mut scenario),
            );

            let (_, _, _, _, is_master, _) = time_travel::get_crononaut_info(&record);
            assert!(is_master, 0);

            transfer::public_transfer(record, USER);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Time Jump Tests =====

    #[test]
    fun test_perform_time_jump() {
        let mut scenario = setup_test();
        let mut clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<TimeTravelState>(&scenario);
            let guardian_id = object::id_from_address(@0x123);

            let mut record = time_travel::create_crononaut_record(
                guardian_id, 0, false, &clock, ts::ctx(&mut scenario),
            );

            // Set last jump to past and advance clock to avoid cooldown
            time_travel::set_crononaut_last_jump(&mut record, 0);
            clock::increment_for_testing(&mut clock, 604800001); // 7 days + 1ms

            // Jump to Golden Age
            let cost = time_travel::perform_time_jump(
                &mut state,
                &mut record,
                time_travel::era_golden_age(),
                &clock,
                ts::ctx(&mut scenario),
            );

            assert!(cost == time_travel::cost_era_jump(), 0);

            let (_, _, jumps, current_era, _, _) = time_travel::get_crononaut_info(&record);
            assert!(jumps == 1, 1);
            assert!(current_era == time_travel::era_golden_age(), 2);

            let (total_jumps, _, _, _, spent) = time_travel::get_state_stats(&state);
            assert!(total_jumps == 1, 3);
            assert!(spent == time_travel::cost_era_jump(), 4);

            transfer::public_transfer(record, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_master_reduced_cost() {
        let mut scenario = setup_test();
        let mut clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<TimeTravelState>(&scenario);
            let guardian_id = object::id_from_address(@0x789);

            let mut record = time_travel::create_crononaut_record(
                guardian_id, 0, true, &clock, ts::ctx(&mut scenario),
            );

            time_travel::set_crononaut_last_jump(&mut record, 0);
            clock::increment_for_testing(&mut clock, 604800001); // 7 days + 1ms

            let cost = time_travel::perform_time_jump(
                &mut state,
                &mut record,
                time_travel::era_primordial(),
                &clock,
                ts::ctx(&mut scenario),
            );

            // Master gets 25% discount: 500 * 75 / 100 = 375
            let expected_cost = time_travel::cost_primordial_jump() * 75 / 100;
            assert!(cost == expected_cost, 0);

            transfer::public_transfer(record, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = time_travel::ETimeTravelCooldown)]
    fun test_jump_cooldown_enforced() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<TimeTravelState>(&scenario);
            let guardian_id = object::id_from_address(@0x123);

            let mut record = time_travel::create_crononaut_record(
                guardian_id, 0, false, &clock, ts::ctx(&mut scenario),
            );

            // Don't set last_jump to past - should fail due to cooldown
            let _cost = time_travel::perform_time_jump(
                &mut state,
                &mut record,
                time_travel::era_golden_age(),
                &clock,
                ts::ctx(&mut scenario),
            );

            transfer::public_transfer(record, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = time_travel::EInvalidEra)]
    fun test_invalid_era_fails() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<TimeTravelState>(&scenario);
            let guardian_id = object::id_from_address(@0x123);

            let mut record = time_travel::create_crononaut_record(
                guardian_id, 0, false, &clock, ts::ctx(&mut scenario),
            );

            time_travel::set_crononaut_last_jump(&mut record, 0);

            // Era 0 is invalid
            let _cost = time_travel::perform_time_jump(
                &mut state,
                &mut record,
                0, // Invalid era
                &clock,
                ts::ctx(&mut scenario),
            );

            transfer::public_transfer(record, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Historical Event Tests =====

    #[test]
    fun test_create_historical_event() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<TimeTravelAdminCap>(&scenario);
            let mut state = ts::take_shared<TimeTravelState>(&scenario);

            let event = time_travel::create_historical_event(
                &admin_cap,
                &mut state,
                time_travel::event_creation(),
                time_travel::era_pachamama(),
                b"title_hash",
                b"desc_hash",
                100, // max witnesses
                255, // any lineage
                1,   // required level
                &clock,
                ts::ctx(&mut scenario),
            );

            let (event_type, era, max_w, witness_count, is_active) =
                time_travel::get_event_info(&event);

            assert!(event_type == time_travel::event_creation(), 0);
            assert!(era == time_travel::era_pachamama(), 1);
            assert!(max_w == 100, 2);
            assert!(witness_count == 0, 3);
            assert!(is_active, 4);

            let (_, _, active_count, _, _) = time_travel::get_state_stats(&state);
            assert!(active_count == 1, 5);

            transfer::public_transfer(event, ADMIN);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_witness_event() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        // Create event
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<TimeTravelAdminCap>(&scenario);
            let mut state = ts::take_shared<TimeTravelState>(&scenario);

            let event = time_travel::create_historical_event(
                &admin_cap,
                &mut state,
                time_travel::event_creation(),
                time_travel::era_awakening(), // Current era
                b"title",
                b"desc",
                0, // unlimited
                255,
                1,
                &clock,
                ts::ctx(&mut scenario),
            );

            transfer::public_transfer(event, ADMIN);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        // Witness event
        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<TimeTravelState>(&scenario);
            let mut event = ts::take_from_address<HistoricalEvent>(&scenario, ADMIN);
            let guardian_id = object::id_from_address(@0x123);

            let record = time_travel::create_crononaut_record(
                guardian_id, 0, false, &clock, ts::ctx(&mut scenario),
            );

            // Record is in Awakening era by default, event is in Awakening era
            let mut record_mut = record;

            let receipt = time_travel::witness_event(
                &mut state,
                &mut record_mut,
                &mut event,
                &clock,
                ts::ctx(&mut scenario),
            );

            let (gid, eid, etype, era, was_first, reward) =
                time_travel::get_receipt_info(&receipt);

            assert!(gid == guardian_id, 0);
            assert!(etype == time_travel::event_creation(), 1);
            assert!(era == time_travel::era_awakening(), 2);
            assert!(was_first, 3);
            assert!(reward == time_travel::reward_first_witness(), 4);

            let (_, _, _, witness_count, _) = time_travel::get_event_info(&event);
            assert!(witness_count == 1, 5);

            let (_, _, _, _, _, total_rewards) = time_travel::get_crononaut_info(&record_mut);
            assert!(total_rewards == time_travel::reward_first_witness(), 6);

            transfer::public_transfer(record_mut, USER);
            transfer::public_transfer(receipt, USER);
            transfer::public_transfer(event, ADMIN);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = time_travel::EAlreadyWitnessed)]
    fun test_cannot_witness_twice() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        // Create event
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<TimeTravelAdminCap>(&scenario);
            let mut state = ts::take_shared<TimeTravelState>(&scenario);

            let event = time_travel::create_historical_event(
                &admin_cap, &mut state,
                time_travel::event_creation(), time_travel::era_awakening(),
                b"title", b"desc", 0, 255, 1, &clock, ts::ctx(&mut scenario),
            );

            transfer::public_transfer(event, ADMIN);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        // Witness first time
        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<TimeTravelState>(&scenario);
            let mut event = ts::take_from_address<HistoricalEvent>(&scenario, ADMIN);
            let guardian_id = object::id_from_address(@0x123);

            let mut record = time_travel::create_crononaut_record(
                guardian_id, 0, false, &clock, ts::ctx(&mut scenario),
            );

            let receipt = time_travel::witness_event(
                &mut state, &mut record, &mut event, &clock, ts::ctx(&mut scenario),
            );

            transfer::public_transfer(receipt, USER);
            transfer::public_transfer(record, USER);
            transfer::public_transfer(event, ADMIN);
            ts::return_shared(state);
        };

        // Try to witness again - should fail
        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<TimeTravelState>(&scenario);
            let mut event = ts::take_from_address<HistoricalEvent>(&scenario, ADMIN);
            let mut record = ts::take_from_sender<CrononautRecord>(&scenario);

            let receipt = time_travel::witness_event(
                &mut state, &mut record, &mut event, &clock, ts::ctx(&mut scenario),
            );

            transfer::public_transfer(receipt, USER);
            ts::return_to_sender(&scenario, record);
            transfer::public_transfer(event, ADMIN);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Temporal Paradox Tests =====

    #[test]
    fun test_create_temporal_paradox() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<TimeTravelAdminCap>(&scenario);

            let paradox = time_travel::create_temporal_paradox(
                &admin_cap,
                time_travel::era_golden_age(),
                b"paradox_desc",
                3, // required witnesses
                300, // reward pool
                &clock,
                ts::ctx(&mut scenario),
            );

            let (era, required, current, is_solved, reward_pool) =
                time_travel::get_paradox_info(&paradox);

            assert!(era == time_travel::era_golden_age(), 0);
            assert!(required == 3, 1);
            assert!(current == 0, 2);
            assert!(!is_solved, 3);
            assert!(reward_pool == 300, 4);

            transfer::public_transfer(paradox, ADMIN);
            ts::return_to_sender(&scenario, admin_cap);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_solve_paradox() {
        let mut scenario = setup_test();
        let mut clock = get_clock(&mut scenario);

        // Create paradox
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<TimeTravelAdminCap>(&scenario);

            let paradox = time_travel::create_temporal_paradox(
                &admin_cap,
                time_travel::era_golden_age(),
                b"paradox",
                2, // 2 witnesses to solve
                200, // 100 each
                &clock,
                ts::ctx(&mut scenario),
            );

            transfer::public_transfer(paradox, ADMIN);
            ts::return_to_sender(&scenario, admin_cap);
        };

        // First contribution
        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<TimeTravelState>(&scenario);
            let mut paradox = ts::take_from_address<TemporalParadox>(&scenario, ADMIN);
            let guardian_id = object::id_from_address(@0x111);

            let mut record = time_travel::create_crononaut_record(
                guardian_id, 0, false, &clock, ts::ctx(&mut scenario),
            );

            // Jump to correct era (advance clock to avoid cooldown)
            time_travel::set_crononaut_last_jump(&mut record, 0);
            clock::increment_for_testing(&mut clock, 604800001);
            time_travel::perform_time_jump(
                &mut state, &mut record, time_travel::era_golden_age(), &clock, ts::ctx(&mut scenario),
            );

            let result = time_travel::contribute_to_paradox(
                &mut state, &mut record, &mut paradox, ts::ctx(&mut scenario),
            );

            // Not solved yet
            assert!(option::is_none(&result), 0);

            let (_, _, current, is_solved, _) = time_travel::get_paradox_info(&paradox);
            assert!(current == 1, 1);
            assert!(!is_solved, 2);

            transfer::public_transfer(record, USER);
            transfer::public_transfer(paradox, ADMIN);
            ts::return_shared(state);
        };

        // Second contribution - solves it
        ts::next_tx(&mut scenario, USER2);
        {
            let mut state = ts::take_shared<TimeTravelState>(&scenario);
            let mut paradox = ts::take_from_address<TemporalParadox>(&scenario, ADMIN);
            let guardian_id = object::id_from_address(@0x222);

            let mut record = time_travel::create_crononaut_record(
                guardian_id, 1, false, &clock, ts::ctx(&mut scenario),
            );

            // Jump to correct era
            time_travel::set_crononaut_last_jump(&mut record, 0);
            time_travel::perform_time_jump(
                &mut state, &mut record, time_travel::era_golden_age(), &clock, ts::ctx(&mut scenario),
            );

            let result = time_travel::contribute_to_paradox(
                &mut state, &mut record, &mut paradox, ts::ctx(&mut scenario),
            );

            // Should be solved
            assert!(option::is_some(&result), 0);
            let reward = option::destroy_some(result);
            assert!(reward == 100, 1); // 200 / 2

            let (_, _, _, is_solved, _) = time_travel::get_paradox_info(&paradox);
            assert!(is_solved, 2);

            let (_, _, _, paradoxes_resolved, _) = time_travel::get_state_stats(&state);
            assert!(paradoxes_resolved == 1, 3);

            transfer::public_transfer(record, USER2);
            transfer::public_transfer(paradox, ADMIN);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Master Crononaut Tests =====

    #[test]
    fun test_unlock_master_crononaut() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let guardian_id = object::id_from_address(@0x123);

            let mut record = time_travel::create_crononaut_record(
                guardian_id, 0, false, &clock, ts::ctx(&mut scenario),
            );

            // Set requirements
            time_travel::set_crononaut_jumps(&mut record, 10);
            time_travel::set_crononaut_eras_completed(&mut record, 7); // 3 eras (bits 0,1,2)

            let (_, _, _, _, is_master_before, _) = time_travel::get_crononaut_info(&record);
            assert!(!is_master_before, 0);

            time_travel::unlock_master_crononaut(&mut record);

            let (_, _, _, _, is_master_after, _) = time_travel::get_crononaut_info(&record);
            assert!(is_master_after, 1);

            transfer::public_transfer(record, USER);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = time_travel::ENotCrononaut)]
    fun test_unlock_master_requires_jumps() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let guardian_id = object::id_from_address(@0x123);

            let mut record = time_travel::create_crononaut_record(
                guardian_id, 0, false, &clock, ts::ctx(&mut scenario),
            );

            // Only 5 jumps, need 10
            time_travel::set_crononaut_jumps(&mut record, 5);
            time_travel::set_crononaut_eras_completed(&mut record, 7); // 3 eras

            time_travel::unlock_master_crononaut(&mut record);

            transfer::public_transfer(record, USER);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = time_travel::ENotCrononaut)]
    fun test_unlock_master_requires_eras() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let guardian_id = object::id_from_address(@0x123);

            let mut record = time_travel::create_crononaut_record(
                guardian_id, 0, false, &clock, ts::ctx(&mut scenario),
            );

            // 10 jumps but only 2 eras
            time_travel::set_crononaut_jumps(&mut record, 10);
            time_travel::set_crononaut_eras_completed(&mut record, 3); // 2 eras (bits 0,1)

            time_travel::unlock_master_crononaut(&mut record);

            transfer::public_transfer(record, USER);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Admin Control Tests =====

    #[test]
    fun test_toggle_time_travel() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<TimeTravelAdminCap>(&scenario);
            let mut state = ts::take_shared<TimeTravelState>(&scenario);

            time_travel::toggle_time_travel(&admin_cap, &mut state, false);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_toggle_event() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<TimeTravelAdminCap>(&scenario);
            let mut state = ts::take_shared<TimeTravelState>(&scenario);

            let mut event = time_travel::create_historical_event(
                &admin_cap, &mut state,
                time_travel::event_creation(), time_travel::era_pachamama(),
                b"title", b"desc", 0, 255, 1, &clock, ts::ctx(&mut scenario),
            );

            let (_, _, _, _, is_active_before) = time_travel::get_event_info(&event);
            assert!(is_active_before, 0);

            time_travel::toggle_event(&admin_cap, &mut event, false);

            let (_, _, _, _, is_active_after) = time_travel::get_event_info(&event);
            assert!(!is_active_after, 1);

            transfer::public_transfer(event, ADMIN);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== View Function Tests =====

    #[test]
    fun test_has_witnessed_event() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        // Create event
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<TimeTravelAdminCap>(&scenario);
            let mut state = ts::take_shared<TimeTravelState>(&scenario);

            let event = time_travel::create_historical_event(
                &admin_cap, &mut state,
                time_travel::event_creation(), time_travel::era_awakening(),
                b"title", b"desc", 0, 255, 1, &clock, ts::ctx(&mut scenario),
            );

            transfer::public_transfer(event, ADMIN);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        // Witness and check
        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<TimeTravelState>(&scenario);
            let mut event = ts::take_from_address<HistoricalEvent>(&scenario, ADMIN);
            let guardian_id = object::id_from_address(@0x123);

            let mut record = time_travel::create_crononaut_record(
                guardian_id, 0, false, &clock, ts::ctx(&mut scenario),
            );

            // Before witnessing
            assert!(
                !time_travel::has_witnessed_event(&record, time_travel::era_awakening(), time_travel::event_creation()),
                0
            );

            let receipt = time_travel::witness_event(
                &mut state, &mut record, &mut event, &clock, ts::ctx(&mut scenario),
            );

            // After witnessing
            assert!(
                time_travel::has_witnessed_event(&record, time_travel::era_awakening(), time_travel::event_creation()),
                1
            );

            transfer::public_transfer(record, USER);
            transfer::public_transfer(receipt, USER);
            transfer::public_transfer(event, ADMIN);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Constant Tests =====

    #[test]
    fun test_era_constants() {
        assert!(time_travel::era_primordial() == 1, 0);
        assert!(time_travel::era_pachamama() == 2, 1);
        assert!(time_travel::era_first_guardians() == 3, 2);
        assert!(time_travel::era_golden_age() == 4, 3);
        assert!(time_travel::era_great_cataclysm() == 5, 4);
        assert!(time_travel::era_awakening() == 6, 5);
    }

    #[test]
    fun test_event_constants() {
        assert!(time_travel::event_creation() == 1, 0);
        assert!(time_travel::event_first_lineage() == 2, 1);
        assert!(time_travel::event_golden_tinkuy() == 3, 2);
        assert!(time_travel::event_cataclysm() == 4, 3);
        assert!(time_travel::event_prophecy() == 5, 4);
        assert!(time_travel::event_ancestor() == 6, 5);
    }

    #[test]
    fun test_cost_constants() {
        assert!(time_travel::cost_short_jump() == 50_000_000_000, 0);       // 50 KAWSAY
        assert!(time_travel::cost_era_jump() == 200_000_000_000, 1);        // 200 KAWSAY
        assert!(time_travel::cost_primordial_jump() == 500_000_000_000, 2);  // 500 KAWSAY
        assert!(time_travel::cost_prophecy_glimpse() == 1_000_000_000_000, 3); // 1000 KAWSAY
    }

    #[test]
    fun test_reward_constants() {
        assert!(time_travel::reward_first_witness() == 100, 0);
        assert!(time_travel::reward_era_complete() == 500, 1);
        assert!(time_travel::reward_paradox_solved() == 1000, 2);
    }

    #[test]
    fun test_get_era_name() {
        assert!(time_travel::get_era_name(1) == b"Primordial", 0);
        assert!(time_travel::get_era_name(2) == b"Birth of Pachamama", 1);
        assert!(time_travel::get_era_name(3) == b"First Guardians", 2);
        assert!(time_travel::get_era_name(4) == b"Golden Age", 3);
        assert!(time_travel::get_era_name(5) == b"Great Cataclysm", 4);
        assert!(time_travel::get_era_name(6) == b"Awakening", 5);
    }

    #[test]
    fun test_get_event_type_name() {
        assert!(time_travel::get_event_type_name(1) == b"Creation", 0);
        assert!(time_travel::get_event_type_name(2) == b"First Lineage", 1);
        assert!(time_travel::get_event_type_name(3) == b"Golden Tinkuy", 2);
        assert!(time_travel::get_event_type_name(4) == b"Cataclysm", 3);
        assert!(time_travel::get_event_type_name(5) == b"Prophecy", 4);
        assert!(time_travel::get_event_type_name(6) == b"Ancestor", 5);
    }
}
