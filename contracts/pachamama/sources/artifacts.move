/// Artifacts and Sacred Plants - Items from Guardian deaths and ritual use
/// Lineage-specific artifacts and 8 sacred plant medicines
#[allow(unused_const, unused_field)]
module pachamama::artifacts {
    use std::string::String;
    use sui::event;
    use sui::clock::{Self, Clock};

    // ===== Error codes =====
    const ENotAuthorized: u64 = 0;
    const EInvalidArtifactType: u64 = 1;
    const EArtifactExpired: u64 = 2;
    const ENoUsesRemaining: u64 = 3;
    const EIncompatibleLineage: u64 = 4;
    const EPlantCooldown: u64 = 5;
    const EInvalidPlantType: u64 = 6;
    const EGuardianNotReady: u64 = 7;

    // ===== Artifact Type Constants =====

    // Lineage artifacts (dropped on death)
    const ARTIFACT_FEATHER: u8 = 0;      // Pluma Dorada (ALTUS)
    const ARTIFACT_CLAW: u8 = 1;         // Garra de Obsidiana (UMBRA)
    const ARTIFACT_ASH: u8 = 2;          // Ceniza de Fénix (IGNIS)
    const ARTIFACT_SEED: u8 = 3;         // Semilla de Loto (LOTUS)
    const ARTIFACT_SCALE: u8 = 4;        // Escama Iridiscente (AMARU)

    // Special artifacts
    const ARTIFACT_CRYSTAL: u8 = 10;     // Cristal de Cuarzo (healing)
    const ARTIFACT_FEATHER_QUETZAL: u8 = 11; // Pluma de Quetzal (rare)
    const ARTIFACT_OBSIDIAN_MIRROR: u8 = 12; // Espejo de Obsidiana (vision)
    const ARTIFACT_CONCH: u8 = 13;       // Caracola Sagrada (communication)
    const ARTIFACT_JADE: u8 = 14;        // Jade Sagrado (protection)

    // ===== Sacred Plant Constants =====
    const PLANT_COCA: u8 = 20;           // Energy boost, altitude adaptation
    const PLANT_AYAHUASCA: u8 = 21;      // Vision quest, epigenetic activation
    const PLANT_PEYOTE: u8 = 22;         // Spiritual journey, time perception
    const PLANT_BLUE_LOTUS: u8 = 23;     // Meditation, dream enhancement
    const PLANT_IBOGA: u8 = 24;          // Rebirth preparation, ancestor contact
    const PLANT_SOMA: u8 = 25;           // Immortality glimpse, rare
    const PLANT_CACAO: u8 = 26;          // Heart opening, love frequency
    const PLANT_SAN_PEDRO: u8 = 27;      // Mountain wisdom, ALTUS affinity

    // ===== Effect Duration (ms) =====
    const EFFECT_DURATION_SHORT: u64 = 24 * 60 * 60 * 1000;   // 1 day
    const EFFECT_DURATION_MEDIUM: u64 = 7 * 24 * 60 * 60 * 1000;  // 7 days
    const EFFECT_DURATION_LONG: u64 = 30 * 24 * 60 * 60 * 1000;   // 30 days

    // ===== Cooldowns (ms) =====
    const PLANT_COOLDOWN_BASE: u64 = 7 * 24 * 60 * 60 * 1000;  // 7 days between uses
    const AYAHUASCA_COOLDOWN: u64 = 28 * 24 * 60 * 60 * 1000;  // 28 days (full moon cycle)
    const IBOGA_COOLDOWN: u64 = 365 * 24 * 60 * 60 * 1000;     // 1 year

    // ===== Rarity weights (basis points) =====
    const RARITY_COMMON: u64 = 6000;     // 60%
    const RARITY_UNCOMMON: u64 = 2500;   // 25%
    const RARITY_RARE: u64 = 1000;       // 10%
    const RARITY_LEGENDARY: u64 = 500;   // 5%

    // ===== Structs =====

    /// Admin capability
    public struct ArtifactAdminCap has key, store {
        id: UID,
    }

    /// Generic Artifact
    public struct Artifact has key, store {
        id: UID,
        /// Type of artifact (0-4 lineage, 10+ special, 20+ plants)
        artifact_type: u8,
        /// Display name
        name: String,
        /// Origin lineage (0-4, or 255 for universal)
        origin_lineage: u8,
        /// Power level (affects strength of effects)
        power: u64,
        /// Uses remaining (None = infinite)
        uses_remaining: Option<u64>,
        /// Created from Guardian ID (if death artifact)
        created_from_guardian_id: Option<ID>,
        /// Rarity (0=common, 1=uncommon, 2=rare, 3=legendary)
        rarity: u8,
        /// Creation timestamp
        created_at: u64,
    }

