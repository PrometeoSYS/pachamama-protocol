/// Numbers Tests - Tests for sacred number calculations
#[test_only]
module pachamama::numbers_tests {
    use pachamama::numbers;
    use std::option;

    // ===== Fibonacci Tests =====

    #[test]
    fun test_fibonacci_numbers() {
        // First 15 Fibonacci: 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610
        assert!(numbers::is_fibonacci(1), 0);
        assert!(numbers::is_fibonacci(2), 1);
        assert!(numbers::is_fibonacci(3), 2);
        assert!(numbers::is_fibonacci(5), 3);
        assert!(numbers::is_fibonacci(8), 4);
        assert!(numbers::is_fibonacci(13), 5);
        assert!(numbers::is_fibonacci(21), 6);
        assert!(numbers::is_fibonacci(34), 7);
        assert!(numbers::is_fibonacci(55), 8);
        assert!(numbers::is_fibonacci(89), 9);
        assert!(numbers::is_fibonacci(144), 10);
        assert!(numbers::is_fibonacci(233), 11);
        assert!(numbers::is_fibonacci(377), 12);
        assert!(numbers::is_fibonacci(610), 13);
    }

    #[test]
    fun test_non_fibonacci_numbers() {
        assert!(!numbers::is_fibonacci(4), 0);
        assert!(!numbers::is_fibonacci(6), 1);
        assert!(!numbers::is_fibonacci(7), 2);
        assert!(!numbers::is_fibonacci(9), 3);
        assert!(!numbers::is_fibonacci(10), 4);
        assert!(!numbers::is_fibonacci(100), 5);
    }

    #[test]
    fun test_fibonacci_large_numbers() {
        // Larger Fibonacci numbers
        assert!(numbers::is_fibonacci(987), 0);
        assert!(numbers::is_fibonacci(1597), 1);
        assert!(numbers::is_fibonacci(2584), 2);
        assert!(numbers::is_fibonacci(4181), 3);
    }

    // ===== Prime Tests =====

    #[test]
    fun test_prime_numbers() {
        // First primes: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47
        assert!(numbers::is_prime(2), 0);
        assert!(numbers::is_prime(3), 1);
        assert!(numbers::is_prime(5), 2);
        assert!(numbers::is_prime(7), 3);
        assert!(numbers::is_prime(11), 4);
        assert!(numbers::is_prime(13), 5);
        assert!(numbers::is_prime(17), 6);
        assert!(numbers::is_prime(19), 7);
        assert!(numbers::is_prime(23), 8);
        assert!(numbers::is_prime(29), 9);
        assert!(numbers::is_prime(31), 10);
        assert!(numbers::is_prime(37), 11);
        assert!(numbers::is_prime(41), 12);
        assert!(numbers::is_prime(43), 13);
        assert!(numbers::is_prime(47), 14);
        assert!(numbers::is_prime(137), 15); // Special prime
    }

    #[test]
    fun test_non_prime_numbers() {
        assert!(!numbers::is_prime(0), 0);
        assert!(!numbers::is_prime(1), 1);  // 1 is not prime
        assert!(!numbers::is_prime(4), 2);
        assert!(!numbers::is_prime(6), 3);
        assert!(!numbers::is_prime(8), 4);
        assert!(!numbers::is_prime(9), 5);
        assert!(!numbers::is_prime(10), 6);
        assert!(!numbers::is_prime(12), 7);
        assert!(!numbers::is_prime(15), 8);
        assert!(!numbers::is_prime(100), 9);
    }

    // ===== Perfect Number Tests =====

    #[test]
    fun test_perfect_numbers() {
        // Perfect numbers: 6, 28, 496, 8128
        assert!(numbers::is_perfect(6), 0);    // 1+2+3 = 6
        assert!(numbers::is_perfect(28), 1);   // 1+2+4+7+14 = 28
        assert!(numbers::is_perfect(496), 2);
        assert!(numbers::is_perfect(8128), 3);
    }

    #[test]
    fun test_non_perfect_numbers() {
        assert!(!numbers::is_perfect(1), 0);
        assert!(!numbers::is_perfect(2), 1);
        assert!(!numbers::is_perfect(10), 2);
        assert!(!numbers::is_perfect(12), 3);
        assert!(!numbers::is_perfect(100), 4);
    }

    // ===== Special NFT Tests (based on actual implementation) =====

