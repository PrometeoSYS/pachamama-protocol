/// Rebirth System - Phoenix mechanics and Final Offering
/// "La muerte no es el fin. Es transformación."
#[allow(unused_const, unused_field)]
module pachamama::rebirth {
    use sui::event;
    use sui::clock::{Self, Clock};

    // ===== Error codes =====
    const ENotAuthorized: u64 = 0;
    const EAlreadyOffered: u64 = 1;
    const ENoTinkuyComplete: u64 = 2;
    const EMaxRebirthsReached: u64 = 3;
    const EInvalidRebirthForm: u64 = 4;
    const ECannotRebirth: u64 = 5;
    const ENotDead: u64 = 6;

    // ===== Rebirth Form Constants =====
    const REBIRTH_NONE: u8 = 0;
    const REBIRTH_PHOENIX: u8 = 1;       // IGNIS offering rebirth
    const REBIRTH_SOLAR: u8 = 2;         // Death during solar eclipse
    const REBIRTH_LUNAR: u8 = 3;         // Death during full moon
    const REBIRTH_ENIGMA: u8 = 4;        // NFT #137 rebirth
    const REBIRTH_BODHISATTVA: u8 = 5;   // 108+ affirmations

    // ===== Death Type Constants =====
    const DEATH_OFFERING: u8 = 0;        // Final Offering (voluntary)
    const DEATH_SUPAY: u8 = 1;           // Hunted by Supay
    const DEATH_PACHAKUTI: u8 = 2;       // Killed in cataclysm
    const DEATH_NATURAL: u8 = 3;         // Natural death (future)

    // ===== Lineage Constants =====
    const LINEAGE_ALTUS: u8 = 0;
    const LINEAGE_UMBRA: u8 = 1;
    const LINEAGE_IGNIS: u8 = 2;
    const LINEAGE_LOTUS: u8 = 3;
    const LINEAGE_AMARU: u8 = 4;

    // ===== Rebirth Probabilities (basis points) =====
    const PHOENIX_CHANCE_BASE: u64 = 1000;       // 10% for IGNIS offering
    const SOLAR_CHANCE: u64 = 500;               // 5% during solar eclipse
    const LUNAR_CHANCE: u64 = 300;               // 3% during full moon
    const ENIGMA_CHANCE: u64 = 5000;             // 50% for NFT #137
    const BODHISATTVA_CHANCE: u64 = 1500;        // 15% with 108+ affirmations
    const AFFIRMATION_THRESHOLD: u64 = 108;      // Required for Bodhisattva

    // ===== Maximum Rebirths =====
    const MAX_REBIRTHS: u64 = 3;

    // ===== Experience Retention =====
    const EXPERIENCE_RETENTION_BP: u64 = 5000;   // 50% retained

    // ===== Structs =====

    /// Admin capability
    public struct RebirthAdminCap has key, store {
        id: UID,
    }

    /// Tracks rebirth data for a Guardian
    public struct RebirthRecord has key, store {
        id: UID,
        /// Original Guardian ID
        original_guardian_id: ID,
        /// Number of times this lineage has been reborn
        rebirth_count: u64,
        /// Current rebirth form (0 = never reborn)
        current_form: u8,
        /// Previous forms
        past_forms: vector<u8>,
        /// Memory of past lives (accumulated experience)
        accumulated_experience: u64,
        /// Timestamps of each rebirth
        rebirth_timestamps: vector<u64>,
        /// Special abilities gained from rebirths
        abilities: vector<u8>,
    }

    /// Final Offering record
    public struct FinalOffering has key, store {
        id: UID,
        /// Guardian ID that made the offering
        guardian_id: ID,
        /// Guardian lineage
        lineage: u8,
        /// Guardian level at death
        level: u64,
        /// Number of Tinkuy completed
        tinkuy_count: u64,
        /// Number of affirmations
        affirmation_count: u64,
        /// Offering timestamp
        offered_at: u64,
        /// Death type
        death_type: u8,
        /// Benefits distributed to
        beneficiary: Option<address>,
        /// $KAWSAY released to pool
        kawsay_released: u64,
        /// Artifact generated
        artifact_type: Option<u8>,
        /// Whether rebirth occurred
        reborn: bool,
        /// Rebirth form if reborn
        rebirth_form: u8,
    }

