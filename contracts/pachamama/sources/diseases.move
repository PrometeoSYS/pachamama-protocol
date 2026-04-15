/// Disease System - Unquy (diseases) and Virus mechanics
/// "Las enfermedades que fortalecen" - Diseases that strengthen
#[allow(unused_const, unused_field)]
module pachamama::diseases {
    use sui::event;
    use sui::clock::{Self, Clock};

    // ===== Error codes =====
    const ENotAuthorized: u64 = 0;
    const EAlreadyInfected: u64 = 1;
    const ENotInfected: u64 = 2;
    const EWrongCure: u64 = 3;
    const ECureOnCooldown: u64 = 4;
    const EInvalidDiseaseType: u64 = 5;
    const EInvalidVirusType: u64 = 6;
    const EVirusNotContagious: u64 = 7;

    // ===== Disease Type Constants (Unquy) =====
    const DISEASE_WAYRA_UNQUY: u8 = 0;    // Wind Sickness
    const DISEASE_SUPAY_KAWAY: u8 = 1;    // Supay's Touch
    const DISEASE_KAWSAY_PISIY: u8 = 2;   // Life Deficiency
    const DISEASE_NAWI_UNQUY: u8 = 3;     // Evil Eye

    // ===== Virus Type Constants =====
    // Beneficial viruses (symbiosis)
    const VIRUS_KAWSAY: u8 = 10;          // +5% KAWSAY generation
    const VIRUS_YACHAY: u8 = 11;          // Accelerates learning
    const VIRUS_KUYAY: u8 = 12;           // +Breeding compatibility

    // Challenging viruses
    const VIRUS_SUPAY: u8 = 20;           // -30% stats, death risk
    const VIRUS_UKU_PACHA: u8 = 21;       // Underworld connection

    // ===== Cure Type Constants =====
    const CURE_COCA: u8 = 0;              // Cures Wayra Unquy
    const CURE_LOTUS_RITUAL: u8 = 1;      // Cures Supay Kaway
    const CURE_INTERACTION: u8 = 2;       // Cures Kawsay Pisiy
    const CURE_TURQUOISE: u8 = 3;         // Cures Nawi Unquy
    const CURE_IBOGA: u8 = 4;             // Cures Supay Virus
    const CURE_TIME: u8 = 5;              // Cures Uku Pacha Virus

    // ===== Effect Constants =====
    // Stat penalties (basis points)
    const WAYRA_PENALTY_BP: u64 = 2000;   // -20%
    const SUPAY_VIRUS_PENALTY_BP: u64 = 3000; // -30%

    // Benefits after cure (basis points)
    const WAYRA_CURE_BONUS_BP: u64 = 1000;  // +10% wind resistance
    const SUPAY_KAWAY_BONUS_BP: u64 = 1500; // +15% hidden genes
    const SUPAY_VIRUS_SURVIVAL_BP: u64 = 5000; // +50% resistance

    // Virus bonuses
    const KAWSAY_VIRUS_BONUS_BP: u64 = 500; // +5% KAWSAY
    const KUYAY_VIRUS_BONUS_BP: u64 = 1000; // +10% breeding

    // Duration (ms)
    const UKU_PACHA_CURE_DURATION: u64 = 30 * 24 * 60 * 60 * 1000; // 30 days
    const DISEASE_DURATION_DEFAULT: u64 = 7 * 24 * 60 * 60 * 1000; // 7 days if untreated

    // ===== Structs =====

    /// Admin capability
    public struct DiseaseAdminCap has key, store {
        id: UID,
    }

    /// Active disease on a Guardian
    public struct DiseaseRecord has key, store {
        id: UID,
        /// Guardian ID
        guardian_id: ID,
        /// Disease type
        disease_type: u8,
        /// Contracted at timestamp
        contracted_at: u64,
        /// Severity (0-100)
        severity: u8,
        /// Required cure type
        required_cure: u8,
        /// Auto-heals at (for time-based cures)
        auto_heal_at: Option<u64>,
        /// Stat penalty (basis points)
        stat_penalty_bp: u64,
        /// Special effects (bitfield)
        effects: u64,
    }

