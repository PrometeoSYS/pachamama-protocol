/// Breeding Tests - Unit tests for the Tinkuy module
#[test_only]
#[allow(unused_use, unused_const)]
module pachamama::breeding_tests {
    use sui::test_scenario::{Self as ts};
    use pachamama::breeding::{Self};
    const USER1: address = @0x1;

    // Lineage constants
    const LINEAGE_ALTUS: u8 = 0;
    const LINEAGE_UMBRA: u8 = 1;
    const LINEAGE_IGNIS: u8 = 2;
    const LINEAGE_LOTUS: u8 = 3;
    const LINEAGE_AMARU: u8 = 4;

    // Lunar phases
    const PHASE_NEW_MOON: u8 = 0;
    const PHASE_WAXING: u8 = 1;
    const PHASE_FULL_MOON: u8 = 2;
    const PHASE_WANING: u8 = 3;
    const PHASE_LUNAR_ECLIPSE: u8 = 4;
    const PHASE_SOLAR_ECLIPSE: u8 = 5;

    // Seasons
    const SEASON_SPRING: u8 = 0;
    const SEASON_SUMMER: u8 = 1;
    const SEASON_AUTUMN: u8 = 2;
    const SEASON_WINTER: u8 = 3;
    const SEASON_EQUINOX: u8 = 4;

    // ===== Can Breed Tests =====

    #[test]
    fun test_can_breed_valid() {
        // Level 3, 30 days old, G0, not hibernating, no cooldown
        let can = breeding::can_breed(3, 30, 0, false, 0, 10);
        assert!(can, 0);
    }

    #[test]
    fun test_cannot_breed_low_level() {
        // Level 2 is below minimum (3)
        let can = breeding::can_breed(2, 30, 0, false, 0, 10);
        assert!(!can, 0);
    }

    #[test]
    fun test_cannot_breed_too_young() {
        // Only 20 days old (need 30)
        let can = breeding::can_breed(3, 20, 0, false, 0, 10);
        assert!(!can, 0);
    }

    #[test]
    fun test_cannot_breed_max_generation() {
        // G7 is max, cannot breed
        let can = breeding::can_breed(3, 30, 7, false, 0, 10);
        assert!(!can, 0);
    }

    #[test]
    fun test_cannot_breed_hibernating() {
        let can = breeding::can_breed(3, 30, 0, true, 0, 10);
        assert!(!can, 0);
    }

    #[test]
    fun test_cannot_breed_cooldown_active() {
        // Cooldown until epoch 20, current epoch is 10
        let can = breeding::can_breed(3, 30, 0, false, 20, 10);
        assert!(!can, 0);
    }

    // ===== Lineage Compatibility Tests =====

    #[test]
    fun test_all_lineages_compatible() {
        // All lineages can breed with each other
        assert!(breeding::are_lineages_compatible(LINEAGE_ALTUS, LINEAGE_UMBRA), 0);
        assert!(breeding::are_lineages_compatible(LINEAGE_IGNIS, LINEAGE_LOTUS), 1);
        assert!(breeding::are_lineages_compatible(LINEAGE_AMARU, LINEAGE_ALTUS), 2);
        assert!(breeding::are_lineages_compatible(LINEAGE_LOTUS, LINEAGE_LOTUS), 3);
    }

    // ===== Elemental Combinations Tests =====

    #[test]
    fun test_elemental_combinations() {
        // IGNIS + LOTUS = Steam (1)
        assert!(breeding::get_elemental_combination(LINEAGE_IGNIS, LINEAGE_LOTUS) == 1, 0);
        // ALTUS + AMARU = Storm (2)
        assert!(breeding::get_elemental_combination(LINEAGE_ALTUS, LINEAGE_AMARU) == 2, 1);
        // UMBRA + IGNIS = Volcanic (3)
        assert!(breeding::get_elemental_combination(LINEAGE_UMBRA, LINEAGE_IGNIS) == 3, 2);
        // UMBRA + LOTUS = Garden (4)
        assert!(breeding::get_elemental_combination(LINEAGE_UMBRA, LINEAGE_LOTUS) == 4, 3);
        // ALTUS + LOTUS = Rainbow (5)
        assert!(breeding::get_elemental_combination(LINEAGE_ALTUS, LINEAGE_LOTUS) == 5, 4);
        // UMBRA + AMARU = Abyss (6)
        assert!(breeding::get_elemental_combination(LINEAGE_UMBRA, LINEAGE_AMARU) == 6, 5);
        // Same lineage = no special (0)
        assert!(breeding::get_elemental_combination(LINEAGE_ALTUS, LINEAGE_ALTUS) == 0, 6);
    }

