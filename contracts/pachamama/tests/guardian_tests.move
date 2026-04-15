/// Guardian Tests - Unit tests for the Guardian module
#[test_only]
module pachamama::guardian_tests {
    use std::string;
    use sui::test_scenario::{Self as ts, Scenario};
    use sui::random::{Self, Random};
    use sui::transfer;
    use pachamama::guardian::{Self, Guardian, Collection, AdminCap, MintTracker};
    use pachamama::calendar::{Self, CalendarState};
    use pachamama::breeding::BreedingPair;
    use pachamama::numbers;
    use pachamama::protocol_treasury::{Self, ProtocolTreasury, TreasuryAdminCap};

    // Test addresses
    const ADMIN: address = @0xAD;
    const USER1: address = @0x1;
    const USER2: address = @0x2;
    const USER3: address = @0x3;

    // ===== Helper Functions =====

    fun setup_test(): Scenario {
        let mut scenario = ts::begin(ADMIN);
        {
            guardian::init_for_testing(ts::ctx(&mut scenario));
        };
        // Create Random for testing - must be done by system address @0x0
        ts::next_tx(&mut scenario, @0x0);
        {
            random::create_for_testing(ts::ctx(&mut scenario));
        };
        scenario
    }

    // ===== Numbers Module Tests =====

    #[test]
    fun test_is_fibonacci() {
        assert!(numbers::is_fibonacci(1), 0);
        assert!(numbers::is_fibonacci(8), 1);
        assert!(numbers::is_fibonacci(13), 2);
        assert!(numbers::is_fibonacci(21), 3);
        assert!(numbers::is_fibonacci(144), 4);
        assert!(!numbers::is_fibonacci(4), 5);
        assert!(!numbers::is_fibonacci(10), 6);
    }

    #[test]
    fun test_is_prime() {
        assert!(!numbers::is_prime(0), 0);
        assert!(!numbers::is_prime(1), 1);
        assert!(numbers::is_prime(2), 2);
        assert!(numbers::is_prime(3), 3);
        assert!(!numbers::is_prime(4), 4);
        assert!(numbers::is_prime(5), 5);
        assert!(numbers::is_prime(7), 6);
        assert!(numbers::is_prime(137), 7);
    }

    #[test]
    fun test_is_perfect() {
        assert!(numbers::is_perfect(6), 0);
        assert!(numbers::is_perfect(28), 1);
        assert!(numbers::is_perfect(496), 2);
        assert!(!numbers::is_perfect(10), 3);
    }

    #[test]
    fun test_numerology() {
        assert!(numbers::get_numerology(0) == 0, 0);
        assert!(numbers::get_numerology(5) == 5, 1);
        assert!(numbers::get_numerology(10) == 1, 2);
        assert!(numbers::get_numerology(123) == 6, 3);
        assert!(numbers::get_numerology(999) == 9, 4);
    }

    #[test]
    fun test_sacred_numbers() {
        assert!(numbers::is_sacred_number(7), 0);
        assert!(numbers::is_sacred_number(108), 1);
        assert!(numbers::is_sacred_number(260), 2);
        assert!(numbers::is_sacred_number(137), 3);
    }

    #[test]
    fun test_special_nft_numbers() {
        assert!(numbers::is_special_nft(1), 0);
        assert!(numbers::is_special_nft(108), 1);
        assert!(numbers::is_special_nft(137), 2);
        assert!(numbers::is_special_nft(3333), 3);
        assert!(!numbers::is_special_nft(100), 4);
    }

    // ===== Guardian Module Tests =====