    #[test]
    fun test_special_nft_numbers() {
        // Based on is_special_nft implementation:
        assert!(numbers::is_special_nft(1), 0);      // Primigenio
        assert!(numbers::is_special_nft(13), 1);     // Mictlan
        assert!(numbers::is_special_nft(21), 2);     // Aurum
        assert!(numbers::is_special_nft(108), 3);    // Dharma
        assert!(numbers::is_special_nft(137), 4);    // Enigma
        assert!(numbers::is_special_nft(260), 5);    // Tzolk'in
        assert!(numbers::is_special_nft(314), 6);    // Pi
        assert!(numbers::is_special_nft(365), 7);    // Inti
        assert!(numbers::is_special_nft(432), 8);    // Cosmic tuning
        assert!(numbers::is_special_nft(528), 9);    // Love frequency
        assert!(numbers::is_special_nft(584), 10);   // Kukulkan
        assert!(numbers::is_special_nft(628), 11);   // Tau
        assert!(numbers::is_special_nft(783), 12);   // Schumann resonance
        assert!(numbers::is_special_nft(963), 13);   // Divine frequency
        assert!(numbers::is_special_nft(1111), 14);  // Portal
        assert!(numbers::is_special_nft(1618), 15);  // Golden ratio
        assert!(numbers::is_special_nft(1729), 16);  // Ramanujan
        assert!(numbers::is_special_nft(3333), 17);  // Omega
    }

    #[test]
    fun test_non_special_nft_numbers() {
        assert!(!numbers::is_special_nft(2), 0);
        assert!(!numbers::is_special_nft(33), 1);
        assert!(!numbers::is_special_nft(100), 2);
        assert!(!numbers::is_special_nft(333), 3);
        assert!(!numbers::is_special_nft(777), 4);
        assert!(!numbers::is_special_nft(2222), 5);
    }

    // ===== Numerology Tests =====

    #[test]
    fun test_numerology_zero() {
        assert!(numbers::get_numerology(0) == 0, 0);
    }

    #[test]
    fun test_numerology_single_digits() {
        // Single digits return themselves
        assert!(numbers::get_numerology(1) == 1, 0);
        assert!(numbers::get_numerology(5) == 5, 1);
        assert!(numbers::get_numerology(9) == 9, 2);
    }

    #[test]
    fun test_numerology_reduction() {
        // 10 -> 1+0 = 1
        assert!(numbers::get_numerology(10) == 1, 0);
        // 123 -> 1+2+3 = 6
        assert!(numbers::get_numerology(123) == 6, 1);
        // 999 -> 9+9+9 = 27 -> 2+7 = 9
        assert!(numbers::get_numerology(999) == 9, 2);
        // 1234 -> 1+2+3+4 = 10 -> 1+0 = 1
        assert!(numbers::get_numerology(1234) == 1, 3);
    }

    // ===== Sacred Numbers Tests =====

    #[test]
    fun test_sacred_numbers_universal() {
        // Universal sacred numbers
        assert!(numbers::is_sacred_number(0), 0);
        assert!(numbers::is_sacred_number(1), 1);
        assert!(numbers::is_sacred_number(3), 2);
        assert!(numbers::is_sacred_number(4), 3);
        assert!(numbers::is_sacred_number(5), 4);
        assert!(numbers::is_sacred_number(7), 5);
        assert!(numbers::is_sacred_number(8), 6);
        assert!(numbers::is_sacred_number(9), 7);
        assert!(numbers::is_sacred_number(12), 8);
        assert!(numbers::is_sacred_number(13), 9);
    }

    #[test]
    fun test_sacred_numbers_mesoamerican() {
        // Maya/Mesoamerican
        assert!(numbers::is_sacred_number(20), 0);
        assert!(numbers::is_sacred_number(52), 1);
        assert!(numbers::is_sacred_number(260), 2);
        assert!(numbers::is_sacred_number(405), 3);
        assert!(numbers::is_sacred_number(584), 4);
    }

    #[test]
    fun test_sacred_numbers_hindu_buddhist() {
        // Hindu/Buddhist
        assert!(numbers::is_sacred_number(64), 0);
        assert!(numbers::is_sacred_number(81), 1);
        assert!(numbers::is_sacred_number(108), 2);
        assert!(numbers::is_sacred_number(1008), 3);
    }

    #[test]
    fun test_sacred_numbers_islamic() {
        // Islamic
        assert!(numbers::is_sacred_number(19), 0);
        assert!(numbers::is_sacred_number(40), 1);
        assert!(numbers::is_sacred_number(66), 2);
        assert!(numbers::is_sacred_number(99), 3);
        assert!(numbers::is_sacred_number(786), 4);
    }

    #[test]
    fun test_sacred_numbers_mathematical() {
        // Mathematical curiosities
        assert!(numbers::is_sacred_number(137), 0);
        assert!(numbers::is_sacred_number(1729), 1);
        assert!(numbers::is_sacred_number(6174), 2);
        assert!(numbers::is_sacred_number(142857), 3);
    }