    /// Sacred Plant (consumable)
    public struct SacredPlant has key, store {
        id: UID,
        /// Plant type (20-27)
        plant_type: u8,
        /// Display name
        name: String,
        /// Potency (affects effect strength)
        potency: u64,
        /// Effect duration multiplier (basis points, 10000 = 1x)
        duration_multiplier: u64,
        /// Harvested at timestamp
        harvested_at: u64,
        /// Expires at (plants degrade)
        expires_at: u64,
    }

    /// Active plant effect on a Guardian
    public struct PlantEffect has key, store {
        id: UID,
        /// Guardian ID
        guardian_id: ID,
        /// Plant type used
        plant_type: u8,
        /// Effect started at
        started_at: u64,
        /// Effect ends at
        ends_at: u64,
        /// Effect power
        effect_power: u64,
        /// Specific buffs (bitfield)
        buffs: u64,
    }

    /// Plant usage record for cooldown tracking
    public struct PlantUsageRecord has key, store {
        id: UID,
        /// Guardian ID
        guardian_id: ID,
        /// Last use per plant type (plant_type -> timestamp)
        last_uses: vector<u64>,  // Index = plant_type - 20
    }

    // ===== Events =====

    public struct ArtifactCreated has copy, drop {
        artifact_id: ID,
        artifact_type: u8,
        name: String,
        origin_lineage: u8,
        power: u64,
        rarity: u8,
        from_guardian: Option<ID>,
    }

    public struct ArtifactUsed has copy, drop {
        artifact_id: ID,
        artifact_type: u8,
        target_guardian_id: ID,
        uses_remaining: Option<u64>,
        effect: String,
    }

    public struct ArtifactDestroyed has copy, drop {
        artifact_id: ID,
        artifact_type: u8,
        reason: String,
    }

    public struct PlantConsumed has copy, drop {
        plant_id: ID,
        plant_type: u8,
        guardian_id: ID,
        effect_duration: u64,
        effect_power: u64,
    }

    public struct PlantEffectEnded has copy, drop {
        guardian_id: ID,
        plant_type: u8,
        total_duration: u64,
    }

    // ===== Init =====

    /// Package initializer - called automatically on publish
    fun init(ctx: &mut TxContext) {
        create_and_transfer_admin(ctx);
    }

    public fun create_admin_cap(ctx: &mut TxContext): ArtifactAdminCap {
        ArtifactAdminCap { id: object::new(ctx) }
    }

    /// Create ArtifactAdminCap and transfer to sender
    /// Called from initialize::init() during package deployment
    public fun create_and_transfer_admin(ctx: &mut TxContext) {
        let admin_cap = create_admin_cap(ctx);
        transfer::transfer(admin_cap, tx_context::sender(ctx));
    }

    // ===== Artifact Creation Functions =====

    /// Create a lineage artifact from Guardian death
    public fun create_death_artifact(
        lineage: u8,
        guardian_id: ID,
        guardian_level: u64,
        random_seed: u64,
        clock: &Clock,
        ctx: &mut TxContext,
    ): Artifact {
        assert!(lineage <= 4, EInvalidArtifactType);

        let artifact_type = lineage;  // Lineage artifacts are types 0-4
        let name = get_lineage_artifact_name(lineage);

        // Power based on Guardian level (1-6 -> 100-600)
        let base_power = guardian_level * 100;

        // Rarity based on random seed
        let rarity = calculate_rarity(random_seed);
        let power_multiplier = get_rarity_multiplier(rarity);
        let power = (base_power * power_multiplier) / 100;

        // Uses based on rarity (common=1, uncommon=2, rare=3, legendary=5)
        let uses = match_rarity_uses(rarity);

        let now = clock::timestamp_ms(clock);

        let artifact = Artifact {
            id: object::new(ctx),
            artifact_type,
            name,
            origin_lineage: lineage,
            power,
            uses_remaining: option::some(uses),
            created_from_guardian_id: option::some(guardian_id),
            rarity,
            created_at: now,
        };

        event::emit(ArtifactCreated {
            artifact_id: object::id(&artifact),
            artifact_type,
            name: get_lineage_artifact_name(lineage),
            origin_lineage: lineage,
            power,
            rarity,
            from_guardian: option::some(guardian_id),
        });

        artifact
    }

