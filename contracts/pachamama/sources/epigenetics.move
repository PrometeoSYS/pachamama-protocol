/// Epigenetics System - Gene activation/deactivation and Talent discovery
/// "Los genes pueden activarse o desactivarse segun experiencias"
#[allow(unused_const, unused_field)]
module pachamama::epigenetics {
    use sui::event;
    use sui::clock::{Self, Clock};

    // ===== Error codes =====
    const ENotAuthorized: u64 = 0;
    const EGeneAlreadyActive: u64 = 1;
    const EGeneNotActive: u64 = 2;
    const ETalentAlreadyDiscovered: u64 = 3;
    const ETriggerNotMet: u64 = 4;
    const EInvalidGeneType: u64 = 5;
    const EInvalidTalentType: u64 = 6;

    // ===== Gene Type Constants =====
    const GENE_RESILIENCE: u8 = 0;        // Survive Pachakuti
    const GENE_ILLUMINATION: u8 = 1;      // Witness Viracocha or 108 affirmations
    const GENE_WISDOM: u8 = 2;            // Hibernate 90+ days
    const GENE_SHADOW: u8 = 3;            // Escape Supay
    const GENE_ANCESTRAL_MEMORY: u8 = 4;  // Complete time travel
    const GENE_SPEED: u8 = 5;             // Deactivated by hibernation

    // Hidden genes (can be revealed)
    const GENE_HIDDEN_POWER: u8 = 10;
    const GENE_HIDDEN_VISION: u8 = 11;
    const GENE_HIDDEN_HEALING: u8 = 12;
    const GENE_HIDDEN_FERTILITY: u8 = 13;
    const GENE_HIDDEN_LONGEVITY: u8 = 14;

    // ===== Talent Type Constants =====
    const TALENT_BLESSED_FERTILITY: u8 = 0;  // Breed 5+ times
    const TALENT_IMMORTAL: u8 = 1;            // Survive 3 Pachakutis
    const TALENT_ABUNDANCE: u8 = 2;           // Accumulate 1000 KAWSAY
    const TALENT_MASTER_CHRONONAUT: u8 = 3;   // Visit 10 historical events
    const TALENT_HEALER: u8 = 4;              // Heal 10 sick NFTs
    const TALENT_PATRIARCH: u8 = 5;           // Have 50 descendants

    // ===== Trigger Requirements =====
    const TRIGGER_BREED_COUNT: u64 = 5;
    const TRIGGER_PACHAKUTI_SURVIVE: u64 = 3;
    const TRIGGER_KAWSAY_ACCUMULATE: u64 = 1000;
    const TRIGGER_TIME_TRAVEL_COUNT: u64 = 10;
    const TRIGGER_HEAL_COUNT: u64 = 10;
    const TRIGGER_DESCENDANT_COUNT: u64 = 50;
    const TRIGGER_HIBERNATE_DAYS: u64 = 90;
    const TRIGGER_AFFIRMATION_COUNT: u64 = 108;

    // ===== Bonus Constants (basis points) =====
    const FERTILITY_BONUS_BP: u64 = 2500;     // -25% breeding cost
    const ABUNDANCE_BONUS_BP: u64 = 2000;     // +20% KAWSAY
    const RESILIENCE_BONUS_BP: u64 = 1500;    // +15% survival
    const WISDOM_BONUS_BP: u64 = 1000;        // +10% all stats
    const SHADOW_BONUS_BP: u64 = 2000;        // +20% stealth

    // ===== Structs =====

    /// Admin capability
    public struct EpigeneticsAdminCap has key, store {
        id: UID,
    }

    /// Epigenetic record for a Guardian
    public struct EpigeneticRecord has key, store {
        id: UID,
        /// Guardian ID
        guardian_id: ID,
        /// Active genes (bitfield)
        active_genes: u64,
        /// Deactivated genes (bitfield)
        deactivated_genes: u64,
        /// Hidden genes revealed (bitfield)
        revealed_genes: u64,
        /// Gene activation timestamps
        activation_timestamps: vector<u64>,
        /// Gene types that were activated
        activated_gene_types: vector<u8>,
        /// Total activations count
        total_activations: u64,
    }