    /// Global rebirth statistics
    public struct RebirthState has key {
        id: UID,
        /// Total final offerings
        total_offerings: u64,
        /// Total rebirths
        total_rebirths: u64,
        /// Phoenix rebirths
        phoenix_count: u64,
        /// Solar rebirths
        solar_count: u64,
        /// Lunar rebirths
        lunar_count: u64,
        /// Enigma rebirths
        enigma_count: u64,
        /// Bodhisattva rebirths
        bodhisattva_count: u64,
        /// Total $KAWSAY released to source
        total_kawsay_returned: u64,
    }

    // ===== Events =====

    public struct FinalOfferingMade has copy, drop {
        guardian_id: ID,
        lineage: u8,
        level: u64,
        death_type: u8,
        kawsay_released: u64,
        artifact_type: Option<u8>,
    }

    public struct RebirthOccurred has copy, drop {
        original_guardian_id: ID,
        new_guardian_id: ID,
        rebirth_form: u8,
        rebirth_number: u64,
        experience_retained: u64,
    }

    public struct RebirthFailed has copy, drop {
        guardian_id: ID,
        attempted_form: u8,
        reason: u8, // 0 = bad roll, 1 = max reached, 2 = conditions not met
    }

    // ===== Init =====

    /// Package initializer - called automatically on publish
    fun init(ctx: &mut TxContext) {
        create_and_share_state(ctx);
    }

    public fun create_admin_cap(ctx: &mut TxContext): RebirthAdminCap {
        RebirthAdminCap { id: object::new(ctx) }
    }

    public fun create_state(ctx: &mut TxContext): RebirthState {
        RebirthState {
            id: object::new(ctx),
            total_offerings: 0,
            total_rebirths: 0,
            phoenix_count: 0,
            solar_count: 0,
            lunar_count: 0,
            enigma_count: 0,
            bodhisattva_count: 0,
            total_kawsay_returned: 0,
        }
    }

    /// Create RebirthAdminCap (transferred to sender) and RebirthState (shared)
    /// Called from initialize::init() during package deployment
    public fun create_and_share_state(ctx: &mut TxContext) {
        let admin_cap = create_admin_cap(ctx);
        transfer::transfer(admin_cap, tx_context::sender(ctx));
        let state = create_state(ctx);
        transfer::share_object(state);
    }

    // ===== Final Offering Functions =====

    /// Process a Final Offering
    /// Returns (artifact_type, rebirth_form, kawsay_released)
    public fun process_final_offering(
        state: &mut RebirthState,
        guardian_id: ID,
        lineage: u8,
        level: u64,
        tinkuy_count: u64,
        affirmation_count: u64,
        nft_number: u64,
        is_solar_eclipse: bool,
        is_full_moon: bool,
        random_seed: u64,
        clock: &Clock,
        ctx: &mut TxContext,
    ): (Option<u8>, u8, u64) {
        // Require at least 1 Tinkuy completed for offerings
        assert!(tinkuy_count >= 1, ENoTinkuyComplete);

        let now = clock::timestamp_ms(clock);

        // Calculate $KAWSAY released (based on level)
        let kawsay_released = calculate_kawsay_release(level);

        // Determine artifact dropped
        let artifact_type = get_offering_artifact(lineage);

        // Check for rebirth
        let rebirth_form = calculate_rebirth_chance(
            lineage,
            nft_number,
            affirmation_count,
            is_solar_eclipse,
            is_full_moon,
            random_seed,
        );

        // Update state
        state.total_offerings = state.total_offerings + 1;
        state.total_kawsay_returned = state.total_kawsay_returned + kawsay_released;

        if (rebirth_form != REBIRTH_NONE) {
            state.total_rebirths = state.total_rebirths + 1;
            update_rebirth_stats(state, rebirth_form);
        };

        // Create offering record
        let offering = FinalOffering {
            id: object::new(ctx),
            guardian_id,
            lineage,
            level,
            tinkuy_count,
            affirmation_count,
            offered_at: now,
            death_type: DEATH_OFFERING,
            beneficiary: option::none(),
            kawsay_released,
            artifact_type: option::some(artifact_type),
            reborn: rebirth_form != REBIRTH_NONE,
            rebirth_form,
        };

        event::emit(FinalOfferingMade {
            guardian_id,
            lineage,
            level,
            death_type: DEATH_OFFERING,
            kawsay_released,
            artifact_type: option::some(artifact_type),
        });

        transfer::transfer(offering, ctx.sender());

        (option::some(artifact_type), rebirth_form, kawsay_released)
    }