    /// Create a special artifact (admin only)
    public fun create_special_artifact(
        _admin: &ArtifactAdminCap,
        artifact_type: u8,
        power: u64,
        uses: Option<u64>,
        clock: &Clock,
        ctx: &mut TxContext,
    ): Artifact {
        assert!(artifact_type >= 10 && artifact_type < 20, EInvalidArtifactType);

        let name = get_special_artifact_name(artifact_type);
        let now = clock::timestamp_ms(clock);

        let artifact = Artifact {
            id: object::new(ctx),
            artifact_type,
            name,
            origin_lineage: 255,  // Universal
            power,
            uses_remaining: uses,
            created_from_guardian_id: option::none(),
            rarity: 2,  // Special artifacts are at least rare
            created_at: now,
        };

        event::emit(ArtifactCreated {
            artifact_id: object::id(&artifact),
            artifact_type,
            name: get_special_artifact_name(artifact_type),
            origin_lineage: 255,
            power,
            rarity: 2,
            from_guardian: option::none(),
        });

        artifact
    }

    // ===== Artifact Use Functions =====

    /// Use an artifact on a Guardian
    /// Returns (effect_type, effect_power, effect_duration_ms)
    public fun use_artifact(
        artifact: &mut Artifact,
        target_lineage: u8,
        _clock: &Clock,
    ): (u8, u64, u64) {
        // Check uses remaining
        if (option::is_some(&artifact.uses_remaining)) {
            let uses = *option::borrow(&artifact.uses_remaining);
            assert!(uses > 0, ENoUsesRemaining);
            artifact.uses_remaining = option::some(uses - 1);
        };

        // Calculate effect based on artifact type and target
        let effect_type = artifact.artifact_type;
        let mut effect_power = artifact.power;
        let mut duration = EFFECT_DURATION_MEDIUM;

        // Lineage affinity bonus (same lineage = 50% more powerful)
        if (artifact.origin_lineage == target_lineage) {
            effect_power = (effect_power * 150) / 100;
            duration = EFFECT_DURATION_LONG;
        };

        // Rarity bonus
        effect_power = effect_power + ((artifact.rarity as u64) * 50);

        (effect_type, effect_power, duration)
    }

    /// Check if artifact is depleted
    public fun is_depleted(artifact: &Artifact): bool {
        if (option::is_some(&artifact.uses_remaining)) {
            *option::borrow(&artifact.uses_remaining) == 0
        } else {
            false  // Infinite uses
        }
    }

    /// Destroy a depleted artifact
    public fun destroy_artifact(artifact: Artifact) {
        let Artifact {
            id,
            artifact_type,
            name: _,
            origin_lineage: _,
            power: _,
            uses_remaining: _,
            created_from_guardian_id: _,
            rarity: _,
            created_at: _,
        } = artifact;

        event::emit(ArtifactDestroyed {
            artifact_id: object::uid_to_inner(&id),
            artifact_type,
            reason: std::string::utf8(b"depleted"),
        });

        object::delete(id);
    }

    // ===== Sacred Plant Functions =====

    /// Create a sacred plant (admin or harvested)
    public fun create_sacred_plant(
        _admin: &ArtifactAdminCap,
        plant_type: u8,
        potency: u64,
        clock: &Clock,
        ctx: &mut TxContext,
    ): SacredPlant {
        assert!(plant_type >= 20 && plant_type <= 27, EInvalidPlantType);

        let now = clock::timestamp_ms(clock);
        let name = get_plant_name(plant_type);

        // Plants expire after 30 days
        let expires_at = now + EFFECT_DURATION_LONG;

        SacredPlant {
            id: object::new(ctx),
            plant_type,
            name,
            potency,
            duration_multiplier: 10000,  // 1x
            harvested_at: now,
            expires_at,
        }
    }

