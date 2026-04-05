/// Protocol Treasury Tests - Comprehensive unit tests
#[test_only]
#[allow(unused_const)]
module pachamama::protocol_treasury_tests {
    use sui::test_scenario::{Self as ts, Scenario};
    use sui::coin::{Self};
    use sui::sui::SUI;
    use pachamama::protocol_treasury::{Self, ProtocolTreasury, TreasuryAdminCap};

    const ADMIN: address = @0xAD;
    const USER: address = @0x1;

    // ===== Setup Helper =====

    fun setup_test(): Scenario {
        let mut scenario = ts::begin(ADMIN);
        {
            let (treasury, admin_cap) = protocol_treasury::create_treasury_for_testing(
                ts::ctx(&mut scenario)
            );
            protocol_treasury::share_treasury_for_testing(treasury);
            transfer::public_transfer(admin_cap, ADMIN);
        };
        scenario
    }

    // ===== Treasury Creation Tests =====

    #[test]
    fun test_create_treasury() {
        let mut scenario = ts::begin(ADMIN);
        {
            let (treasury, admin_cap) = protocol_treasury::create_treasury_for_testing(
                ts::ctx(&mut scenario)
            );

            // Check initial state
            assert!(protocol_treasury::sui_balance(&treasury) == 0, 0);
            assert!(protocol_treasury::total_sui_collected(&treasury) == 0, 1);
            assert!(protocol_treasury::total_sui_withdrawn(&treasury) == 0, 2);
            assert!(protocol_treasury::marketplace_fee_bps(&treasury) == 100, 3);
            assert!(protocol_treasury::kawsay_fee_bps(&treasury) == 100, 4);

            // Clean up
            protocol_treasury::share_treasury_for_testing(treasury);
            transfer::public_transfer(admin_cap, ADMIN);
        };
        ts::end(scenario);
    }

    // ===== Fee Calculation Tests =====

    #[test]
    fun test_calculate_protocol_fee_1_percent() {
        // 1% of 1 SUI = 0.01 SUI
        let fee = protocol_treasury::calculate_protocol_fee(1_000_000_000, 100);
        assert!(fee == 10_000_000, 0);
    }

    #[test]
    fun test_calculate_protocol_fee_large_amount() {
        // 1% of 100 SUI = 1 SUI
        let fee = protocol_treasury::calculate_protocol_fee(100_000_000_000, 100);
        assert!(fee == 1_000_000_000, 0);
    }

    #[test]
    fun test_calculate_protocol_fee_2_percent() {
        // 2% of 1 SUI = 0.02 SUI
        let fee = protocol_treasury::calculate_protocol_fee(1_000_000_000, 200);
        assert!(fee == 20_000_000, 0);
    }

    #[test]
    fun test_calculate_protocol_fee_5_percent() {
        // 5% of 10 SUI = 0.5 SUI
        let fee = protocol_treasury::calculate_protocol_fee(10_000_000_000, 500);
        assert!(fee == 500_000_000, 0);
    }

    #[test]
    fun test_calculate_protocol_fee_zero_amount() {
        // 1% of 0 = 0
        let fee = protocol_treasury::calculate_protocol_fee(0, 100);
        assert!(fee == 0, 0);
    }

    #[test]
    fun test_calculate_protocol_fee_zero_bps() {
        // 0% of any amount = 0
        let fee = protocol_treasury::calculate_protocol_fee(1_000_000_000, 0);
        assert!(fee == 0, 0);
    }

    #[test]
    fun test_calculate_protocol_fee_small_amount() {
        // 1% of 0.001 SUI = 0.00001 SUI = 10000 MIST
        let fee = protocol_treasury::calculate_protocol_fee(1_000_000, 100);
        assert!(fee == 10_000, 0);
    }

    #[test]
    fun test_fee_calculation_precision() {
        // Test precision with various amounts
        // 1.5% of 1000 SUI = 15 SUI
        let fee = protocol_treasury::calculate_protocol_fee(1_000_000_000_000, 150);
        assert!(fee == 15_000_000_000, 0);
    }

    #[test]
    fun test_fee_calculation_rounding() {
        // 1% of 99 MIST = 0 (truncated, not 0.99)
        let fee = protocol_treasury::calculate_protocol_fee(99, 100);
        assert!(fee == 0, 0);

        // 1% of 100 MIST = 1 MIST
        let fee2 = protocol_treasury::calculate_protocol_fee(100, 100);
        assert!(fee2 == 1, 0);
    }

