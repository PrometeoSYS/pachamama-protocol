/// Tests for artifacts module
#[allow(unused_use, unused_const, unused_variable)]
module pachamama::artifacts_tests {
    use sui::test_scenario::{Self as ts, Scenario};
    use sui::clock::{Self, Clock};
    use pachamama::artifacts::{Self, ArtifactAdminCap, Artifact, SacredPlant, PlantEffect, PlantUsageRecord};

    const ADMIN: address = @0xAD;
    const USER1: address = @0x1;

    // Test timestamps (ms)
    const DAY_MS: u64 = 24 * 60 * 60 * 1000;
    const WEEK_MS: u64 = 7 * 24 * 60 * 60 * 1000;

    // ===== Init Tests =====

    #[test]
    fun test_init_creates_admin_cap() {
        let mut scenario = ts::begin(ADMIN);
        {
            artifacts::init_for_testing(ts::ctx(&mut scenario));
        };
        ts::next_tx(&mut scenario, ADMIN);
        {
            assert!(ts::has_most_recent_for_sender<ArtifactAdminCap>(&scenario), 0);
        };
        ts::end(scenario);
    }

    // ===== Artifact Creation Tests =====

    #[test]
    fun test_create_death_artifact_all_lineages() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        // Test all 5 lineages
        let lineages = vector[0u8, 1, 2, 3, 4];
        let mut i = 0u64;
        while (i < 5) {
            let lineage = *vector::borrow(&lineages, i);
            let guardian_id = object::id_from_address(@0x100);

            let artifact = artifacts::create_death_artifact(
                lineage,
                guardian_id,
                3, // level 3
                12345 + i, // random seed
                &clock,
                ts::ctx(&mut scenario),
            );

            let (artifact_type, _name, origin_lineage, power, _uses, _rarity) = artifacts::get_artifact_info(&artifact);
            assert!(artifact_type == lineage, 0);
            assert!(origin_lineage == lineage, 1);
            assert!(power >= 100, 2); // At least base power

            transfer::public_transfer(artifact, ADMIN);
            i = i + 1;
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_create_special_artifact() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);
        let admin_cap = artifacts::create_admin_cap_for_testing(ts::ctx(&mut scenario));

        // Create crystal artifact
        let artifact = artifacts::create_special_artifact(
            &admin_cap,
            10, // ARTIFACT_CRYSTAL
            500,
            option::some(3u64),
            &clock,
            ts::ctx(&mut scenario),
        );

        let (artifact_type, _name, origin_lineage, power, uses, rarity) = artifacts::get_artifact_info(&artifact);
        assert!(artifact_type == 10, 0);
        assert!(origin_lineage == 255, 1); // Universal
        assert!(power == 500, 2);
        assert!(uses == option::some(3u64), 3);
        assert!(rarity >= 2, 4); // At least rare

        transfer::public_transfer(artifact, ADMIN);
        transfer::public_transfer(admin_cap, ADMIN);
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Artifact Use Tests =====

    #[test]
    fun test_use_artifact_decrements_uses() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        let guardian_id = object::id_from_address(@0x100);
        let mut artifact = artifacts::create_death_artifact(
            0, // ALTUS
            guardian_id,
            3,
            5000, // seed for uncommon (2 uses)
            &clock,
            ts::ctx(&mut scenario),
        );

        let (_type, _name, _origin, _power, initial_uses, _rarity) = artifacts::get_artifact_info(&artifact);

        // Use artifact
        let (_effect_type, effect_power, _duration) = artifacts::use_artifact(
            &mut artifact,
            0, // Same lineage
            &clock,
        );

        assert!(effect_power > 0, 0);

        let (_type, _name, _origin, _power, uses_after, _rarity) = artifacts::get_artifact_info(&artifact);

        // Uses should have decremented
        if (option::is_some(&initial_uses)) {
            let initial = *option::borrow(&initial_uses);
            let after = *option::borrow(&uses_after);
            assert!(after == initial - 1, 1);
        };