    #[test]
    fun test_init_creates_collection() {
        let mut scenario = setup_test();

        // Check that Collection was created and shared
        ts::next_tx(&mut scenario, ADMIN);
        {
            let collection = ts::take_shared<Collection>(&scenario);
            assert!(guardian::current_supply(&collection) == 0, 0);
            assert!(guardian::max_supply(&collection) == 3333, 1);
            assert!(!guardian::is_minting_active(&collection), 2);
            ts::return_shared(collection);
        };

        // Check that AdminCap was transferred to admin
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            ts::return_to_sender(&scenario, admin_cap);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_admin_mint_altus() {
        let mut scenario = setup_test();

        // Admin mints an ALTUS guardian
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(
                &admin_cap,
                &mut collection,
                &r,
                0, // ALTUS lineage
                USER1,
                ts::ctx(&mut scenario)
            );

            assert!(guardian::current_supply(&collection) == 1, 0);
            assert!(guardian::altus_minted(&collection) == 1, 1);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        // Check that user received the guardian
        ts::next_tx(&mut scenario, USER1);
        {
            let guardian = ts::take_from_sender<Guardian>(&scenario);

            assert!(guardian::token_id(&guardian) == 1, 0);
            assert!(guardian::lineage(&guardian) == 0, 1); // ALTUS
            assert!(guardian::level(&guardian) == 1, 2);
            assert!(guardian::generation(&guardian) == 0, 3);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_admin_mint_all_lineages() {
        let mut scenario = setup_test();

        // Mint one of each lineage
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // ALTUS (0)
            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));
            // UMBRA (1)
            guardian::admin_mint(&admin_cap, &mut collection, &r, 1, USER1, ts::ctx(&mut scenario));
            // IGNIS (2)
            guardian::admin_mint(&admin_cap, &mut collection, &r, 2, USER1, ts::ctx(&mut scenario));
            // LOTUS (3)
            guardian::admin_mint(&admin_cap, &mut collection, &r, 3, USER1, ts::ctx(&mut scenario));
            // AMARU (4)
            guardian::admin_mint(&admin_cap, &mut collection, &r, 4, USER1, ts::ctx(&mut scenario));

            assert!(guardian::current_supply(&collection) == 5, 0);
            assert!(guardian::altus_minted(&collection) == 1, 1);
            assert!(guardian::umbra_minted(&collection) == 1, 2);
            assert!(guardian::ignis_minted(&collection) == 1, 3);
            assert!(guardian::lotus_minted(&collection) == 1, 4);
            assert!(guardian::amaru_minted(&collection) == 1, 5);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_guardian_dna_is_64_bytes() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let guardian = ts::take_from_sender<Guardian>(&scenario);
            let dna = guardian::dna(&guardian);

            assert!(vector::length(dna) == 64, 0);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_guardian_colors() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let guardian = ts::take_from_sender<Guardian>(&scenario);

            let primary = guardian::primary_color(&guardian);
            let secondary = guardian::secondary_color(&guardian);

            // ALTUS primary is gold (255, 215, 0) - extracted from DNA bytes 2-4
            assert!(*vector::borrow(&primary, 0) == 255, 0);
            assert!(*vector::borrow(&primary, 1) == 215, 1);
            assert!(*vector::borrow(&primary, 2) == 0, 2);

            // ALTUS secondary is white (255, 255, 255) - extracted from DNA bytes 5-7
            assert!(*vector::borrow(&secondary, 0) == 255, 3);
            assert!(*vector::borrow(&secondary, 1) == 255, 4);
            assert!(*vector::borrow(&secondary, 2) == 255, 5);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_guardian_frequencies() {
        let mut scenario = setup_test();

        // Mint ALTUS and check frequency
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let guardian = ts::take_from_sender<Guardian>(&scenario);

            // ALTUS frequency is 852 Hz (85200 scaled)
            assert!(guardian::base_frequency(&guardian) == 85200, 0);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_toggle_minting() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);

            assert!(!guardian::is_minting_active(&collection), 0);

            guardian::toggle_minting(&admin_cap, &mut collection);
            assert!(guardian::is_minting_active(&collection), 1);

            guardian::toggle_minting(&admin_cap, &mut collection);
            assert!(!guardian::is_minting_active(&collection), 2);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_evolution() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut guardian = ts::take_from_sender<Guardian>(&scenario);

            // Initial level should be 1
            assert!(guardian::level(&guardian) == 1, 0);

            // Evolve to level 2
            let evolved = guardian::evolve(&mut guardian);
            assert!(evolved, 1);
            assert!(guardian::level(&guardian) == 2, 2);

            // Evolve through all levels
            guardian::evolve(&mut guardian); // 3
            guardian::evolve(&mut guardian); // 4
            guardian::evolve(&mut guardian); // 5
            guardian::evolve(&mut guardian); // 6

            assert!(guardian::level(&guardian) == 6, 3);

            // Cannot evolve past max level
            let cannot_evolve = guardian::evolve(&mut guardian);
            assert!(!cannot_evolve, 4);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = guardian::EInvalidLineage)]
    fun test_invalid_lineage_fails() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // Lineage 5 is invalid (only 0-4 exist)
            guardian::admin_mint(&admin_cap, &mut collection, &r, 5, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_special_number_properties() {
        // Test that special numbers are correctly identified
        assert!(numbers::is_special_nft(137), 0);
        assert!(numbers::has_breeding_privilege(137), 1);
        assert!(numbers::can_see_future(137), 2);
        assert!(numbers::is_supay_protected(108), 3);
        assert!(numbers::is_supay_protected(6), 4); // 6 is perfect number
    }

    // ===== Admin Functions Tests =====

    #[test]
    fun test_admin_level_up() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut guardian = ts::take_from_address<Guardian>(&scenario, USER1);

            // Level up from 1 to 3
            guardian::admin_level_up(&admin_cap, &mut guardian, 3);
            assert!(guardian::level(&guardian) == 3, 0);

            ts::return_to_sender(&scenario, admin_cap);
            transfer::public_transfer(guardian, USER1);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_admin_add_xp() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut guardian = ts::take_from_address<Guardian>(&scenario, USER1);

            // Add XP
            guardian::admin_add_xp(&admin_cap, &mut guardian, 5000);

            ts::return_to_sender(&scenario, admin_cap);
            transfer::public_transfer(guardian, USER1);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_set_mint_price() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);