    /// Consume a sacred plant
    /// Returns the PlantEffect object
    public fun consume_plant(
        plant: SacredPlant,
        guardian_id: ID,
        usage_record: &mut PlantUsageRecord,
        clock: &Clock,
        ctx: &mut TxContext,
    ): PlantEffect {
        let now = clock::timestamp_ms(clock);

        // Check plant not expired
        assert!(now < plant.expires_at, EArtifactExpired);

        // Check cooldown
        let plant_index = (plant.plant_type - 20) as u64;
        let cooldown = get_plant_cooldown(plant.plant_type);

        if (vector::length(&usage_record.last_uses) > plant_index) {
            let last_use = *vector::borrow(&usage_record.last_uses, plant_index);
            assert!(now >= last_use + cooldown, EPlantCooldown);
        };

        // Update usage record
        while (vector::length(&usage_record.last_uses) <= plant_index) {
            vector::push_back(&mut usage_record.last_uses, 0);
        };
        *vector::borrow_mut(&mut usage_record.last_uses, plant_index) = now;

        // Calculate effect
        let base_duration = get_plant_duration(plant.plant_type);
        let duration = (base_duration * plant.duration_multiplier) / 10000;
        let buffs = get_plant_buffs(plant.plant_type);

        let SacredPlant {
            id,
            plant_type,
            name: _,
            potency,
            duration_multiplier: _,
            harvested_at: _,
            expires_at: _,
        } = plant;

        event::emit(PlantConsumed {
            plant_id: object::uid_to_inner(&id),
            plant_type,
            guardian_id,
            effect_duration: duration,
            effect_power: potency,
        });

        object::delete(id);

        PlantEffect {
            id: object::new(ctx),
            guardian_id,
            plant_type,
            started_at: now,
            ends_at: now + duration,
            effect_power: potency,
            buffs,
        }
    }

    /// Check if plant effect is active
    public fun is_effect_active(effect: &PlantEffect, clock: &Clock): bool {
        let now = clock::timestamp_ms(clock);
        now < effect.ends_at
    }

    /// End a plant effect
    public fun end_effect(effect: PlantEffect, clock: &Clock) {
        let PlantEffect {
            id,
            guardian_id,
            plant_type,
            started_at,
            ends_at: _,
            effect_power: _,
            buffs: _,
        } = effect;

        let now = clock::timestamp_ms(clock);
        let total_duration = now - started_at;

        event::emit(PlantEffectEnded {
            guardian_id,
            plant_type,
            total_duration,
        });

        object::delete(id);
    }

    /// Create a new plant usage record for a Guardian
    public fun create_usage_record(
        guardian_id: ID,
        ctx: &mut TxContext,
    ): PlantUsageRecord {
        PlantUsageRecord {
            id: object::new(ctx),
            guardian_id,
            last_uses: vector::empty(),
        }
    }

    // ===== Helper Functions =====

    fun get_lineage_artifact_name(lineage: u8): String {
        if (lineage == 0) {
            std::string::utf8(b"Pluma Dorada")
        } else if (lineage == 1) {
            std::string::utf8(b"Garra de Obsidiana")
        } else if (lineage == 2) {
            std::string::utf8(b"Ceniza de Fenix")
        } else if (lineage == 3) {
            std::string::utf8(b"Semilla de Loto")
        } else {
            std::string::utf8(b"Escama Iridiscente")
        }
    }

    fun get_special_artifact_name(artifact_type: u8): String {
        if (artifact_type == ARTIFACT_CRYSTAL) {
            std::string::utf8(b"Cristal de Cuarzo")
        } else if (artifact_type == ARTIFACT_FEATHER_QUETZAL) {
            std::string::utf8(b"Pluma de Quetzal")
        } else if (artifact_type == ARTIFACT_OBSIDIAN_MIRROR) {
            std::string::utf8(b"Espejo de Obsidiana")
        } else if (artifact_type == ARTIFACT_CONCH) {
            std::string::utf8(b"Caracola Sagrada")
        } else {
            std::string::utf8(b"Jade Sagrado")
        }
    }

    fun get_plant_name(plant_type: u8): String {
        if (plant_type == PLANT_COCA) {
            std::string::utf8(b"Coca")
        } else if (plant_type == PLANT_AYAHUASCA) {
            std::string::utf8(b"Ayahuasca")
        } else if (plant_type == PLANT_PEYOTE) {
            std::string::utf8(b"Peyote")
        } else if (plant_type == PLANT_BLUE_LOTUS) {
            std::string::utf8(b"Loto Azul")
        } else if (plant_type == PLANT_IBOGA) {
            std::string::utf8(b"Iboga")
        } else if (plant_type == PLANT_SOMA) {
            std::string::utf8(b"Soma")
        } else if (plant_type == PLANT_CACAO) {
            std::string::utf8(b"Cacao Sagrado")
        } else {
            std::string::utf8(b"San Pedro")
        }
    }

    fun calculate_rarity(random_seed: u64): u8 {
        let roll = random_seed % 10000;
        if (roll < 500) {
            3  // Legendary (5%)
        } else if (roll < 1500) {
            2  // Rare (10%)
        } else if (roll < 4000) {
            1  // Uncommon (25%)
        } else {
            0  // Common (60%)
        }
    }

