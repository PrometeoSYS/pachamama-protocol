/// Numbers - Sacred number verification for Pachamama Protocol
/// Includes Fibonacci, primes, perfect numbers, and culturally sacred numbers
module pachamama::numbers {
    use std::string::{Self, String};

    // ===== Public Functions =====

    /// Check if a number is in the Fibonacci sequence (first 30 numbers)
    public fun is_fibonacci(n: u64): bool {
        n == 1 || n == 2 || n == 3 || n == 5 || n == 8 ||
        n == 13 || n == 21 || n == 34 || n == 55 || n == 89 ||
        n == 144 || n == 233 || n == 377 || n == 610 || n == 987 ||
        n == 1597 || n == 2584 || n == 4181 || n == 6765 || n == 10946 ||
        n == 17711 || n == 28657 || n == 46368 || n == 75025 || n == 121393 ||
        n == 196418 || n == 317811 || n == 514229 || n == 832040
    }

    /// Check if a number is prime
    public fun is_prime(n: u64): bool {
        if (n <= 1) return false;
        if (n <= 3) return true;
        if (n % 2 == 0 || n % 3 == 0) return false;

        let mut i = 5u64;
        while (i * i <= n) {
            if (n % i == 0 || n % (i + 2) == 0) {
                return false
            };
            i = i + 6;
        };
        true
    }

    /// Check if a number is perfect (sum of divisors equals the number)
    public fun is_perfect(n: u64): bool {
        n == 6 || n == 28 || n == 496 || n == 8128
    }

    /// Check if a number is a special NFT number
    public fun is_special_nft(n: u64): bool {
        n == 1 ||       // Primigenio
        n == 13 ||      // Mictlan
        n == 21 ||      // Aurum
        n == 108 ||     // Dharma
        n == 137 ||     // Enigma (fine structure constant)
        n == 260 ||     // Tzolk'in
        n == 314 ||     // Pi
        n == 365 ||     // Inti
        n == 432 ||     // Cosmic tuning
        n == 528 ||     // Love frequency
        n == 584 ||     // Kukulkan (Venus cycle)
        n == 628 ||     // Tau
        n == 783 ||     // Schumann resonance
        n == 963 ||     // Divine frequency
        n == 1111 ||    // Portal
        n == 1618 ||    // Golden ratio
        n == 1729 ||    // Ramanujan
        n == 3333       // Omega
    }

    /// Calculate numerology (reduce to single digit 1-9)
    public fun get_numerology(n: u64): u8 {
        if (n == 0) return 0;

        let mut sum = n;
        while (sum > 9) {
            let mut new_sum: u64 = 0;
            let mut temp = sum;
            while (temp > 0) {
                new_sum = new_sum + (temp % 10);
                temp = temp / 10;
            };
            sum = new_sum;
        };
        (sum as u8)
    }

    /// Check if number is sacred in any tradition
    public fun is_sacred_number(n: u64): bool {
        // Universal sacred numbers
        if (n == 0 || n == 1 || n == 3 || n == 4 || n == 5 || n == 7 ||
            n == 8 || n == 9 || n == 12 || n == 13) {
            return true
        };

        // Maya/Mesoamerican
        if (n == 20 || n == 52 || n == 260 || n == 405 || n == 584) {
            return true
        };

        // Hindu/Buddhist
        if (n == 64 || n == 81 || n == 108 || n == 1008) {
            return true
        };

        // Islamic
        if (n == 19 || n == 40 || n == 66 || n == 99 || n == 786) {
            return true
        };

        // Yoruba
        if (n == 16 || n == 21 || n == 256) {
            return true
        };

        // Andean
        if (n == 41) {
            return true
        };

        // Mathematical curiosities
        if (n == 137 || n == 1729 || n == 6174 || n == 142857) {
            return true
        };

        false
    }

    /// Get the power/bonus associated with a special number
    /// Returns a value 0-100 representing bonus percentage
    public fun get_number_power(n: u64): u64 {
        // Master numbers (highest power)
        if (n == 108 || n == 137 || n == 1729) return 100;

        // Very special
        if (n == 1 || n == 260 || n == 584 || n == 3333) return 75;

        // Fibonacci numbers
        if (is_fibonacci(n)) return 50;

        // Perfect numbers
        if (is_perfect(n)) return 60;

        // Prime numbers
        if (is_prime(n)) return 30;

        // Sacred numbers
        if (is_sacred_number(n)) return 40;

        // Special NFTs
        if (is_special_nft(n)) return 70;

        // Default
        0
    }