    /// Process a non-voluntary death (Supay, Pachakuti)
    public fun process_death(
        state: &mut RebirthState,
        guardian_id: ID,
        lineage: u8,
        level: u64,
        affirmation_count: u64,
        nft_number: u64,
        death_type: u8,
        is_solar_eclipse: bool,
        is_full_moon: bool,
        random_seed: u64,
        clock: &Clock,
        ctx: &mut TxContext,
    ): (Option<u8>, u8, u64) {
        let now = clock::timestamp_ms(clock);

        // Deaths release less KAWSAY than offerings
        let kawsay_released = calculate_kawsay_release(level) / 2;

        // Artifact from death
        let artifact_type = get_death_artifact(lineage);

        // Check for rebirth (still possible but harder without Tinkuy bonus)
        let rebirth_form = calculate_rebirth_chance(
            lineage,
            nft_number,
            affirmation_count,
            is_solar_eclipse,
            is_full_moon,
            random_seed,
        );

        state.total_offerings = state.total_offerings + 1;
        state.total_kawsay_returned = state.total_kawsay_returned + kawsay_released;

        if (rebirth_form != REBIRTH_NONE) {
            state.total_rebirths = state.total_rebirths + 1;
            update_rebirth_stats(state, rebirth_form);
        };

        let offering = FinalOffering {
            id: object::new(ctx),
            guardian_id,
            lineage,
            level,
            tinkuy_count: 0,
            affirmation_count,
            offered_at: now,
            death_type,
            beneficiary: option::none(),
            kawsay_released,
            artifact_type: option::some(artifact_type),
            reborn: rebirth_form != REBIRTH_NONE,
            rebirth_form,
        };

        event::emit(FinalOfferingMade {
            guardian_id,
            lineage,
            level,
            death_type,
            kawsay_released,
            artifact_type: option::some(artifact_type),
        });

        transfer::transfer(offering, ctx.sender());

        (option::some(artifact_type), rebirth_form, kawsay_released)
    }

    // ===== Rebirth Functions =====

    /// Create a rebirth record for a new phoenix Guardian
    public fun create_rebirth_record(
        original_guardian_id: ID,
        rebirth_form: u8,
        previous_experience: u64,
        clock: &Clock,
        ctx: &mut TxContext,
    ): RebirthRecord {
        let now = clock::timestamp_ms(clock);
        let retained_exp = (previous_experience * EXPERIENCE_RETENTION_BP) / 10000;

        let mut abilities = vector::empty<u8>();
        // Add "Memory of Lives" ability (ability code 1)
        vector::push_back(&mut abilities, 1);

        let mut timestamps = vector::empty<u64>();
        vector::push_back(&mut timestamps, now);

        let mut past_forms = vector::empty<u8>();
        vector::push_back(&mut past_forms, rebirth_form);

        RebirthRecord {
            id: object::new(ctx),
            original_guardian_id,
            rebirth_count: 1,
            current_form: rebirth_form,
            past_forms,
            accumulated_experience: retained_exp,
            rebirth_timestamps: timestamps,
            abilities,
        }
    }