    /// Talent record for a Guardian
    public struct TalentRecord has key, store {
        id: UID,
        /// Guardian ID
        guardian_id: ID,
        /// Discovered talents (bitfield)
        discovered_talents: u64,
        /// Discovery timestamps
        discovery_timestamps: vector<u64>,
        /// Talent types discovered
        talent_types: vector<u8>,
        /// Trigger progress tracking
        breed_count: u64,
        pachakuti_survived: u64,
        kawsay_accumulated: u64,
        time_travels: u64,
        heals_performed: u64,
        descendant_count: u64,
    }

    /// Global epigenetics state
    public struct EpigeneticsState has key {
        id: UID,
        /// Total gene activations
        total_activations: u64,
        /// Total gene deactivations
        total_deactivations: u64,
        /// Total talents discovered
        total_talents_discovered: u64,
        /// Total hidden genes revealed
        total_genes_revealed: u64,
        /// System enabled
        system_enabled: bool,
    }

    // ===== Events =====

    public struct GeneActivated has copy, drop {
        guardian_id: ID,
        gene_type: u8,
        trigger: vector<u8>,
    }

    public struct GeneDeactivated has copy, drop {
        guardian_id: ID,
        gene_type: u8,
        reason: vector<u8>,
    }

    public struct HiddenGeneRevealed has copy, drop {
        guardian_id: ID,
        gene_type: u8,
        method: vector<u8>,
    }

    public struct TalentDiscovered has copy, drop {
        guardian_id: ID,
        talent_type: u8,
        trigger_value: u64,
    }

    public struct EpigeneticsReset has copy, drop {
        guardian_id: ID,
        previous_active_genes: u64,
        reset_method: vector<u8>,
    }

    // ===== Init =====

    /// Package initializer - called automatically on publish
    fun init(ctx: &mut TxContext) {
        create_and_share_state(ctx);
    }

    public fun create_admin_cap(ctx: &mut TxContext): EpigeneticsAdminCap {
        EpigeneticsAdminCap { id: object::new(ctx) }
    }

    public fun create_state(ctx: &mut TxContext): EpigeneticsState {
        EpigeneticsState {
            id: object::new(ctx),
            total_activations: 0,
            total_deactivations: 0,
            total_talents_discovered: 0,
            total_genes_revealed: 0,
            system_enabled: true,
        }
    }

    /// Create EpigeneticsAdminCap (transferred to sender) and EpigeneticsState (shared)
    /// Called from initialize::init() during package deployment
    public fun create_and_share_state(ctx: &mut TxContext) {
        let admin_cap = create_admin_cap(ctx);
        transfer::transfer(admin_cap, tx_context::sender(ctx));
        let state = create_state(ctx);
        transfer::share_object(state);
    }

    // ===== Record Creation =====

    /// Create epigenetic record for a Guardian
    public fun create_epigenetic_record(
        guardian_id: ID,
        ctx: &mut TxContext,
    ): EpigeneticRecord {
        EpigeneticRecord {
            id: object::new(ctx),
            guardian_id,
            active_genes: 0,
            deactivated_genes: 0,
            revealed_genes: 0,
            activation_timestamps: vector::empty(),
            activated_gene_types: vector::empty(),
            total_activations: 0,
        }
    }

    /// Create talent record for a Guardian
    public fun create_talent_record(
        guardian_id: ID,
        ctx: &mut TxContext,
    ): TalentRecord {
        TalentRecord {
            id: object::new(ctx),
            guardian_id,
            discovered_talents: 0,
            discovery_timestamps: vector::empty(),
            talent_types: vector::empty(),
            breed_count: 0,
            pachakuti_survived: 0,
            kawsay_accumulated: 0,
            time_travels: 0,
            heals_performed: 0,
            descendant_count: 0,
        }
    }

    // ===== Gene Activation Functions =====

