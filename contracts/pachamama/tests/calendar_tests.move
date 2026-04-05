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

    // ===== Additional Cycle Tests =====

    #[test]
    fun test_pachakuti_cycle() {
        // Pachakuti is 18993 days (52 * 365 + 13)
        assert!(calendar::is_pachakuti_cycle(18993), 0);
        assert!(calendar::is_pachakuti_cycle(37986), 1); // 2x cycle
        assert!(!calendar::is_pachakuti_cycle(1000), 2);
        assert!(!calendar::is_pachakuti_cycle(0), 3);
    }

    #[test]
    fun test_saros_cycle() {
        // Saros is 6585 days
        assert!(calendar::is_saros_cycle(6585), 0);
        assert!(calendar::is_saros_cycle(13170), 1); // 2x cycle
        assert!(!calendar::is_saros_cycle(1000), 2);
    }

    // ===== MoonEffect View Functions Tests =====

    #[test]
    fun test_moon_effect_view_functions() {
        let effect = calendar::get_moon_effect(MOON_LOBO);

        // Test all effect view functions
        let _moon = calendar::effect_moon(&effect);
        let _name = calendar::effect_name(&effect);
        let _supay = calendar::effect_supay_active(&effect);
        let _evolution = calendar::effect_evolution_bonus(&effect);
        let _mutation = calendar::effect_mutation_bonus(&effect);
        let _kawsay = calendar::effect_kawsay_bonus(&effect);
        let _genes = calendar::effect_genes_visible(&effect);

        assert!(calendar::effect_moon(&effect) == MOON_LOBO, 0);
    }

    // ===== CalendarState View Functions Tests =====

    #[test]
    fun test_calendar_state_view_functions() {
        let mut scenario = ts::begin(USER1);
        {
            let state = calendar::create_calendar_state_for_testing(ts::ctx(&mut scenario));

            // Test all state view functions
            let _moon = calendar::state_current_moon(&state);
            let _phase = calendar::state_current_phase(&state);
            let _season = calendar::state_current_season(&state);
            let _supay = calendar::state_supay_active(&state);
            let _pachakuti = calendar::state_pachakuti_imminent(&state);

            transfer::public_transfer(state, USER1);
        };
        ts::end(scenario);
    }

    // ===== All Moon Tests =====

    #[test]
    fun test_all_moon_names() {
        // Test all 13 moons (based on actual implementation)
        let name1 = calendar::moon_name(1);
        assert!(name1 == string::utf8(b"Luna del Lobo"), 0);

        let name2 = calendar::moon_name(2);
        assert!(name2 == string::utf8(b"Luna de Hielo"), 1);

        let name3 = calendar::moon_name(3);
        assert!(name3 == string::utf8(b"Luna del Despertar"), 2);

        let name4 = calendar::moon_name(4);
        assert!(name4 == string::utf8(b"Luna de Semillas"), 3);

        let name5 = calendar::moon_name(5);
        assert!(name5 == string::utf8(b"Luna de Flores"), 4);

        let name6 = calendar::moon_name(6);
        assert!(name6 == string::utf8(b"Luna de Miel"), 5);

        let name7 = calendar::moon_name(7);
        assert!(name7 == string::utf8(b"Luna del Sol"), 6);

        let name8 = calendar::moon_name(8);
        assert!(name8 == string::utf8(b"Luna de Trueno"), 7);

        let name9 = calendar::moon_name(9);
        assert!(name9 == string::utf8(b"Luna de Grano"), 8);

        let name10 = calendar::moon_name(10);
        assert!(name10 == string::utf8(b"Luna de Cosecha"), 9);

        let name11 = calendar::moon_name(11);
        assert!(name11 == string::utf8(b"Luna de Sangre"), 10);

        let name12 = calendar::moon_name(12);
        assert!(name12 == string::utf8(b"Luna de Niebla"), 11);

        // Moon 13+ returns "Luna Larga" (default)
        let name13 = calendar::moon_name(13);
        assert!(name13 == string::utf8(b"Luna Larga"), 12);
    }

    // ===== All Phase Names Tests =====

    #[test]
    fun test_all_phase_names() {
        // Test simplified phases (0-3) and eclipse phases (8-9)
        let phase0 = calendar::phase_name(0);
        assert!(phase0 == string::utf8(b"Luna Nueva"), 0);

        let phase1 = calendar::phase_name(1);
        assert!(phase1 == string::utf8(b"Cuarto Creciente"), 1);

        // SIMPLE_FULL_MOON is 2
        let phase2 = calendar::phase_name(2);
        assert!(phase2 == string::utf8(b"Luna Llena"), 2);

        // SIMPLE_WANING is 3
        let phase3 = calendar::phase_name(3);
        assert!(phase3 == string::utf8(b"Cuarto Menguante"), 3);

        // PHASE_LUNAR_ECLIPSE is 8
        let phase8 = calendar::phase_name(8);
        assert!(phase8 == string::utf8(b"Eclipse Lunar"), 4);

        // PHASE_SOLAR_ECLIPSE is 9
        let phase9 = calendar::phase_name(9);
        assert!(phase9 == string::utf8(b"Eclipse Solar"), 5);
    }

    // ===== All Season Names Tests =====

    #[test]
    fun test_all_season_names() {
        let spring = calendar::season_name(SEASON_SPRING);
        assert!(spring == string::utf8(b"Primavera"), 0);

        let summer = calendar::season_name(SEASON_SUMMER);
        assert!(summer == string::utf8(b"Verano"), 1);

        let autumn = calendar::season_name(SEASON_AUTUMN);
        assert!(autumn == string::utf8(b"Otono"), 2);

        let winter = calendar::season_name(SEASON_WINTER);
        assert!(winter == string::utf8(b"Invierno"), 3);

        let equinox = calendar::season_name(SEASON_EQUINOX);
        assert!(equinox == string::utf8(b"Equinoccio"), 4);

        let solstice = calendar::season_name(SEASON_SOLSTICE);
        assert!(solstice == string::utf8(b"Solsticio"), 5);
    }

    // ===== Moon Calculation Range Tests =====

    #[test]
    fun test_moon_calculation_all_year() {
        // Test various days throughout the year
        let mut day = 1u64;
        while (day <= 365) {
            let moon = calendar::calculate_moon(day);
            assert!(moon >= 1 && moon <= 13, day);
            day = day + 30;
        };
    }

    // ===== All Moon Effects Tests =====

    #[test]
    fun test_all_moon_effects() {
        // Test that all 13 moons return valid effects
        let mut moon = 1u8;
        while (moon <= 13) {
            let effect = calendar::get_moon_effect(moon);
            assert!(calendar::effect_moon(&effect) == moon, (moon as u64));
            moon = moon + 1;
        };
    }

    // ===== Breeding Bonus for All Lineages Tests =====

    #[test]
    fun test_breeding_bonus_all_lineages() {
        // Test Luna de Miel (6) which gives bonus to all
        let lineage_umbra: u8 = 1;
        let lineage_lotus: u8 = 3;
        let lineage_amaru: u8 = 4;

        let bonus_umbra = calendar::get_breeding_bonus_for_lineage(6, lineage_umbra);
        assert!(bonus_umbra == 3000, 0);

        let bonus_lotus = calendar::get_breeding_bonus_for_lineage(6, lineage_lotus);
        assert!(bonus_lotus == 3000, 1);

        let bonus_amaru = calendar::get_breeding_bonus_for_lineage(6, lineage_amaru);
        assert!(bonus_amaru == 3000, 2);
    }
}
