/// Calendar Tests - Unit tests for the calendar module
#[test_only]
#[allow(unused_const)]
module pachamama::calendar_tests {
    use sui::test_scenario::{Self as ts};
    use pachamama::calendar::{Self};
    use std::string;

    // Test address
    const USER1: address = @0x1;

    // Moon constants
    const MOON_LOBO: u8 = 1;
    const MOON_FLORES: u8 = 5;
    const MOON_TRUENO: u8 = 8;
    const MOON_GRANO: u8 = 9;
    const MOON_NIEBLA: u8 = 12;

    // Season constants
    const SEASON_SPRING: u8 = 0;
    const SEASON_SUMMER: u8 = 1;
    const SEASON_AUTUMN: u8 = 2;
    const SEASON_WINTER: u8 = 3;
    const SEASON_EQUINOX: u8 = 4;
    const SEASON_SOLSTICE: u8 = 5;

    // Lineage constants
    const LINEAGE_ALTUS: u8 = 0;
    const LINEAGE_IGNIS: u8 = 2;

    // ===== Moon Calculation Tests =====

    #[test]
    fun test_calculate_moon_start_of_year() {
        // Day 1 (Jan 1) should be in early moons
        let moon = calendar::calculate_moon(1);
        assert!(moon >= 1 && moon <= 13, 0);
    }

    #[test]
    fun test_calculate_moon_end_of_year() {
        // Day 355 (Dec 21) should be Moon 1 (Luna del Lobo)
        let moon = calendar::calculate_moon(355);
        assert!(moon == MOON_LOBO, 0);
    }

    // ===== Lunar Phase Tests =====

    #[test]
    fun test_calculate_lunar_phase() {
        // Phase should be valid (0-5 for simplified)
        let phase = calendar::calculate_lunar_phase(0);
        assert!(phase <= 5, 0);

        let phase2 = calendar::calculate_lunar_phase(15);
        assert!(phase2 <= 5, 1);
    }

    // ===== Season Tests =====

    #[test]
    fun test_calculate_season_spring() {
        // Day 100 is in Spring (Mar 21 - Jun 20)
        let season = calendar::calculate_season(100);
        assert!(season == SEASON_SPRING, 0);
    }

    #[test]
    fun test_calculate_season_summer() {
        // Day 200 is in Summer (Jun 21 - Sep 22)
        let season = calendar::calculate_season(200);
        assert!(season == SEASON_SUMMER, 0);
    }

    #[test]
    fun test_calculate_season_autumn() {
        // Day 300 is in Autumn (Sep 23 - Dec 20)
        let season = calendar::calculate_season(300);
        assert!(season == SEASON_AUTUMN, 0);
    }

    #[test]
    fun test_calculate_season_winter() {
        // Day 360 is in Winter (Dec 21 - Mar 20)
        let season = calendar::calculate_season(360);
        assert!(season == SEASON_WINTER, 0);
    }

    #[test]
    fun test_calculate_season_equinox() {
        // Day 80 is Spring Equinox (Mar 20-21)
        let season = calendar::calculate_season(80);
        assert!(season == SEASON_EQUINOX, 0);
    }

    #[test]
    fun test_calculate_season_solstice() {
        // Day 172 is Summer Solstice (Jun 20-21)
        let season = calendar::calculate_season(172);
        assert!(season == SEASON_SOLSTICE, 0);
    }

    // ===== Moon Effect Tests =====

    #[test]
    fun test_moon_effect_lobo_supay_active() {
        let effect = calendar::get_moon_effect(MOON_LOBO);
        assert!(calendar::effect_supay_active(&effect), 0);
    }

    #[test]
    fun test_moon_effect_flores_evolution_bonus() {
        let effect = calendar::get_moon_effect(MOON_FLORES);
        assert!(calendar::effect_evolution_bonus(&effect) == 2500, 0); // 25%
    }

    #[test]
    fun test_moon_effect_trueno_mutation_bonus() {
        let effect = calendar::get_moon_effect(MOON_TRUENO);
        assert!(calendar::effect_mutation_bonus(&effect) == 5000, 0); // 50%
    }

    #[test]
    fun test_moon_effect_grano_kawsay_bonus() {
        let effect = calendar::get_moon_effect(MOON_GRANO);
        assert!(calendar::effect_kawsay_bonus(&effect) == 2500, 0); // 25%
    }