    /// Activate a gene from surviving Pachakuti
    public fun activate_resilience_gene(
        state: &mut EpigeneticsState,
        record: &mut EpigeneticRecord,
        clock: &Clock,
    ) {
        assert!(state.system_enabled, ENotAuthorized);
        assert!(!is_gene_active(record, GENE_RESILIENCE), EGeneAlreadyActive);

        activate_gene_internal(state, record, GENE_RESILIENCE, clock);

        event::emit(GeneActivated {
            guardian_id: record.guardian_id,
            gene_type: GENE_RESILIENCE,
            trigger: b"Pachakuti survival",
        });
    }

    /// Activate illumination gene from witnessing Viracocha or 108 affirmations
    public fun activate_illumination_gene(
        state: &mut EpigeneticsState,
        record: &mut EpigeneticRecord,
        affirmation_count: u64,
        clock: &Clock,
    ) {
        assert!(state.system_enabled, ENotAuthorized);
        assert!(!is_gene_active(record, GENE_ILLUMINATION), EGeneAlreadyActive);
        assert!(affirmation_count >= TRIGGER_AFFIRMATION_COUNT, ETriggerNotMet);

        activate_gene_internal(state, record, GENE_ILLUMINATION, clock);

        event::emit(GeneActivated {
            guardian_id: record.guardian_id,
            gene_type: GENE_ILLUMINATION,
            trigger: b"108 affirmations",
        });
    }

    /// Activate wisdom gene from hibernation (also deactivates speed)
    public fun activate_wisdom_from_hibernation(
        state: &mut EpigeneticsState,
        record: &mut EpigeneticRecord,
        hibernation_days: u64,
        clock: &Clock,
    ) {
        assert!(state.system_enabled, ENotAuthorized);
        assert!(hibernation_days >= TRIGGER_HIBERNATE_DAYS, ETriggerNotMet);

        // Activate wisdom
        if (!is_gene_active(record, GENE_WISDOM)) {
            activate_gene_internal(state, record, GENE_WISDOM, clock);

            event::emit(GeneActivated {
                guardian_id: record.guardian_id,
                gene_type: GENE_WISDOM,
                trigger: b"90+ day hibernation",
            });
        };

        // Deactivate speed
        if (is_gene_active(record, GENE_SPEED)) {
            deactivate_gene_internal(state, record, GENE_SPEED);

            event::emit(GeneDeactivated {
                guardian_id: record.guardian_id,
                gene_type: GENE_SPEED,
                reason: b"hibernation",
            });
        };
    }

    /// Activate shadow gene from escaping Supay
    public fun activate_shadow_gene(
        state: &mut EpigeneticsState,
        record: &mut EpigeneticRecord,
        clock: &Clock,
    ) {
        assert!(state.system_enabled, ENotAuthorized);
        assert!(!is_gene_active(record, GENE_SHADOW), EGeneAlreadyActive);

        activate_gene_internal(state, record, GENE_SHADOW, clock);

        event::emit(GeneActivated {
            guardian_id: record.guardian_id,
            gene_type: GENE_SHADOW,
            trigger: b"Supay escape",
        });
    }

    /// Activate ancestral memory from time travel
    public fun activate_ancestral_memory(
        state: &mut EpigeneticsState,
        record: &mut EpigeneticRecord,
        clock: &Clock,
    ) {
        assert!(state.system_enabled, ENotAuthorized);
        assert!(!is_gene_active(record, GENE_ANCESTRAL_MEMORY), EGeneAlreadyActive);

        activate_gene_internal(state, record, GENE_ANCESTRAL_MEMORY, clock);

        event::emit(GeneActivated {
            guardian_id: record.guardian_id,
            gene_type: GENE_ANCESTRAL_MEMORY,
            trigger: b"time travel",
        });
    }

    /// Reveal a hidden gene (e.g., from Ayahuasca)
    public fun reveal_hidden_gene(
        state: &mut EpigeneticsState,
        record: &mut EpigeneticRecord,
        gene_type: u8,
        method: vector<u8>,
    ) {
        assert!(state.system_enabled, ENotAuthorized);
        assert!(gene_type >= GENE_HIDDEN_POWER && gene_type <= GENE_HIDDEN_LONGEVITY, EInvalidGeneType);

        let gene_bit = 1u64 << (gene_type as u8);
        assert!(record.revealed_genes & gene_bit == 0, EGeneAlreadyActive);

        record.revealed_genes = record.revealed_genes | gene_bit;
        state.total_genes_revealed = state.total_genes_revealed + 1;

        event::emit(HiddenGeneRevealed {
            guardian_id: record.guardian_id,
            gene_type,
            method,
        });
    }