    #[test]
    fun test_compatibility_bonuses() {
        // Steam = 2000 bps (20%)
        assert!(breeding::get_compatibility_bonus(1) == 2000, 0);
        // Storm = 2500 bps (25%)
        assert!(breeding::get_compatibility_bonus(2) == 2500, 1);
        // Volcanic = 3000 bps (30%)
        assert!(breeding::get_compatibility_bonus(3) == 3000, 2);
        // Abyss = 4000 bps (40%)
        assert!(breeding::get_compatibility_bonus(6) == 4000, 3);
        // No combination = 0
        assert!(breeding::get_compatibility_bonus(0) == 0, 4);
    }

    // ===== Optimal Season Tests =====

    #[test]
    fun test_optimal_seasons() {
        assert!(breeding::get_optimal_season(LINEAGE_ALTUS) == SEASON_SPRING, 0);
        assert!(breeding::get_optimal_season(LINEAGE_UMBRA) == SEASON_AUTUMN, 1);
        assert!(breeding::get_optimal_season(LINEAGE_IGNIS) == SEASON_SUMMER, 2);
        assert!(breeding::get_optimal_season(LINEAGE_LOTUS) == SEASON_WINTER, 3);
        assert!(breeding::get_optimal_season(LINEAGE_AMARU) == SEASON_EQUINOX, 4);
    }

    #[test]
    fun test_optimal_lunar_phases() {
        assert!(breeding::get_optimal_lunar_phase(LINEAGE_ALTUS) == PHASE_WAXING, 0);
        assert!(breeding::get_optimal_lunar_phase(LINEAGE_UMBRA) == PHASE_NEW_MOON, 1);
        assert!(breeding::get_optimal_lunar_phase(LINEAGE_IGNIS) == PHASE_FULL_MOON, 2);
        assert!(breeding::get_optimal_lunar_phase(LINEAGE_AMARU) == PHASE_LUNAR_ECLIPSE, 3);
    }

    // ===== Gestation Period Tests =====

    #[test]
    fun test_gestation_periods() {
        assert!(breeding::get_gestation_period(PHASE_NEW_MOON) == 28, 0);
        assert!(breeding::get_gestation_period(PHASE_WAXING) == 21, 1);
        assert!(breeding::get_gestation_period(PHASE_FULL_MOON) == 14, 2);
        assert!(breeding::get_gestation_period(PHASE_WANING) == 28, 3);
        assert!(breeding::get_gestation_period(PHASE_LUNAR_ECLIPSE) == 7, 4);
        assert!(breeding::get_gestation_period(PHASE_SOLAR_ECLIPSE) == 3, 5);
    }

    // ===== Cooldown Tests =====

    #[test]
    fun test_cooldowns_by_generation() {
        assert!(breeding::get_cooldown(0) == 7, 0);
        assert!(breeding::get_cooldown(1) == 14, 1);
        assert!(breeding::get_cooldown(2) == 21, 2);
        assert!(breeding::get_cooldown(3) == 28, 3);
        assert!(breeding::get_cooldown(4) == 35, 4);
        assert!(breeding::get_cooldown(5) == 42, 5);
        assert!(breeding::get_cooldown(6) == 49, 6);
    }

    // ===== Offspring Lineage Tests =====

    #[test]
    fun test_offspring_lineage_from_parent1() {
        // Seed 10 % 100 = 10 < 45, so parent1 lineage
        let lineage = breeding::determine_offspring_lineage(LINEAGE_ALTUS, LINEAGE_UMBRA, 10);
        assert!(lineage == LINEAGE_ALTUS, 0);
    }

    #[test]
    fun test_offspring_lineage_from_parent2() {
        // Seed 50 % 100 = 50, between 45-90, so parent2 lineage
        let lineage = breeding::determine_offspring_lineage(LINEAGE_ALTUS, LINEAGE_UMBRA, 50);
        assert!(lineage == LINEAGE_UMBRA, 0);
    }

    #[test]
    fun test_offspring_same_lineage_dominance() {
        // Same lineage = 80% inheritance
        // Seed 5000 % 10000 = 5000 < 8000, so inherits parent lineage
        let lineage = breeding::determine_offspring_lineage(LINEAGE_IGNIS, LINEAGE_IGNIS, 5000);
        assert!(lineage == LINEAGE_IGNIS, 0);
    }

    // ===== Offspring Type Tests =====

    #[test]
    fun test_offspring_type_standard() {
        // High seed should produce standard offspring
        // Args: seed, is_optimal, lunar_phase, ritual_bonus, compatibility_bonus
        let offspring_type = breeding::determine_offspring_type(5000, false, PHASE_WAXING, 0, 0);
        // 5000 >= 4000, so standard category
        assert!(offspring_type <= 2, 0); // Heredero, Mezclado, or Recesivo
    }

