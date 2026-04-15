/// Rebirth Service Tests - Tests for KAWSAY minting integration in rebirth
#[test_only]
#[allow(unused_use, unused_const)]
module pachamama::rebirth_service_tests {
    use sui::test_scenario::{Self as ts};
    use sui::coin;
    use sui::clock::{Self, Clock};
    use pachamama::kawsay::{Self, KAWSAY, KawsayTreasury};
    use pachamama::rebirth::{Self, RebirthState};
    use pachamama::rebirth_service;

    const ADMIN: address = @0xAD;
    const USER1: address = @0x1;

    // ===== Process Final Offering with KAWSAY Tests =====

    #[test]
    fun test_process_final_offering_mints_kawsay() {
        let mut scenario = ts::begin(ADMIN);
        {
            kawsay::init_for_testing(ts::ctx(&mut scenario));
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };

        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        // Process a final offering - this should mint KAWSAY
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<RebirthState>(&scenario);
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            rebirth_service::process_final_offering_with_kawsay(
                &mut state,
                &mut treasury,
                guardian_id,
                0, // ALTUS lineage
                3, // Level 3
                1, // 1 Tinkuy completed
                50, // 50 affirmations
                100, // NFT #100
                false, // not eclipse
                false, // not full moon
                9999, // random seed (no rebirth)
                &clock,
                ts::ctx(&mut scenario)
            );

            // Level 3 should release 100 KAWSAY * 3 = 300 KAWSAY (in base units: 300_000_000_000)
            assert!(kawsay::total_minted(&treasury) == 300_000_000_000, 0);

            ts::return_shared(state);
            ts::return_shared(treasury);
        };

        // Check that USER1 received the minted KAWSAY
        ts::next_tx(&mut scenario, USER1);
        {
            let kawsay_coin = ts::take_from_sender<coin::Coin<KAWSAY>>(&scenario);
            assert!(coin::value(&kawsay_coin) == 300_000_000_000, 1);
            // Clean up by burning
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            kawsay::burn_for_action(&mut treasury, kawsay_coin, 0, b"test_cleanup", ts::ctx(&mut scenario));
            ts::return_shared(treasury);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_process_death_mints_kawsay_half() {
        let mut scenario = ts::begin(ADMIN);
        {
            kawsay::init_for_testing(ts::ctx(&mut scenario));
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };

        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        // Process a death - deaths release half KAWSAY
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<RebirthState>(&scenario);
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            rebirth_service::process_death_with_kawsay(
                &mut state,
                &mut treasury,
                guardian_id,
                0, // ALTUS lineage
                4, // Level 4
                200, // 200 affirmations
                200, // NFT #200
                0, // death type
                false, // not eclipse
                false, // not full moon
                5000, // random seed
                &clock,
                ts::ctx(&mut scenario)
            );

            // Level 4: 100 * 4 = 400 KAWSAY, / 2 for death = 200 KAWSAY (in base units: 200_000_000_000)
            assert!(kawsay::total_minted(&treasury) == 200_000_000_000, 0);

            ts::return_shared(state);
            ts::return_shared(treasury);
        };

        // Check that USER1 received the minted KAWSAY
        ts::next_tx(&mut scenario, USER1);
        {
            let kawsay_coin = ts::take_from_sender<coin::Coin<KAWSAY>>(&scenario);
            assert!(coin::value(&kawsay_coin) == 200_000_000_000, 1);
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            kawsay::burn_for_action(&mut treasury, kawsay_coin, 0, b"test_cleanup", ts::ctx(&mut scenario));
            ts::return_shared(treasury);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_process_final_offering_increments_stats() {
        let mut scenario = ts::begin(ADMIN);
        {
            kawsay::init_for_testing(ts::ctx(&mut scenario));
            rebirth::init_for_testing(ts::ctx(&mut scenario));
        };

        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        // Process final offering
        ts::next_tx(&mut scenario, USER1);
        {
            let mut state = ts::take_shared<RebirthState>(&scenario);
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            let guardian_id = object::id_from_address(@0x100);

            rebirth_service::process_final_offering_with_kawsay(
                &mut state,
                &mut treasury,
                guardian_id,
                0, // ALTUS
                3, // Level 3
                1, // 1 Tinkuy
                50,
                100,
                false,
                false,
                9999,
                &clock,
                ts::ctx(&mut scenario)
            );

            // Verify rebirth stats were updated
            let (total_offerings, _, _, _, _, _, _) = rebirth::get_state_stats(&state);
            assert!(total_offerings == 1, 0);

            ts::return_shared(state);
            ts::return_shared(treasury);
        };

        // Clean up minted KAWSAY
        ts::next_tx(&mut scenario, USER1);
        {
            let kawsay_coin = ts::take_from_sender<coin::Coin<KAWSAY>>(&scenario);
            let mut treasury = ts::take_shared<KawsayTreasury>(&scenario);
            kawsay::burn_for_action(&mut treasury, kawsay_coin, 0, b"test_cleanup", ts::ctx(&mut scenario));
            ts::return_shared(treasury);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }
}