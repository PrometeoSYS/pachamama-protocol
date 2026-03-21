/// Tests for diseases module
#[allow(unused_use, unused_const, unused_variable)]
module pachamama::diseases_tests {
    use sui::test_scenario::{Self as ts};
    use sui::clock::{Self, Clock};
    use pachamama::diseases::{Self, DiseaseState, DiseaseRecord, VirusRecord, ImmunityRecord, DiseaseAdminCap};

    const ADMIN: address = @0xAD;
    const USER1: address = @0x1;

    const DAY_MS: u64 = 24 * 60 * 60 * 1000;

    // ===== Init Tests =====

    #[test]
    fun test_init_creates_state() {
        let mut scenario = ts::begin(ADMIN);
        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, ADMIN);
        {
            assert!(ts::has_most_recent_shared<DiseaseState>(), 0);
        };
        ts::end(scenario);
    }

    // ===== Disease Tests =====

    #[test]
    fun test_contract_disease_wayra_unquy() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<DiseaseState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let disease = diseases::contract_disease(
                &mut state,
                guardian_id,
                diseases::disease_wayra_unquy(),
                50, // severity
                &clock,
                ts::ctx(&mut scenario),
            );

            let (gid, dtype, severity, cure, penalty) = diseases::get_disease_info(&disease);
            assert!(gid == guardian_id, 0);
            assert!(dtype == 0, 1); // WAYRA_UNQUY
            assert!(severity == 50, 2);
            assert!(cure == diseases::cure_coca(), 3);
            assert!(penalty == 2000, 4); // 20%

            let (total_diseases, _, _, _, _) = diseases::get_state_stats(&state);
            assert!(total_diseases == 1, 5);

            transfer::public_transfer(disease, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_contract_all_diseases() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<DiseaseState>(&scenario);

            // Test all 4 disease types
            let diseases_types = vector[0u8, 1, 2, 3];
            let expected_cures = vector[0u8, 1, 2, 3];

            let mut i = 0u64;
            while (i < 4) {
                let dtype = *vector::borrow(&diseases_types, i);
                let expected_cure = *vector::borrow(&expected_cures, i);
                let guardian_id = object::id_from_address(@0x100);

                let disease = diseases::contract_disease(
                    &mut state,
                    guardian_id,
                    dtype,
                    50,
                    &clock,
                    ts::ctx(&mut scenario),
                );

                let (_, _, _, cure, _) = diseases::get_disease_info(&disease);
                assert!(cure == expected_cure, i);

                transfer::public_transfer(disease, USER1);
                i = i + 1;
            };

            let (total_diseases, _, _, _, _) = diseases::get_state_stats(&state);
            assert!(total_diseases == 4, 10);

            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_cure_disease_grants_immunity() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<DiseaseState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let disease = diseases::contract_disease(
                &mut state,
                guardian_id,
                diseases::disease_wayra_unquy(),
                50,
                &clock,
                ts::ctx(&mut scenario),
            );

            let mut immunity = diseases::create_immunity_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Not immune before cure
            assert!(!diseases::is_immune(&immunity, diseases::disease_wayra_unquy()), 0);

            // Cure with coca
            let bonus = diseases::cure_disease(
                &mut state,
                disease,
                diseases::cure_coca(),
                &mut immunity,
                &clock,
            );

            // Should now be immune
            assert!(diseases::is_immune(&immunity, diseases::disease_wayra_unquy()), 1);
            assert!(bonus == 1000, 2); // 10% wind resistance

            let (_, total_cures, _, _, _) = diseases::get_state_stats(&state);
            assert!(total_cures == 1, 3);

            transfer::public_transfer(immunity, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 3)] // EWrongCure
    fun test_wrong_cure_fails() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<DiseaseState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let disease = diseases::contract_disease(
                &mut state,
                guardian_id,
                diseases::disease_wayra_unquy(), // Needs COCA cure
                50,
                &clock,
                ts::ctx(&mut scenario),
            );

            let mut immunity = diseases::create_immunity_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Try wrong cure - should fail
            diseases::cure_disease(
                &mut state,
                disease,
                diseases::cure_turquoise(), // Wrong cure!
                &mut immunity,
                &clock,
            );

            transfer::public_transfer(immunity, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Virus Tests =====

    #[test]
    fun test_contract_beneficial_virus() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<DiseaseState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let virus = diseases::contract_virus(
                &mut state,
                guardian_id,
                diseases::virus_kawsay(),
                option::none(),
                &clock,
                ts::ctx(&mut scenario),
            );

            let (gid, vtype, is_beneficial, is_contagious, modifier, mod_positive, _count) = diseases::get_virus_info(&virus);
            assert!(gid == guardian_id, 0);
            assert!(vtype == 10, 1); // VIRUS_KAWSAY
            assert!(is_beneficial, 2);
            assert!(is_contagious, 3);
            assert!(modifier == 500, 4); // 5% magnitude
            assert!(mod_positive, 5); // Positive modifier

            let (_, _, total_viruses, active_beneficial, _) = diseases::get_state_stats(&state);
            assert!(total_viruses == 1, 5);
            assert!(active_beneficial == 1, 6);

            transfer::public_transfer(virus, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_contract_harmful_virus() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<DiseaseState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let virus = diseases::contract_virus(
                &mut state,
                guardian_id,
                diseases::virus_supay(),
                option::none(),
                &clock,
                ts::ctx(&mut scenario),
            );

            let (_, vtype, is_beneficial, is_contagious, modifier, mod_positive, _) = diseases::get_virus_info(&virus);
            assert!(vtype == 20, 0); // VIRUS_SUPAY
            assert!(!is_beneficial, 1);
            assert!(!is_contagious, 2); // Harmful not contagious
            assert!(modifier == 3000, 3); // 30% magnitude
            assert!(!mod_positive, 4); // Negative modifier

            let (_, _, _, _, active_harmful) = diseases::get_state_stats(&state);
            assert!(active_harmful == 1, 4);

            transfer::public_transfer(virus, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_virus_transmission() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<DiseaseState>(&scenario);
            let guardian1 = object::id_from_address(@0x100);
            let guardian2 = object::id_from_address(@0x200);

            // Guardian 1 gets beneficial virus
            let mut virus1 = diseases::contract_virus(
                &mut state,
                guardian1,
                diseases::virus_kawsay(),
                option::none(),
                &clock,
                ts::ctx(&mut scenario),
            );

            // Transmit to Guardian 2
            let virus2 = diseases::transmit_virus(
                &mut state,
                &mut virus1,
                guardian2,
                &clock,
                ts::ctx(&mut scenario),
            );

            let (gid2, vtype2, _, _, _, _, _) = diseases::get_virus_info(&virus2);
            assert!(gid2 == guardian2, 0);
            assert!(vtype2 == diseases::virus_kawsay(), 1);

            let (_, _, total_viruses, active_beneficial, _) = diseases::get_state_stats(&state);
            assert!(total_viruses == 2, 2);
            assert!(active_beneficial == 2, 3);

            transfer::public_transfer(virus1, USER1);
            transfer::public_transfer(virus2, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 7)] // EVirusNotContagious
    fun test_harmful_virus_not_transmittable() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<DiseaseState>(&scenario);
            let guardian1 = object::id_from_address(@0x100);
            let guardian2 = object::id_from_address(@0x200);

            let mut virus = diseases::contract_virus(
                &mut state,
                guardian1,
                diseases::virus_supay(), // Harmful - not contagious
                option::none(),
                &clock,
                ts::ctx(&mut scenario),
            );

            // Should fail - harmful virus not contagious
            let virus2 = diseases::transmit_virus(
                &mut state,
                &mut virus,
                guardian2,
                &clock,
                ts::ctx(&mut scenario),
            );

            transfer::public_transfer(virus, USER1);
            transfer::public_transfer(virus2, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_clear_virus_survival_bonus() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<DiseaseState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let virus = diseases::contract_virus(
                &mut state,
                guardian_id,
                diseases::virus_supay(),
                option::none(),
                &clock,
                ts::ctx(&mut scenario),
            );

            // Clear with survival
            let bonus = diseases::clear_virus(&mut state, virus, true);
            assert!(bonus == 5000, 0); // +50% resistance

            let (_, _, _, _, active_harmful) = diseases::get_state_stats(&state);
            assert!(active_harmful == 0, 1);

            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_uku_pacha_virus_expiration() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<DiseaseState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let virus = diseases::contract_virus(
                &mut state,
                guardian_id,
                diseases::virus_uku_pacha(),
                option::none(),
                &clock,
                ts::ctx(&mut scenario),
            );

            // Not expired yet
            assert!(!diseases::is_virus_expired(&virus, &clock), 0);

            // Fast forward 31 days
            clock::set_for_testing(&mut clock, 1000000 + (31 * DAY_MS));

            // Now expired
            assert!(diseases::is_virus_expired(&virus, &clock), 1);

            transfer::public_transfer(virus, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Immunity Tests =====

    #[test]
    fun test_immunity_accumulation() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<DiseaseState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut immunity = diseases::create_immunity_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Cure multiple diseases
            let disease1 = diseases::contract_disease(&mut state, guardian_id, 0, 50, &clock, ts::ctx(&mut scenario));
            let disease2 = diseases::contract_disease(&mut state, guardian_id, 1, 50, &clock, ts::ctx(&mut scenario));

            diseases::cure_disease(&mut state, disease1, 0, &mut immunity, &clock);
            diseases::cure_disease(&mut state, disease2, 1, &mut immunity, &clock);

            // Check total resistance
            let total = diseases::get_total_resistance(&immunity);
            assert!(total == 2500, 0); // 1000 + 1500

            assert!(diseases::is_immune(&immunity, 0), 1);
            assert!(diseases::is_immune(&immunity, 1), 2);
            assert!(!diseases::is_immune(&immunity, 2), 3);

            transfer::public_transfer(immunity, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Admin Tests =====

    #[test]
    fun test_toggle_diseases() {
        let mut scenario = ts::begin(ADMIN);
        {
            diseases::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = diseases::create_admin_cap_for_testing(ts::ctx(&mut scenario));
            let mut state = ts::take_shared<DiseaseState>(&scenario);

            diseases::toggle_diseases(&admin_cap, &mut state, false);

            transfer::public_transfer(admin_cap, ADMIN);
            ts::return_shared(state);
        };
        ts::end(scenario);
    }

    // ===== Constants Tests =====

    #[test]
    fun test_disease_constants() {
        assert!(diseases::disease_wayra_unquy() == 0, 0);
        assert!(diseases::disease_supay_kaway() == 1, 1);
        assert!(diseases::disease_kawsay_pisiy() == 2, 2);
        assert!(diseases::disease_nawi_unquy() == 3, 3);
    }

    #[test]
    fun test_virus_constants() {
        assert!(diseases::virus_kawsay() == 10, 0);
        assert!(diseases::virus_yachay() == 11, 1);
        assert!(diseases::virus_kuyay() == 12, 2);
        assert!(diseases::virus_supay() == 20, 3);
        assert!(diseases::virus_uku_pacha() == 21, 4);
    }

    #[test]
    fun test_cure_constants() {
        assert!(diseases::cure_coca() == 0, 0);
        assert!(diseases::cure_lotus_ritual() == 1, 1);
        assert!(diseases::cure_interaction() == 2, 2);
        assert!(diseases::cure_turquoise() == 3, 3);
        assert!(diseases::cure_iboga() == 4, 4);
        assert!(diseases::cure_time() == 5, 5);
    }

    #[test]
    fun test_disease_names() {
        assert!(diseases::get_disease_name(0) == b"Wayra Unquy", 0);
        assert!(diseases::get_disease_name(1) == b"Supay Kaway", 1);
        assert!(diseases::get_disease_name(2) == b"Kawsay Pisiy", 2);
        assert!(diseases::get_disease_name(3) == b"Nawi Unquy", 3);
    }

    #[test]
    fun test_virus_names() {
        assert!(diseases::get_virus_name(10) == b"Kawsay Virus", 0);
        assert!(diseases::get_virus_name(11) == b"Yachay Virus", 1);
        assert!(diseases::get_virus_name(12) == b"Kuyay Virus", 2);
        assert!(diseases::get_virus_name(20) == b"Supay Virus", 3);
        assert!(diseases::get_virus_name(21) == b"Uku Pacha Virus", 4);
    }
}