    fun get_rarity_multiplier(rarity: u8): u64 {
        if (rarity == 3) {
            300  // 3x for legendary
        } else if (rarity == 2) {
            200  // 2x for rare
        } else if (rarity == 1) {
            150  // 1.5x for uncommon
        } else {
            100  // 1x for common
        }
    }

    fun match_rarity_uses(rarity: u8): u64 {
        if (rarity == 3) {
            5  // Legendary = 5 uses
        } else if (rarity == 2) {
            3  // Rare = 3 uses
        } else if (rarity == 1) {
            2  // Uncommon = 2 uses
        } else {
            1  // Common = 1 use
        }
    }

    fun get_plant_cooldown(plant_type: u8): u64 {
        if (plant_type == PLANT_AYAHUASCA) {
            AYAHUASCA_COOLDOWN
        } else if (plant_type == PLANT_IBOGA) {
            IBOGA_COOLDOWN
        } else {
            PLANT_COOLDOWN_BASE
        }
    }

    fun get_plant_duration(plant_type: u8): u64 {
        if (plant_type == PLANT_COCA) {
            EFFECT_DURATION_SHORT  // Quick energy boost
        } else if (plant_type == PLANT_IBOGA || plant_type == PLANT_AYAHUASCA) {
            EFFECT_DURATION_LONG   // Profound experiences
        } else {
            EFFECT_DURATION_MEDIUM
        }
    }

    fun get_plant_buffs(plant_type: u8): u64 {
        // Bitfield: bit 0 = energy, bit 1 = vision, bit 2 = healing,
        //           bit 3 = protection, bit 4 = wisdom, bit 5 = love
        if (plant_type == PLANT_COCA) {
            1  // Energy
        } else if (plant_type == PLANT_AYAHUASCA) {
            2 | 16  // Vision + Wisdom
        } else if (plant_type == PLANT_PEYOTE) {
            2 | 16  // Vision + Wisdom
        } else if (plant_type == PLANT_BLUE_LOTUS) {
            2 | 4  // Vision + Healing
        } else if (plant_type == PLANT_IBOGA) {
            2 | 8 | 16  // Vision + Protection + Wisdom
        } else if (plant_type == PLANT_SOMA) {
            4 | 8 | 16  // Healing + Protection + Wisdom
        } else if (plant_type == PLANT_CACAO) {
            32  // Love
        } else {
            16  // Wisdom (San Pedro)
        }
    }

    // ===== View Functions =====

    public fun get_artifact_info(artifact: &Artifact): (u8, String, u8, u64, Option<u64>, u8) {
        (
            artifact.artifact_type,
            artifact.name,
            artifact.origin_lineage,
            artifact.power,
            artifact.uses_remaining,
            artifact.rarity,
        )
    }

    public fun get_plant_info(plant: &SacredPlant): (u8, String, u64, u64, u64) {
        (
            plant.plant_type,
            plant.name,
            plant.potency,
            plant.harvested_at,
            plant.expires_at,
        )
    }

    public fun get_effect_info(effect: &PlantEffect): (ID, u8, u64, u64, u64) {
        (
            effect.guardian_id,
            effect.plant_type,
            effect.started_at,
            effect.ends_at,
            effect.buffs,
        )
    }

    // ===== Constants Access =====

    public fun artifact_type_feather(): u8 { ARTIFACT_FEATHER }
    public fun artifact_type_claw(): u8 { ARTIFACT_CLAW }
    public fun artifact_type_ash(): u8 { ARTIFACT_ASH }
    public fun artifact_type_seed(): u8 { ARTIFACT_SEED }
    public fun artifact_type_scale(): u8 { ARTIFACT_SCALE }

    public fun plant_type_coca(): u8 { PLANT_COCA }
    public fun plant_type_ayahuasca(): u8 { PLANT_AYAHUASCA }
    public fun plant_type_peyote(): u8 { PLANT_PEYOTE }
    public fun plant_type_blue_lotus(): u8 { PLANT_BLUE_LOTUS }
    public fun plant_type_iboga(): u8 { PLANT_IBOGA }
    public fun plant_type_soma(): u8 { PLANT_SOMA }
    public fun plant_type_cacao(): u8 { PLANT_CACAO }
    public fun plant_type_san_pedro(): u8 { PLANT_SAN_PEDRO }

    // ===== Test Functions =====

    #[test_only]
    public fun init_for_testing(ctx: &mut TxContext) {
        create_and_transfer_admin(ctx);
    }

    #[test_only]
    public fun create_admin_cap_for_testing(ctx: &mut TxContext): ArtifactAdminCap {
        ArtifactAdminCap {
            id: object::new(ctx),
        }
    }
}
