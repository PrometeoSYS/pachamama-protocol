/// Tests for rebirth module
#[allow(unused_use, unused_const, unused_variable)]
module pachamama::rebirth_tests {
    use sui::test_scenario::{Self as ts};
    use sui::clock::{Self, Clock};
    use pachamama::rebirth::{Self, RebirthState, RebirthRecord, FinalOffering};

    const ADMIN: address = @0xAD;
    const USER1: address = @0x1;

    // ===== Init Tests =====

    #[test]
    fun test_init_creates_state() {
        let mut scenario = ts::begin(ADMIN);
        {
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, ADMIN);
        {
            assert!(ts::has_most_recent_shared<RebirthState>(), 0);
        };
        ts::end(scenario);
    }

    // ===== Final Offering Tests =====

    #[test]
    fun test_final_offering_basic() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<RebirthState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let (artifact, rebirth_form, kawsay) = rebirth::process_final_offering(
                &mut state,
                guardian_id,
                0, // ALTUS
                3, // Level 3
                1, // 1 Tinkuy completed
                50, // 50 affirmations
                100, // NFT #100
                false, // not eclipse
                false, // not full moon
                9999, // random seed (no rebirth)
                &clock,
                ts::ctx(&mut scenario),
            );

            assert!(option::is_some(&artifact), 0);
            assert!(*option::borrow(&artifact) == 0, 1); // Pluma Dorada for ALTUS
            assert!(kawsay == 300_000_000_000, 2); // 100 KAWSAY * level 3

