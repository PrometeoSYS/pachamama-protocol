/// Protocol Treasury Tests - Unit tests for fee calculations
/// Note: Integration tests requiring shared objects should be done via PTBs
#[test_only]
#[allow(unused_const)]
module pachamama::protocol_treasury_tests {
    use pachamama::protocol_treasury::{Self};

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

    // ===== View Functions Tests =====

    #[test]
    fun test_protocol_fee_bps_constant() {
        // Default protocol fee should be 100 bps (1%)
        assert!(protocol_treasury::protocol_fee_bps() == 100, 0);
    }

    // ===== Fee Calculation Edge Cases =====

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
}