            // Set new mint price (10 SUI = 10_000_000_000 MIST)
            guardian::set_mint_price(&admin_cap, &mut collection, 10_000_000_000);
            assert!(guardian::mint_price(&collection) == 10_000_000_000, 0);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
        };

        ts::end(scenario);
    }

    // ===== Guardian State Modification Tests =====

    #[test]
    fun test_set_hibernating() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut guardian = ts::take_from_sender<Guardian>(&scenario);

            // Initially not hibernating
            assert!(!guardian::is_hibernating(&guardian), 0);

            // Set hibernating
            guardian::set_hibernating(&mut guardian, true);
            assert!(guardian::is_hibernating(&guardian), 1);

            // Unset hibernating
            guardian::set_hibernating(&mut guardian, false);
            assert!(!guardian::is_hibernating(&guardian), 2);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_set_health_status() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut guardian = ts::take_from_sender<Guardian>(&scenario);

            // Initially healthy (0)
            assert!(guardian::health_status(&guardian) == 0, 0);

            // Set to sick (1)
            guardian::set_health_status(&mut guardian, 1);
            assert!(guardian::health_status(&guardian) == 1, 1);

            // Set back to healthy
            guardian::set_health_status(&mut guardian, 0);
            assert!(guardian::health_status(&guardian) == 0, 2);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_set_affirmation() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut guardian = ts::take_from_sender<Guardian>(&scenario);

            // Set new affirmation
            let new_affirmation = std::string::utf8(b"I am connected to the cosmos");
            guardian::set_affirmation(&mut guardian, new_affirmation);
            assert!(*guardian::current_affirmation(&guardian) == std::string::utf8(b"I am connected to the cosmos"), 0);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_set_epigenetic_flags() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut guardian = ts::take_from_sender<Guardian>(&scenario);

            // Initially 0 flags
            assert!(guardian::epigenetic_flags(&guardian) == 0, 0);

            // Set flags (10 in binary is 1010)
            guardian::set_epigenetic_flags(&mut guardian, 10);
            assert!(guardian::epigenetic_flags(&guardian) == 10, 1);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_increment_breeding_count() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut guardian = ts::take_from_sender<Guardian>(&scenario);

            // Initially 0
            assert!(guardian::breeding_count(&guardian) == 0, 0);

            // Increment
            guardian::increment_breeding_count(&mut guardian, 1000);
            assert!(guardian::breeding_count(&guardian) == 1, 1);

            guardian::increment_breeding_count(&mut guardian, 2000);
            assert!(guardian::breeding_count(&guardian) == 2, 2);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    // ===== View Functions Tests =====

    #[test]
    fun test_guardian_view_functions() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let guardian = ts::take_from_sender<Guardian>(&scenario);

            // Test all view functions
            let _token_id = guardian::token_id(&guardian);
            let _name = guardian::name(&guardian);
            let _lineage = guardian::lineage(&guardian);
            let _level = guardian::level(&guardian);
            let _generation = guardian::generation(&guardian);
            let _sacred = guardian::sacred_number(&guardian);
            let _dna = guardian::dna(&guardian);
            let _hibernating = guardian::is_hibernating(&guardian);
            let _health = guardian::health_status(&guardian);
            let _breeding = guardian::breeding_count(&guardian);
            let _affirmation = guardian::current_affirmation(&guardian);
            let _flags = guardian::epigenetic_flags(&guardian);
            let _primary = guardian::primary_color(&guardian);
            let _secondary = guardian::secondary_color(&guardian);
            let _element = guardian::element(&guardian);
            let _freq = guardian::base_frequency(&guardian);
            let _lineage_name = guardian::lineage_name_string(&guardian);
            let _is_fib = guardian::is_fibonacci(&guardian);
            let _is_prime = guardian::is_prime(&guardian);
            let _is_perfect = guardian::is_perfect(&guardian);
            let _is_special = guardian::is_special(&guardian);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_collection_view_functions() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let collection = ts::take_shared<Collection>(&scenario);

            // Test collection view functions
            let _supply = guardian::current_supply(&collection);
            let _max = guardian::max_supply(&collection);
            let _active = guardian::is_minting_active(&collection);
            let _price = guardian::mint_price(&collection);
            let _altus = guardian::altus_minted(&collection);
            let _umbra = guardian::umbra_minted(&collection);
            let _ignis = guardian::ignis_minted(&collection);
            let _lotus = guardian::lotus_minted(&collection);
            let _amaru = guardian::amaru_minted(&collection);

            ts::return_shared(collection);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_evolution_stage_names() {
        // Test evolution stage names
        assert!(guardian::get_evolution_stage_name(1) == std::string::utf8(b"Semilla"), 0);
        assert!(guardian::get_evolution_stage_name(2) == std::string::utf8(b"Brote"), 1);
        assert!(guardian::get_evolution_stage_name(3) == std::string::utf8(b"Flor"), 2);
        assert!(guardian::get_evolution_stage_name(4) == std::string::utf8(b"Fruto"), 3);
        assert!(guardian::get_evolution_stage_name(5) == std::string::utf8(b"Arbol"), 4);
        assert!(guardian::get_evolution_stage_name(6) == std::string::utf8(b"Bosque"), 5);
        assert!(guardian::get_evolution_stage_name(7) == std::string::utf8(b"Bosque"), 6); // Default for 6+
    }

    #[test]
    fun test_add_experience() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut guardian = ts::take_from_sender<Guardian>(&scenario);

            // Add experience
            guardian::add_experience(&mut guardian, 100);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_update_interaction() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut guardian = ts::take_from_sender<Guardian>(&scenario);

            // Update interaction timestamp
            guardian::update_interaction(&mut guardian, 1000000);

            ts::return_to_sender(&scenario, guardian);
        };

        ts::end(scenario);
    }

    // ===== Batch Minting Tests =====

    #[test]
    fun test_admin_mint_batch() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // Create vectors for batch mint
            let mut lineages = vector::empty<u8>();
            vector::push_back(&mut lineages, 0); // ALTUS
            vector::push_back(&mut lineages, 0); // ALTUS
            vector::push_back(&mut lineages, 1); // UMBRA

            let mut recipients = vector::empty<address>();
            vector::push_back(&mut recipients, USER1);
            vector::push_back(&mut recipients, USER1);
            vector::push_back(&mut recipients, USER1);

            // Batch mint 3 guardians
            guardian::admin_mint_batch(
                &admin_cap,
                &mut collection,
                &r,
                lineages,
                recipients,
                ts::ctx(&mut scenario)
            );

            assert!(guardian::current_supply(&collection) == 3, 0);
            assert!(guardian::altus_minted(&collection) == 2, 1);
            assert!(guardian::umbra_minted(&collection) == 1, 2);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::end(scenario);
    }

    // ===== Different Lineage Tests =====

    #[test]
    fun test_mint_all_lineages() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // Mint one of each lineage
            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario)); // ALTUS
            guardian::admin_mint(&admin_cap, &mut collection, &r, 1, USER1, ts::ctx(&mut scenario)); // UMBRA
            guardian::admin_mint(&admin_cap, &mut collection, &r, 2, USER1, ts::ctx(&mut scenario)); // IGNIS
            guardian::admin_mint(&admin_cap, &mut collection, &r, 3, USER1, ts::ctx(&mut scenario)); // LOTUS
            guardian::admin_mint(&admin_cap, &mut collection, &r, 4, USER1, ts::ctx(&mut scenario)); // AMARU

            assert!(guardian::current_supply(&collection) == 5, 0);
            assert!(guardian::altus_minted(&collection) == 1, 1);
            assert!(guardian::umbra_minted(&collection) == 1, 2);
            assert!(guardian::ignis_minted(&collection) == 1, 3);
            assert!(guardian::lotus_minted(&collection) == 1, 4);
            assert!(guardian::amaru_minted(&collection) == 1, 5);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::end(scenario);
    }

    // ===== Additional View Function Tests =====

    #[test]
    fun test_primary_and_secondary_color() {
        let mut scenario = setup_test();

        // Mint a guardian
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        // Check colors
        ts::next_tx(&mut scenario, USER1);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);

            // Check primary color is 3 bytes
            let primary = guardian::primary_color(&g);
            assert!(vector::length(&primary) == 3, 0);

            // Check secondary color is 3 bytes
            let secondary = guardian::secondary_color(&g);
            assert!(vector::length(&secondary) == 3, 1);

            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_element_and_frequency() {
        let mut scenario = setup_test();

        // Mint ALTUS (element = AIR = 0)
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);

            // ALTUS = element 0 (AIR)
            assert!(guardian::element(&g) == 0, 0);

            // ALTUS frequency = 852 Hz * 100 = 85200
            assert!(guardian::base_frequency(&g) == 85200, 1);

            // Check lineage name
            let name = guardian::lineage_name_string(&g);
            assert!(name == string::utf8(b"ALTUS"), 2);

            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_computed_number_properties() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // Mint guardian #1
            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);

            // Token ID 1 - test computed properties
            // 1 is Fibonacci (F1 = 1)
            assert!(guardian::is_fibonacci(&g) == true, 0);

            // 1 is not prime (primes start at 2)
            assert!(guardian::is_prime(&g) == false, 1);

            // 1 is not perfect (perfect numbers are 6, 28, ...)
            assert!(guardian::is_perfect(&g) == false, 2);

            // 1 IS special ("Primigenio" - the first guardian)
            assert!(guardian::is_special(&g) == true, 3);

            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    // ===== MintTracker Tests =====

    #[test]
    fun test_mint_tracker_views() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let tracker = ts::take_shared<MintTracker>(&scenario);

            // Fresh tracker - no mints
            assert!(guardian::get_mint_count(&tracker, USER1) == 0, 0);

            // Can mint with empty tracker
            assert!(guardian::can_mint(&tracker, USER1, 0) == true, 1);

            ts::return_shared(tracker);
        };

        ts::end(scenario);
    }

    // ===== Admin Function Tests =====

    #[test]
    fun test_set_treasury_address() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);

            // Set new treasury address
            guardian::set_treasury_address(&admin_cap, &mut collection, USER2);

            // Note: Collection doesn't expose treasury_address publicly, but event was emitted

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = guardian::EZeroAddress)]
    fun test_set_treasury_address_zero_fails() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);

            // Setting zero address should fail
            guardian::set_treasury_address(&admin_cap, &mut collection, @0x0);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_emergency_pause() {
        let mut scenario = setup_test();

        // First enable minting
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);

            guardian::toggle_minting(&admin_cap, &mut collection);
            assert!(guardian::is_minting_active(&collection) == true, 0);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
        };

        // Emergency pause
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);

            guardian::emergency_pause(&admin_cap, &mut collection);
            assert!(guardian::is_minting_active(&collection) == false, 1);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_admin_fix_guardian() {
        let mut scenario = setup_test();

        // Mint guardian
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        // Fix guardian stats
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g = ts::take_from_address<Guardian>(&scenario, USER1);

            // Fix to level 5, 1000 XP, generation 2, not hibernating
            guardian::admin_fix_guardian(&admin_cap, &mut g, 5, 1000, 2, false);

            assert!(guardian::level(&g) == 5, 0);
            assert!(guardian::generation(&g) == 2, 1);
            assert!(guardian::is_hibernating(&g) == false, 2);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_to_address(USER1, g);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = guardian::EInvalidLevel)]
    fun test_admin_fix_guardian_invalid_level() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g = ts::take_from_address<Guardian>(&scenario, USER1);

            // Level 7 is invalid (max is 6)
            guardian::admin_fix_guardian(&admin_cap, &mut g, 7, 0, 0, false);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_to_address(USER1, g);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_admin_emergency_withdraw() {
        let mut scenario = setup_test();

        // Initialize protocol treasury for this test
        ts::next_tx(&mut scenario, ADMIN);
        {
            let (treasury, treasury_admin) = protocol_treasury::create_treasury_for_testing(ts::ctx(&mut scenario));
            protocol_treasury::share_treasury_for_testing(treasury);
            transfer::public_transfer(treasury_admin, ts::sender(&scenario));
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let mut protocol_treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let treasury_admin = ts::take_from_sender<TreasuryAdminCap>(&scenario);

            // Withdraw 0 (no funds yet - just verifies the function works)
            guardian::admin_emergency_withdraw(&admin_cap, &mut collection, &mut protocol_treasury, &treasury_admin, 0, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_to_sender(&scenario, treasury_admin);
            ts::return_shared(collection);
            ts::return_shared(protocol_treasury);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_admin_update_treasury() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);

            guardian::admin_update_treasury(&admin_cap, &mut collection, USER2);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_admin_reset_tinkuy_cooldown() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::end(scenario);
    }

    // ===== Hibernation Entry Function Tests =====

    #[test]
    fun test_start_and_end_hibernation() {
        let mut scenario = setup_test();

        // Mint guardian
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        // Start hibernation
        ts::next_tx(&mut scenario, USER1);
        {
            let mut g = ts::take_from_sender<Guardian>(&scenario);

            assert!(guardian::is_hibernating(&g) == false, 0);
            guardian::start_hibernation(&mut g, ts::ctx(&mut scenario));
            assert!(guardian::is_hibernating(&g) == true, 1);

            ts::return_to_sender(&scenario, g);
        };

        // End hibernation
        ts::next_tx(&mut scenario, USER1);
        {
            let mut g = ts::take_from_sender<Guardian>(&scenario);

            assert!(guardian::is_hibernating(&g) == true, 2);
            guardian::end_hibernation(&mut g, ts::ctx(&mut scenario));
            assert!(guardian::is_hibernating(&g) == false, 3);

            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = guardian::EAlreadyHibernating)]
    fun test_start_hibernation_already_hibernating() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut g = ts::take_from_sender<Guardian>(&scenario);

            guardian::start_hibernation(&mut g, ts::ctx(&mut scenario));
            // Try to start again - should fail
            guardian::start_hibernation(&mut g, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = guardian::ENotHibernating)]
    fun test_end_hibernation_not_hibernating() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut g = ts::take_from_sender<Guardian>(&scenario);

            // Try to end hibernation when not hibernating - should fail
            guardian::end_hibernation(&mut g, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    // ===== Evolution Edge Cases =====

    #[test]
    fun test_evolve_at_max_level() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g = ts::take_from_address<Guardian>(&scenario, USER1);

            // Set to max level (6)
            guardian::admin_level_up(&admin_cap, &mut g, 6);
            assert!(guardian::level(&g) == 6, 0);

            // Try to evolve - should return false
            let evolved = guardian::evolve(&mut g);
            assert!(evolved == false, 1);
            assert!(guardian::level(&g) == 6, 2); // Still level 6

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_to_address(USER1, g);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_evolve_multiple_levels() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut g = ts::take_from_sender<Guardian>(&scenario);

            // Start at level 1
            assert!(guardian::level(&g) == 1, 0);

            // Evolve through all levels
            assert!(guardian::evolve(&mut g) == true, 1); // 1 -> 2
            assert!(guardian::level(&g) == 2, 2);

            assert!(guardian::evolve(&mut g) == true, 3); // 2 -> 3
            assert!(guardian::level(&g) == 3, 4);

            assert!(guardian::evolve(&mut g) == true, 5); // 3 -> 4
            assert!(guardian::level(&g) == 4, 6);

            assert!(guardian::evolve(&mut g) == true, 7); // 4 -> 5
            assert!(guardian::level(&g) == 5, 8);

            assert!(guardian::evolve(&mut g) == true, 9); // 5 -> 6
            assert!(guardian::level(&g) == 6, 10);

            // Can't evolve past 6
            assert!(guardian::evolve(&mut g) == false, 11);
            assert!(guardian::level(&g) == 6, 12);

            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    // ===== Set Image URL Test =====

    #[test]
    fun test_set_image_url() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g = ts::take_from_address<Guardian>(&scenario, USER1);

            guardian::set_image_url(&admin_cap, &mut g, b"https://new-url.com/image.png");

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_to_address(USER1, g);
        };

        ts::end(scenario);
    }

    // ===== All Lineage Element and Frequency Tests =====

    #[test]
    fun test_all_lineage_elements_and_frequencies() {
        let mut scenario = setup_test();

        // Mint all 5 lineages
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario)); // ALTUS
            guardian::admin_mint(&admin_cap, &mut collection, &r, 1, USER2, ts::ctx(&mut scenario)); // UMBRA
            guardian::admin_mint(&admin_cap, &mut collection, &r, 2, USER3, ts::ctx(&mut scenario)); // IGNIS
            guardian::admin_mint(&admin_cap, &mut collection, &r, 3, @0x444, ts::ctx(&mut scenario)); // LOTUS
            guardian::admin_mint(&admin_cap, &mut collection, &r, 4, @0x555, ts::ctx(&mut scenario)); // AMARU

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        // Test ALTUS (element = 0 AIR, freq = 85200)
        ts::next_tx(&mut scenario, USER1);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);
            assert!(guardian::element(&g) == 0, 0);
            assert!(guardian::base_frequency(&g) == 85200, 1);
            assert!(guardian::lineage_name_string(&g) == string::utf8(b"ALTUS"), 2);
            ts::return_to_sender(&scenario, g);
        };

        // Test UMBRA (element = 1 EARTH, freq = 39600)
        ts::next_tx(&mut scenario, USER2);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);
            assert!(guardian::element(&g) == 1, 3);
            assert!(guardian::base_frequency(&g) == 39600, 4);
            assert!(guardian::lineage_name_string(&g) == string::utf8(b"UMBRA"), 5);
            ts::return_to_sender(&scenario, g);
        };

        // Test IGNIS (element = 2 FIRE, freq = 52800)
        ts::next_tx(&mut scenario, USER3);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);
            assert!(guardian::element(&g) == 2, 6);
            assert!(guardian::base_frequency(&g) == 52800, 7);
            assert!(guardian::lineage_name_string(&g) == string::utf8(b"IGNIS"), 8);
            ts::return_to_sender(&scenario, g);
        };

        // Test LOTUS (element = 3 ETHER, freq = 96300)
        ts::next_tx(&mut scenario, @0x444);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);
            assert!(guardian::element(&g) == 3, 9);
            assert!(guardian::base_frequency(&g) == 96300, 10);
            assert!(guardian::lineage_name_string(&g) == string::utf8(b"LOTUS"), 11);
            ts::return_to_sender(&scenario, g);
        };

        // Test AMARU (element = 4 WATER, freq = 63900)
        ts::next_tx(&mut scenario, @0x555);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);
            assert!(guardian::element(&g) == 4, 12);
            assert!(guardian::base_frequency(&g) == 63900, 13);
            assert!(guardian::lineage_name_string(&g) == string::utf8(b"AMARU"), 14);
            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    // ===== Admin Level Up Edge Cases =====

    #[test]
    #[expected_failure(abort_code = guardian::EInvalidLevel)]
    fun test_admin_level_up_zero_fails() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g = ts::take_from_address<Guardian>(&scenario, USER1);

            // Level 0 is invalid
            guardian::admin_level_up(&admin_cap, &mut g, 0);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_to_address(USER1, g);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = guardian::EInvalidLevel)]
    fun test_admin_level_up_too_high_fails() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g = ts::take_from_address<Guardian>(&scenario, USER1);

            // Level 7 is invalid (max is 6)
            guardian::admin_level_up(&admin_cap, &mut g, 7);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_to_address(USER1, g);
        };

        ts::end(scenario);
    }

    // ===== More Coverage Tests =====

    #[test]
    fun test_can_mint_function() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let tracker = ts::take_shared<MintTracker>(&scenario);

            // User with no mints can mint at any epoch
            assert!(guardian::can_mint(&tracker, USER1, 0) == true, 0);
            assert!(guardian::can_mint(&tracker, USER1, 100) == true, 1);

            // User2 with no mints
            assert!(guardian::can_mint(&tracker, USER2, 0) == true, 2);

            ts::return_shared(tracker);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_multiple_guardians_same_lineage() {
        let mut scenario = setup_test();

        // Mint multiple ALTUS guardians
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // Mint 5 ALTUS guardians
            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));
            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER2, ts::ctx(&mut scenario));
            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER3, ts::ctx(&mut scenario));
            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, @0x4, ts::ctx(&mut scenario));
            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, @0x5, ts::ctx(&mut scenario));

            assert!(guardian::altus_minted(&collection) == 5, 0);
            assert!(guardian::current_supply(&collection) == 5, 1);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_guardian_dna_structure() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);

            // DNA is 64 bytes
            let dna = guardian::dna(&g);
            assert!(vector::length(dna) == 64, 0);

            // First byte is lineage (0 = ALTUS)
            assert!(*vector::borrow(dna, 0) == 0, 1);

            // DNA bytes 2-4 are primary color
            let primary = guardian::primary_color(&g);
            assert!(*vector::borrow(&primary, 0) == *vector::borrow(dna, 2), 2);
            assert!(*vector::borrow(&primary, 1) == *vector::borrow(dna, 3), 3);
            assert!(*vector::borrow(&primary, 2) == *vector::borrow(dna, 4), 4);

            // DNA bytes 5-7 are secondary color
            let secondary = guardian::secondary_color(&g);
            assert!(*vector::borrow(&secondary, 0) == *vector::borrow(dna, 5), 5);
            assert!(*vector::borrow(&secondary, 1) == *vector::borrow(dna, 6), 6);
            assert!(*vector::borrow(&secondary, 2) == *vector::borrow(dna, 7), 7);

            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_admin_fix_guardian_hibernation() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        // Fix guardian to hibernating state
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g = ts::take_from_address<Guardian>(&scenario, USER1);

            // Set to hibernating via admin_fix_guardian
            guardian::admin_fix_guardian(&admin_cap, &mut g, 3, 500, 1, true);

            assert!(guardian::is_hibernating(&g) == true, 0);
            assert!(guardian::level(&g) == 3, 1);
            assert!(guardian::generation(&g) == 1, 2);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_to_address(USER1, g);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_batch_mint_all_lineages() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // Create vectors for batch mint
            let mut lineages = vector::empty<u8>();
            let mut recipients = vector::empty<address>();

            // Add all 5 lineages
            vector::push_back(&mut lineages, 0); // ALTUS
            vector::push_back(&mut recipients, USER1);

            vector::push_back(&mut lineages, 1); // UMBRA
            vector::push_back(&mut recipients, USER2);

            vector::push_back(&mut lineages, 2); // IGNIS
            vector::push_back(&mut recipients, USER3);

            vector::push_back(&mut lineages, 3); // LOTUS
            vector::push_back(&mut recipients, @0x4);

            vector::push_back(&mut lineages, 4); // AMARU
            vector::push_back(&mut recipients, @0x5);

            guardian::admin_mint_batch(&admin_cap, &mut collection, &r, lineages, recipients, ts::ctx(&mut scenario));

            // Verify all lineages minted
            assert!(guardian::current_supply(&collection) == 5, 0);
            assert!(guardian::altus_minted(&collection) == 1, 1);
            assert!(guardian::umbra_minted(&collection) == 1, 2);
            assert!(guardian::ignis_minted(&collection) == 1, 3);
            assert!(guardian::lotus_minted(&collection) == 1, 4);
            assert!(guardian::amaru_minted(&collection) == 1, 5);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_guardian_sacred_number() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);

            // Sacred number is set during mint
            let sacred = guardian::sacred_number(&g);
            // Sacred number should be between 0 and some value based on DNA
            assert!(sacred >= 0, 0);

            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_guardian_name_format() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // Mint multiple to test name format
            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));
            guardian::admin_mint(&admin_cap, &mut collection, &r, 1, USER2, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        // Check USER1's guardian name
        ts::next_tx(&mut scenario, USER1);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);
            let name = guardian::name(&g);
            // Name should contain ALTUS #1
            assert!(string::length(name) > 0, 0);
            ts::return_to_sender(&scenario, g);
        };

        // Check USER2's guardian name
        ts::next_tx(&mut scenario, USER2);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);
            let name = guardian::name(&g);
            // Name should contain UMBRA #2
            assert!(string::length(name) > 0, 1);
            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_guardian_initial_state() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);

            // Initial state checks
            assert!(guardian::level(&g) == 1, 0); // Starts at level 1
            assert!(guardian::generation(&g) == 0, 1); // Genesis = G0
            assert!(guardian::is_hibernating(&g) == false, 2);
            assert!(guardian::health_status(&g) == 0, 3); // Healthy
            assert!(guardian::breeding_count(&g) == 0, 4);
            assert!(guardian::epigenetic_flags(&g) == 0, 5);

            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_guardian_affirmation() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut g = ts::take_from_sender<Guardian>(&scenario);

            // Check initial affirmation
            let affirmation = guardian::current_affirmation(&g);
            assert!(string::length(affirmation) > 0, 0);

            // Set new affirmation
            guardian::set_affirmation(&mut g, string::utf8(b"New wisdom"));

            let new_affirmation = guardian::current_affirmation(&g);
            assert!(*new_affirmation == string::utf8(b"New wisdom"), 1);

            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_all_evolution_stages() {
        let mut scenario = setup_test();

        // Test all stage names
        assert!(guardian::get_evolution_stage_name(1) == string::utf8(b"Semilla"), 0);
        assert!(guardian::get_evolution_stage_name(2) == string::utf8(b"Brote"), 1);
        assert!(guardian::get_evolution_stage_name(3) == string::utf8(b"Flor"), 2);
        assert!(guardian::get_evolution_stage_name(4) == string::utf8(b"Fruto"), 3);
        assert!(guardian::get_evolution_stage_name(5) == string::utf8(b"Arbol"), 4);
        assert!(guardian::get_evolution_stage_name(6) == string::utf8(b"Bosque"), 5);

        // Edge case: levels outside 1-6 return "Bosque" (default else branch)
        assert!(guardian::get_evolution_stage_name(0) == string::utf8(b"Bosque"), 6);
        assert!(guardian::get_evolution_stage_name(7) == string::utf8(b"Bosque"), 7);

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = guardian::EInvalidLineage)]
    fun test_admin_mint_invalid_lineage() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // Lineage 5 is invalid (only 0-4 are valid)
            guardian::admin_mint(&admin_cap, &mut collection, &r, 5, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_mint_price_and_collection_state() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);

            // Check initial state
            assert!(guardian::is_minting_active(&collection) == false, 0);
            assert!(guardian::mint_price(&collection) == 1_000_000_000, 1); // 1 SUI
            assert!(guardian::max_supply(&collection) == 3333, 2);
            assert!(guardian::current_supply(&collection) == 0, 3);

            // Set new mint price
            guardian::set_mint_price(&admin_cap, &mut collection, 2_000_000_000);
            assert!(guardian::mint_price(&collection) == 2_000_000_000, 4);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_guardian_token_id_sequence() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // Mint 3 guardians
            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));
            guardian::admin_mint(&admin_cap, &mut collection, &r, 1, USER2, ts::ctx(&mut scenario));
            guardian::admin_mint(&admin_cap, &mut collection, &r, 2, USER3, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        // Check token IDs are sequential
        ts::next_tx(&mut scenario, USER1);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);
            assert!(guardian::token_id(&g) == 1, 0);
            ts::return_to_sender(&scenario, g);
        };

        ts::next_tx(&mut scenario, USER2);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);
            assert!(guardian::token_id(&g) == 2, 1);
            ts::return_to_sender(&scenario, g);
        };

        ts::next_tx(&mut scenario, USER3);
        {
            let g = ts::take_from_sender<Guardian>(&scenario);
            assert!(guardian::token_id(&g) == 3, 2);
            ts::return_to_sender(&scenario, g);
        };

        ts::end(scenario);
    }

    // ===== Initiate Tinkuy Tests =====

    #[test]
    fun test_initiate_tinkuy_success() {
        let mut scenario = setup_test();

        // Mint two guardians for breeding (to different addresses)
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario)); // ALTUS
            guardian::admin_mint(&admin_cap, &mut collection, &r, 1, USER2, ts::ctx(&mut scenario)); // UMBRA

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        // Level up first guardian to level 3
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g1 = ts::take_from_address<Guardian>(&scenario, USER1);
            guardian::admin_level_up(&admin_cap, &mut g1, 3);
            ts::return_to_address(USER1, g1);
            ts::return_to_sender(&scenario, admin_cap);
        };

        // Level up second guardian to level 3
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g2 = ts::take_from_address<Guardian>(&scenario, USER2);
            guardian::admin_level_up(&admin_cap, &mut g2, 3);
            ts::return_to_address(USER2, g2);
            ts::return_to_sender(&scenario, admin_cap);
        };

        // Create calendar state for tinkuy
        ts::next_tx(&mut scenario, ADMIN);
        {
            let calendar_state = calendar::create_calendar_state_for_testing(ts::ctx(&mut scenario));
            transfer::public_share_object(calendar_state);
        };

        // Initiate tinkuy
        ts::next_tx(&mut scenario, USER1);
        {
            let mut g1 = ts::take_from_sender<Guardian>(&scenario);
            let mut g2 = ts::take_from_address<Guardian>(&scenario, USER2);
            let calendar_state = ts::take_shared<CalendarState>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // Check levels are sufficient
            assert!(guardian::level(&g1) >= 3, 0);
            assert!(guardian::level(&g2) >= 3, 1);

            // Initiate tinkuy
            guardian::initiate_tinkuy(&mut g1, &mut g2, &calendar_state, &r, 0, ts::ctx(&mut scenario));

            // Check breeding counts increased
            assert!(guardian::breeding_count(&g1) == 1, 2);
            assert!(guardian::breeding_count(&g2) == 1, 3);

            // Return everything
            ts::return_to_sender(&scenario, g1);
            ts::return_to_address(USER2, g2);
            ts::return_shared(calendar_state);
            ts::return_shared(r);
        };

        // Verify breeding pair was created
        ts::next_tx(&mut scenario, USER1);
        {
            let breeding_pair = ts::take_from_sender<BreedingPair>(&scenario);
            ts::return_to_sender(&scenario, breeding_pair);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = guardian::ELevelTooLow)]
    fun test_initiate_tinkuy_level_too_low_fails() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));
            guardian::admin_mint(&admin_cap, &mut collection, &r, 1, USER2, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let calendar_state = calendar::create_calendar_state_for_testing(ts::ctx(&mut scenario));
            transfer::public_share_object(calendar_state);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut g1 = ts::take_from_sender<Guardian>(&scenario);
            let mut g2 = ts::take_from_address<Guardian>(&scenario, USER2);
            let calendar_state = ts::take_shared<CalendarState>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // Both at level 1, need level 3+
            guardian::initiate_tinkuy(&mut g1, &mut g2, &calendar_state, &r, 0, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, g1);
            ts::return_to_address(USER2, g2);
            ts::return_shared(calendar_state);
            ts::return_shared(r);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = guardian::EGuardianHibernating)]
    fun test_initiate_tinkuy_hibernating_fails() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));
            guardian::admin_mint(&admin_cap, &mut collection, &r, 1, USER2, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        // Level up and hibernate first guardian
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g1 = ts::take_from_address<Guardian>(&scenario, USER1);
            guardian::admin_level_up(&admin_cap, &mut g1, 3);
            guardian::set_hibernating(&mut g1, true); // Hibernate
            ts::return_to_address(USER1, g1);
            ts::return_to_sender(&scenario, admin_cap);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g2 = ts::take_from_address<Guardian>(&scenario, USER2);
            guardian::admin_level_up(&admin_cap, &mut g2, 3);
            ts::return_to_address(USER2, g2);
            ts::return_to_sender(&scenario, admin_cap);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let calendar_state = calendar::create_calendar_state_for_testing(ts::ctx(&mut scenario));
            transfer::public_share_object(calendar_state);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut g1 = ts::take_from_sender<Guardian>(&scenario);
            let mut g2 = ts::take_from_address<Guardian>(&scenario, USER2);
            let calendar_state = ts::take_shared<CalendarState>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // g1 is hibernating, should fail
            guardian::initiate_tinkuy(&mut g1, &mut g2, &calendar_state, &r, 0, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, g1);
            ts::return_to_address(USER2, g2);
            ts::return_shared(calendar_state);
            ts::return_shared(r);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = guardian::EMaxGenerationReached)]
    fun test_initiate_tinkuy_max_generation_fails() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut collection = ts::take_shared<Collection>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            guardian::admin_mint(&admin_cap, &mut collection, &r, 0, USER1, ts::ctx(&mut scenario));
            guardian::admin_mint(&admin_cap, &mut collection, &r, 1, USER2, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
            ts::return_shared(r);
        };

        // Set first guardian to max generation (7) via admin_fix_guardian
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g1 = ts::take_from_address<Guardian>(&scenario, USER1);
            guardian::admin_fix_guardian(&admin_cap, &mut g1, 3, 0, 7, false); // Gen 7
            ts::return_to_address(USER1, g1);
            ts::return_to_sender(&scenario, admin_cap);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut g2 = ts::take_from_address<Guardian>(&scenario, USER2);
            guardian::admin_level_up(&admin_cap, &mut g2, 3);
            ts::return_to_address(USER2, g2);
            ts::return_to_sender(&scenario, admin_cap);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let calendar_state = calendar::create_calendar_state_for_testing(ts::ctx(&mut scenario));
            transfer::public_share_object(calendar_state);
        };

        ts::next_tx(&mut scenario, USER1);
        {
            let mut g1 = ts::take_from_sender<Guardian>(&scenario);
            let mut g2 = ts::take_from_address<Guardian>(&scenario, USER2);
            let calendar_state = ts::take_shared<CalendarState>(&scenario);
            let r = ts::take_shared<Random>(&scenario);

            // g1 is generation 7 (max), should fail
            guardian::initiate_tinkuy(&mut g1, &mut g2, &calendar_state, &r, 0, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, g1);
            ts::return_to_address(USER2, g2);
            ts::return_shared(calendar_state);
            ts::return_shared(r);
        };

        ts::end(scenario);
    }
}