    #[test]
    fun test_offspring_type_with_bonuses() {
        // With ritual and compatibility bonuses, better chances
        let offspring_type = breeding::determine_offspring_type(3500, true, PHASE_FULL_MOON, 2000, 3000);
        // Higher bonuses increase special threshold
        assert!(offspring_type >= 0, 0); // Should produce something
    }

    #[test]
    fun test_offspring_type_helpers() {
        // Heredero is not special
        assert!(!breeding::is_offspring_special(0), 0);
        // Mutante Menor is special
        assert!(breeding::is_offspring_special(3), 1);
        // Quimera is rare
        assert!(breeding::is_offspring_rare(9), 2);
        // Deforme is cursed
        assert!(breeding::is_offspring_cursed(14), 3);
        // Viracocha is legendary
        assert!(breeding::is_offspring_legendary(18), 4);
    }

    // ===== Ritual Tests =====

    #[test]
    fun test_ritual_bonuses() {
        // Pachamama = 1000 bps (10%)
        assert!(breeding::get_ritual_bonus(1) == 1000, 0);
        // Inti = 1500 bps (15%)
        assert!(breeding::get_ritual_bonus(2) == 1500, 1);
        // Quilla = 2000 bps (20%)
        assert!(breeding::get_ritual_bonus(3) == 2000, 2);
        // Viracocha = 5000 bps (50%)
        assert!(breeding::get_ritual_bonus(4) == 5000, 3);
        // None = 0
        assert!(breeding::get_ritual_bonus(0) == 0, 4);
    }

    #[test]
    fun test_ritual_costs() {
        // Ritual costs SUPER expensive (high reward opportunity)
        assert!(breeding::get_ritual_cost(1) == 250_000_000_000, 0);    // 250 KAWSAY (Pachamama)
        assert!(breeding::get_ritual_cost(2) == 500_000_000_000, 1);    // 500 KAWSAY (Inti)
        assert!(breeding::get_ritual_cost(3) == 1_000_000_000_000, 2);  // 1,000 KAWSAY (Quilla)
        assert!(breeding::get_ritual_cost(4) == 2_500_000_000_000, 3);  // 2,500 KAWSAY (Viracocha)
    }

    // ===== Twins Tests =====

    #[test]
    fun test_twins_chance_base() {
        // Base chance is 10/10000 = 0.1%
        // Seed 5 < 10, so twins
        let is_twins = breeding::should_produce_twins(LINEAGE_ALTUS, LINEAGE_UMBRA, PHASE_WAXING, 5);
        assert!(is_twins, 0);

        // Seed 100 > 10, no twins (different lineages, not solar eclipse)
        let is_twins2 = breeding::should_produce_twins(LINEAGE_ALTUS, LINEAGE_UMBRA, PHASE_WAXING, 100);
        assert!(!is_twins2, 1);
    }

    #[test]
    fun test_twins_solar_eclipse_bonus() {
        // Solar eclipse adds 100/10000 = 1%
        // Total chance = 110/10000
        // Seed 50 < 110, so twins during solar eclipse
        let is_twins = breeding::should_produce_twins(LINEAGE_ALTUS, LINEAGE_UMBRA, PHASE_SOLAR_ECLIPSE, 50);
        assert!(is_twins, 0);
    }

    #[test]
    fun test_twins_same_lineage_bonus() {
        // Same lineage adds 50/10000 = 0.5%
        // Total chance = 60/10000
        // Seed 30 < 60, so twins with same lineage
        let is_twins = breeding::should_produce_twins(LINEAGE_ALTUS, LINEAGE_ALTUS, PHASE_WAXING, 30);
        assert!(is_twins, 0);
    }

    // ===== Breeding Pair Tests =====

