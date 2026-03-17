/// Guardian Tests - Unit tests for the Guardian module
#[test_only]
module pachamama::guardian_tests {
    use sui::test_scenario::{Self as ts, Scenario};
    use pachamama::guardian::{Self, Guardian, Collection, AdminCap};
    use pachamama::numbers;

    // Test addresses
    const ADMIN: address = @0xAD;
    const USER1: address = @0x1;

    // ===== Helper Functions =====

    fun setup_test(): Scenario {
        let mut scenario = ts::begin(ADMIN);
        {
            guardian::init_for_testing(ts::ctx(&mut scenario));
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

            guardian::admin_mint(
                &admin_cap,
                &mut collection,
                0, // ALTUS lineage
                USER1,
                ts::ctx(&mut scenario)
            );

            assert!(guardian::current_supply(&collection) == 1, 0);
            assert!(guardian::altus_minted(&collection) == 1, 1);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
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

            // ALTUS (0)
            guardian::admin_mint(&admin_cap, &mut collection, 0, USER1, ts::ctx(&mut scenario));
            // UMBRA (1)
            guardian::admin_mint(&admin_cap, &mut collection, 1, USER1, ts::ctx(&mut scenario));
            // IGNIS (2)
            guardian::admin_mint(&admin_cap, &mut collection, 2, USER1, ts::ctx(&mut scenario));
            // LOTUS (3)
            guardian::admin_mint(&admin_cap, &mut collection, 3, USER1, ts::ctx(&mut scenario));
            // AMARU (4)
            guardian::admin_mint(&admin_cap, &mut collection, 4, USER1, ts::ctx(&mut scenario));

            assert!(guardian::current_supply(&collection) == 5, 0);
            assert!(guardian::altus_minted(&collection) == 1, 1);
            assert!(guardian::umbra_minted(&collection) == 1, 2);
            assert!(guardian::ignis_minted(&collection) == 1, 3);
            assert!(guardian::lotus_minted(&collection) == 1, 4);
            assert!(guardian::amaru_minted(&collection) == 1, 5);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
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

            guardian::admin_mint(&admin_cap, &mut collection, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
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

            guardian::admin_mint(&admin_cap, &mut collection, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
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

            guardian::admin_mint(&admin_cap, &mut collection, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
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

            guardian::admin_mint(&admin_cap, &mut collection, 0, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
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

            // Lineage 5 is invalid (only 0-4 exist)
            guardian::admin_mint(&admin_cap, &mut collection, 5, USER1, ts::ctx(&mut scenario));

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(collection);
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
}