    #[test]
    fun test_non_sacred_numbers() {
        assert!(!numbers::is_sacred_number(2), 0);
        assert!(!numbers::is_sacred_number(6), 1);
        assert!(!numbers::is_sacred_number(10), 2);
        assert!(!numbers::is_sacred_number(100), 3);
        assert!(!numbers::is_sacred_number(999), 4);
    }

    // ===== Number Power Tests =====

    #[test]
    fun test_number_power_master() {
        // Master numbers have highest power (100)
        assert!(numbers::get_number_power(108) == 100, 0);
        assert!(numbers::get_number_power(137) == 100, 1);
        assert!(numbers::get_number_power(1729) == 100, 2);
    }

    #[test]
    fun test_number_power_very_special() {
        // Very special numbers have 75 power
        assert!(numbers::get_number_power(1) == 75, 0);
        assert!(numbers::get_number_power(260) == 75, 1);
        assert!(numbers::get_number_power(584) == 75, 2);
        assert!(numbers::get_number_power(3333) == 75, 3);
    }

    #[test]
    fun test_number_power_fibonacci() {
        // Fibonacci numbers have 50 power (but not if they're special)
        assert!(numbers::get_number_power(8) == 50, 0);
        assert!(numbers::get_number_power(34) == 50, 1);
        assert!(numbers::get_number_power(55) == 50, 2);
        assert!(numbers::get_number_power(89) == 50, 3);
        assert!(numbers::get_number_power(144) == 50, 4);
    }

    #[test]
    fun test_number_power_perfect() {
        // Perfect numbers have 60 power
        assert!(numbers::get_number_power(6) == 60, 0);
        assert!(numbers::get_number_power(28) == 60, 1);
        assert!(numbers::get_number_power(496) == 60, 2);
    }

    #[test]
    fun test_number_power_prime() {
        // Prime numbers have 30 power (not already covered)
        assert!(numbers::get_number_power(11) == 30, 0);
        assert!(numbers::get_number_power(17) == 30, 1);
        assert!(numbers::get_number_power(23) == 30, 2);
    }

    #[test]
    fun test_number_power_sacred() {
        // Sacred numbers have 40 power (not already covered)
        assert!(numbers::get_number_power(12) == 40, 0);
        assert!(numbers::get_number_power(64) == 40, 1);
    }

    #[test]
    fun test_number_power_default() {
        // Regular numbers have 0 power
        assert!(numbers::get_number_power(100) == 0, 0);
        assert!(numbers::get_number_power(200) == 0, 1);
        assert!(numbers::get_number_power(999) == 0, 2);
    }

    // ===== Special Power Name Tests =====

    #[test]
    fun test_special_power_names() {
        // All special NFTs should have names
        let name_1 = numbers::get_special_power_name(1);
        assert!(option::is_some(&name_1), 0);

        let name_13 = numbers::get_special_power_name(13);
        assert!(option::is_some(&name_13), 1);

        let name_21 = numbers::get_special_power_name(21);
        assert!(option::is_some(&name_21), 2);

        let name_108 = numbers::get_special_power_name(108);
        assert!(option::is_some(&name_108), 3);

        let name_137 = numbers::get_special_power_name(137);
        assert!(option::is_some(&name_137), 4);

        let name_260 = numbers::get_special_power_name(260);
        assert!(option::is_some(&name_260), 5);

        let name_3333 = numbers::get_special_power_name(3333);
        assert!(option::is_some(&name_3333), 6);
    }

    #[test]
    fun test_regular_token_no_special_name() {
        // Regular tokens don't have special names
        let name_100 = numbers::get_special_power_name(100);
        assert!(option::is_none(&name_100), 0);

        let name_500 = numbers::get_special_power_name(500);
        assert!(option::is_none(&name_500), 1);
    }

    // ===== Privilege Tests =====

    #[test]
    fun test_breeding_privilege() {
        // Only 137 and 1111 have breeding privilege
        assert!(numbers::has_breeding_privilege(137), 0);
        assert!(numbers::has_breeding_privilege(1111), 1);

        // Others don't
        assert!(!numbers::has_breeding_privilege(1), 2);
        assert!(!numbers::has_breeding_privilege(33), 3);
        assert!(!numbers::has_breeding_privilege(100), 4);
    }

    #[test]
    fun test_can_see_future() {
        // Only 137, 260, 584 can see future
        assert!(numbers::can_see_future(137), 0);
        assert!(numbers::can_see_future(260), 1);
        assert!(numbers::can_see_future(584), 2);

        // Others can't
        assert!(!numbers::can_see_future(1), 3);
        assert!(!numbers::can_see_future(100), 4);
    }

