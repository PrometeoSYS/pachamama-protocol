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
}