    /// Reset epigenetics (Iboga plant effect)
    public fun reset_epigenetics(
        state: &mut EpigeneticsState,
        record: &mut EpigeneticRecord,
    ) {
        assert!(state.system_enabled, ENotAuthorized);

        let previous = record.active_genes;
        record.active_genes = 0;
        record.deactivated_genes = 0;
        // Keep revealed genes - once revealed, always known

        event::emit(EpigeneticsReset {
            guardian_id: record.guardian_id,
            previous_active_genes: previous,
            reset_method: b"Iboga",
        });
    }

    // ===== Talent Discovery Functions =====

    /// Record a breeding and check for talent
    public fun record_breeding(
        state: &mut EpigeneticsState,
        talent: &mut TalentRecord,
        clock: &Clock,
    ): bool {
        talent.breed_count = talent.breed_count + 1;

        if (talent.breed_count >= TRIGGER_BREED_COUNT && !has_talent(talent, TALENT_BLESSED_FERTILITY)) {
            discover_talent_internal(state, talent, TALENT_BLESSED_FERTILITY, clock);
            return true
        };
        false
    }

    /// Record a Pachakuti survival
    public fun record_pachakuti_survival(
        state: &mut EpigeneticsState,
        talent: &mut TalentRecord,
        clock: &Clock,
    ): bool {
        talent.pachakuti_survived = talent.pachakuti_survived + 1;

        if (talent.pachakuti_survived >= TRIGGER_PACHAKUTI_SURVIVE && !has_talent(talent, TALENT_IMMORTAL)) {
            discover_talent_internal(state, talent, TALENT_IMMORTAL, clock);
            return true
        };
        false
    }

    /// Record KAWSAY accumulation
    public fun record_kawsay_milestone(
        state: &mut EpigeneticsState,
        talent: &mut TalentRecord,
        total_kawsay: u64,
        clock: &Clock,
    ): bool {
        talent.kawsay_accumulated = total_kawsay;

        if (total_kawsay >= TRIGGER_KAWSAY_ACCUMULATE && !has_talent(talent, TALENT_ABUNDANCE)) {
            discover_talent_internal(state, talent, TALENT_ABUNDANCE, clock);
            return true
        };
        false
    }

    /// Record a time travel
    public fun record_time_travel(
        state: &mut EpigeneticsState,
        talent: &mut TalentRecord,
        clock: &Clock,
    ): bool {
        talent.time_travels = talent.time_travels + 1;

        if (talent.time_travels >= TRIGGER_TIME_TRAVEL_COUNT && !has_talent(talent, TALENT_MASTER_CHRONONAUT)) {
            discover_talent_internal(state, talent, TALENT_MASTER_CHRONONAUT, clock);
            return true
        };
        false
    }

    /// Record a heal performed
    public fun record_heal(
        state: &mut EpigeneticsState,
        talent: &mut TalentRecord,
        clock: &Clock,
    ): bool {
        talent.heals_performed = talent.heals_performed + 1;

        if (talent.heals_performed >= TRIGGER_HEAL_COUNT && !has_talent(talent, TALENT_HEALER)) {
            discover_talent_internal(state, talent, TALENT_HEALER, clock);
            return true
        };
        false
    }

    /// Record a descendant
    public fun record_descendant(
        state: &mut EpigeneticsState,
        talent: &mut TalentRecord,
        clock: &Clock,
    ): bool {
        talent.descendant_count = talent.descendant_count + 1;

        if (talent.descendant_count >= TRIGGER_DESCENDANT_COUNT && !has_talent(talent, TALENT_PATRIARCH)) {
            discover_talent_internal(state, talent, TALENT_PATRIARCH, clock);
            return true
        };
        false
    }

    // ===== Internal Functions =====

