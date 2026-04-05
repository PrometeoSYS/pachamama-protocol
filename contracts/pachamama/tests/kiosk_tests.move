/// Kiosk Tests - Comprehensive unit tests for marketplace
#[test_only]
#[allow(unused_const)]
module pachamama::kiosk_tests {
    use sui::test_scenario::{Self as ts, Scenario};
    use sui::coin::{Self};
    use sui::sui::SUI;
    use pachamama::kiosk::{Self, RoyaltyTreasury};
    use pachamama::ownership_history;

    const ADMIN: address = @0xAD;
    const USER: address = @0x1;

    // ===== Setup Helpers =====

    fun setup_test(): Scenario {
        let mut scenario = ts::begin(ADMIN);
        {
            let treasury = kiosk::create_treasury_for_testing(ts::ctx(&mut scenario));
            kiosk::share_treasury_for_testing(treasury);
        };
        scenario
    }

    // ===== Treasury Creation Tests =====

    #[test]
    fun test_create_treasury() {
        let mut scenario = ts::begin(ADMIN);
        {
            let treasury = kiosk::create_treasury_for_testing(ts::ctx(&mut scenario));

            // Check initial state
            assert!(kiosk::treasury_balance(&treasury) == 0, 0);
            assert!(kiosk::total_collected(&treasury) == 0, 1);
            assert!(kiosk::total_distributed(&treasury) == 0, 2);
            assert!(kiosk::distribution_count(&treasury) == 0, 3);

            kiosk::share_treasury_for_testing(treasury);
        };
        ts::end(scenario);
    }

    // ===== Fee Calculation Tests =====

    #[test]
    fun test_calculate_royalty_basic() {
        // 2% royalty on 1 SUI sale
        let royalty = kiosk::calculate_royalty(1_000_000_000);
        assert!(royalty == 20_000_000, 0); // 0.02 SUI

        // 2% royalty on 10 SUI sale
        let royalty2 = kiosk::calculate_royalty(10_000_000_000);
        assert!(royalty2 == 200_000_000, 1); // 0.2 SUI

        // 2% royalty on 100 SUI sale
        let royalty3 = kiosk::calculate_royalty(100_000_000_000);
        assert!(royalty3 == 2_000_000_000, 2); // 2 SUI
    }

    #[test]
    fun test_calculate_royalty_minimum() {
        // Very small sale should use minimum royalty
        let royalty = kiosk::calculate_royalty(10_000_000); // 0.01 SUI
        // 2% of 0.01 SUI = 200,000 MIST which is less than minimum (1,000,000)
        // So minimum should apply
        assert!(royalty == 1_000_000, 0); // min 0.001 SUI
    }

    #[test]
    fun test_calculate_protocol_fee_basic() {
        // 1% protocol fee on 1 SUI sale
        let fee = kiosk::calculate_protocol_fee(1_000_000_000);
        assert!(fee == 10_000_000, 0); // 0.01 SUI

        // 1% protocol fee on 10 SUI sale
        let fee2 = kiosk::calculate_protocol_fee(10_000_000_000);
        assert!(fee2 == 100_000_000, 1); // 0.1 SUI
    }

    #[test]
    fun test_calculate_protocol_fee_minimum() {
        // Very small sale should use minimum fee
        let fee = kiosk::calculate_protocol_fee(10_000_000); // 0.01 SUI
        // 1% of 0.01 SUI = 100,000 MIST which is less than minimum (1,000,000)
        assert!(fee == 1_000_000, 0); // min 0.001 SUI
    }

    #[test]
    fun test_calculate_total_fees() {
        // 1 SUI sale: 2% royalty + 1% protocol = 3% total
        let (royalty, protocol_fee) = kiosk::calculate_total_fees(1_000_000_000);
        assert!(royalty == 20_000_000, 0); // 0.02 SUI
        assert!(protocol_fee == 10_000_000, 1); // 0.01 SUI

        // 100 SUI sale: 2% royalty + 1% protocol = 3% total
        let (royalty2, protocol_fee2) = kiosk::calculate_total_fees(100_000_000_000);
        assert!(royalty2 == 2_000_000_000, 2); // 2 SUI
        assert!(protocol_fee2 == 1_000_000_000, 3); // 1 SUI
    }

    // ===== Constants Tests =====

    #[test]
    fun test_royalty_bps() {
        // Creator royalty should be 200 bps (2%)
        assert!(kiosk::royalty_bps() == 200, 0);
    }