    /// Process subsequent rebirth
    public fun process_subsequent_rebirth(
        record: &mut RebirthRecord,
        new_rebirth_form: u8,
        new_experience: u64,
        clock: &Clock,
    ): bool {
        // Check max rebirths
        if (record.rebirth_count >= MAX_REBIRTHS) {
            return false
        };

        let now = clock::timestamp_ms(clock);

        // Rebirth chance decreases: 50% -> 25% -> 12.5%
        // This is checked by caller, we just update the record here

        record.rebirth_count = record.rebirth_count + 1;
        record.current_form = new_rebirth_form;
        vector::push_back(&mut record.past_forms, new_rebirth_form);
        vector::push_back(&mut record.rebirth_timestamps, now);

        // Accumulate experience (50% of each life)
        let retained = (new_experience * EXPERIENCE_RETENTION_BP) / 10000;
        record.accumulated_experience = record.accumulated_experience + retained;

        true
    }

    /// Calculate rebirth probability for a given rebirth number
    public fun get_rebirth_probability(rebirth_number: u64, base_chance: u64): u64 {
        // 50% -> 25% -> 12.5%
        // rebirth_number 1 = 100%, 2 = 50%, 3 = 25%
        if (rebirth_number == 1) {
            base_chance
        } else if (rebirth_number == 2) {
            base_chance / 2
        } else if (rebirth_number == 3) {
            base_chance / 4
        } else {
            0
        }
    }

    /// Check if Guardian can still rebirth
    public fun can_rebirth(record: &RebirthRecord): bool {
        record.rebirth_count < MAX_REBIRTHS
    }

    // ===== Helper Functions =====

    fun calculate_kawsay_release(level: u64): u64 {
        // Base release + level bonus (scaled to KAWSAY 9 decimals)
        // Level 1: 100 KAWSAY, Level 2: 200 KAWSAY, ... Level 6: 600 KAWSAY
        let base = 100_000_000_000u64; // 100 KAWSAY in base units
        base * level
    }

    fun get_offering_artifact(lineage: u8): u8 {
        // Returns artifact type based on lineage
        if (lineage == LINEAGE_ALTUS) {
            0  // Pluma Dorada
        } else if (lineage == LINEAGE_UMBRA) {
            1  // Garra de Obsidiana
        } else if (lineage == LINEAGE_IGNIS) {
            2  // Ceniza de Fenix
        } else if (lineage == LINEAGE_LOTUS) {
            3  // Semilla de Loto
        } else {
            4  // Escama Iridiscente
        }
    }

    fun get_death_artifact(lineage: u8): u8 {
        // Same artifacts but smaller (handled by artifacts module)
        get_offering_artifact(lineage)
    }

    fun calculate_rebirth_chance(
        lineage: u8,
        nft_number: u64,
        affirmation_count: u64,
        is_solar_eclipse: bool,
        is_full_moon: bool,
        random_seed: u64,
    ): u8 {
        let roll = random_seed % 10000;

        // Check special cases first (highest priority)

        // NFT #137 - Enigma Eterno (50% chance)
        if (nft_number == 137 && roll < ENIGMA_CHANCE) {
            return REBIRTH_ENIGMA
        };

        // 108+ affirmations - Bodhisattva (15% chance)
        if (affirmation_count >= AFFIRMATION_THRESHOLD && roll < BODHISATTVA_CHANCE) {
            return REBIRTH_BODHISATTVA
        };

        // Solar eclipse death (5% chance)
        if (is_solar_eclipse && roll < SOLAR_CHANCE) {
            return REBIRTH_SOLAR
        };

        // Full moon death (3% chance)
        if (is_full_moon && roll < LUNAR_CHANCE) {
            return REBIRTH_LUNAR
        };

        // IGNIS Phoenix (10% chance)
        if (lineage == LINEAGE_IGNIS && roll < PHOENIX_CHANCE_BASE) {
            return REBIRTH_PHOENIX
        };

        REBIRTH_NONE
    }

    fun update_rebirth_stats(state: &mut RebirthState, rebirth_form: u8) {
        if (rebirth_form == REBIRTH_PHOENIX) {
            state.phoenix_count = state.phoenix_count + 1;
        } else if (rebirth_form == REBIRTH_SOLAR) {
            state.solar_count = state.solar_count + 1;
        } else if (rebirth_form == REBIRTH_LUNAR) {
            state.lunar_count = state.lunar_count + 1;
        } else if (rebirth_form == REBIRTH_ENIGMA) {
            state.enigma_count = state.enigma_count + 1;
        } else if (rebirth_form == REBIRTH_BODHISATTVA) {
            state.bodhisattva_count = state.bodhisattva_count + 1;
        };
    }

