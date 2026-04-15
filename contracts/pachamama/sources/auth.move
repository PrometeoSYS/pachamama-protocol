/// Auth Module - Pachamama Protocol
/// Centralizes access control patterns used across modules
///
/// IMPORTANT: In Sui Move, owned objects passed to entry functions are
/// automatically verified by the runtime - only the owner can pass
/// their owned objects. This module provides helper functions for
/// additional validation patterns.
module pachamama::auth {
    // ===== Error Codes =====
    const ENotAuthorized: u64 = 100;
    const EZeroAddress: u64 = 101;

    /// Verify that an address is not the zero address
    /// Used to prevent operations on zero-address recipients
    public fun assert_not_zero_address(addr: address) {
        assert!(addr != @0x0, EZeroAddress);
    }

    /// Verify that a u64 value is non-zero
    public fun assert_non_zero(value: u64) {
        assert!(value > 0, ENotAuthorized);
    }

    /// Verify that a condition is true, with a custom error code
    public fun assert_condition(condition: bool, error_code: u64) {
        assert!(condition, error_code);
    }
}