    #[test]
    fun test_fee_max_bps() {
        // 100% of 1 SUI = 1 SUI
        let fee = protocol_treasury::calculate_protocol_fee(1_000_000_000, 10_000);
        assert!(fee == 1_000_000_000, 0);
    }

    // ===== View Functions Tests =====

    #[test]
    fun test_protocol_fee_bps_constant() {
        // Default protocol fee should be 100 bps (1%)
        assert!(protocol_treasury::protocol_fee_bps() == 100, 0);
    }

    // ===== Marketplace Fee Tests =====

    #[test]
    fun test_calculate_marketplace_fee() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            let treasury = ts::take_shared<ProtocolTreasury>(&scenario);

            // 1% of 10 SUI = 0.1 SUI
            let fee = protocol_treasury::calculate_marketplace_fee(&treasury, 10_000_000_000);
            assert!(fee == 100_000_000, 0);

            // 1% of 1 SUI = 0.01 SUI
            let fee2 = protocol_treasury::calculate_marketplace_fee(&treasury, 1_000_000_000);
            assert!(fee2 == 10_000_000, 1);

            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    // ===== Kawsay Fee Tests =====

    #[test]
    fun test_calculate_kawsay_fee() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            let treasury = ts::take_shared<ProtocolTreasury>(&scenario);

            // 1% of 100 KAWSAY = 1 KAWSAY
            let fee = protocol_treasury::calculate_kawsay_fee(&treasury, 100_000_000_000);
            assert!(fee == 1_000_000_000, 0);

            // 1% of 10 KAWSAY = 0.1 KAWSAY
            let fee2 = protocol_treasury::calculate_kawsay_fee(&treasury, 10_000_000_000);
            assert!(fee2 == 100_000_000, 1);

            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    // ===== Deposit Tests =====