    /// Active virus on a Guardian
    public struct VirusRecord has key, store {
        id: UID,
        /// Guardian ID
        guardian_id: ID,
        /// Virus type
        virus_type: u8,
        /// Contracted at timestamp
        contracted_at: u64,
        /// Is beneficial?
        is_beneficial: bool,
        /// Is contagious?
        is_contagious: bool,
        /// Stat modifier magnitude (basis points)
        stat_modifier_bp: u64,
        /// Is modifier positive?
        modifier_positive: bool,
        /// Duration remaining (0 = permanent until cured)
        duration_remaining: u64,
        /// Transmission count (how many times spread)
        transmission_count: u64,
    }

    /// Immunity record (post-cure benefits)
    public struct ImmunityRecord has key, store {
        id: UID,
        /// Guardian ID
        guardian_id: ID,
        /// Disease/virus immunities (type -> timestamp)
        immunities: vector<u8>,
        /// Immunity gained at timestamps
        immunity_timestamps: vector<u64>,
        /// Resistance bonuses (type -> bonus_bp)
        resistances: vector<u64>,
    }

    /// Global disease statistics
    public struct DiseaseState has key {
        id: UID,
        /// Total diseases contracted
        total_diseases: u64,
        /// Total cures administered
        total_cures: u64,
        /// Total viruses contracted
        total_viruses: u64,
        /// Active beneficial viruses
        active_beneficial_viruses: u64,
        /// Active harmful viruses
        active_harmful_viruses: u64,
        /// Disease rates enabled
        diseases_enabled: bool,
        /// Virus transmission enabled
        virus_transmission_enabled: bool,
    }

    // ===== Events =====

    public struct DiseaseContracted has copy, drop {
        guardian_id: ID,
        disease_type: u8,
        severity: u8,
        required_cure: u8,
    }

    public struct DiseaseCured has copy, drop {
        guardian_id: ID,
        disease_type: u8,
        cure_type: u8,
        immunity_gained: bool,
        resistance_bonus_bp: u64,
    }

    public struct VirusContracted has copy, drop {
        guardian_id: ID,
        virus_type: u8,
        is_beneficial: bool,
        source: Option<ID>,
    }

    public struct VirusTransmitted has copy, drop {
        from_guardian: ID,
        to_guardian: ID,
        virus_type: u8,
    }

    public struct VirusCleared has copy, drop {
        guardian_id: ID,
        virus_type: u8,
        survival_bonus_bp: u64,
    }

    // ===== Init =====

    /// Package initializer - called automatically on publish
    fun init(ctx: &mut TxContext) {
        create_and_share_state(ctx);
    }

    public fun create_admin_cap(ctx: &mut TxContext): DiseaseAdminCap {
        DiseaseAdminCap { id: object::new(ctx) }
    }

    public fun create_state(ctx: &mut TxContext): DiseaseState {
        DiseaseState {
            id: object::new(ctx),
            total_diseases: 0,
            total_cures: 0,
            total_viruses: 0,
            active_beneficial_viruses: 0,
            active_harmful_viruses: 0,
            diseases_enabled: true,
            virus_transmission_enabled: true,
        }
    }

    /// Create DiseaseAdminCap (transferred to sender) and DiseaseState (shared)
    /// Called from initialize::init() during package deployment
    public fun create_and_share_state(ctx: &mut TxContext) {
        let admin_cap = create_admin_cap(ctx);
        transfer::transfer(admin_cap, tx_context::sender(ctx));
        let state = create_state(ctx);
        transfer::share_object(state);
    }

    // ===== Disease Functions =====

    /// Contract a disease
    public fun contract_disease(
        state: &mut DiseaseState,
        guardian_id: ID,
        disease_type: u8,
        severity: u8,
        clock: &Clock,
        ctx: &mut TxContext,
    ): DiseaseRecord {
        assert!(disease_type <= DISEASE_NAWI_UNQUY, EInvalidDiseaseType);
        assert!(state.diseases_enabled, ENotAuthorized);

        let now = clock::timestamp_ms(clock);
        let required_cure = get_disease_cure(disease_type);
        let stat_penalty = get_disease_penalty(disease_type);
        let effects = get_disease_effects(disease_type);

        state.total_diseases = state.total_diseases + 1;

        event::emit(DiseaseContracted {
            guardian_id,
            disease_type,
            severity,
            required_cure,
        });

        DiseaseRecord {
            id: object::new(ctx),
            guardian_id,
            disease_type,
            contracted_at: now,
            severity,
            required_cure,
            auto_heal_at: option::none(),
            stat_penalty_bp: stat_penalty,
            effects,
        }
    }