    fun activate_gene_internal(
        state: &mut EpigeneticsState,
        record: &mut EpigeneticRecord,
        gene_type: u8,
        clock: &Clock,
    ) {
        let gene_bit = 1u64 << (gene_type as u8);
        record.active_genes = record.active_genes | gene_bit;
        record.total_activations = record.total_activations + 1;
        vector::push_back(&mut record.activation_timestamps, clock::timestamp_ms(clock));
        vector::push_back(&mut record.activated_gene_types, gene_type);
        state.total_activations = state.total_activations + 1;
    }

    fun deactivate_gene_internal(
        state: &mut EpigeneticsState,
        record: &mut EpigeneticRecord,
        gene_type: u8,
    ) {
        let gene_bit = 1u64 << (gene_type as u8);
        record.active_genes = record.active_genes & (0xFFFFFFFFFFFFFFFF ^ gene_bit);
        record.deactivated_genes = record.deactivated_genes | gene_bit;
        state.total_deactivations = state.total_deactivations + 1;
    }

    fun discover_talent_internal(
        state: &mut EpigeneticsState,
        talent: &mut TalentRecord,
        talent_type: u8,
        clock: &Clock,
    ) {
        let talent_bit = 1u64 << (talent_type as u8);
        talent.discovered_talents = talent.discovered_talents | talent_bit;
        vector::push_back(&mut talent.discovery_timestamps, clock::timestamp_ms(clock));
        vector::push_back(&mut talent.talent_types, talent_type);
        state.total_talents_discovered = state.total_talents_discovered + 1;

        event::emit(TalentDiscovered {
            guardian_id: talent.guardian_id,
            talent_type,
            trigger_value: get_trigger_value(talent, talent_type),
        });
    }

    fun get_trigger_value(talent: &TalentRecord, talent_type: u8): u64 {
        if (talent_type == TALENT_BLESSED_FERTILITY) {
            talent.breed_count
        } else if (talent_type == TALENT_IMMORTAL) {
            talent.pachakuti_survived
        } else if (talent_type == TALENT_ABUNDANCE) {
            talent.kawsay_accumulated
        } else if (talent_type == TALENT_MASTER_CHRONONAUT) {
            talent.time_travels
        } else if (talent_type == TALENT_HEALER) {
            talent.heals_performed
        } else {
            talent.descendant_count
        }
    }

    // ===== View Functions =====

    public fun is_gene_active(record: &EpigeneticRecord, gene_type: u8): bool {
        let gene_bit = 1u64 << (gene_type as u8);
        record.active_genes & gene_bit != 0
    }

    public fun is_gene_deactivated(record: &EpigeneticRecord, gene_type: u8): bool {
        let gene_bit = 1u64 << (gene_type as u8);
        record.deactivated_genes & gene_bit != 0
    }

    public fun is_gene_revealed(record: &EpigeneticRecord, gene_type: u8): bool {
        let gene_bit = 1u64 << (gene_type as u8);
        record.revealed_genes & gene_bit != 0
    }

    public fun has_talent(talent: &TalentRecord, talent_type: u8): bool {
        let talent_bit = 1u64 << (talent_type as u8);
        talent.discovered_talents & talent_bit != 0
    }

    public fun get_epigenetic_info(record: &EpigeneticRecord): (ID, u64, u64, u64, u64) {
        (
            record.guardian_id,
            record.active_genes,
            record.deactivated_genes,
            record.revealed_genes,
            record.total_activations,
        )
    }

    public fun get_talent_info(talent: &TalentRecord): (ID, u64, u64, u64, u64, u64, u64) {
        (
            talent.guardian_id,
            talent.discovered_talents,
            talent.breed_count,
            talent.pachakuti_survived,
            talent.kawsay_accumulated,
            talent.time_travels,
            talent.heals_performed,
        )
    }

    public fun get_state_stats(state: &EpigeneticsState): (u64, u64, u64, u64) {
        (
            state.total_activations,
            state.total_deactivations,
            state.total_talents_discovered,
            state.total_genes_revealed,
        )
    }

