/// Affirmations Tests - Unit tests for the affirmations module
#[test_only]
#[allow(unused_const)]
module pachamama::affirmations_tests {
    use sui::test_scenario::{Self as ts};
    use pachamama::affirmations::{Self};
    use std::string;

    // Test address
    const USER1: address = @0x1;

    // Lineage constants
    const LINEAGE_ALTUS: u8 = 0;
    const LINEAGE_UMBRA: u8 = 1;
    const LINEAGE_IGNIS: u8 = 2;
    const LINEAGE_LOTUS: u8 = 3;
    const LINEAGE_AMARU: u8 = 4;

    // Tradition constants
    const TRADITION_ANDEAN: u8 = 0;
    const TRADITION_MAYA: u8 = 1;
    const TRADITION_BUDDHIST: u8 = 3;

    // ===== Base Affirmation Tests =====

    #[test]
    fun test_lineage_base_affirmations() {
        let altus = affirmations::get_lineage_base_affirmation(LINEAGE_ALTUS);
        assert!(altus == string::utf8(b"Miro hacia arriba, donde vuela el Kuntur"), 0);

        let umbra = affirmations::get_lineage_base_affirmation(LINEAGE_UMBRA);
        assert!(umbra == string::utf8(b"Acepto mi sombra, ella es mi maestra"), 1);

        let ignis = affirmations::get_lineage_base_affirmation(LINEAGE_IGNIS);
        assert!(ignis == string::utf8(b"La chispa vive en mi"), 2);

        let lotus = affirmations::get_lineage_base_affirmation(LINEAGE_LOTUS);
        assert!(lotus == string::utf8(b"Del barro nace la belleza"), 3);

        let amaru = affirmations::get_lineage_base_affirmation(LINEAGE_AMARU);
        assert!(amaru == string::utf8(b"Fluyo como el rio Amaru"), 4);
    }

    // ===== Tradition Affirmation Tests =====

    #[test]
    fun test_tradition_affirmations() {
        let andean = affirmations::get_tradition_affirmation(TRADITION_ANDEAN);
        assert!(andean == string::utf8(b"Sumak Kawsay - El buen vivir"), 0);

        let maya = affirmations::get_tradition_affirmation(TRADITION_MAYA);
        assert!(maya == string::utf8(b"In Lak'ech Ala K'in - Tu eres otro yo"), 1);

        let buddhist = affirmations::get_tradition_affirmation(TRADITION_BUDDHIST);
        assert!(buddhist == string::utf8(b"Om Mani Padme Hum"), 2);
    }

    // ===== Frequency Tests =====

    #[test]
    fun test_tradition_frequencies() {
        // Andean: 741 Hz
        assert!(affirmations::get_tradition_frequency(TRADITION_ANDEAN) == 74100, 0);
        // Maya: 528 Hz
        assert!(affirmations::get_tradition_frequency(TRADITION_MAYA) == 52800, 1);
        // Buddhist: 432 Hz
        assert!(affirmations::get_tradition_frequency(TRADITION_BUDDHIST) == 43200, 2);
    }

    // ===== AffirmationData Tests =====

    #[test]
    fun test_create_affirmation_data() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let data = affirmations::create_affirmation_data_for_testing(
                guardian_id,
                LINEAGE_ALTUS,
                ts::ctx(&mut scenario)
            );

            assert!(affirmations::data_guardian_id(&data) == guardian_id, 0);
            assert!(affirmations::data_tradition(&data) == TRADITION_ANDEAN, 1); // ALTUS -> Andean
            assert!(affirmations::data_total_affirmations(&data) == 1, 2);

            let affirmation = affirmations::data_current_affirmation(&data);
            assert!(*affirmation == string::utf8(b"Miro hacia arriba, donde vuela el Kuntur"), 3);

            transfer::public_transfer(data, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_affirmation_data_different_lineages() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x456);
            let data = affirmations::create_affirmation_data_for_testing(
                guardian_id,
                LINEAGE_LOTUS,
                ts::ctx(&mut scenario)
            );

            // LOTUS defaults to Buddhist tradition
            assert!(affirmations::data_tradition(&data) == TRADITION_BUDDHIST, 0);
            assert!(affirmations::data_frequency(&data) == 43200, 1); // 432 Hz

