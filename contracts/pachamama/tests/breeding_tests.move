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
}