    #[test]
    fun test_supay_protection() {
        // 108 and perfect numbers are protected
        assert!(numbers::is_supay_protected(108), 0);
        assert!(numbers::is_supay_protected(6), 1);   // Perfect
        assert!(numbers::is_supay_protected(28), 2);  // Perfect
        assert!(numbers::is_supay_protected(496), 3); // Perfect

        // Others aren't
        assert!(!numbers::is_supay_protected(1), 4);
        assert!(!numbers::is_supay_protected(100), 5);
    }

    // ===== Fibonacci Position Tests =====

    #[test]
    fun test_fibonacci_position() {
        // Get position of Fibonacci numbers
        let pos_1 = numbers::get_fibonacci_position(1);
        assert!(option::is_some(&pos_1), 0);
        assert!(*option::borrow(&pos_1) == 1, 1);

        let pos_8 = numbers::get_fibonacci_position(8);
        assert!(option::is_some(&pos_8), 2);
        assert!(*option::borrow(&pos_8) == 6, 3);

        let pos_21 = numbers::get_fibonacci_position(21);
        assert!(option::is_some(&pos_21), 4);
        assert!(*option::borrow(&pos_21) == 8, 5);

        let pos_55 = numbers::get_fibonacci_position(55);
        assert!(option::is_some(&pos_55), 6);
        assert!(*option::borrow(&pos_55) == 10, 7);

        let pos_144 = numbers::get_fibonacci_position(144);
        assert!(option::is_some(&pos_144), 8);
        assert!(*option::borrow(&pos_144) == 12, 9);
    }

    #[test]
    fun test_non_fibonacci_position() {
        // Non-Fibonacci numbers should return None
        let pos_4 = numbers::get_fibonacci_position(4);
        assert!(option::is_none(&pos_4), 0);

        let pos_10 = numbers::get_fibonacci_position(10);
        assert!(option::is_none(&pos_10), 1);

        let pos_100 = numbers::get_fibonacci_position(100);
        assert!(option::is_none(&pos_100), 2);
    }

    #[test]
    fun test_large_fibonacci_no_position() {
        // Position only defined for first 12 Fibonacci
        let pos_233 = numbers::get_fibonacci_position(233);
        assert!(option::is_none(&pos_233), 0);
    }

    // ===== Sacred from DNA Tests =====

    #[test]
    fun test_calculate_sacred_from_dna() {
        let mut dna = vector::empty<u8>();
        // Create a 64-byte DNA
        let mut i = 0u8;
        while (i < 64) {
            vector::push_back(&mut dna, i);
            i = i + 1;
        };

        let sacred = numbers::calculate_sacred_from_dna(&dna);
        // Should return a value between 1 and 1000
        assert!(sacred >= 1 && sacred <= 1000, 0);
    }

    #[test]
    fun test_sacred_from_empty_dna() {
        let dna = vector::empty<u8>();
        let sacred = numbers::calculate_sacred_from_dna(&dna);
        // Empty DNA returns 1
        assert!(sacred == 1, 0);
    }

    #[test]
    fun test_sacred_from_dna_different_inputs() {
        // All zeros (first 8 bytes used)
        let mut dna_zeros = vector::empty<u8>();
        let mut i = 0;
        while (i < 64) {
            vector::push_back(&mut dna_zeros, 0);
            i = i + 1;
        };
        let sacred_zeros = numbers::calculate_sacred_from_dna(&dna_zeros);
        // sum = 0, (0 % 1000) + 1 = 1
        assert!(sacred_zeros == 1, 0);

        // All 255s
        let mut dna_max = vector::empty<u8>();
        let mut j = 0;
        while (j < 64) {
            vector::push_back(&mut dna_max, 255);
            j = j + 1;
        };
        let sacred_max = numbers::calculate_sacred_from_dna(&dna_max);
        // sum = 8 * 255 = 2040, (2040 % 1000) + 1 = 41
        assert!(sacred_max == 41, 1);
    }

    #[test]
    fun test_sacred_short_dna() {
        // Only 4 bytes
        let mut dna = vector::empty<u8>();
        vector::push_back(&mut dna, 10);
        vector::push_back(&mut dna, 20);
        vector::push_back(&mut dna, 30);
        vector::push_back(&mut dna, 40);

        let sacred = numbers::calculate_sacred_from_dna(&dna);
        // sum = 10 + 20 + 30 + 40 = 100, (100 % 1000) + 1 = 101
        assert!(sacred == 101, 0);
    }
}