    /// Cure a disease
    public fun cure_disease(
        state: &mut DiseaseState,
        disease: DiseaseRecord,
        cure_type: u8,
        immunity: &mut ImmunityRecord,
        clock: &Clock,
    ): u64 {
        assert!(disease.required_cure == cure_type, EWrongCure);

        let now = clock::timestamp_ms(clock);
        let resistance_bonus = get_cure_bonus(disease.disease_type);

        // Add immunity
        vector::push_back(&mut immunity.immunities, disease.disease_type);
        vector::push_back(&mut immunity.immunity_timestamps, now);
        vector::push_back(&mut immunity.resistances, resistance_bonus);

        state.total_cures = state.total_cures + 1;

        event::emit(DiseaseCured {
            guardian_id: disease.guardian_id,
            disease_type: disease.disease_type,
            cure_type,
            immunity_gained: true,
            resistance_bonus_bp: resistance_bonus,
        });

        let DiseaseRecord {
            id,
            guardian_id: _,
            disease_type: _,
            contracted_at: _,
            severity: _,
            required_cure: _,
            auto_heal_at: _,
            stat_penalty_bp: _,
            effects: _,
        } = disease;
        object::delete(id);

        resistance_bonus
    }

    // ===== Virus Functions =====

    /// Contract a virus
    public fun contract_virus(
        state: &mut DiseaseState,
        guardian_id: ID,
        virus_type: u8,
        source: Option<ID>,
        clock: &Clock,
        ctx: &mut TxContext,
    ): VirusRecord {
        assert!(
            (virus_type >= VIRUS_KAWSAY && virus_type <= VIRUS_KUYAY) ||
            (virus_type >= VIRUS_SUPAY && virus_type <= VIRUS_UKU_PACHA),
            EInvalidVirusType
        );

        let now = clock::timestamp_ms(clock);
        let is_beneficial = virus_type >= VIRUS_KAWSAY && virus_type <= VIRUS_KUYAY;
        let (stat_modifier, modifier_positive) = get_virus_modifier(virus_type);
        let is_contagious = true; // Both beneficial and harmful viruses should be transmissible

        state.total_viruses = state.total_viruses + 1;
        if (is_beneficial) {
            state.active_beneficial_viruses = state.active_beneficial_viruses + 1;
        } else {
            state.active_harmful_viruses = state.active_harmful_viruses + 1;
        };

        // Uku Pacha virus auto-heals after 30 days
        let duration = if (virus_type == VIRUS_UKU_PACHA) {
            UKU_PACHA_CURE_DURATION
        } else {
            0 // Permanent until cured or transmitted
        };

        event::emit(VirusContracted {
            guardian_id,
            virus_type,
            is_beneficial,
            source,
        });

        VirusRecord {
            id: object::new(ctx),
            guardian_id,
            virus_type,
            contracted_at: now,
            is_beneficial,
            is_contagious,
            stat_modifier_bp: stat_modifier,
            modifier_positive,
            duration_remaining: duration,
            transmission_count: 0,
        }
    }

    /// Transmit a beneficial virus
    public fun transmit_virus(
        state: &mut DiseaseState,
        from_virus: &mut VirusRecord,
        to_guardian_id: ID,
        clock: &Clock,
        ctx: &mut TxContext,
    ): VirusRecord {
        assert!(from_virus.is_contagious, EVirusNotContagious);
        assert!(state.virus_transmission_enabled, ENotAuthorized);

        from_virus.transmission_count = from_virus.transmission_count + 1;

        event::emit(VirusTransmitted {
            from_guardian: from_virus.guardian_id,
            to_guardian: to_guardian_id,
            virus_type: from_virus.virus_type,
        });

        contract_virus(
            state,
            to_guardian_id,
            from_virus.virus_type,
            option::some(from_virus.guardian_id),
            clock,
            ctx,
        )
    }

    /// Clear a virus (cured or expired)
    public fun clear_virus(
        state: &mut DiseaseState,
        virus: VirusRecord,
        survived: bool,
    ): u64 {
        let survival_bonus = if (survived && !virus.is_beneficial) {
            get_virus_survival_bonus(virus.virus_type)
        } else {
            0
        };

        if (virus.is_beneficial) {
            state.active_beneficial_viruses = state.active_beneficial_viruses - 1;
        } else {
            state.active_harmful_viruses = state.active_harmful_viruses - 1;
        };

        event::emit(VirusCleared {
            guardian_id: virus.guardian_id,
            virus_type: virus.virus_type,
            survival_bonus_bp: survival_bonus,
        });

        let VirusRecord {
            id,
            guardian_id: _,
            virus_type: _,
            contracted_at: _,
            is_beneficial: _,
            is_contagious: _,
            stat_modifier_bp: _,
            modifier_positive: _,
            duration_remaining: _,
            transmission_count: _,
        } = virus;
        object::delete(id);

        survival_bonus
    }

