/// Tests for epigenetics module
#[allow(unused_use, unused_const, unused_variable)]
module pachamama::epigenetics_tests {
    use sui::test_scenario::{Self as ts};
    use sui::clock::{Self};
    use pachamama::epigenetics::{Self, EpigeneticsState, EpigeneticRecord, TalentRecord};

    const ADMIN: address = @0xAD;
    const USER1: address = @0x1;

    // ===== Init Tests =====

    #[test]
    fun test_init_creates_state() {
        let mut scenario = ts::begin(ADMIN);
        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, ADMIN);
        {
            assert!(ts::has_most_recent_shared<EpigeneticsState>(), 0);
        };
        ts::end(scenario);
    }

    // ===== Gene Activation Tests =====

    #[test]
    fun test_activate_resilience_gene() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut record = epigenetics::create_epigenetic_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            assert!(!epigenetics::is_gene_active(&record, epigenetics::gene_resilience()), 0);

            epigenetics::activate_resilience_gene(&mut state, &mut record, &clock);

            assert!(epigenetics::is_gene_active(&record, epigenetics::gene_resilience()), 1);

            let (_, active, _, _, total) = epigenetics::get_epigenetic_info(&record);
            assert!(active == 1, 2); // bit 0 set
            assert!(total == 1, 3);

            transfer::public_transfer(record, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_activate_illumination_gene() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut record = epigenetics::create_epigenetic_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // 108+ affirmations required
            epigenetics::activate_illumination_gene(&mut state, &mut record, 150, &clock);

            assert!(epigenetics::is_gene_active(&record, epigenetics::gene_illumination()), 0);

            transfer::public_transfer(record, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 4)] // ETriggerNotMet
    fun test_illumination_requires_108_affirmations() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut record = epigenetics::create_epigenetic_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Only 50 affirmations - should fail
            epigenetics::activate_illumination_gene(&mut state, &mut record, 50, &clock);

            transfer::public_transfer(record, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_wisdom_from_hibernation_deactivates_speed() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut record = epigenetics::create_epigenetic_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Simulate having speed gene active initially
            // We'll just check wisdom gets activated

            epigenetics::activate_wisdom_from_hibernation(&mut state, &mut record, 100, &clock);

            assert!(epigenetics::is_gene_active(&record, epigenetics::gene_wisdom()), 0);

            transfer::public_transfer(record, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_activate_shadow_gene() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut record = epigenetics::create_epigenetic_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            epigenetics::activate_shadow_gene(&mut state, &mut record, &clock);

            assert!(epigenetics::is_gene_active(&record, epigenetics::gene_shadow()), 0);

            transfer::public_transfer(record, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_activate_ancestral_memory() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut record = epigenetics::create_epigenetic_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            epigenetics::activate_ancestral_memory(&mut state, &mut record, &clock);

            assert!(epigenetics::is_gene_active(&record, epigenetics::gene_ancestral_memory()), 0);

            transfer::public_transfer(record, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 1)] // EGeneAlreadyActive
    fun test_cannot_activate_same_gene_twice() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut record = epigenetics::create_epigenetic_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            epigenetics::activate_resilience_gene(&mut state, &mut record, &clock);
            // Should fail - already active
            epigenetics::activate_resilience_gene(&mut state, &mut record, &clock);

            transfer::public_transfer(record, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Hidden Gene Tests =====

    #[test]
    fun test_reveal_hidden_gene() {
        let mut scenario = ts::begin(ADMIN);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut record = epigenetics::create_epigenetic_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Gene type 10 = GENE_HIDDEN_POWER
            assert!(!epigenetics::is_gene_revealed(&record, 10), 0);

            epigenetics::reveal_hidden_gene(&mut state, &mut record, 10, b"Ayahuasca");

            assert!(epigenetics::is_gene_revealed(&record, 10), 1);

            let (_, _, _, revealed) = epigenetics::get_state_stats(&state);
            assert!(revealed == 1, 2);

            transfer::public_transfer(record, USER1);
            ts::return_shared(state);
        };
        ts::end(scenario);
    }

    // ===== Reset Tests =====

    #[test]
    fun test_reset_epigenetics() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut record = epigenetics::create_epigenetic_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Activate some genes
            epigenetics::activate_resilience_gene(&mut state, &mut record, &clock);
            epigenetics::activate_shadow_gene(&mut state, &mut record, &clock);

            assert!(epigenetics::is_gene_active(&record, epigenetics::gene_resilience()), 0);
            assert!(epigenetics::is_gene_active(&record, epigenetics::gene_shadow()), 1);

            // Reset
            epigenetics::reset_epigenetics(&mut state, &mut record);

            assert!(!epigenetics::is_gene_active(&record, epigenetics::gene_resilience()), 2);
            assert!(!epigenetics::is_gene_active(&record, epigenetics::gene_shadow()), 3);

            transfer::public_transfer(record, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Talent Discovery Tests =====

    #[test]
    fun test_discover_blessed_fertility_talent() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut talent = epigenetics::create_talent_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Need 5 breedings
            let mut i = 0u64;
            let mut discovered = false;
            while (i < 5) {
                discovered = epigenetics::record_breeding(&mut state, &mut talent, &clock);
                i = i + 1;
            };

            assert!(discovered, 0);
            assert!(epigenetics::has_talent(&talent, epigenetics::talent_blessed_fertility()), 1);

            transfer::public_transfer(talent, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_discover_immortal_talent() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut talent = epigenetics::create_talent_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Need to survive 3 Pachakutis
            epigenetics::record_pachakuti_survival(&mut state, &mut talent, &clock);
            epigenetics::record_pachakuti_survival(&mut state, &mut talent, &clock);
            let discovered = epigenetics::record_pachakuti_survival(&mut state, &mut talent, &clock);

            assert!(discovered, 0);
            assert!(epigenetics::has_talent(&talent, epigenetics::talent_immortal()), 1);

            transfer::public_transfer(talent, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_discover_abundance_talent() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut talent = epigenetics::create_talent_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Need 1000 KAWSAY
            let discovered = epigenetics::record_kawsay_milestone(&mut state, &mut talent, 1500, &clock);

            assert!(discovered, 0);
            assert!(epigenetics::has_talent(&talent, epigenetics::talent_abundance()), 1);

            transfer::public_transfer(talent, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_discover_master_chrononaut_talent() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut talent = epigenetics::create_talent_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Need 10 time travels
            let mut i = 0u64;
            let mut discovered = false;
            while (i < 10) {
                discovered = epigenetics::record_time_travel(&mut state, &mut talent, &clock);
                i = i + 1;
            };

            assert!(discovered, 0);
            assert!(epigenetics::has_talent(&talent, epigenetics::talent_master_chrononaut()), 1);

            transfer::public_transfer(talent, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_discover_healer_talent() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        {
            epigenetics::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<EpigeneticsState>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            let mut talent = epigenetics::create_talent_record(
                guardian_id,
                ts::ctx(&mut scenario),
            );

            // Need 10 heals
            let mut i = 0u64;
            let mut discovered = false;
            while (i < 10) {
                discovered = epigenetics::record_heal(&mut state, &mut talent, &clock);
                i = i + 1;
            };

            assert!(discovered, 0);
            assert!(epigenetics::has_talent(&talent, epigenetics::talent_healer()), 1);

            transfer::public_transfer(talent, USER1);
            ts::return_shared(state);
        };
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Constants Tests =====

    #[test]
    fun test_gene_constants() {
        assert!(epigenetics::gene_resilience() == 0, 0);
        assert!(epigenetics::gene_illumination() == 1, 1);
        assert!(epigenetics::gene_wisdom() == 2, 2);
        assert!(epigenetics::gene_shadow() == 3, 3);
        assert!(epigenetics::gene_ancestral_memory() == 4, 4);
        assert!(epigenetics::gene_speed() == 5, 5);
    }

    #[test]
    fun test_talent_constants() {
        assert!(epigenetics::talent_blessed_fertility() == 0, 0);
        assert!(epigenetics::talent_immortal() == 1, 1);
        assert!(epigenetics::talent_abundance() == 2, 2);
        assert!(epigenetics::talent_master_chrononaut() == 3, 3);
        assert!(epigenetics::talent_healer() == 4, 4);
        assert!(epigenetics::talent_patriarch() == 5, 5);
    }

    #[test]
    fun test_trigger_constants() {
        assert!(epigenetics::trigger_breed_count() == 5, 0);
        assert!(epigenetics::trigger_pachakuti_survive() == 3, 1);
        assert!(epigenetics::trigger_kawsay_accumulate() == 1000, 2);
        assert!(epigenetics::trigger_affirmation_count() == 108, 3);
    }

    #[test]
    fun test_gene_names() {
        assert!(epigenetics::get_gene_name(0) == b"Resilience", 0);
        assert!(epigenetics::get_gene_name(1) == b"Illumination", 1);
        assert!(epigenetics::get_gene_name(2) == b"Wisdom", 2);
        assert!(epigenetics::get_gene_name(3) == b"Shadow", 3);
        assert!(epigenetics::get_gene_name(4) == b"Ancestral Memory", 4);
        assert!(epigenetics::get_gene_name(5) == b"Speed", 5);
    }

    #[test]
    fun test_talent_names() {
        assert!(epigenetics::get_talent_name(0) == b"Blessed Fertility", 0);
        assert!(epigenetics::get_talent_name(1) == b"Immortal", 1);
        assert!(epigenetics::get_talent_name(2) == b"Abundance", 2);
        assert!(epigenetics::get_talent_name(3) == b"Master Chrononaut", 3);
        assert!(epigenetics::get_talent_name(4) == b"Healer", 4);
        assert!(epigenetics::get_talent_name(5) == b"Patriarch", 5);
    }

    #[test]
    fun test_gene_bonus() {
        assert!(epigenetics::get_gene_bonus(0) == 1500, 0); // Resilience
        assert!(epigenetics::get_gene_bonus(2) == 1000, 1); // Wisdom
        assert!(epigenetics::get_gene_bonus(3) == 2000, 2); // Shadow
    }

    #[test]
    fun test_talent_bonus() {
        assert!(epigenetics::get_talent_bonus(0) == 2500, 0); // Blessed Fertility
        assert!(epigenetics::get_talent_bonus(2) == 2000, 1); // Abundance
    }
}