            let (total_offerings, _, _, _, _, _, _) = rebirth::get_state_stats(&state);
            assert!(total_offerings == 1, 3);

            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 2)] // ENoTinkuyComplete
    fun test_final_offering_requires_tinkuy() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<RebirthState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            // Should fail - no Tinkuy completed
            let (_, _, _) = rebirth::process_final_offering(
                &mut state,
                guardian_id,
                0,
                3,
                0, // 0 Tinkuy - should fail
                50,
                100,
                false,
                false,
                9999,
                &clock,
                ts::ctx(&mut scenario),
            );

            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_phoenix_rebirth_ignis() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<RebirthState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            // IGNIS with seed that triggers Phoenix (< 1000 = 10%)
            let (artifact, rebirth_form, kawsay) = rebirth::process_final_offering(
                &mut state,
                guardian_id,
                2, // IGNIS
                5, // Level 5
                2, // 2 Tinkuy
                30, // 30 affirmations
                200, // NFT #200
                false, // not eclipse
                false, // not full moon
                500, // seed < 1000 = Phoenix!
                &clock,
                ts::ctx(&mut scenario),
            );

            assert!(*option::borrow(&artifact) == 2, 0); // Ceniza de Fenix
            assert!(rebirth_form == rebirth::rebirth_phoenix(), 1);
            assert!(kawsay == 500_000_000_000, 2); // Level 5 * 100 KAWSAY

            let (_, total_rebirths, phoenix_count, _, _, _, _) = rebirth::get_state_stats(&state);
            assert!(total_rebirths == 1, 3);
            assert!(phoenix_count == 1, 4);

            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_enigma_rebirth_nft_137() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<RebirthState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            // NFT #137 with seed < 5000 (50% chance)
            let (_, rebirth_form, _) = rebirth::process_final_offering(
                &mut state,
                guardian_id,
                1, // UMBRA
                4,
                1,
                20,
                137, // NFT #137!
                false,
                false,
                2500, // seed < 5000 = Enigma!
                &clock,
                ts::ctx(&mut scenario),
            );

            assert!(rebirth_form == rebirth::rebirth_enigma(), 0);

            let (_, _, _, _, _, enigma_count, _) = rebirth::get_state_stats(&state);
            assert!(enigma_count == 1, 1);

            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_bodhisattva_rebirth() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<RebirthState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            // 108+ affirmations with seed < 1500 (15% chance)
            let (_, rebirth_form, _) = rebirth::process_final_offering(
                &mut state,
                guardian_id,
                3, // LOTUS
                6,
                3,
                150, // 150 affirmations (> 108)
                500, // not special NFT
                false,
                false,
                1000, // seed < 1500 = Bodhisattva!
                &clock,
                ts::ctx(&mut scenario),
            );

            assert!(rebirth_form == rebirth::rebirth_bodhisattva(), 0);

            let (_, _, _, _, _, _, bodhisattva_count) = rebirth::get_state_stats(&state);
            assert!(bodhisattva_count == 1, 1);

            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_solar_rebirth() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<RebirthState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            // Solar eclipse with seed < 500 (5% chance)
            let (_, rebirth_form, _) = rebirth::process_final_offering(
                &mut state,
                guardian_id,
                0, // ALTUS (not IGNIS)
                3,
                1,
                50,
                200, // normal NFT
                true, // SOLAR ECLIPSE
                false,
                300, // seed < 500 = Solar!
                &clock,
                ts::ctx(&mut scenario),
            );

            assert!(rebirth_form == rebirth::rebirth_solar(), 0);

            let (_, _, _, solar_count, _, _, _) = rebirth::get_state_stats(&state);
            assert!(solar_count == 1, 1);

            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_lunar_rebirth() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<RebirthState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            // Full moon with seed < 300 (3% chance)
            let (_, rebirth_form, _) = rebirth::process_final_offering(
                &mut state,
                guardian_id,
                4, // AMARU
                2,
                1,
                30,
                300,
                false,
                true, // FULL MOON
                200, // seed < 300 = Lunar!
                &clock,
                ts::ctx(&mut scenario),
            );

            assert!(rebirth_form == rebirth::rebirth_lunar(), 0);

            let (_, _, _, _, lunar_count, _, _) = rebirth::get_state_stats(&state);
            assert!(lunar_count == 1, 1);

            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Rebirth Record Tests =====

    #[test]
    fun test_create_rebirth_record() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            let guardian_id = object::id_from_address(@0x100);

            let record = rebirth::create_rebirth_record(
                guardian_id,
                rebirth::rebirth_phoenix(),
                1000, // previous experience
                &clock,
                ts::ctx(&mut scenario),
            );

            let (orig_id, count, form, experience) = rebirth::get_rebirth_record_info(&record);
            assert!(orig_id == guardian_id, 0);
            assert!(count == 1, 1);
            assert!(form == rebirth::rebirth_phoenix(), 2);
            assert!(experience == 500, 3); // 50% of 1000

            assert!(rebirth::can_rebirth(&record), 4);

            transfer::public_transfer(record, ADMIN);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_subsequent_rebirths() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            let guardian_id = object::id_from_address(@0x100);

            let mut record = rebirth::create_rebirth_record(
                guardian_id,
                rebirth::rebirth_phoenix(),
                1000,
                &clock,
                ts::ctx(&mut scenario),
            );

            // Second rebirth
            clock::set_for_testing(&mut clock, 2000000);
            let success = rebirth::process_subsequent_rebirth(
                &mut record,
                rebirth::rebirth_solar(),
                800,
                &clock,
            );
            assert!(success, 0);

            let (_, count, form, experience) = rebirth::get_rebirth_record_info(&record);
            assert!(count == 2, 1);
            assert!(form == rebirth::rebirth_solar(), 2);
            assert!(experience == 900, 3); // 500 + (800 * 50%)

            // Third rebirth
            clock::set_for_testing(&mut clock, 3000000);
            let success2 = rebirth::process_subsequent_rebirth(
                &mut record,
                rebirth::rebirth_lunar(),
                600,
                &clock,
            );
            assert!(success2, 4);

            let (_, count2, form2, _) = rebirth::get_rebirth_record_info(&record);
            assert!(count2 == 3, 5);
            assert!(form2 == rebirth::rebirth_lunar(), 6);

            // Fourth rebirth should fail (max 3)
            clock::set_for_testing(&mut clock, 4000000);
            let success3 = rebirth::process_subsequent_rebirth(
                &mut record,
                rebirth::rebirth_phoenix(),
                500,
                &clock,
            );
            assert!(!success3, 7);
            assert!(!rebirth::can_rebirth(&record), 8);

            transfer::public_transfer(record, ADMIN);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_rebirth_probability_decreases() {
        // Rebirth 1: base_chance
        assert!(rebirth::get_rebirth_probability(1, 1000) == 1000, 0);
        // Rebirth 2: 50%
        assert!(rebirth::get_rebirth_probability(2, 1000) == 500, 1);
        // Rebirth 3: 25%
        assert!(rebirth::get_rebirth_probability(3, 1000) == 250, 2);
        // Rebirth 4+: 0%
        assert!(rebirth::get_rebirth_probability(4, 1000) == 0, 3);
    }

    // ===== Death Processing Tests =====

    #[test]
    fun test_process_death_supay() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<RebirthState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let (artifact, rebirth_form, kawsay) = rebirth::process_death(
                &mut state,
                guardian_id,
                1, // UMBRA
                4, // Level 4
                20, // affirmations
                200,
                rebirth::death_supay(),
                false,
                false,
                9999, // no rebirth
                &clock,
                ts::ctx(&mut scenario),
            );

            // Deaths release half KAWSAY
            assert!(kawsay == 200_000_000_000, 0); // (400 KAWSAY / 2)
            assert!(*option::borrow(&artifact) == 1, 1); // Garra de Obsidiana

            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Constants Tests =====

    #[test]
    fun test_constants() {
        assert!(rebirth::rebirth_none() == 0, 0);
        assert!(rebirth::rebirth_phoenix() == 1, 1);
        assert!(rebirth::rebirth_solar() == 2, 2);
        assert!(rebirth::rebirth_lunar() == 3, 3);
        assert!(rebirth::rebirth_enigma() == 4, 4);
        assert!(rebirth::rebirth_bodhisattva() == 5, 5);

        assert!(rebirth::death_offering() == 0, 6);
        assert!(rebirth::death_supay() == 1, 7);
        assert!(rebirth::death_pachakuti() == 2, 8);
        assert!(rebirth::death_natural() == 3, 9);

        assert!(rebirth::max_rebirths() == 3, 10);
        assert!(rebirth::experience_retention_bp() == 5000, 11);
        assert!(rebirth::affirmation_threshold() == 108, 12);

        assert!(rebirth::phoenix_chance() == 1000, 13);
        assert!(rebirth::solar_chance() == 500, 14);
        assert!(rebirth::lunar_chance() == 300, 15);
        assert!(rebirth::enigma_chance() == 5000, 16);
        assert!(rebirth::bodhisattva_chance() == 1500, 17);
    }

    #[test]
    fun test_rebirth_form_names() {
        assert!(rebirth::get_rebirth_form_name(0) == b"None", 0);
        assert!(rebirth::get_rebirth_form_name(1) == b"Phoenix", 1);
        assert!(rebirth::get_rebirth_form_name(2) == b"Solar", 2);
        assert!(rebirth::get_rebirth_form_name(3) == b"Lunar", 3);
        assert!(rebirth::get_rebirth_form_name(4) == b"Enigma Eterno", 4);
        assert!(rebirth::get_rebirth_form_name(5) == b"Bodhisattva", 5);
    }

    // ===== Artifact Tests =====

    #[test]
    fun test_lineage_artifacts() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<RebirthState>(&scenario);

            // Test each lineage produces correct artifact
            let lineages = vector[0u8, 1, 2, 3, 4];
            let expected_artifacts = vector[0u8, 1, 2, 3, 4];

            let mut i = 0u64;
            while (i < 5) {
                let lineage = *vector::borrow(&lineages, i);
                let expected = *vector::borrow(&expected_artifacts, i);
                let guardian_id = object::id_from_address(@0x100);

                let (artifact, _, _) = rebirth::process_final_offering(
                    &mut state,
                    guardian_id,
                    lineage,
                    1,
                    1,
                    10,
                    100 + i,
                    false,
                    false,
                    9999, // no rebirth
                    &clock,
                    ts::ctx(&mut scenario),
                );

                assert!(*option::borrow(&artifact) == expected, i);
                i = i + 1;
            };

            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }
}