    /// Get special power name for NFT number
    public fun get_special_power_name(token_id: u64): Option<String> {
        if (token_id == 1) {
            option::some(string::utf8(b"Primigenio"))
        } else if (token_id == 13) {
            option::some(string::utf8(b"Mictlan"))
        } else if (token_id == 21) {
            option::some(string::utf8(b"Aurum"))
        } else if (token_id == 108) {
            option::some(string::utf8(b"Dharma"))
        } else if (token_id == 137) {
            option::some(string::utf8(b"Enigma"))
        } else if (token_id == 260) {
            option::some(string::utf8(b"Tzolkin"))
        } else if (token_id == 314) {
            option::some(string::utf8(b"Pi"))
        } else if (token_id == 365) {
            option::some(string::utf8(b"Inti"))
        } else if (token_id == 432) {
            option::some(string::utf8(b"Cosmic Tuning"))
        } else if (token_id == 528) {
            option::some(string::utf8(b"Love Frequency"))
        } else if (token_id == 584) {
            option::some(string::utf8(b"Kukulkan"))
        } else if (token_id == 628) {
            option::some(string::utf8(b"Tau"))
        } else if (token_id == 783) {
            option::some(string::utf8(b"Gaia Heartbeat"))
        } else if (token_id == 963) {
            option::some(string::utf8(b"Divine Portal"))
        } else if (token_id == 1111) {
            option::some(string::utf8(b"Portal"))
        } else if (token_id == 1618) {
            option::some(string::utf8(b"Golden Ratio"))
        } else if (token_id == 1729) {
            option::some(string::utf8(b"Ramanujan"))
        } else if (token_id == 3333) {
            option::some(string::utf8(b"Omega"))
        } else {
            option::none()
        }
    }

    /// Check if token ID grants breeding privileges
    public fun has_breeding_privilege(token_id: u64): bool {
        token_id == 137 || token_id == 1111
    }

    /// Check if token ID can predict future events
    public fun can_see_future(token_id: u64): bool {
        token_id == 137 || token_id == 260 || token_id == 584
    }

    /// Check if token ID is protected from Supay
    public fun is_supay_protected(token_id: u64): bool {
        token_id == 108 || is_perfect(token_id)
    }

    /// Get Fibonacci position if number is Fibonacci
    public fun get_fibonacci_position(n: u64): Option<u64> {
        if (n == 1) return option::some(1);
        if (n == 2) return option::some(3);
        if (n == 3) return option::some(4);
        if (n == 5) return option::some(5);
        if (n == 8) return option::some(6);
        if (n == 13) return option::some(7);
        if (n == 21) return option::some(8);
        if (n == 34) return option::some(9);
        if (n == 55) return option::some(10);
        if (n == 89) return option::some(11);
        if (n == 144) return option::some(12);
        option::none()
    }

    /// Calculate sacred number from DNA bytes
    public fun calculate_sacred_from_dna(dna: &vector<u8>): u64 {
        let len = vector::length(dna);
        if (len == 0) return 1;

        let mut sum = 0u64;
        let mut i = 0u64;
        let max_bytes = if (len > 8) { 8 } else { len };

        while (i < max_bytes) {
            sum = sum + (*vector::borrow(dna, i) as u64);
            i = i + 1;
        };

        // Return number between 1 and 1000
        (sum % 1000) + 1
    }

    // ===== Test Functions =====
    #[test]
    fun test_is_fibonacci() {
        assert!(is_fibonacci(1), 0);
        assert!(is_fibonacci(8), 1);
        assert!(is_fibonacci(13), 2);
        assert!(is_fibonacci(21), 3);
        assert!(is_fibonacci(144), 4);
        assert!(!is_fibonacci(4), 5);
        assert!(!is_fibonacci(10), 6);
    }

    #[test]
    fun test_is_prime() {
        assert!(!is_prime(0), 0);
        assert!(!is_prime(1), 1);
        assert!(is_prime(2), 2);
        assert!(is_prime(3), 3);
        assert!(!is_prime(4), 4);
        assert!(is_prime(5), 5);
        assert!(is_prime(7), 6);
        assert!(is_prime(11), 7);
        assert!(is_prime(13), 8);
        assert!(is_prime(137), 9);
        assert!(!is_prime(100), 10);
    }

    #[test]
    fun test_is_perfect() {
        assert!(is_perfect(6), 0);
        assert!(is_perfect(28), 1);
        assert!(is_perfect(496), 2);
        assert!(!is_perfect(10), 3);
        assert!(!is_perfect(100), 4);
    }

    #[test]
    fun test_numerology() {
        assert!(get_numerology(0) == 0, 0);
        assert!(get_numerology(5) == 5, 1);
        assert!(get_numerology(10) == 1, 2);
        assert!(get_numerology(123) == 6, 3);
        assert!(get_numerology(999) == 9, 4);
    }

    #[test]
    fun test_sacred_numbers() {
        assert!(is_sacred_number(7), 0);
        assert!(is_sacred_number(108), 1);
        assert!(is_sacred_number(260), 2);
        assert!(is_sacred_number(137), 3);
        assert!(!is_sacred_number(999), 4);
    }
}