    /// Get gene bonus in basis points
    public fun get_gene_bonus(gene_type: u8): u64 {
        if (gene_type == GENE_RESILIENCE) {
            RESILIENCE_BONUS_BP
        } else if (gene_type == GENE_WISDOM) {
            WISDOM_BONUS_BP
        } else if (gene_type == GENE_SHADOW) {
            SHADOW_BONUS_BP
        } else {
            500 // Default bonus
        }
    }

    /// Get talent bonus in basis points
    public fun get_talent_bonus(talent_type: u8): u64 {
        if (talent_type == TALENT_BLESSED_FERTILITY) {
            FERTILITY_BONUS_BP
        } else if (talent_type == TALENT_ABUNDANCE) {
            ABUNDANCE_BONUS_BP
        } else {
            1000 // Default bonus
        }
    }

    // ===== Constants Access =====

    public fun gene_resilience(): u8 { GENE_RESILIENCE }
    public fun gene_illumination(): u8 { GENE_ILLUMINATION }
    public fun gene_wisdom(): u8 { GENE_WISDOM }
    public fun gene_shadow(): u8 { GENE_SHADOW }
    public fun gene_ancestral_memory(): u8 { GENE_ANCESTRAL_MEMORY }
    public fun gene_speed(): u8 { GENE_SPEED }

    public fun talent_blessed_fertility(): u8 { TALENT_BLESSED_FERTILITY }
    public fun talent_immortal(): u8 { TALENT_IMMORTAL }
    public fun talent_abundance(): u8 { TALENT_ABUNDANCE }
    public fun talent_master_chrononaut(): u8 { TALENT_MASTER_CHRONONAUT }
    public fun talent_healer(): u8 { TALENT_HEALER }
    public fun talent_patriarch(): u8 { TALENT_PATRIARCH }

    public fun trigger_breed_count(): u64 { TRIGGER_BREED_COUNT }
    public fun trigger_pachakuti_survive(): u64 { TRIGGER_PACHAKUTI_SURVIVE }
    public fun trigger_kawsay_accumulate(): u64 { TRIGGER_KAWSAY_ACCUMULATE }
    public fun trigger_affirmation_count(): u64 { TRIGGER_AFFIRMATION_COUNT }

    /// Get gene name
    public fun get_gene_name(gene_type: u8): vector<u8> {
        if (gene_type == GENE_RESILIENCE) {
            b"Resilience"
        } else if (gene_type == GENE_ILLUMINATION) {
            b"Illumination"
        } else if (gene_type == GENE_WISDOM) {
            b"Wisdom"
        } else if (gene_type == GENE_SHADOW) {
            b"Shadow"
        } else if (gene_type == GENE_ANCESTRAL_MEMORY) {
            b"Ancestral Memory"
        } else if (gene_type == GENE_SPEED) {
            b"Speed"
        } else {
            b"Hidden Gene"
        }
    }

    /// Get talent name
    public fun get_talent_name(talent_type: u8): vector<u8> {
        if (talent_type == TALENT_BLESSED_FERTILITY) {
            b"Blessed Fertility"
        } else if (talent_type == TALENT_IMMORTAL) {
            b"Immortal"
        } else if (talent_type == TALENT_ABUNDANCE) {
            b"Abundance"
        } else if (talent_type == TALENT_MASTER_CHRONONAUT) {
            b"Master Chrononaut"
        } else if (talent_type == TALENT_HEALER) {
            b"Healer"
        } else {
            b"Patriarch"
        }
    }

    // ===== Admin Functions =====

    /// Toggle epigenetics system
    public fun toggle_system(
        _admin: &EpigeneticsAdminCap,
        state: &mut EpigeneticsState,
        enabled: bool,
    ) {
        state.system_enabled = enabled;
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
    public fun create_state_for_testing(ctx: &mut TxContext): EpigeneticsState {
        EpigeneticsState {
            id: object::new(ctx),
            total_activations: 0,
            total_deactivations: 0,
            total_talents_discovered: 0,
            total_genes_revealed: 0,
            system_enabled: true,
        }
    }

    #[test_only]
    public fun create_admin_cap_for_testing(ctx: &mut TxContext): EpigeneticsAdminCap {
        EpigeneticsAdminCap {
            id: object::new(ctx),
        }
    }
}
