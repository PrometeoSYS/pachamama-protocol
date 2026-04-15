/// Breeding Service Tests - Tests for KAWSAY payment integration in breeding
#[test_only]
#[allow(unused_use, unused_const, unused_let_mut)]
module pachamama::breeding_service_tests {
    use sui::test_scenario::{Self as ts};
    use sui::coin;
    use pachamama::kawsay::{Self, KAWSAY, KawsayTreasury};
    use pachamama::breeding;
    use pachamama::breeding_service;

    const ADMIN: address = @0xAD;
    const USER1: address = @0x1;

    // Ritual costs (must match breeding.move)
    const RITUAL_COST_PACHAMAMA: u64 = 250_000_000_000;  // 250 KAWSAY

    // ===== Create Breeding Pair with KAWSAY Tests =====

    #[test]
    fun test_create_breeding_pair_with_kawsay_exact_payment() {
        let mut scenario = ts::begin(ADMIN);
        {
            kawsay::init_for_testing(ts::ctx(&mut scenario));
        };

        // Mint KAWSAY for payment
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            let kawsay_payment = kawsay::mint(
                &mut treasury,
                RITUAL_COST_PACHAMAMA, // Exact payment
                USER1,
                b"test",
                ts::ctx(&mut scenario)
            );
            transfer::public_transfer(kawsay_payment, USER1);
            ts::return_shared(treasury);
        };

        // Create breeding pair with KAWSAY payment
        ts::next_tx(&mut scenario, USER1);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            let mut kawsay_payment = ts::take_from_sender<coin::Coin<KAWSAY>>(&scenario);

            let parent1_id = object::id_from_address(@0x100);
            let parent2_id = object::id_from_address(@0x200);
            let parent1_dna = vector::empty<u8>();
            let parent2_dna = vector::empty<u8>();
            let parent1_memory = option::none<breeding::AncestralMemory>();
            let parent2_memory = option::none<breeding::AncestralMemory>();

            let pair = breeding_service::create_breeding_pair_with_kawsay(
                parent1_id,
                parent2_id,
                0, // ALTUS
                1, // UMBRA
                0, // G0
                0, // G0
                2, // Full moon
                1, // Summer
                12345, // seed
                1, // RITUAL_PACHAMAMA
                kawsay_payment,
                &parent1_dna,
                &parent2_dna,
                &parent1_memory,
                &parent2_memory,
                &mut treasury,
                ts::ctx(&mut scenario)
            );

            // Verify KAWSAY was burned (exact amount)
            assert!(kawsay::total_burned(&treasury) == RITUAL_COST_PACHAMAMA, 0);

            // Transfer BreedingPair to clean up (it has key+store, no drop)
            transfer::public_transfer(pair, USER1);
            ts::return_shared(treasury);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_create_breeding_pair_with_kawsay_overpayment_refund() {
        let mut scenario = ts::begin(ADMIN);
        {
            kawsay::init_for_testing(ts::ctx(&mut scenario));
        };

        // Mint more KAWSAY than needed
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            let kawsay_payment = kawsay::mint(
                &mut treasury,
                RITUAL_COST_PACHAMAMA + 100_000_000_000, // 350 KAWSAY (overpaying by 100)
                USER1,
                b"test",
                ts::ctx(&mut scenario)
            );
            transfer::public_transfer(kawsay_payment, USER1);
            ts::return_shared(treasury);
        };

        // Create breeding pair - should refund excess
        ts::next_tx(&mut scenario, USER1);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            let mut kawsay_payment = ts::take_from_sender<coin::Coin<KAWSAY>>(&scenario);

            let parent1_id = object::id_from_address(@0x100);
            let parent2_id = object::id_from_address(@0x200);
            let parent1_dna = vector::empty<u8>();
            let parent2_dna = vector::empty<u8>();
            let parent1_memory = option::none<breeding::AncestralMemory>();
            let parent2_memory = option::none<breeding::AncestralMemory>();

            let pair = breeding_service::create_breeding_pair_with_kawsay(
                parent1_id,
                parent2_id,
                0, // ALTUS
                1, // UMBRA
                0, // G0
                0, // G0
                2, // Full moon
                1, // Summer
                12345, // seed
                1, // RITUAL_PACHAMAMA
                kawsay_payment,
                &parent1_dna,
                &parent2_dna,
                &parent1_memory,
                &parent2_memory,
                &mut treasury,
                ts::ctx(&mut scenario)
            );

            // Verify only the ritual cost was burned
            assert!(kawsay::total_burned(&treasury) == RITUAL_COST_PACHAMAMA, 0);

            transfer::public_transfer(pair, USER1);
            ts::return_shared(treasury);
        };

        // Check that USER1 received refund (overpayment)
        ts::next_tx(&mut scenario, USER1);
        {
            let refund = ts::take_from_sender<coin::Coin<KAWSAY>>(&scenario);
            // The refund should be the overpayment amount
            assert!(coin::value(&refund) == 100_000_000_000, 1);
            // Burn the refund to clean up
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            kawsay::burn_for_action(&mut treasury, refund, 0, b"test_cleanup", ts::ctx(&mut scenario));
            ts::return_shared(treasury);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_create_breeding_pair_with_kawsay_none_ritual_refund() {
        let mut scenario = ts::begin(ADMIN);
        {
            kawsay::init_for_testing(ts::ctx(&mut scenario));
        };

        // Mint some KAWSAY
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            let kawsay_payment = kawsay::mint(
                &mut treasury,
                500_000_000_000, // 500 KAWSAY
                USER1,
                b"test",
                ts::ctx(&mut scenario)
            );
            transfer::public_transfer(kawsay_payment, USER1);
            ts::return_shared(treasury);
        };

        // Create breeding pair with RITUAL_NONE (0) - full refund expected
        ts::next_tx(&mut scenario, USER1);
        {
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            let kawsay_payment = ts::take_from_sender<coin::Coin<KAWSAY>>(&scenario);

            let parent1_id = object::id_from_address(@0x100);
            let parent2_id = object::id_from_address(@0x200);
            let parent1_dna = vector::empty<u8>();
            let parent2_dna = vector::empty<u8>();
            let parent1_memory = option::none<breeding::AncestralMemory>();
            let parent2_memory = option::none<breeding::AncestralMemory>();

            let pair = breeding_service::create_breeding_pair_with_kawsay(
                parent1_id,
                parent2_id,
                0, // ALTUS
                1, // UMBRA
                0, // G0
                0, // G0
                2, // Full moon
                1, // Summer
                12345, // seed
                0, // RITUAL_NONE - no cost
                kawsay_payment,
                &parent1_dna,
                &parent2_dna,
                &parent1_memory,
                &parent2_memory,
                &mut treasury,
                ts::ctx(&mut scenario)
            );

            // No KAWSAY should be burned for RITUAL_NONE
            assert!(kawsay::total_burned(&treasury) == 0, 0);

            transfer::public_transfer(pair, USER1);
            ts::return_shared(treasury);
        };

        // Check full refund was returned to USER1
        ts::next_tx(&mut scenario, USER1);
        {
            let refund = ts::take_from_sender<coin::Coin<KAWSAY>>(&scenario);
            assert!(coin::value(&refund) == 500_000_000_000, 1);
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            kawsay::burn_for_action(&mut treasury, refund, 0, b"test_cleanup", ts::ctx(&mut scenario));
            ts::return_shared(treasury);
        };

        ts::end(scenario);
    }

}