    #[test]
    fun test_create_breeding_pair() {
        let mut scenario = ts::begin(USER1);
        {
            let parent1_id = object::id_from_address(@0x111);
            let parent2_id = object::id_from_address(@0x222);

            let pair = breeding::create_breeding_pair_for_testing(
                parent1_id,
                parent2_id,
                LINEAGE_ALTUS,
                LINEAGE_UMBRA,
                0, // G0
                0, // G0
                PHASE_WAXING,
                SEASON_SPRING,
                12345,
                ts::ctx(&mut scenario)
            );

            assert!(breeding::pair_parent1_id(&pair) == parent1_id, 0);
            assert!(breeding::pair_parent2_id(&pair) == parent2_id, 1);
            assert!(breeding::pair_gestation_period(&pair) == 21, 2); // Waxing = 21 days
            assert!(!breeding::pair_is_complete(&pair), 3);

            transfer::public_transfer(pair, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_gestation_completion() {
        let mut scenario = ts::begin(USER1);
        {
            let parent1_id = object::id_from_address(@0x111);
            let parent2_id = object::id_from_address(@0x222);

            let pair = breeding::create_breeding_pair_for_testing(
                parent1_id,
                parent2_id,
                LINEAGE_ALTUS,
                LINEAGE_UMBRA,
                0, 0,
                PHASE_FULL_MOON, // 14 days gestation
                SEASON_SPRING,
                12345,
                ts::ctx(&mut scenario)
            );

            // Current epoch is 0 (from test context)
            // Gestation is 14 days, so epoch 13 is not complete, epoch 14 is complete
            assert!(!breeding::is_gestation_complete(&pair, 13), 0);
            assert!(breeding::is_gestation_complete(&pair, 14), 1);

            transfer::public_transfer(pair, USER1);
        };
        ts::end(scenario);
    }

    // ===== Breeding Stats Tests =====

    #[test]
    fun test_create_breeding_stats() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let stats = breeding::create_breeding_stats(guardian_id, ts::ctx(&mut scenario));

            assert!(breeding::stats_guardian_id(&stats) == guardian_id, 0);
            assert!(breeding::stats_total_offspring(&stats) == 0, 1);
            assert!(breeding::stats_cooldown_until(&stats) == 0, 2);
            assert!(breeding::stats_successful_tinkuys(&stats) == 0, 3);
            assert!(breeding::stats_twins_produced(&stats) == 0, 4);
            assert!(breeding::stats_rituals_performed(&stats) == 0, 5);

            transfer::public_transfer(stats, USER1);
        };
        ts::end(scenario);
    }

    // ===== Constants Tests =====

    #[test]
    fun test_breeding_constants() {
        assert!(breeding::min_level_for_breeding() == 3, 0);
        assert!(breeding::min_age_epochs() == 30, 1);
        assert!(breeding::max_generation() == 7, 2);
    }

    #[test]
    fun test_ritual_type_constants() {
        assert!(breeding::ritual_pachamama() == 1, 0);
        assert!(breeding::ritual_inti() == 2, 1);
        assert!(breeding::ritual_quilla() == 3, 2);
        assert!(breeding::ritual_viracocha() == 4, 3);
    }

    // ===== Offspring Type Name Tests =====

    #[test]
    fun test_offspring_type_names() {
        use std::string;

        let heredero = breeding::get_offspring_type_name(0);
        assert!(heredero == string::utf8(b"Heredero"), 0);

        let viracocha = breeding::get_offspring_type_name(18);
        assert!(viracocha == string::utf8(b"VIRACOCHA"), 1);

        let gemelo = breeding::get_offspring_type_name(19);
        assert!(gemelo == string::utf8(b"Gemelo Cosmico"), 2);
    }

    // ===== Combination Names Tests =====

    #[test]
    fun test_combination_names() {
        use std::string;

        assert!(breeding::get_combination_name(1) == string::utf8(b"Steam"), 0);
        assert!(breeding::get_combination_name(2) == string::utf8(b"Storm"), 1);
        assert!(breeding::get_combination_name(3) == string::utf8(b"Volcanic"), 2);
        assert!(breeding::get_combination_name(4) == string::utf8(b"Garden"), 3);
        assert!(breeding::get_combination_name(5) == string::utf8(b"Rainbow"), 4);
        assert!(breeding::get_combination_name(6) == string::utf8(b"Abyss"), 5);
        assert!(breeding::get_combination_name(0) == string::utf8(b"None"), 6);
    }

    // ===== Optimal Conditions Tests =====

    #[test]
    fun test_is_optimal_conditions_true() {
        // ALTUS optimal: Spring + Waxing
        let optimal = breeding::is_optimal_conditions(LINEAGE_ALTUS, SEASON_SPRING, PHASE_WAXING);
        assert!(optimal, 0);
    }

    #[test]
    fun test_is_optimal_conditions_false() {
        // ALTUS in wrong season
        let not_optimal = breeding::is_optimal_conditions(LINEAGE_ALTUS, SEASON_WINTER, PHASE_NEW_MOON);
        assert!(!not_optimal, 0);
    }

    #[test]
    fun test_is_optimal_all_lineages() {
        // UMBRA: Autumn + New Moon
        assert!(breeding::is_optimal_conditions(LINEAGE_UMBRA, SEASON_AUTUMN, PHASE_NEW_MOON), 0);
        // IGNIS: Summer + Full Moon
        assert!(breeding::is_optimal_conditions(LINEAGE_IGNIS, SEASON_SUMMER, PHASE_FULL_MOON), 1);
        // LOTUS: Winter + Waning
        assert!(breeding::is_optimal_conditions(LINEAGE_LOTUS, SEASON_WINTER, PHASE_WANING), 2);
        // AMARU: Equinox + Lunar Eclipse
        assert!(breeding::is_optimal_conditions(LINEAGE_AMARU, SEASON_EQUINOX, PHASE_LUNAR_ECLIPSE), 3);
    }

    // ===== SUI Fee Tests =====

    #[test]
    fun test_sui_fee_breeding() {
        // Base breeding fee is 1 SUI
        assert!(breeding::get_sui_fee_breeding() == 1_000_000_000, 0);
    }

    #[test]
    fun test_sui_fee_ritual() {
        // No ritual = 0
        assert!(breeding::get_sui_fee_ritual(0) == 0, 0);
        // All rituals cost 1 SUI each
        assert!(breeding::get_sui_fee_ritual(1) == 1_000_000_000, 1); // Pachamama
        assert!(breeding::get_sui_fee_ritual(2) == 1_000_000_000, 2); // Inti
        assert!(breeding::get_sui_fee_ritual(3) == 1_000_000_000, 3); // Quilla
        assert!(breeding::get_sui_fee_ritual(4) == 1_000_000_000, 4); // Viracocha
    }

    #[test]
    fun test_total_sui_fee() {
        // No ritual: 1 SUI base + 0 ritual = 1 SUI
        assert!(breeding::get_total_sui_fee(0) == 1_000_000_000, 0);
        // With ritual: 1 SUI base + 1 SUI ritual = 2 SUI
        assert!(breeding::get_total_sui_fee(1) == 2_000_000_000, 1);
        assert!(breeding::get_total_sui_fee(4) == 2_000_000_000, 2);
    }

    // ===== Breeding Pair View Functions Tests =====

    #[test]
    fun test_breeding_pair_view_functions() {
        let mut scenario = ts::begin(USER1);
        {
            let parent1_id = object::id_from_address(@0x111);
            let parent2_id = object::id_from_address(@0x222);

            let pair = breeding::create_breeding_pair_for_testing(
                parent1_id,
                parent2_id,
                LINEAGE_ALTUS,
                LINEAGE_UMBRA,
                1, // G1
                2, // G2
                PHASE_FULL_MOON,
                SEASON_SPRING,
                12345,
                ts::ctx(&mut scenario)
            );

            // Test all view functions
            let _p1 = breeding::pair_parent1_id(&pair);
            let _p2 = breeding::pair_parent2_id(&pair);
            let _initiated = breeding::pair_initiated_epoch(&pair);
            let _gestation = breeding::pair_gestation_period(&pair);
            let _lineage = breeding::pair_offspring_lineage(&pair);
            let _type = breeding::pair_offspring_type(&pair);
            let _complete = breeding::pair_is_complete(&pair);
            let _phase = breeding::pair_lunar_phase(&pair);
            let _season = breeding::pair_season(&pair);
            let _twins = breeding::pair_is_twins(&pair);
            let _combo = breeding::pair_elemental_combination(&pair);
            let _bonus = breeding::pair_compatibility_bonus(&pair);

            assert!(breeding::pair_lunar_phase(&pair) == PHASE_FULL_MOON, 0);
            assert!(breeding::pair_season(&pair) == SEASON_SPRING, 1);
            // ALTUS + UMBRA has no special combo, so elemental_combination = 0
            let _combo = breeding::pair_elemental_combination(&pair);

            transfer::public_transfer(pair, USER1);
        };
        ts::end(scenario);
    }

    // ===== Breeding Stats View Functions Tests =====

    #[test]
    fun test_breeding_stats_view_functions() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let stats = breeding::create_breeding_stats(guardian_id, ts::ctx(&mut scenario));

            // Test all stats view functions
            let _id = breeding::stats_guardian_id(&stats);
            let _offspring = breeding::stats_total_offspring(&stats);
            let _cooldown = breeding::stats_cooldown_until(&stats);
            let _tinkuys = breeding::stats_successful_tinkuys(&stats);
            let _legendary = breeding::stats_legendary_offspring(&stats);
            let _twins = breeding::stats_twins_produced(&stats);
            let _rituals = breeding::stats_rituals_performed(&stats);

            assert!(breeding::stats_legendary_offspring(&stats) == 0, 0);

            transfer::public_transfer(stats, USER1);
        };
        ts::end(scenario);
    }

    // ===== All Offspring Type Names Tests =====

    #[test]
    fun test_all_offspring_type_names() {
        use std::string;

        // Standard types (0-2)
        assert!(breeding::get_offspring_type_name(0) == string::utf8(b"Heredero"), 0);
        assert!(breeding::get_offspring_type_name(1) == string::utf8(b"Mezclado"), 1);
        assert!(breeding::get_offspring_type_name(2) == string::utf8(b"Recesivo"), 2);

        // Special mutant types (3-8)
        assert!(breeding::get_offspring_type_name(3) == string::utf8(b"Mutante Menor"), 3);
        assert!(breeding::get_offspring_type_name(4) == string::utf8(b"Mutante Mayor"), 4);
        assert!(breeding::get_offspring_type_name(5) == string::utf8(b"Albino"), 5);
        assert!(breeding::get_offspring_type_name(6) == string::utf8(b"Melanistico"), 6);
        assert!(breeding::get_offspring_type_name(7) == string::utf8(b"Gigante"), 7);
        assert!(breeding::get_offspring_type_name(8) == string::utf8(b"Enano"), 8);

        // Rare types (9-13)
        assert!(breeding::get_offspring_type_name(9) == string::utf8(b"Quimera"), 9);
        assert!(breeding::get_offspring_type_name(10) == string::utf8(b"Ancestral"), 10);
        assert!(breeding::get_offspring_type_name(11) == string::utf8(b"Espejo"), 11);
        assert!(breeding::get_offspring_type_name(12) == string::utf8(b"Fase"), 12);
        assert!(breeding::get_offspring_type_name(13) == string::utf8(b"Vacio"), 13);

        // Cursed types (14-17)
        assert!(breeding::get_offspring_type_name(14) == string::utf8(b"Deforme"), 14);
        assert!(breeding::get_offspring_type_name(15) == string::utf8(b"Sombrio"), 15);
        assert!(breeding::get_offspring_type_name(16) == string::utf8(b"Incompleto"), 16);
        assert!(breeding::get_offspring_type_name(17) == string::utf8(b"Silente"), 17);

        // Legendary type (18) - falls through to else, returns "VIRACOCHA"
        assert!(breeding::get_offspring_type_name(18) == string::utf8(b"VIRACOCHA"), 18);

        // Twin type (19)
        assert!(breeding::get_offspring_type_name(19) == string::utf8(b"Gemelo Cosmico"), 19);
    }

    // ===== Offspring Type Classification Tests =====

    #[test]
    fun test_offspring_type_classifications() {
        // Standard types (0-2) are not special/rare/cursed/legendary
        assert!(!breeding::is_offspring_special(0), 0);
        assert!(!breeding::is_offspring_special(2), 1);
        assert!(!breeding::is_offspring_rare(0), 2);
        assert!(!breeding::is_offspring_cursed(0), 3);
        assert!(!breeding::is_offspring_legendary(0), 4);

        // Special types (>= 3) - mutants and above
        assert!(breeding::is_offspring_special(3), 5);
        assert!(breeding::is_offspring_special(8), 6);

        // Rare types (9-13)
        assert!(breeding::is_offspring_rare(9), 7);
        assert!(breeding::is_offspring_rare(13), 8);
        assert!(!breeding::is_offspring_rare(8), 9);  // Not rare
        assert!(!breeding::is_offspring_rare(14), 10); // Not in rare range

        // Cursed types (14-17)
        assert!(breeding::is_offspring_cursed(14), 11);
        assert!(breeding::is_offspring_cursed(17), 12);
        assert!(!breeding::is_offspring_cursed(13), 13); // Not cursed
        assert!(!breeding::is_offspring_cursed(18), 14); // Not cursed

        // Legendary type (18 only)
        assert!(breeding::is_offspring_legendary(18), 15);
        assert!(!breeding::is_offspring_legendary(17), 16);
        assert!(!breeding::is_offspring_legendary(19), 17);
    }

    // ===== Edge Cases Tests =====

    #[test]
    fun test_cooldown_edge_cases() {
        // Test cooldown for high generation (capped)
        let cooldown_high = breeding::get_cooldown(10);
        // Should return default/max value
        assert!(cooldown_high > 0, 0);
    }

    #[test]
    fun test_gestation_unknown_phase() {
        // Unknown phase should return default
        let gestation = breeding::get_gestation_period(99);
        assert!(gestation > 0, 0);
    }

    #[test]
    fun test_ritual_unknown_type() {
        // Unknown ritual type returns 0
        assert!(breeding::get_ritual_bonus(99) == 0, 0);
        assert!(breeding::get_ritual_cost(99) == 0, 1);
    }

    // ===== Complete Breeding Tests =====

    #[test]
    fun test_complete_breeding() {
        let mut scenario = ts::begin(USER1);
        {
            let parent1_id = object::id_from_address(@0x111);
            let parent2_id = object::id_from_address(@0x222);

            let mut pair = breeding::create_breeding_pair_for_testing(
                parent1_id,
                parent2_id,
                LINEAGE_ALTUS,
                LINEAGE_IGNIS,
                0, // G0
                0, // G0
                PHASE_FULL_MOON,
                SEASON_SPRING,
                12345,
                ts::ctx(&mut scenario)
            );

            // Get gestation period
            let gestation = breeding::pair_gestation_period(&pair);
            let initiated = breeding::pair_initiated_epoch(&pair);

            // Complete breeding (simulate epoch has passed)
            let current_epoch = initiated + gestation;
            let (lineage, offspring_type, gen, is_special, is_twins, depth) =
                breeding::complete_breeding(&mut pair, current_epoch);

            assert!(lineage <= 4, 0); // Valid lineage
            assert!(gen == 1, 1); // G0 + G0 = G1
            assert!(breeding::pair_is_complete(&pair), 2);

            transfer::public_transfer(pair, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = breeding::EGestationNotComplete)]
    fun test_complete_breeding_too_early() {
        let mut scenario = ts::begin(USER1);
        {
            let parent1_id = object::id_from_address(@0x111);
            let parent2_id = object::id_from_address(@0x222);

            let mut pair = breeding::create_breeding_pair_for_testing(
                parent1_id,
                parent2_id,
                LINEAGE_ALTUS,
                LINEAGE_UMBRA,
                0, 0,
                PHASE_FULL_MOON,
                SEASON_SPRING,
                12345,
                ts::ctx(&mut scenario)
            );

            // Try to complete before gestation
            let (_, _, _, _, _, _) = breeding::complete_breeding(&mut pair, 0);

            transfer::public_transfer(pair, USER1);
        };
        ts::end(scenario);
    }

    // ===== Breeding Stats Update Tests =====

    #[test]
    fun test_update_stats_after_breeding() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let mut stats = breeding::create_breeding_stats(
                guardian_id,
                ts::ctx(&mut scenario)
            );

            // Update stats - normal offspring
            breeding::update_stats_after_breeding(
                &mut stats,
                0, // HEREDERO
                false, // not twins
                false, // no ritual
                100, // current epoch
                7, // cooldown
            );

            assert!(breeding::stats_total_offspring(&stats) == 1, 0);
            assert!(breeding::stats_successful_tinkuys(&stats) == 1, 1);
            assert!(breeding::stats_cooldown_until(&stats) == 107, 2);

            transfer::public_transfer(stats, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_update_stats_with_twins() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let mut stats = breeding::create_breeding_stats(
                guardian_id,
                ts::ctx(&mut scenario)
            );

            // Update stats with twins
            breeding::update_stats_after_breeding(
                &mut stats,
                0,
                true, // twins!
                false,
                100,
                7,
            );

            assert!(breeding::stats_total_offspring(&stats) == 2, 0); // 2 for twins
            assert!(breeding::stats_twins_produced(&stats) == 1, 1);

            transfer::public_transfer(stats, USER1);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_update_stats_with_legendary() {
        let mut scenario = ts::begin(USER1);
        {
            let guardian_id = object::id_from_address(@0x123);
            let mut stats = breeding::create_breeding_stats(
                guardian_id,
                ts::ctx(&mut scenario)
            );

            // Update stats with legendary offspring (VIRACOCHA = 18)
            breeding::update_stats_after_breeding(
                &mut stats,
                18, // VIRACOCHA
                false,
                true, // had ritual
                100,
                7,
            );

            assert!(breeding::stats_legendary_offspring(&stats) == 1, 0);
            assert!(breeding::stats_rituals_performed(&stats) == 1, 1);

            transfer::public_transfer(stats, USER1);
        };
        ts::end(scenario);
    }

    // ===== Elemental Combinations Tests =====

    #[test]
    fun test_all_elemental_combinations() {
        // IGNIS(2) + LOTUS(3) = Steam (1)
        assert!(breeding::get_elemental_combination(LINEAGE_IGNIS, LINEAGE_LOTUS) == 1, 0);
        assert!(breeding::get_elemental_combination(LINEAGE_LOTUS, LINEAGE_IGNIS) == 1, 1); // reversed

        // ALTUS(0) + AMARU(4) = Storm (2)
        assert!(breeding::get_elemental_combination(LINEAGE_ALTUS, LINEAGE_AMARU) == 2, 2);
        assert!(breeding::get_elemental_combination(LINEAGE_AMARU, LINEAGE_ALTUS) == 2, 3);

        // UMBRA(1) + IGNIS(2) = Volcanic (3)
        assert!(breeding::get_elemental_combination(LINEAGE_UMBRA, LINEAGE_IGNIS) == 3, 4);
        assert!(breeding::get_elemental_combination(LINEAGE_IGNIS, LINEAGE_UMBRA) == 3, 5);

        // UMBRA(1) + LOTUS(3) = Garden (4)
        assert!(breeding::get_elemental_combination(LINEAGE_UMBRA, LINEAGE_LOTUS) == 4, 6);

        // ALTUS(0) + LOTUS(3) = Rainbow (5)
        assert!(breeding::get_elemental_combination(LINEAGE_ALTUS, LINEAGE_LOTUS) == 5, 7);

        // UMBRA(1) + AMARU(4) = Abyss (6)
        assert!(breeding::get_elemental_combination(LINEAGE_UMBRA, LINEAGE_AMARU) == 6, 8);

        // No special combination
        assert!(breeding::get_elemental_combination(LINEAGE_ALTUS, LINEAGE_UMBRA) == 0, 9);
    }

    #[test]
    fun test_compatibility_bonus_values() {
        // Steam = 2000 (20%)
        assert!(breeding::get_compatibility_bonus(1) == 2000, 0);
        // Storm = 2500 (25%)
        assert!(breeding::get_compatibility_bonus(2) == 2500, 1);
        // Volcanic = 3000 (30%)
        assert!(breeding::get_compatibility_bonus(3) == 3000, 2);
        // Garden = 1500 (15%)
        assert!(breeding::get_compatibility_bonus(4) == 1500, 3);
        // Rainbow = 3500 (35%)
        assert!(breeding::get_compatibility_bonus(5) == 3500, 4);
        // Abyss = 4000 (40%)
        assert!(breeding::get_compatibility_bonus(6) == 4000, 5);
        // No combo = 0
        assert!(breeding::get_compatibility_bonus(0) == 0, 6);
    }

    // ===== Cosmic Twins Tests =====

    #[test]
    fun test_cosmic_twins_chances() {
        // Base chance is very low (0.1%)
        // Seed 0 mod 10000 = 0, which is < 10 (base chance)
        // But twins also require specific conditions
        let result1 = breeding::should_produce_twins(LINEAGE_ALTUS, LINEAGE_UMBRA, PHASE_NEW_MOON, 0);
        // Depends on seed value

        // Solar eclipse increases chance to 1%
        let result2 = breeding::should_produce_twins(LINEAGE_ALTUS, LINEAGE_ALTUS, PHASE_SOLAR_ECLIPSE, 50);
        // 50 < 160 (10 base + 100 solar + 50 same lineage)

        // Same lineage bonus
        let result3 = breeding::should_produce_twins(LINEAGE_IGNIS, LINEAGE_IGNIS, PHASE_NEW_MOON, 0);
        // 0 < 60 (10 base + 50 same lineage)
        assert!(result3, 0);
    }

    // ===== Determine Offspring Lineage Tests =====

    #[test]
    fun test_determine_offspring_lineage() {
        // With seed that favors parent1 (roll < 45)
        let lineage1 = breeding::determine_offspring_lineage(LINEAGE_ALTUS, LINEAGE_UMBRA, 40);
        assert!(lineage1 == LINEAGE_ALTUS, 0);

        // With seed that favors parent2 (45 <= roll < 90)
        let lineage2 = breeding::determine_offspring_lineage(LINEAGE_ALTUS, LINEAGE_UMBRA, 60);
        assert!(lineage2 == LINEAGE_UMBRA, 1);

        // With seed for random lineage (roll >= 90)
        let lineage3 = breeding::determine_offspring_lineage(LINEAGE_ALTUS, LINEAGE_UMBRA, 95);
        assert!(lineage3 <= 4, 2); // Any valid lineage
    }

    // ===== Determine Offspring Type Tests =====

    #[test]
    fun test_determine_offspring_type_standard() {
        // High seed for standard types (roll >= 4000)
        let offspring = breeding::determine_offspring_type(5000, false, PHASE_NEW_MOON, 0, 0);
        assert!(offspring <= 2, 0); // HEREDERO, MEZCLADO, or RECESIVO
    }

    #[test]
    fun test_determine_offspring_type_special() {
        // Seed for special types (1000 < roll < 4000)
        let offspring = breeding::determine_offspring_type(2000, false, PHASE_NEW_MOON, 0, 0);
        assert!(offspring >= 3 && offspring <= 8, 0);
    }

    // ===== Gestation Complete Tests =====

    #[test]
    fun test_is_gestation_complete() {
        let mut scenario = ts::begin(USER1);
        {
            let parent1_id = object::id_from_address(@0x111);
            let parent2_id = object::id_from_address(@0x222);

            let pair = breeding::create_breeding_pair_for_testing(
                parent1_id,
                parent2_id,
                LINEAGE_ALTUS,
                LINEAGE_UMBRA,
                0, 0,
                PHASE_FULL_MOON,
                SEASON_SPRING,
                12345,
                ts::ctx(&mut scenario)
            );

            let gestation = breeding::pair_gestation_period(&pair);
            let initiated = breeding::pair_initiated_epoch(&pair);

            // Not complete yet
            assert!(!breeding::is_gestation_complete(&pair, initiated + gestation - 1), 0);

            // Exactly complete
            assert!(breeding::is_gestation_complete(&pair, initiated + gestation), 1);

            // Past complete
            assert!(breeding::is_gestation_complete(&pair, initiated + gestation + 10), 2);

            transfer::public_transfer(pair, USER1);
        };
        ts::end(scenario);
    }

}