        transfer::public_transfer(artifact, ADMIN);
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_use_artifact_same_lineage_bonus() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);
        let admin_cap = artifacts::create_admin_cap_for_testing(ts::ctx(&mut scenario));

        // Create artifact with known power
        let mut artifact = artifacts::create_special_artifact(
            &admin_cap,
            10,
            100, // Fixed power
            option::none(), // Infinite uses
            &clock,
            ts::ctx(&mut scenario),
        );

        // Universal artifact (lineage 255) shouldn't get bonus
        let (_type, power_no_bonus, _duration) = artifacts::use_artifact(
            &mut artifact,
            0,
            &clock,
        );

        // Create lineage artifact
        let guardian_id = object::id_from_address(@0x100);
        let mut lineage_artifact = artifacts::create_death_artifact(
            0, // ALTUS
            guardian_id,
            1, // Level 1 = 100 base power
            9999, // Common rarity (100%)
            &clock,
            ts::ctx(&mut scenario),
        );

        // Same lineage should get bonus
        let (_type, power_with_bonus, duration_with_bonus) = artifacts::use_artifact(
            &mut lineage_artifact,
            0, // Same lineage
            &clock,
        );

        // Duration should be longer for same lineage
        assert!(duration_with_bonus > WEEK_MS, 0);

        transfer::public_transfer(artifact, ADMIN);
        transfer::public_transfer(lineage_artifact, ADMIN);
        transfer::public_transfer(admin_cap, ADMIN);
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_artifact_is_depleted() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        let guardian_id = object::id_from_address(@0x100);

        // Create common artifact (1 use)
        let mut artifact = artifacts::create_death_artifact(
            0,
            guardian_id,
            1,
            9999, // Common = 1 use
            &clock,
            ts::ctx(&mut scenario),
        );

        assert!(!artifacts::is_depleted(&artifact), 0);

        // Use it
        artifacts::use_artifact(&mut artifact, 0, &clock);

        assert!(artifacts::is_depleted(&artifact), 1);

        artifacts::destroy_artifact(artifact);
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Sacred Plant Tests =====

    #[test]
    fun test_create_sacred_plant_all_types() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);
        let admin_cap = artifacts::create_admin_cap_for_testing(ts::ctx(&mut scenario));

        // All plant types
        let plants = vector[20u8, 21, 22, 23, 24, 25, 26, 27];
        let mut i = 0u64;
        while (i < 8) {
            let plant_type = *vector::borrow(&plants, i);

            let plant = artifacts::create_sacred_plant(
                &admin_cap,
                plant_type,
                100,
                &clock,
                ts::ctx(&mut scenario),
            );

            let (pt, _name, potency, harvested, expires) = artifacts::get_plant_info(&plant);
            assert!(pt == plant_type, 0);
            assert!(potency == 100, 1);
            assert!(harvested == 1000000, 2);
            assert!(expires > harvested, 3);

            transfer::public_transfer(plant, ADMIN);
            i = i + 1;
        };

        transfer::public_transfer(admin_cap, ADMIN);
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_consume_plant_creates_effect() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);
        let admin_cap = artifacts::create_admin_cap_for_testing(ts::ctx(&mut scenario));

        let guardian_id = object::id_from_address(@0x100);

        // Create usage record
        let mut usage_record = artifacts::create_usage_record(
            guardian_id,
            ts::ctx(&mut scenario),
        );

        // Create coca plant
        let plant = artifacts::create_sacred_plant(
            &admin_cap,
            20, // COCA
            150,
            &clock,
            ts::ctx(&mut scenario),
        );

        // Consume it
        let effect = artifacts::consume_plant(
            plant,
            guardian_id,
            &mut usage_record,
            &clock,
            ts::ctx(&mut scenario),
        );

        let (effect_guardian, effect_type, started, ends, buffs) = artifacts::get_effect_info(&effect);
        assert!(effect_guardian == guardian_id, 0);
        assert!(effect_type == 20, 1);
        assert!(started == 1000000, 2);
        assert!(ends > started, 3);
        assert!(buffs == 1, 4); // Energy buff

        // Check effect is active
        assert!(artifacts::is_effect_active(&effect, &clock), 5);

        transfer::public_transfer(effect, ADMIN);
        transfer::public_transfer(usage_record, ADMIN);
        transfer::public_transfer(admin_cap, ADMIN);
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 5)] // EPlantCooldown
    fun test_plant_cooldown_enforced() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);
        let admin_cap = artifacts::create_admin_cap_for_testing(ts::ctx(&mut scenario));

        let guardian_id = object::id_from_address(@0x100);

        let mut usage_record = artifacts::create_usage_record(
            guardian_id,
            ts::ctx(&mut scenario),
        );

        // First plant
        let plant1 = artifacts::create_sacred_plant(
            &admin_cap,
            20, // COCA
            100,
            &clock,
            ts::ctx(&mut scenario),
        );

        let effect1 = artifacts::consume_plant(
            plant1,
            guardian_id,
            &mut usage_record,
            &clock,
            ts::ctx(&mut scenario),
        );

        // Try second plant immediately (should fail)
        let plant2 = artifacts::create_sacred_plant(
            &admin_cap,
            20, // COCA
            100,
            &clock,
            ts::ctx(&mut scenario),
        );

        // This should fail with EPlantCooldown
        let effect2 = artifacts::consume_plant(
            plant2,
            guardian_id,
            &mut usage_record,
            &clock,
            ts::ctx(&mut scenario),
        );

        transfer::public_transfer(effect1, ADMIN);
        transfer::public_transfer(effect2, ADMIN);
        transfer::public_transfer(usage_record, ADMIN);
        transfer::public_transfer(admin_cap, ADMIN);
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_plant_cooldown_respects_different_plants() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);
        let admin_cap = artifacts::create_admin_cap_for_testing(ts::ctx(&mut scenario));

        let guardian_id = object::id_from_address(@0x100);

        let mut usage_record = artifacts::create_usage_record(
            guardian_id,
            ts::ctx(&mut scenario),
        );

        // Use coca
        let coca = artifacts::create_sacred_plant(
            &admin_cap,
            20, // COCA
            100,
            &clock,
            ts::ctx(&mut scenario),
        );

        let effect1 = artifacts::consume_plant(
            coca,
            guardian_id,
            &mut usage_record,
            &clock,
            ts::ctx(&mut scenario),
        );

        // Can use different plant immediately
        let cacao = artifacts::create_sacred_plant(
            &admin_cap,
            26, // CACAO
            100,
            &clock,
            ts::ctx(&mut scenario),
        );

        let effect2 = artifacts::consume_plant(
            cacao,
            guardian_id,
            &mut usage_record,
            &clock,
            ts::ctx(&mut scenario),
        );

        let (_, type2, _, _, buffs2) = artifacts::get_effect_info(&effect2);
        assert!(type2 == 26, 0);
        assert!(buffs2 == 32, 1); // Love buff

        transfer::public_transfer(effect1, ADMIN);
        transfer::public_transfer(effect2, ADMIN);
        transfer::public_transfer(usage_record, ADMIN);
        transfer::public_transfer(admin_cap, ADMIN);
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 2)] // EArtifactExpired
    fun test_expired_plant_cannot_be_used() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);
        let admin_cap = artifacts::create_admin_cap_for_testing(ts::ctx(&mut scenario));

        let guardian_id = object::id_from_address(@0x100);

        let mut usage_record = artifacts::create_usage_record(
            guardian_id,
            ts::ctx(&mut scenario),
        );

        // Create plant
        let plant = artifacts::create_sacred_plant(
            &admin_cap,
            20,
            100,
            &clock,
            ts::ctx(&mut scenario),
        );

        // Fast forward past expiration (31 days)
        clock::set_for_testing(&mut clock, 1000000 + (31 * DAY_MS));

        // This should fail with EArtifactExpired
        let effect = artifacts::consume_plant(
            plant,
            guardian_id,
            &mut usage_record,
            &clock,
            ts::ctx(&mut scenario),
        );

        transfer::public_transfer(effect, ADMIN);
        transfer::public_transfer(usage_record, ADMIN);
        transfer::public_transfer(admin_cap, ADMIN);
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_effect_becomes_inactive() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);
        let admin_cap = artifacts::create_admin_cap_for_testing(ts::ctx(&mut scenario));

        let guardian_id = object::id_from_address(@0x100);

        let mut usage_record = artifacts::create_usage_record(
            guardian_id,
            ts::ctx(&mut scenario),
        );

        // Create coca (short duration)
        let plant = artifacts::create_sacred_plant(
            &admin_cap,
            20, // COCA
            100,
            &clock,
            ts::ctx(&mut scenario),
        );

        let effect = artifacts::consume_plant(
            plant,
            guardian_id,
            &mut usage_record,
            &clock,
            ts::ctx(&mut scenario),
        );

        // Active initially
        assert!(artifacts::is_effect_active(&effect, &clock), 0);

        // Fast forward 2 days
        clock::set_for_testing(&mut clock, 1000000 + (2 * DAY_MS));

        // Now inactive
        assert!(!artifacts::is_effect_active(&effect, &clock), 1);

        // End the effect
        artifacts::end_effect(effect, &clock);

        transfer::public_transfer(usage_record, ADMIN);
        transfer::public_transfer(admin_cap, ADMIN);
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Plant Buff Tests =====

    #[test]
    fun test_plant_buffs_correct() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);
        let admin_cap = artifacts::create_admin_cap_for_testing(ts::ctx(&mut scenario));

        let guardian_id = object::id_from_address(@0x100);

        // Test ayahuasca buffs (vision + wisdom)
        let mut usage_record = artifacts::create_usage_record(
            guardian_id,
            ts::ctx(&mut scenario),
        );

        let ayahuasca = artifacts::create_sacred_plant(
            &admin_cap,
            21, // AYAHUASCA
            100,
            &clock,
            ts::ctx(&mut scenario),
        );

        let effect = artifacts::consume_plant(
            ayahuasca,
            guardian_id,
            &mut usage_record,
            &clock,
            ts::ctx(&mut scenario),
        );

        let (_, _, _, _, buffs) = artifacts::get_effect_info(&effect);
        // Vision (2) + Wisdom (16) = 18
        assert!(buffs == 18, 0);

        transfer::public_transfer(effect, ADMIN);
        transfer::public_transfer(usage_record, ADMIN);
        transfer::public_transfer(admin_cap, ADMIN);
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Rarity Tests =====

    #[test]
    fun test_rarity_distribution() {
        let mut scenario = ts::begin(ADMIN);
        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::set_for_testing(&mut clock, 1000000);

        let guardian_id = object::id_from_address(@0x100);

        // Test various seeds
        // Legendary: seed % 10000 < 500
        let legendary = artifacts::create_death_artifact(0, guardian_id, 1, 100, &clock, ts::ctx(&mut scenario));
        let (_, _, _, _, _, rarity_l) = artifacts::get_artifact_info(&legendary);
        assert!(rarity_l == 3, 0); // Legendary

        // Rare: 500 <= seed % 10000 < 1500
        let rare = artifacts::create_death_artifact(0, guardian_id, 1, 1000, &clock, ts::ctx(&mut scenario));
        let (_, _, _, _, _, rarity_r) = artifacts::get_artifact_info(&rare);
        assert!(rarity_r == 2, 1); // Rare

        // Uncommon: 1500 <= seed % 10000 < 4000
        let uncommon = artifacts::create_death_artifact(0, guardian_id, 1, 2500, &clock, ts::ctx(&mut scenario));
        let (_, _, _, _, _, rarity_u) = artifacts::get_artifact_info(&uncommon);
        assert!(rarity_u == 1, 2); // Uncommon

        // Common: seed % 10000 >= 4000
        let common = artifacts::create_death_artifact(0, guardian_id, 1, 5000, &clock, ts::ctx(&mut scenario));
        let (_, _, _, _, _, rarity_c) = artifacts::get_artifact_info(&common);
        assert!(rarity_c == 0, 3); // Common

        transfer::public_transfer(legendary, ADMIN);
        transfer::public_transfer(rare, ADMIN);
        transfer::public_transfer(uncommon, ADMIN);
        transfer::public_transfer(common, ADMIN);
        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Constant Access Tests =====

    #[test]
    fun test_artifact_type_constants() {
        assert!(artifacts::artifact_type_feather() == 0, 0);
        assert!(artifacts::artifact_type_claw() == 1, 1);
        assert!(artifacts::artifact_type_ash() == 2, 2);
        assert!(artifacts::artifact_type_seed() == 3, 3);
        assert!(artifacts::artifact_type_scale() == 4, 4);
    }

    #[test]
    fun test_plant_type_constants() {
        assert!(artifacts::plant_type_coca() == 20, 0);
        assert!(artifacts::plant_type_ayahuasca() == 21, 1);
        assert!(artifacts::plant_type_peyote() == 22, 2);
        assert!(artifacts::plant_type_blue_lotus() == 23, 3);
        assert!(artifacts::plant_type_iboga() == 24, 4);
        assert!(artifacts::plant_type_soma() == 25, 5);
        assert!(artifacts::plant_type_cacao() == 26, 6);
        assert!(artifacts::plant_type_san_pedro() == 27, 7);
    }
}