    #[test]
    fun test_deposit_sui() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, USER);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);

            // Deposit 1 SUI
            let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
            protocol_treasury::deposit_sui(&mut treasury, payment, b"marketplace");

            assert!(protocol_treasury::sui_balance(&treasury) == 1_000_000_000, 0);
            assert!(protocol_treasury::total_sui_collected(&treasury) == 1_000_000_000, 1);

            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_deposit_sui_multiple() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, USER);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);

            // Deposit 1 SUI
            let payment1 = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
            protocol_treasury::deposit_sui(&mut treasury, payment1, b"marketplace");

            // Deposit another 2 SUI
            let payment2 = coin::mint_for_testing<SUI>(2_000_000_000, ts::ctx(&mut scenario));
            protocol_treasury::deposit_sui(&mut treasury, payment2, b"kawsay_fee");

            assert!(protocol_treasury::sui_balance(&treasury) == 3_000_000_000, 0);
            assert!(protocol_treasury::total_sui_collected(&treasury) == 3_000_000_000, 1);

            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 2)] // EZeroAmount
    fun test_deposit_zero_fails() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, USER);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);

            // Try to deposit 0 SUI - should fail
            let payment = coin::mint_for_testing<SUI>(0, ts::ctx(&mut scenario));
            protocol_treasury::deposit_sui(&mut treasury, payment, b"test");

            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    // ===== Withdrawal Tests =====

    #[test]
    fun test_withdraw_sui() {
        let mut scenario = setup_test();

        // First deposit some SUI
        ts::next_tx(&mut scenario, USER);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let payment = coin::mint_for_testing<SUI>(5_000_000_000, ts::ctx(&mut scenario));
            protocol_treasury::deposit_sui(&mut treasury, payment, b"test");
            ts::return_shared(treasury);
        };

        // Then withdraw
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let admin_cap = ts::take_from_sender<TreasuryAdminCap>(&scenario);

            let withdrawn = protocol_treasury::withdraw_sui(
                &mut treasury,
                &admin_cap,
                2_000_000_000,
                ts::ctx(&mut scenario)
            );

            assert!(coin::value(&withdrawn) == 2_000_000_000, 0);
            assert!(protocol_treasury::sui_balance(&treasury) == 3_000_000_000, 1);
            assert!(protocol_treasury::total_sui_withdrawn(&treasury) == 2_000_000_000, 2);

            coin::burn_for_testing(withdrawn);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 1)] // EInsufficientBalance
    fun test_withdraw_insufficient_balance() {
        let mut scenario = setup_test();

        // Deposit 1 SUI
        ts::next_tx(&mut scenario, USER);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
            protocol_treasury::deposit_sui(&mut treasury, payment, b"test");
            ts::return_shared(treasury);
        };

        // Try to withdraw 2 SUI - should fail
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let admin_cap = ts::take_from_sender<TreasuryAdminCap>(&scenario);

            let withdrawn = protocol_treasury::withdraw_sui(
                &mut treasury,
                &admin_cap,
                2_000_000_000,
                ts::ctx(&mut scenario)
            );

            coin::burn_for_testing(withdrawn);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 2)] // EZeroAmount
    fun test_withdraw_zero_fails() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let admin_cap = ts::take_from_sender<TreasuryAdminCap>(&scenario);

            let withdrawn = protocol_treasury::withdraw_sui(
                &mut treasury,
                &admin_cap,
                0,
                ts::ctx(&mut scenario)
            );

            coin::burn_for_testing(withdrawn);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    // ===== Update Fees Tests =====

    #[test]
    fun test_update_fees() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let admin_cap = ts::take_from_sender<TreasuryAdminCap>(&scenario);

            // Update to 2% marketplace, 3% kawsay
            protocol_treasury::update_fees(&mut treasury, &admin_cap, 200, 300);

            assert!(protocol_treasury::marketplace_fee_bps(&treasury) == 200, 0);
            assert!(protocol_treasury::kawsay_fee_bps(&treasury) == 300, 1);

            // Verify new fees are applied in calculations
            let marketplace_fee = protocol_treasury::calculate_marketplace_fee(&treasury, 1_000_000_000);
            assert!(marketplace_fee == 20_000_000, 2); // 2% of 1 SUI

            let kawsay_fee = protocol_treasury::calculate_kawsay_fee(&treasury, 1_000_000_000);
            assert!(kawsay_fee == 30_000_000, 3); // 3% of 1 SUI

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_update_fees_to_zero() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let admin_cap = ts::take_from_sender<TreasuryAdminCap>(&scenario);

            // Update to 0% (no fees)
            protocol_treasury::update_fees(&mut treasury, &admin_cap, 0, 0);

            assert!(protocol_treasury::marketplace_fee_bps(&treasury) == 0, 0);
            assert!(protocol_treasury::kawsay_fee_bps(&treasury) == 0, 1);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_update_fees_max_allowed() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let admin_cap = ts::take_from_sender<TreasuryAdminCap>(&scenario);

            // Update to max 5% each (500 bps)
            protocol_treasury::update_fees(&mut treasury, &admin_cap, 500, 500);

            assert!(protocol_treasury::marketplace_fee_bps(&treasury) == 500, 0);
            assert!(protocol_treasury::kawsay_fee_bps(&treasury) == 500, 1);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 3)] // EInvalidPercentage
    fun test_update_fees_exceeds_max_marketplace() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let admin_cap = ts::take_from_sender<TreasuryAdminCap>(&scenario);

            // Try to set 6% marketplace fee - should fail (max is 5%)
            protocol_treasury::update_fees(&mut treasury, &admin_cap, 600, 100);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 3)] // EInvalidPercentage
    fun test_update_fees_exceeds_max_kawsay() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let admin_cap = ts::take_from_sender<TreasuryAdminCap>(&scenario);

            // Try to set 6% kawsay fee - should fail (max is 5%)
            protocol_treasury::update_fees(&mut treasury, &admin_cap, 100, 600);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    // ===== View Functions Comprehensive Tests =====

    #[test]
    fun test_view_functions_after_operations() {
        let mut scenario = setup_test();

        // Deposit
        ts::next_tx(&mut scenario, USER);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let payment = coin::mint_for_testing<SUI>(10_000_000_000, ts::ctx(&mut scenario));
            protocol_treasury::deposit_sui(&mut treasury, payment, b"test");
            ts::return_shared(treasury);
        };

        // Withdraw
        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut treasury = ts::take_shared<ProtocolTreasury>(&scenario);
            let admin_cap = ts::take_from_sender<TreasuryAdminCap>(&scenario);

            let withdrawn = protocol_treasury::withdraw_sui(
                &mut treasury,
                &admin_cap,
                3_000_000_000,
                ts::ctx(&mut scenario)
            );

            // Check all view functions
            assert!(protocol_treasury::sui_balance(&treasury) == 7_000_000_000, 0);
            assert!(protocol_treasury::total_sui_collected(&treasury) == 10_000_000_000, 1);
            assert!(protocol_treasury::total_sui_withdrawn(&treasury) == 3_000_000_000, 2);
            assert!(protocol_treasury::marketplace_fee_bps(&treasury) == 100, 3);
            assert!(protocol_treasury::kawsay_fee_bps(&treasury) == 100, 4);

            coin::burn_for_testing(withdrawn);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }
}