    #[test]
    fun test_moon_effect_niebla_genes_visible() {
        let effect = calendar::get_moon_effect(MOON_NIEBLA);
        assert!(calendar::effect_genes_visible(&effect), 0);
    }

    // ===== Breeding Bonus Tests =====

    #[test]
    fun test_breeding_bonus_semillas_altus() {
        // Luna de Semillas (4) gives bonus to ALTUS (0)
        let bonus = calendar::get_breeding_bonus_for_lineage(4, LINEAGE_ALTUS);
        assert!(bonus == 3000, 0); // 30%
    }

    #[test]
    fun test_breeding_bonus_sol_ignis() {
        // Luna del Sol (7) gives bonus to IGNIS (2)
        let bonus = calendar::get_breeding_bonus_for_lineage(7, LINEAGE_IGNIS);
        assert!(bonus == 3000, 0); // 30%
    }

    #[test]
    fun test_breeding_bonus_miel_universal() {
        // Luna de Miel (6) gives bonus to ALL lineages
        let bonus_altus = calendar::get_breeding_bonus_for_lineage(6, LINEAGE_ALTUS);
        let bonus_ignis = calendar::get_breeding_bonus_for_lineage(6, LINEAGE_IGNIS);
        assert!(bonus_altus == 3000, 0);
        assert!(bonus_ignis == 3000, 1);
    }

    #[test]
    fun test_breeding_bonus_no_bonus() {
        // Luna del Lobo (1) has no breeding bonus
        let bonus = calendar::get_breeding_bonus_for_lineage(MOON_LOBO, LINEAGE_ALTUS);
        assert!(bonus == 0, 0);
    }

    // ===== Long Cycle Tests =====

    #[test]
    fun test_tzolkin_sacred_day() {
        // Day 260 is sacred (Tzolkin cycle)
        assert!(calendar::is_tzolkin_sacred_day(260), 0);
        assert!(calendar::is_tzolkin_sacred_day(520), 1);
        assert!(!calendar::is_tzolkin_sacred_day(100), 2);
        assert!(!calendar::is_tzolkin_sacred_day(0), 3);
    }

    #[test]
    fun test_venus_return() {
        // 2922 days = 8 years
        assert!(calendar::is_venus_return(2922), 0);
        assert!(!calendar::is_venus_return(1000), 1);
    }

    #[test]
    fun test_cycle_constants() {
        assert!(calendar::cycle_tzolkin() == 260, 0);
        assert!(calendar::cycle_venus() == 2922, 1);
        assert!(calendar::cycle_saros() == 6585, 2);
        assert!(calendar::cycle_maya_jubilee() == 18993, 3);
    }

    // ===== Name Tests =====

    #[test]
    fun test_moon_names() {
        let name = calendar::moon_name(MOON_LOBO);
        assert!(name == string::utf8(b"Luna del Lobo"), 0);

        let name2 = calendar::moon_name(MOON_FLORES);
        assert!(name2 == string::utf8(b"Luna de Flores"), 1);
    }

    #[test]
    fun test_season_names() {
        let spring = calendar::season_name(SEASON_SPRING);
        assert!(spring == string::utf8(b"Primavera"), 0);

        let equinox = calendar::season_name(SEASON_EQUINOX);
        assert!(equinox == string::utf8(b"Equinoccio"), 1);
    }

    #[test]
    fun test_phase_names() {
        let new_moon = calendar::phase_name(0);
        assert!(new_moon == string::utf8(b"Luna Nueva"), 0);

        let full_moon = calendar::phase_name(2);
        assert!(full_moon == string::utf8(b"Luna Llena"), 1);
    }

    // ===== Calendar State Tests =====

    #[test]
    fun test_create_calendar_state() {
        let mut scenario = ts::begin(USER1);
        {
            let state = calendar::create_calendar_state_for_testing(ts::ctx(&mut scenario));

            assert!(calendar::state_current_moon(&state) == MOON_LOBO, 0);
            assert!(calendar::state_supay_active(&state), 1);
            assert!(!calendar::state_pachakuti_imminent(&state), 2);

            transfer::public_transfer(state, USER1);
        };
        ts::end(scenario);
    }
}