            transfer::public_transfer(data, USER1);
        };
        ts::end(scenario);
    }

    // ===== Fusion Tests =====

    #[test]
    fun test_fuse_affirmations() {
        let aff1 = string::utf8(b"Light");
        let aff2 = string::utf8(b"Shadow");

        let fused = affirmations::fuse_affirmations(&aff1, &aff2, 12345);
        assert!(fused == string::utf8(b"Light + Shadow"), 0);
    }

    #[test]
    fun test_fuse_affirmations_empty_first() {
        let aff1 = string::utf8(b"");
        let aff2 = string::utf8(b"Shadow");

        let fused = affirmations::fuse_affirmations(&aff1, &aff2, 12345);
        assert!(fused == string::utf8(b"Shadow"), 0);
    }

    #[test]
    fun test_fuse_affirmations_empty_second() {
        let aff1 = string::utf8(b"Light");
        let aff2 = string::utf8(b"");

        let fused = affirmations::fuse_affirmations(&aff1, &aff2, 12345);
        assert!(fused == string::utf8(b"Light"), 0);
    }

    // ===== Contribution Reward Tests =====

    #[test]
    fun test_contribution_rewards() {
        // Level up: 10 KAWSAY
        assert!(affirmations::get_contribution_reward(0) == 10_000_000_000, 0);
        // Mutation: 25 KAWSAY
        assert!(affirmations::get_contribution_reward(1) == 25_000_000_000, 1);
        // Death: 100 KAWSAY
        assert!(affirmations::get_contribution_reward(2) == 100_000_000_000, 2);
        // Reflection: 5 KAWSAY
        assert!(affirmations::get_contribution_reward(3) == 5_000_000_000, 3);
    }

    // ===== Codex Tests =====

    #[test]
    fun test_create_codex_kawsay() {
        let mut scenario = ts::begin(USER1);
        {
            let codex = affirmations::create_codex_kawsay_for_testing(ts::ctx(&mut scenario));

            assert!(affirmations::codex_total_entries(&codex) == 0, 0);
            assert!(affirmations::codex_entries_for_lineage(&codex, LINEAGE_ALTUS) == 0, 1);

            transfer::public_share_object(codex);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_add_to_codex() {
        let mut scenario = ts::begin(USER1);
        {
            let mut codex = affirmations::create_codex_kawsay_for_testing(ts::ctx(&mut scenario));

            affirmations::add_to_codex(&mut codex, LINEAGE_ALTUS, 100);
            assert!(affirmations::codex_total_entries(&codex) == 1, 0);
            assert!(affirmations::codex_entries_for_lineage(&codex, LINEAGE_ALTUS) == 1, 1);

            affirmations::add_to_codex(&mut codex, LINEAGE_ALTUS, 101);
            affirmations::add_to_codex(&mut codex, LINEAGE_UMBRA, 102);

            assert!(affirmations::codex_total_entries(&codex) == 3, 2);
            assert!(affirmations::codex_entries_for_lineage(&codex, LINEAGE_ALTUS) == 2, 3);
            assert!(affirmations::codex_entries_for_lineage(&codex, LINEAGE_UMBRA) == 1, 4);

            transfer::public_share_object(codex);
        };
        ts::end(scenario);
    }

    // ===== Name Tests =====

    #[test]
    fun test_tradition_names() {
        assert!(affirmations::tradition_name(TRADITION_ANDEAN) == string::utf8(b"Andean"), 0);
        assert!(affirmations::tradition_name(TRADITION_MAYA) == string::utf8(b"Maya"), 1);
        assert!(affirmations::tradition_name(TRADITION_BUDDHIST) == string::utf8(b"Buddhist"), 2);
    }

    #[test]
    fun test_contribution_type_names() {
        assert!(affirmations::contribution_type_name(0) == string::utf8(b"Level Up"), 0);
        assert!(affirmations::contribution_type_name(1) == string::utf8(b"Mutation"), 1);
        assert!(affirmations::contribution_type_name(2) == string::utf8(b"Final Offering"), 2);
        assert!(affirmations::contribution_type_name(3) == string::utf8(b"Reflection"), 3);
    }

    // ===== Constants Tests =====

    #[test]
    fun test_constants() {
        assert!(affirmations::max_affirmation_length() == 256, 0);
        assert!(affirmations::affirmation_cooldown() == 7, 1);
        assert!(affirmations::total_traditions() == 10, 2);
    }

    // ===== All Traditions Tests =====

    #[test]
    fun test_all_tradition_affirmations() {
        // Already tested: Andean, Maya, Buddhist
        // Test remaining traditions
        let hindu = affirmations::get_tradition_affirmation(2); // TRADITION_HINDU
        assert!(hindu == string::utf8(b"Tat Tvam Asi - Tu eres eso"), 0);

        let sufi = affirmations::get_tradition_affirmation(4); // TRADITION_SUFI
        assert!(sufi == string::utf8(b"La ilaha illallah - No hay mas realidad que la Realidad"), 1);

        let yoruba = affirmations::get_tradition_affirmation(5); // TRADITION_YORUBA
        assert!(yoruba == string::utf8(b"Ase - Que asi sea"), 2);

        let navajo = affirmations::get_tradition_affirmation(6); // TRADITION_NAVAJO
        assert!(navajo == string::utf8(b"Hozho - Camino en belleza"), 3);

        let celtic = affirmations::get_tradition_affirmation(7); // TRADITION_CELTIC
        assert!(celtic == string::utf8(b"Awen - Fluye la inspiracion divina"), 4);

        let egyptian = affirmations::get_tradition_affirmation(8); // TRADITION_EGYPTIAN
        assert!(egyptian == string::utf8(b"Ankh Wedja Seneb - Vida, prosperidad, salud"), 5);

        let taoist = affirmations::get_tradition_affirmation(9); // TRADITION_TAOIST
        assert!(taoist == string::utf8(b"Wu Wei - Accion sin accion"), 6);
    }

    #[test]
    fun test_all_tradition_frequencies() {
        // Test all 10 tradition frequencies
        assert!(affirmations::get_tradition_frequency(0) == 74100, 0);  // Andean: 741 Hz
        assert!(affirmations::get_tradition_frequency(1) == 52800, 1);  // Maya: 528 Hz
        assert!(affirmations::get_tradition_frequency(2) == 41700, 2);  // Hindu: 417 Hz
        assert!(affirmations::get_tradition_frequency(3) == 43200, 3);  // Buddhist: 432 Hz
        assert!(affirmations::get_tradition_frequency(4) == 39600, 4);  // Sufi: 396 Hz
        assert!(affirmations::get_tradition_frequency(5) == 28500, 5);  // Yoruba: 285 Hz
        assert!(affirmations::get_tradition_frequency(6) == 63900, 6);  // Navajo: 639 Hz
        assert!(affirmations::get_tradition_frequency(7) == 85200, 7);  // Celtic: 852 Hz
        assert!(affirmations::get_tradition_frequency(8) == 96300, 8);  // Egyptian: 963 Hz
        assert!(affirmations::get_tradition_frequency(9) == 13610, 9);  // Taoist: 136.1 Hz
    }

    #[test]
    fun test_all_tradition_names() {
        assert!(affirmations::tradition_name(0) == string::utf8(b"Andean"), 0);
        assert!(affirmations::tradition_name(1) == string::utf8(b"Maya"), 1);
        assert!(affirmations::tradition_name(2) == string::utf8(b"Hindu"), 2);
        assert!(affirmations::tradition_name(3) == string::utf8(b"Buddhist"), 3);
        assert!(affirmations::tradition_name(4) == string::utf8(b"Sufi"), 4);
        assert!(affirmations::tradition_name(5) == string::utf8(b"Yoruba"), 5);
        assert!(affirmations::tradition_name(6) == string::utf8(b"Navajo"), 6);
        assert!(affirmations::tradition_name(7) == string::utf8(b"Celtic"), 7);
        assert!(affirmations::tradition_name(8) == string::utf8(b"Egyptian"), 8);
        assert!(affirmations::tradition_name(9) == string::utf8(b"Taoist"), 9);
    }

    // ===== All Lineages AffirmationData Tests =====

    #[test]
    fun test_affirmation_data_umbra() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x111);
            let data = affirmations::create_affirmation_data_for_testing(
                guardian_id,
                LINEAGE_UMBRA,
                ts::ctx(&mut scenario)
            );

            // UMBRA defaults to Celtic tradition
            assert!(affirmations::data_tradition(&data) == 7, 0); // TRADITION_CELTIC
            assert!(affirmations::data_frequency(&data) == 85200, 1); // 852 Hz

            transfer::public_transfer(data, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_affirmation_data_ignis() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x222);
            let data = affirmations::create_affirmation_data_for_testing(
                guardian_id,
                LINEAGE_IGNIS,
                ts::ctx(&mut scenario)
            );

            // IGNIS defaults to Hindu tradition
            assert!(affirmations::data_tradition(&data) == 2, 0); // TRADITION_HINDU
            assert!(affirmations::data_frequency(&data) == 41700, 1); // 417 Hz

            transfer::public_transfer(data, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_affirmation_data_amaru() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x333);
            let data = affirmations::create_affirmation_data_for_testing(
                guardian_id,
                LINEAGE_AMARU,
                ts::ctx(&mut scenario)
            );

            // AMARU defaults to Maya tradition
            assert!(affirmations::data_tradition(&data) == 1, 0); // TRADITION_MAYA
            assert!(affirmations::data_frequency(&data) == 52800, 1); // 528 Hz

            transfer::public_transfer(data, USER1);
        };
        ts::end(scenario);
    }

    // ===== Change Affirmation Tests =====

    #[test]
    fun test_change_affirmation() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let mut data = affirmations::create_affirmation_data_for_testing(
                guardian_id,
                LINEAGE_ALTUS,
                ts::ctx(&mut scenario)
            );

            let new_aff = string::utf8(b"New wisdom from the mountains");
            affirmations::change_affirmation(
                &mut data,
                new_aff,
                1, // TRADITION_MAYA
                8, // current_epoch (after cooldown of 7)
            );

            assert!(*affirmations::data_current_affirmation(&data) == string::utf8(b"New wisdom from the mountains"), 0);
            assert!(affirmations::data_tradition(&data) == 1, 1);
            assert!(affirmations::data_total_affirmations(&data) == 2, 2);
            assert!(affirmations::data_frequency(&data) == 52800, 3); // Maya frequency

            transfer::public_transfer(data, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = affirmations::ECooldownActive)]
    fun test_change_affirmation_cooldown() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let mut data = affirmations::create_affirmation_data_for_testing(
                guardian_id,
                LINEAGE_ALTUS,
                ts::ctx(&mut scenario)
            );

            // Try to change before cooldown (epoch 5 < last_change + 7)
            affirmations::change_affirmation(
                &mut data,
                string::utf8(b"Too soon"),
                0,
                5, // Not enough time passed
            );

            transfer::public_transfer(data, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = affirmations::EAffirmationEmpty)]
    fun test_change_affirmation_empty() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let mut data = affirmations::create_affirmation_data_for_testing(
                guardian_id,
                LINEAGE_ALTUS,
                ts::ctx(&mut scenario)
            );

            affirmations::change_affirmation(
                &mut data,
                string::utf8(b""), // Empty affirmation
                0,
                100,
            );

            transfer::public_transfer(data, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = affirmations::EInvalidTradition)]
    fun test_change_affirmation_invalid_tradition() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let mut data = affirmations::create_affirmation_data_for_testing(
                guardian_id,
                LINEAGE_ALTUS,
                ts::ctx(&mut scenario)
            );

            affirmations::change_affirmation(
                &mut data,
                string::utf8(b"Valid affirmation"),
                99, // Invalid tradition
                100,
            );

            transfer::public_transfer(data, USER1);
        };
        ts::end(scenario);
    }

    // ===== Codex Entry Tests =====

    #[test]
    fun test_create_codex_entry() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let affirmation = string::utf8(b"Wisdom entry");

            let entry = affirmations::create_codex_entry(
                guardian_id,
                affirmation,
                0, // tradition
                0, // lineage
                5, // level
                1, // contribution_type (mutation)
                ts::ctx(&mut scenario)
            );

            assert!(affirmations::entry_guardian_id(&entry) == guardian_id, 0);
            assert!(*affirmations::entry_affirmation(&entry) == string::utf8(b"Wisdom entry"), 1);
            assert!(affirmations::entry_tradition(&entry) == 0, 2);
            assert!(affirmations::entry_lineage(&entry) == 0, 3);
            assert!(affirmations::entry_level(&entry) == 5, 4);
            assert!(affirmations::entry_contribution_type(&entry) == 1, 5);

            transfer::public_transfer(entry, USER1);
        };
        ts::end(scenario);
    }

    // ===== Data View Functions Tests =====

    #[test]
    fun test_affirmation_data_view_functions() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let data = affirmations::create_affirmation_data_for_testing(
                guardian_id,
                LINEAGE_ALTUS,
                ts::ctx(&mut scenario)
            );

            // Test all view functions
            let _id = affirmations::data_guardian_id(&data);
            let _aff = affirmations::data_current_affirmation(&data);
            let _trad = affirmations::data_tradition(&data);
            let _freq = affirmations::data_frequency(&data);
            let _total = affirmations::data_total_affirmations(&data);
            let _contrib = affirmations::data_codex_contributions(&data);

            assert!(affirmations::data_codex_contributions(&data) == 0, 0);

            transfer::public_transfer(data, USER1);
        };
        ts::end(scenario);
    }

    // ===== Codex Out of Bounds Tests =====

    #[test]
    fun test_codex_entries_invalid_lineage() {
        let mut scenario = ts::begin(USER1);
        {
            let codex = affirmations::create_codex_kawsay_for_testing(ts::ctx(&mut scenario));

            // Invalid lineage returns 0
            assert!(affirmations::codex_entries_for_lineage(&codex, 99) == 0, 0);

            transfer::public_share_object(codex);
        };
        ts::end(scenario);
    }

    // ===== Fusion Edge Cases =====

    #[test]
    fun test_fuse_affirmations_both_empty() {
        let aff1 = string::utf8(b"");
        let aff2 = string::utf8(b"");

        let fused = affirmations::fuse_affirmations(&aff1, &aff2, 12345);
        assert!(fused == string::utf8(b""), 0);
    }

    // ===== Contribution Reward Edge Case =====

    #[test]
    fun test_contribution_reward_unknown_type() {
        // Unknown types return reflection reward (5 KAWSAY)
        assert!(affirmations::get_contribution_reward(99) == 5_000_000_000, 0);
    }
}
