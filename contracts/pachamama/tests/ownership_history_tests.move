/// Ownership History Tests - Unit tests for royalty distribution
#[test_only]
#[allow(unused_const)]
module pachamama::ownership_history_tests {
    use sui::test_scenario::{Self as ts};
    use pachamama::ownership_history::{Self, OwnershipHistory};

    // Test addresses
    const USER1: address = @0x1;
    const USER2: address = @0x2;
    const USER3: address = @0x3;
    const USER4: address = @0x4;
    const USER5: address = @0x5;

    // Test constants
    const GUARDIAN_ID: address = @0xDEAD;

    // ===== Creation Tests =====

    #[test]
    fun test_create_history() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(GUARDIAN_ID);
            let history = ownership_history::create_history(guardian_id, USER1, ts::ctx(&mut scenario));

            assert!(ownership_history::current_owner(&history) == USER1, 0);
            assert!(ownership_history::total_sales(&history) == 0, 1);
            assert!(ownership_history::total_volume(&history) == 0, 2);
            assert!(ownership_history::num_previous_owners(&history) == 0, 3);
            assert!(ownership_history::guardian_id(&history) == guardian_id, 4);

            transfer::public_transfer(history, USER1);
        };
        ts::end(scenario);
    }

    // ===== Transfer Recording Tests =====

    #[test]
    fun test_record_single_transfer() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(GUARDIAN_ID);
            let mut history = ownership_history::create_history(guardian_id, USER1, ts::ctx(&mut scenario));

            ownership_history::record_transfer(&mut history, USER2, 1_000_000_000, 100);

            assert!(ownership_history::current_owner(&history) == USER2, 0);
            assert!(ownership_history::total_sales(&history) == 1, 1);
            assert!(ownership_history::total_volume(&history) == 1_000_000_000, 2);
            assert!(ownership_history::num_previous_owners(&history) == 1, 3);

            transfer::public_transfer(history, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_record_multiple_transfers() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(GUARDIAN_ID);
            let mut history = ownership_history::create_history(guardian_id, USER1, ts::ctx(&mut scenario));

            // First sale: USER1 -> USER2
            ownership_history::record_transfer(&mut history, USER2, 1_000_000_000, 100);

            // Second sale: USER2 -> USER3
            ownership_history::record_transfer(&mut history, USER3, 2_000_000_000, 200);

            // Third sale: USER3 -> USER4
            ownership_history::record_transfer(&mut history, USER4, 3_000_000_000, 300);

            assert!(ownership_history::current_owner(&history) == USER4, 0);
            assert!(ownership_history::total_sales(&history) == 3, 1);
            assert!(ownership_history::total_volume(&history) == 6_000_000_000, 2);
            assert!(ownership_history::num_previous_owners(&history) == 3, 3);

            transfer::public_transfer(history, USER1);
        };
        ts::end(scenario);
    }

    // ===== Royalty Distribution Tests =====

    #[test]
    fun test_royalty_distribution_single_owner() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(GUARDIAN_ID);
            let mut history = ownership_history::create_history(guardian_id, USER1, ts::ctx(&mut scenario));

            // One transfer, one previous owner
            ownership_history::record_transfer(&mut history, USER2, 1_000_000_000, 100);

            // Calculate royalty distribution (100 SUI royalty)
            let total_royalty = 100_000_000; // 0.1 SUI
            let shares = ownership_history::calculate_royalty_distribution(&history, total_royalty);

            // Single owner should get all royalty
            assert!(vector::length(&shares) == 1, 0);

            let share = vector::borrow(&shares, 0);
            assert!(ownership_history::share_owner(share) == USER1, 1);
            assert!(ownership_history::share_amount(share) == total_royalty, 2);

            transfer::public_transfer(history, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_royalty_distribution_multiple_owners() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(GUARDIAN_ID);
            let mut history = ownership_history::create_history(guardian_id, USER1, ts::ctx(&mut scenario));

            // Three transfers = three previous owners
            ownership_history::record_transfer(&mut history, USER2, 1_000_000_000, 100);
            ownership_history::record_transfer(&mut history, USER3, 2_000_000_000, 200);
            ownership_history::record_transfer(&mut history, USER4, 3_000_000_000, 300);

            // Calculate royalty distribution (1 SUI royalty)
            let total_royalty = 1_000_000_000; // 1 SUI
            let shares = ownership_history::calculate_royalty_distribution(&history, total_royalty);

            // Three previous owners should get shares
            assert!(vector::length(&shares) == 3, 0);

            // Most recent owner (USER3) should get the most
            let share1 = vector::borrow(&shares, 0); // USER1 (oldest)
            let share2 = vector::borrow(&shares, 1); // USER2
            let share3 = vector::borrow(&shares, 2); // USER3 (most recent)

            assert!(ownership_history::share_owner(share1) == USER1, 1);
            assert!(ownership_history::share_owner(share2) == USER2, 2);
            assert!(ownership_history::share_owner(share3) == USER3, 3);

            // Most recent should get more (weighted distribution)
            assert!(ownership_history::share_amount(share3) > ownership_history::share_amount(share2), 4);
            assert!(ownership_history::share_amount(share2) > ownership_history::share_amount(share1), 5);

            // Total should equal royalty amount
            let total = ownership_history::share_amount(share1) +
                       ownership_history::share_amount(share2) +
                       ownership_history::share_amount(share3);
            assert!(total == total_royalty, 6);

            transfer::public_transfer(history, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_royalty_distribution_zero_royalty() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(GUARDIAN_ID);
            let mut history = ownership_history::create_history(guardian_id, USER1, ts::ctx(&mut scenario));

            ownership_history::record_transfer(&mut history, USER2, 1_000_000_000, 100);

            // Zero royalty should return empty shares
            let shares = ownership_history::calculate_royalty_distribution(&history, 0);
            assert!(vector::length(&shares) == 0, 0);

            transfer::public_transfer(history, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_royalty_distribution_no_previous_owners() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(GUARDIAN_ID);
            let history = ownership_history::create_history(guardian_id, USER1, ts::ctx(&mut scenario));

            // No transfers, no previous owners
            let shares = ownership_history::calculate_royalty_distribution(&history, 1_000_000_000);
            assert!(vector::length(&shares) == 0, 0);

            transfer::public_transfer(history, USER1);
        };
        ts::end(scenario);
    }

    // ===== Owner Lookup Tests =====

    #[test]
    fun test_was_owner() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(GUARDIAN_ID);
            let mut history = ownership_history::create_history(guardian_id, USER1, ts::ctx(&mut scenario));

            ownership_history::record_transfer(&mut history, USER2, 1_000_000_000, 100);
            ownership_history::record_transfer(&mut history, USER3, 2_000_000_000, 200);

            // Current and previous owners should return true
            assert!(ownership_history::was_owner(&history, USER1), 0);
            assert!(ownership_history::was_owner(&history, USER2), 1);
            assert!(ownership_history::was_owner(&history, USER3), 2);

            // Never owner should return false
            assert!(!ownership_history::was_owner(&history, USER5), 3);

            transfer::public_transfer(history, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_get_owner_share() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(GUARDIAN_ID);
            let mut history = ownership_history::create_history(guardian_id, USER1, ts::ctx(&mut scenario));

            ownership_history::record_transfer(&mut history, USER2, 1_000_000_000, 100);
            ownership_history::record_transfer(&mut history, USER3, 2_000_000_000, 200);

            let total_royalty = 1_000_000_000;

            // Previous owner should have share
            let share1 = ownership_history::get_owner_share(&history, USER1, total_royalty);
            assert!(share1 > 0, 0);

            let share2 = ownership_history::get_owner_share(&history, USER2, total_royalty);
            assert!(share2 > 0, 1);

            // Non-owner should have zero share
            let share_none = ownership_history::get_owner_share(&history, USER5, total_royalty);
            assert!(share_none == 0, 2);

            transfer::public_transfer(history, USER1);
        };
        ts::end(scenario);
    }

    // ===== Previous Owners Tests =====

    #[test]
    fun test_get_previous_owners() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(GUARDIAN_ID);
            let mut history = ownership_history::create_history(guardian_id, USER1, ts::ctx(&mut scenario));

            ownership_history::record_transfer(&mut history, USER2, 1_000_000_000, 100);
            ownership_history::record_transfer(&mut history, USER3, 2_000_000_000, 200);

            let owners = ownership_history::get_previous_owners(&history);
            assert!(vector::length(&owners) == 2, 0);
            assert!(*vector::borrow(&owners, 0) == USER1, 1);
            assert!(*vector::borrow(&owners, 1) == USER2, 2);

            transfer::public_transfer(history, USER1);
        };
        ts::end(scenario);
    }

    // ===== Constants Tests =====

    #[test]
    fun test_constants() {
        assert!(ownership_history::max_owners_tracked() == 10, 0);
        assert!(ownership_history::weight_decay_percent() == 60, 1);
    }
}