    #[test]
    fun test_protocol_fee_bps() {
        // Protocol fee should be 100 bps (1%)
        assert!(kiosk::protocol_fee_bps() == 100, 0);
    }

    #[test]
    fun test_total_fee_bps() {
        // Total should be 300 bps (3%)
        assert!(kiosk::total_fee_bps() == 300, 0);
    }

    #[test]
    fun test_min_royalty() {
        // Minimum royalty should be 0.001 SUI
        assert!(kiosk::min_royalty() == 1_000_000, 0);
    }

    #[test]
    fun test_min_protocol_fee() {
        // Minimum protocol fee should be 0.001 SUI
        assert!(kiosk::min_protocol_fee() == 1_000_000, 0);
    }

    #[test]
    fun test_royalty_percent() {
        // Human readable: 2%
        assert!(kiosk::royalty_percent() == 2, 0);
    }

    #[test]
    fun test_protocol_fee_percent() {
        // Human readable: 1%
        assert!(kiosk::protocol_fee_percent() == 1, 0);
    }

    // ===== Fee Ratio Tests =====

    #[test]
    fun test_fee_ratios_consistent() {
        // royalty_bps + protocol_fee_bps should equal total_fee_bps
        let total = (kiosk::royalty_bps() as u16) + (kiosk::protocol_fee_bps() as u16);
        assert!(total == kiosk::total_fee_bps(), 0);
    }

    #[test]
    fun test_fee_calculation_consistency() {
        let price = 50_000_000_000; // 50 SUI

        let (royalty, protocol) = kiosk::calculate_total_fees(price);
        let royalty_solo = kiosk::calculate_royalty(price);
        let protocol_solo = kiosk::calculate_protocol_fee(price);

        assert!(royalty == royalty_solo, 0);
        assert!(protocol == protocol_solo, 1);
    }

    // ===== Edge Cases =====

    #[test]
    fun test_calculate_fees_zero_price() {
        // Zero price should return minimums
        let royalty = kiosk::calculate_royalty(0);
        let fee = kiosk::calculate_protocol_fee(0);

        // 2% of 0 = 0, but minimum is 1,000,000
        assert!(royalty == 1_000_000, 0);
        assert!(fee == 1_000_000, 1);
    }

    #[test]
    fun test_calculate_fees_large_price() {
        // 1000 SUI sale
        let price = 1_000_000_000_000;
        let royalty = kiosk::calculate_royalty(price);
        let fee = kiosk::calculate_protocol_fee(price);

        // 2% of 1000 SUI = 20 SUI
        assert!(royalty == 20_000_000_000, 0);
        // 1% of 1000 SUI = 10 SUI
        assert!(fee == 10_000_000_000, 1);
    }

    // ===== Pending Distribution Tests =====

    #[test]
    fun test_create_pending_distribution() {
        let mut scenario = ts::begin(ADMIN);
        {
            let guardian_id = object::id_from_address(@0x123);
            let shares = vector::empty<ownership_history::RoyaltyShare>();

            let pending = kiosk::create_pending_distribution_for_testing(
                guardian_id,
                10_000_000_000, // 10 SUI
                200_000_000,    // 0.2 SUI royalty
                shares,
                ts::ctx(&mut scenario)
            );

            assert!(kiosk::pending_guardian_id(&pending) == guardian_id, 0);
            assert!(kiosk::pending_sale_price(&pending) == 10_000_000_000, 1);
            assert!(kiosk::pending_royalty_amount(&pending) == 200_000_000, 2);
            assert!(kiosk::pending_is_distributed(&pending) == false, 3);
            assert!(kiosk::pending_num_shares(&pending) == 0, 4);

            sui::test_utils::destroy(pending);
        };
        ts::end(scenario);
    }

    // ===== Treasury View Functions Tests =====

    #[test]
    fun test_treasury_view_functions() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            let treasury = ts::take_shared<RoyaltyTreasury>(&scenario);

            // All should be zero initially
            assert!(kiosk::treasury_balance(&treasury) == 0, 0);
            assert!(kiosk::total_collected(&treasury) == 0, 1);
            assert!(kiosk::total_distributed(&treasury) == 0, 2);
            assert!(kiosk::distribution_count(&treasury) == 0, 3);