    /// Check if virus has expired
    public fun is_virus_expired(virus: &VirusRecord, clock: &Clock): bool {
        if (virus.duration_remaining == 0) {
            return false // Permanent
        };
        let now = clock::timestamp_ms(clock);
        now >= virus.contracted_at + virus.duration_remaining
    }

    // ===== Immunity Functions =====

    /// Create immunity record for a Guardian
    public fun create_immunity_record(
        guardian_id: ID,
        ctx: &mut TxContext,
    ): ImmunityRecord {
        ImmunityRecord {
            id: object::new(ctx),
            guardian_id,
            immunities: vector::empty(),
            immunity_timestamps: vector::empty(),
            resistances: vector::empty(),
        }
    }

    /// Check if Guardian is immune to a disease
    public fun is_immune(immunity: &ImmunityRecord, disease_type: u8): bool {
        let len = vector::length(&immunity.immunities);
        let mut i = 0u64;
        while (i < len) {
            if (*vector::borrow(&immunity.immunities, i) == disease_type) {
                return true
            };
            i = i + 1;
        };
        false
    }

    /// Get total resistance bonus
    public fun get_total_resistance(immunity: &ImmunityRecord): u64 {
        let len = vector::length(&immunity.resistances);
        let mut total = 0u64;
        let mut i = 0u64;
        while (i < len) {
            total = total + *vector::borrow(&immunity.resistances, i);
            i = i + 1;
        };
        total
    }

    // ===== Admin Functions =====

    /// Toggle disease system
    public fun toggle_diseases(
        _admin: &DiseaseAdminCap,
        state: &mut DiseaseState,
        enabled: bool,
    ) {
        state.diseases_enabled = enabled;
    }

    /// Toggle virus transmission
    public fun toggle_virus_transmission(
        _admin: &DiseaseAdminCap,
        state: &mut DiseaseState,
        enabled: bool,
    ) {
        state.virus_transmission_enabled = enabled;
    }

    // ===== Helper Functions =====

    fun get_disease_cure(disease_type: u8): u8 {
        if (disease_type == DISEASE_WAYRA_UNQUY) {
            CURE_COCA
        } else if (disease_type == DISEASE_SUPAY_KAWAY) {
            CURE_LOTUS_RITUAL
        } else if (disease_type == DISEASE_KAWSAY_PISIY) {
            CURE_INTERACTION
        } else {
            CURE_TURQUOISE // Nawi Unquy
        }
    }

    fun get_disease_penalty(disease_type: u8): u64 {
        if (disease_type == DISEASE_WAYRA_UNQUY) {
            WAYRA_PENALTY_BP
        } else if (disease_type == DISEASE_SUPAY_KAWAY) {
            1500 // 15% vulnerability
        } else if (disease_type == DISEASE_KAWSAY_PISIY) {
            1000 // 10% KAWSAY decay acceleration
        } else {
            500 // 5% bad luck (Nawi Unquy)
        }
    }

    fun get_disease_effects(disease_type: u8): u64 {
        // Bitfield: bit 0 = visual, bit 1 = stats, bit 2 = kawsay, bit 3 = luck
        if (disease_type == DISEASE_WAYRA_UNQUY) {
            3  // Visual + Stats
        } else if (disease_type == DISEASE_SUPAY_KAWAY) {
            2  // Stats (genes visible)
        } else if (disease_type == DISEASE_KAWSAY_PISIY) {
            4  // KAWSAY decay
        } else {
            8  // Luck (Nawi Unquy)
        }
    }

    fun get_cure_bonus(disease_type: u8): u64 {
        if (disease_type == DISEASE_WAYRA_UNQUY) {
            WAYRA_CURE_BONUS_BP
        } else if (disease_type == DISEASE_SUPAY_KAWAY) {
            SUPAY_KAWAY_BONUS_BP
        } else if (disease_type == DISEASE_KAWSAY_PISIY) {
            500 // Ayni activated
        } else {
            300 // Envy protection
        }
    }