    // ===== View Functions =====

    public fun get_rebirth_record_info(record: &RebirthRecord): (ID, u64, u8, u64) {
        (
            record.original_guardian_id,
            record.rebirth_count,
            record.current_form,
            record.accumulated_experience,
        )
    }

    public fun get_offering_info(offering: &FinalOffering): (ID, u8, u64, u8, u64, bool) {
        (
            offering.guardian_id,
            offering.lineage,
            offering.level,
            offering.death_type,
            offering.kawsay_released,
            offering.reborn,
        )
    }

    public fun get_state_stats(state: &RebirthState): (u64, u64, u64, u64, u64, u64, u64) {
        (
            state.total_offerings,
            state.total_rebirths,
            state.phoenix_count,
            state.solar_count,
            state.lunar_count,
            state.enigma_count,
            state.bodhisattva_count,
        )
    }

    public fun get_total_kawsay_returned(state: &RebirthState): u64 {
        state.total_kawsay_returned
    }

    // ===== Constants Access =====

    public fun rebirth_none(): u8 { REBIRTH_NONE }
    public fun rebirth_phoenix(): u8 { REBIRTH_PHOENIX }
    public fun rebirth_solar(): u8 { REBIRTH_SOLAR }
    public fun rebirth_lunar(): u8 { REBIRTH_LUNAR }
    public fun rebirth_enigma(): u8 { REBIRTH_ENIGMA }
    public fun rebirth_bodhisattva(): u8 { REBIRTH_BODHISATTVA }

    public fun death_offering(): u8 { DEATH_OFFERING }
    public fun death_supay(): u8 { DEATH_SUPAY }
    public fun death_pachakuti(): u8 { DEATH_PACHAKUTI }
    public fun death_natural(): u8 { DEATH_NATURAL }

    public fun max_rebirths(): u64 { MAX_REBIRTHS }
    public fun experience_retention_bp(): u64 { EXPERIENCE_RETENTION_BP }
    public fun affirmation_threshold(): u64 { AFFIRMATION_THRESHOLD }

    public fun phoenix_chance(): u64 { PHOENIX_CHANCE_BASE }
    public fun solar_chance(): u64 { SOLAR_CHANCE }
    public fun lunar_chance(): u64 { LUNAR_CHANCE }
    public fun enigma_chance(): u64 { ENIGMA_CHANCE }
    public fun bodhisattva_chance(): u64 { BODHISATTVA_CHANCE }

    /// Get rebirth form name
    public fun get_rebirth_form_name(form: u8): vector<u8> {
        if (form == REBIRTH_PHOENIX) {
            b"Phoenix"
        } else if (form == REBIRTH_SOLAR) {
            b"Solar"
        } else if (form == REBIRTH_LUNAR) {
            b"Lunar"
        } else if (form == REBIRTH_ENIGMA) {
            b"Enigma Eterno"
        } else if (form == REBIRTH_BODHISATTVA) {
            b"Bodhisattva"
        } else {
            b"None"
        }
    }

    // ===== Test Functions =====

    #[test_only]
    public fun init_for_testing(ctx: &mut TxContext) {
        let admin_cap = create_admin_cap(ctx);
        transfer::transfer(admin_cap, ctx.sender());
        let state = create_state(ctx);
        transfer::share_object(state);
    }

    #[test_only]
    public fun create_state_for_testing(ctx: &mut TxContext): RebirthState {
        RebirthState {
            id: object::new(ctx),
            total_offerings: 0,
            total_rebirths: 0,
            phoenix_count: 0,
            solar_count: 0,
            lunar_count: 0,
            enigma_count: 0,
            bodhisattva_count: 0,
            total_kawsay_returned: 0,
        }
    }
}