            ts::return_shared(treasury);
        };
        ts::end(scenario);
    }

    // ===== Fee Calculation Boundary Tests =====

    #[test]
    fun test_royalty_at_minimum_threshold() {
        // Find the price where calculated royalty equals minimum
        // 2% of X = 1_000_000 => X = 50_000_000 (0.05 SUI)
        let threshold_price = 50_000_000;
        let royalty = kiosk::calculate_royalty(threshold_price);
        assert!(royalty == 1_000_000, 0); // exactly minimum

        // Just above threshold
        let royalty_above = kiosk::calculate_royalty(threshold_price + 1);
        assert!(royalty_above == 1_000_000, 1); // still minimum due to rounding

        // Well above threshold
        let royalty_high = kiosk::calculate_royalty(100_000_000); // 0.1 SUI
        assert!(royalty_high == 2_000_000, 2); // 2% of 0.1 SUI
    }

    #[test]
    fun test_protocol_fee_at_minimum_threshold() {
        // 1% of X = 1_000_000 => X = 100_000_000 (0.1 SUI)
        let threshold_price = 100_000_000;
        let fee = kiosk::calculate_protocol_fee(threshold_price);
        assert!(fee == 1_000_000, 0); // exactly minimum

        // Above threshold
        let fee_above = kiosk::calculate_protocol_fee(200_000_000); // 0.2 SUI
        assert!(fee_above == 2_000_000, 1); // 1% of 0.2 SUI
    }

    // ===== Stress Tests =====

    #[test]
    fun test_fee_calculation_large_numbers() {
        // 10,000 SUI sale
        let price = 10_000_000_000_000;
        let (royalty, protocol) = kiosk::calculate_total_fees(price);

        // 2% of 10,000 SUI = 200 SUI
        assert!(royalty == 200_000_000_000, 0);
        // 1% of 10,000 SUI = 100 SUI
        assert!(protocol == 100_000_000_000, 1);
    }

    #[test]
    fun test_fee_consistency_across_prices() {
        // Test various price points
        let prices = vector[
            1_000_000,      // 0.001 SUI
            10_000_000,     // 0.01 SUI
            100_000_000,    // 0.1 SUI
            1_000_000_000,  // 1 SUI
            10_000_000_000, // 10 SUI
        ];

        let mut i = 0;
        while (i < vector::length(&prices)) {
            let price = *vector::borrow(&prices, i);
            let (royalty, protocol) = kiosk::calculate_total_fees(price);

            // Both should always be at least minimum
            assert!(royalty >= kiosk::min_royalty(), i);
            assert!(protocol >= kiosk::min_protocol_fee(), i);

            i = i + 1;
        };
    }

    // ===== Kiosk Creation Tests =====

    #[test]
    fun test_create_kiosk() {
        let mut scenario = ts::begin(USER);
        {
            let (kiosk, cap) = kiosk::create_kiosk(ts::ctx(&mut scenario));

            // Transfer to user
            transfer::public_transfer(cap, USER);
            transfer::public_share_object(kiosk);
        };
        ts::end(scenario);
    }

    // ===== Pending Distribution View Functions =====

    #[test]
    fun test_pending_distribution_all_views() {
        let mut scenario = ts::begin(ADMIN);
        {
            let guardian_id = object::id_from_address(@0x456);
            let shares = vector::empty<ownership_history::RoyaltyShare>();

            let pending = kiosk::create_pending_distribution_for_testing(
                guardian_id,
                5_000_000_000, // 5 SUI
                100_000_000,   // 0.1 SUI royalty
                shares,
                ts::ctx(&mut scenario)
            );

            // Test all view functions
            assert!(kiosk::pending_guardian_id(&pending) == guardian_id, 0);
            assert!(kiosk::pending_sale_price(&pending) == 5_000_000_000, 1);
            assert!(kiosk::pending_royalty_amount(&pending) == 100_000_000, 2);
            assert!(!kiosk::pending_is_distributed(&pending), 3);
            assert!(kiosk::pending_num_shares(&pending) == 0, 4);

            sui::test_utils::destroy(pending);
        };
        ts::end(scenario);
    }

    // ===== Treasury State Tests =====

    #[test]
    fun test_treasury_after_setup() {
        let mut scenario = ts::begin(ADMIN);
        {
            // Create treasury
            let treasury = kiosk::create_treasury_for_testing(ts::ctx(&mut scenario));

            // Verify initial state
            assert!(kiosk::treasury_balance(&treasury) == 0, 0);
            assert!(kiosk::total_collected(&treasury) == 0, 1);
            assert!(kiosk::total_distributed(&treasury) == 0, 2);
            assert!(kiosk::distribution_count(&treasury) == 0, 3);

            kiosk::share_treasury_for_testing(treasury);
        };
        ts::end(scenario);
    }

    // ===== Constants Getters Comprehensive =====

    #[test]
    fun test_all_constants() {
        // Royalty
        assert!(kiosk::royalty_bps() == 200, 0);
        assert!(kiosk::royalty_percent() == 2, 1);
        assert!(kiosk::min_royalty() == 1_000_000, 2);

        // Protocol fee
        assert!(kiosk::protocol_fee_bps() == 100, 3);
        assert!(kiosk::protocol_fee_percent() == 1, 4);
        assert!(kiosk::min_protocol_fee() == 1_000_000, 5);

        // Total
        assert!(kiosk::total_fee_bps() == 300, 6);
    }

    // ===== Fee Calculation Edge Cases =====

    #[test]
    fun test_royalty_exactly_at_minimum() {
        // Price where 2% equals exactly 1_000_000 MIST
        // 2% of 50_000_000 = 1_000_000
        let royalty = kiosk::calculate_royalty(50_000_000);
        assert!(royalty == 1_000_000, 0);
    }

    #[test]
    fun test_royalty_just_above_minimum() {
        // Price where 2% is just above minimum
        // 2% of 51_000_000 = 1_020_000 > 1_000_000
        let royalty = kiosk::calculate_royalty(51_000_000);
        assert!(royalty == 1_020_000, 0);
    }

    #[test]
    fun test_protocol_fee_exactly_at_minimum() {
        // Price where 1% equals exactly 1_000_000 MIST
        // 1% of 100_000_000 = 1_000_000
        let fee = kiosk::calculate_protocol_fee(100_000_000);
        assert!(fee == 1_000_000, 0);
    }

    #[test]
    fun test_protocol_fee_just_above_minimum() {
        // Price where 1% is just above minimum
        // 1% of 101_000_000 = 1_010_000 > 1_000_000
        let fee = kiosk::calculate_protocol_fee(101_000_000);
        assert!(fee == 1_010_000, 0);
    }

    // ===== Multiple Price Point Tests =====

    #[test]
    fun test_fees_at_various_prices() {
        // 0.5 SUI
        let (r1, p1) = kiosk::calculate_total_fees(500_000_000);
        assert!(r1 == 10_000_000, 0); // 2%
        assert!(p1 == 5_000_000, 1);  // 1%

        // 5 SUI
        let (r2, p2) = kiosk::calculate_total_fees(5_000_000_000);
        assert!(r2 == 100_000_000, 2); // 2%
        assert!(p2 == 50_000_000, 3);  // 1%

        // 50 SUI
        let (r3, p3) = kiosk::calculate_total_fees(50_000_000_000);
        assert!(r3 == 1_000_000_000, 4); // 2%
        assert!(p3 == 500_000_000, 5);   // 1%

        // 500 SUI
        let (r4, p4) = kiosk::calculate_total_fees(500_000_000_000);
        assert!(r4 == 10_000_000_000, 6); // 2%
        assert!(p4 == 5_000_000_000, 7);  // 1%
    }

    // ===== Pending Distribution Edge Cases =====

    #[test]
    fun test_pending_distribution_empty_shares() {
        let mut scenario = ts::begin(ADMIN);
        {
            let guardian_id = object::id_from_address(@0x999);
            let shares = vector::empty<ownership_history::RoyaltyShare>();

            let pending = kiosk::create_pending_distribution_for_testing(
                guardian_id,
                1_000_000_000,
                20_000_000,
                shares,
                ts::ctx(&mut scenario)
            );

            assert!(kiosk::pending_num_shares(&pending) == 0, 0);
            assert!(!kiosk::pending_is_distributed(&pending), 1);

            sui::test_utils::destroy(pending);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_pending_distribution_with_values() {
        let mut scenario = ts::begin(ADMIN);
        {
            let guardian_id = object::id_from_address(@0xABC);
            let shares = vector::empty<ownership_history::RoyaltyShare>();

            // Test with empty shares (can't create shares without test helper)
            let pending = kiosk::create_pending_distribution_for_testing(
                guardian_id,
                5_000_000_000, // 5 SUI
                100_000_000,   // 0.1 SUI royalty
                shares,
                ts::ctx(&mut scenario)
            );

            // Verify all values
            assert!(kiosk::pending_guardian_id(&pending) == guardian_id, 0);
            assert!(kiosk::pending_sale_price(&pending) == 5_000_000_000, 1);
            assert!(kiosk::pending_royalty_amount(&pending) == 100_000_000, 2);
            assert!(!kiosk::pending_is_distributed(&pending), 3);

            sui::test_utils::destroy(pending);
        };
        ts::end(scenario);
    }
}