    fun get_virus_modifier(virus_type: u8): (u64, bool) {
        if (virus_type == VIRUS_KAWSAY) {
            (500, true) // +5%
        } else if (virus_type == VIRUS_YACHAY) {
            (1000, true) // +10% learning
        } else if (virus_type == VIRUS_KUYAY) {
            (1000, true) // +10% breeding
        } else if (virus_type == VIRUS_SUPAY) {
            (3000, false) // -30%
        } else {
            (1000, false) // -10% (Uku Pacha)
        }
    }

    fun get_virus_survival_bonus(virus_type: u8): u64 {
        if (virus_type == VIRUS_SUPAY) {
            SUPAY_VIRUS_SURVIVAL_BP
        } else if (virus_type == VIRUS_UKU_PACHA) {
            2000 // +20% underworld access
        } else {
            0
        }
    }

    // ===== View Functions =====

    public fun get_disease_info(disease: &DiseaseRecord): (ID, u8, u8, u8, u64) {
        (
            disease.guardian_id,
            disease.disease_type,
            disease.severity,
            disease.required_cure,
            disease.stat_penalty_bp,
        )
    }

    public fun get_virus_info(virus: &VirusRecord): (ID, u8, bool, bool, u64, bool, u64) {
        (
            virus.guardian_id,
            virus.virus_type,
            virus.is_beneficial,
            virus.is_contagious,
            virus.stat_modifier_bp,
            virus.modifier_positive,
            virus.transmission_count,
        )
    }

    public fun get_state_stats(state: &DiseaseState): (u64, u64, u64, u64, u64) {
        (
            state.total_diseases,
            state.total_cures,
            state.total_viruses,
            state.active_beneficial_viruses,
            state.active_harmful_viruses,
        )
    }

    // ===== Constants Access =====

    public fun disease_wayra_unquy(): u8 { DISEASE_WAYRA_UNQUY }
    public fun disease_supay_kaway(): u8 { DISEASE_SUPAY_KAWAY }
    public fun disease_kawsay_pisiy(): u8 { DISEASE_KAWSAY_PISIY }
    public fun disease_nawi_unquy(): u8 { DISEASE_NAWI_UNQUY }

    public fun virus_kawsay(): u8 { VIRUS_KAWSAY }
    public fun virus_yachay(): u8 { VIRUS_YACHAY }
    public fun virus_kuyay(): u8 { VIRUS_KUYAY }
    public fun virus_supay(): u8 { VIRUS_SUPAY }
    public fun virus_uku_pacha(): u8 { VIRUS_UKU_PACHA }

    public fun cure_coca(): u8 { CURE_COCA }
    public fun cure_lotus_ritual(): u8 { CURE_LOTUS_RITUAL }
    public fun cure_interaction(): u8 { CURE_INTERACTION }
    public fun cure_turquoise(): u8 { CURE_TURQUOISE }
    public fun cure_iboga(): u8 { CURE_IBOGA }
    public fun cure_time(): u8 { CURE_TIME }

    /// Get disease name
    public fun get_disease_name(disease_type: u8): vector<u8> {
        if (disease_type == DISEASE_WAYRA_UNQUY) {
            b"Wayra Unquy"
        } else if (disease_type == DISEASE_SUPAY_KAWAY) {
            b"Supay Kaway"
        } else if (disease_type == DISEASE_KAWSAY_PISIY) {
            b"Kawsay Pisiy"
        } else {
            b"Nawi Unquy"
        }
    }

    /// Get virus name
    public fun get_virus_name(virus_type: u8): vector<u8> {
        if (virus_type == VIRUS_KAWSAY) {
            b"Kawsay Virus"
        } else if (virus_type == VIRUS_YACHAY) {
            b"Yachay Virus"
        } else if (virus_type == VIRUS_KUYAY) {
            b"Kuyay Virus"
        } else if (virus_type == VIRUS_SUPAY) {
            b"Supay Virus"
        } else {
            b"Uku Pacha Virus"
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
    public fun create_state_for_testing(ctx: &mut TxContext): DiseaseState {
        DiseaseState {
            id: object::new(ctx),
            total_diseases: 0,
            total_cures: 0,
            total_viruses: 0,
            active_beneficial_viruses: 0,
            active_harmful_viruses: 0,
            diseases_enabled: true,
            virus_transmission_enabled: true,
        }
    }

    #[test_only]
    public fun create_admin_cap_for_testing(ctx: &mut TxContext): DiseaseAdminCap {
        DiseaseAdminCap {
            id: object::new(ctx),
        }
    }
}
