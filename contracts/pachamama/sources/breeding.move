/// Breeding (Tinkuy) - Advanced reproduction system for Pachamama Protocol
/// Features: Rituals, Cosmic Twins, Elemental Compatibility, Breeding Seasons, Ancestral Memory
#[allow(unused_const, unused_field, unused_variable)]
module pachamama::breeding {
    use std::string::{Self, String};
    use sui::event;

    // ===== Error codes =====
    const ENotMature: u64 = 0;
    const ETooYoung: u64 = 1;
    const EInsufficientEnergy: u64 = 2;
    const EWrongSeason: u64 = 3;
    const EIncompatibleLineages: u64 = 4;
    const ECooldownActive: u64 = 5;
    const EMaxGenerationReached: u64 = 6;
    const ESameGuardian: u64 = 7;
    const EGuardianHibernating: u64 = 8;
    const EInvalidParent: u64 = 9;
    const EGestationNotComplete: u64 = 10;
    const ENoActiveGestation: u64 = 11;
    const EInvalidRitual: u64 = 12;
    const EInsufficientOffering: u64 = 13;

    // ===== Constants =====

    // Maximum ancestral depth (prevents unbounded growth across generations)
    const MAX_ANCESTRAL_DEPTH: u64 = 255;

    // Minimum requirements
    const MIN_LEVEL_FOR_BREEDING: u64 = 3;      // Level 3 (Flor)
    const MIN_AGE_EPOCHS: u64 = 30;             // 30 days minimum age
    const MAX_GENERATION: u64 = 7;              // G0-G7

    // Cooldowns (in epochs/days)
    const COOLDOWN_G0: u64 = 7;
    const COOLDOWN_G1: u64 = 14;
    const COOLDOWN_G2: u64 = 21;
    const COOLDOWN_G3: u64 = 28;
    const COOLDOWN_G4: u64 = 35;
    const COOLDOWN_G5: u64 = 42;
    const COOLDOWN_G6: u64 = 49;

    // Gestation periods (in epochs/days)
    const GESTATION_NEW_MOON: u64 = 28;
    const GESTATION_WAXING: u64 = 21;
    const GESTATION_FULL_MOON: u64 = 14;
    const GESTATION_WANING: u64 = 28;
    const GESTATION_LUNAR_ECLIPSE: u64 = 7;
    const GESTATION_SOLAR_ECLIPSE: u64 = 3;

    // Lunar phases
    const PHASE_NEW_MOON: u8 = 0;
    const PHASE_WAXING: u8 = 1;
    const PHASE_FULL_MOON: u8 = 2;
    const PHASE_WANING: u8 = 3;
    const PHASE_LUNAR_ECLIPSE: u8 = 4;
    const PHASE_SOLAR_ECLIPSE: u8 = 5;

    // Seasons
    const SEASON_SPRING: u8 = 0;   // Mar 21 - Jun 20
    const SEASON_SUMMER: u8 = 1;   // Jun 21 - Sep 22
    const SEASON_AUTUMN: u8 = 2;   // Sep 23 - Dec 20
    const SEASON_WINTER: u8 = 3;   // Dec 21 - Mar 20
    const SEASON_EQUINOX: u8 = 4;  // Spring/Autumn equinox days
    const SEASON_SOLSTICE: u8 = 5; // Summer/Winter solstice days

    // Lineage IDs (must match guardian.move)
    const LINEAGE_ALTUS: u8 = 0;
    const LINEAGE_UMBRA: u8 = 1;
    const LINEAGE_IGNIS: u8 = 2;
    const LINEAGE_LOTUS: u8 = 3;
    const LINEAGE_AMARU: u8 = 4;

    // Offspring types (19 types)
    const OFFSPRING_HEREDERO: u8 = 0;      // 25% - Best version of parent
    const OFFSPRING_MEZCLADO: u8 = 1;      // 20% - Perfect balance
    const OFFSPRING_RECESIVO: u8 = 2;      // 15% - Grandparent genes
    const OFFSPRING_MUTANTE_MENOR: u8 = 3; // 10% - 1 altered gene
    const OFFSPRING_MUTANTE_MAYOR: u8 = 4; // 8%  - 3+ altered genes
    const OFFSPRING_ALBINO: u8 = 5;        // 5%  - No pigment, immune to Supay
    const OFFSPRING_MELANISTICO: u8 = 6;   // 4%  - All dark, nocturnal x2
    const OFFSPRING_GIGANTE: u8 = 7;       // 2%  - 2x size
    const OFFSPRING_ENANO: u8 = 8;         // 1%  - 0.5x size, evolution x2
    const OFFSPRING_QUIMERA: u8 = 9;       // 3%  - 3 lineages fused
    const OFFSPRING_ANCESTRAL: u8 = 10;    // 2%  - Genes from all generations
    const OFFSPRING_ESPEJO: u8 = 11;       // 1.5% - Inverse reflection
    const OFFSPRING_FASE: u8 = 12;         // 1%  - Between dimensions
    const OFFSPRING_VACIO: u8 = 13;        // 0.5% - No lineage, can adopt any
    const OFFSPRING_DEFORME: u8 = 14;      // 1%  - Ugly but legendary hidden genes
    const OFFSPRING_SOMBRIO: u8 = 15;      // 0.5% - Mark of Supay
    const OFFSPRING_INCOMPLETO: u8 = 16;   // 0.3% - Completes with another Incompleto
    const OFFSPRING_SILENTE: u8 = 17;      // 0.2% - No initial affirmation
    const OFFSPRING_VIRACOCHA: u8 = 18;    // 0.001% - Legendary, 5 lineages
    const OFFSPRING_GEMELO: u8 = 19;       // NEW: Cosmic twin marker

    // Ritual types
    const RITUAL_NONE: u8 = 0;
    const RITUAL_PACHAMAMA: u8 = 1;        // Earth offering - +10% special offspring
    const RITUAL_INTI: u8 = 2;             // Sun offering - +15% rare offspring
    const RITUAL_QUILLA: u8 = 3;           // Moon offering - +20% legendary chance
    const RITUAL_VIRACOCHA: u8 = 4;        // Supreme offering - +50% all bonuses

    // Ritual costs (in KAWSAY) - EXPENSIVE (high reward opportunity)
    const RITUAL_COST_PACHAMAMA: u64 = 250_000_000_000;    // 250 KAWSAY (5x)
    const RITUAL_COST_INTI: u64 = 500_000_000_000;         // 500 KAWSAY (5x)
    const RITUAL_COST_QUILLA: u64 = 1_000_000_000_000;     // 1,000 KAWSAY (5x)
    const RITUAL_COST_VIRACOCHA: u64 = 2_500_000_000_000;  // 2,500 KAWSAY (5x)

    // SUI fees for breeding actions (in MIST, 1 SUI = 1_000_000_000 MIST)
    // Standard 1 SUI fee for all breeding actions
    const SUI_FEE_BREEDING_BASE: u64 = 1_000_000_000;     // 1 SUI per breeding
    const SUI_FEE_RITUAL_PACHAMAMA: u64 = 1_000_000_000;  // 1 SUI
    const SUI_FEE_RITUAL_INTI: u64 = 1_000_000_000;       // 1 SUI
    const SUI_FEE_RITUAL_QUILLA: u64 = 1_000_000_000;     // 1 SUI
    const SUI_FEE_RITUAL_VIRACOCHA: u64 = 1_000_000_000;  // 1 SUI

    // Elemental compatibility bonuses (basis points)
    const COMPAT_BONUS_STEAM: u64 = 2000;      // IGNIS + LOTUS = Steam (20%)
    const COMPAT_BONUS_STORM: u64 = 2500;      // ALTUS + AMARU = Storm (25%)
    const COMPAT_BONUS_VOLCANIC: u64 = 3000;   // IGNIS + UMBRA = Volcanic (30%)
    const COMPAT_BONUS_GARDEN: u64 = 1500;     // LOTUS + UMBRA = Garden (15%)
    const COMPAT_BONUS_RAINBOW: u64 = 3500;    // ALTUS + LOTUS = Rainbow (35%)
    const COMPAT_BONUS_ABYSS: u64 = 4000;      // UMBRA + AMARU = Abyss (40%)

    // Cosmic twins chance (basis points)
    const TWINS_CHANCE_BASE: u64 = 10;         // 0.1% base
    const TWINS_CHANCE_SOLAR_ECLIPSE: u64 = 100; // 1% during solar eclipse
    const TWINS_CHANCE_SAME_LINEAGE: u64 = 50;   // 0.5% if same lineage

    // Lineage dominance (same lineage = 80% chance to inherit)
    const SAME_LINEAGE_INHERITANCE: u64 = 8000;  // 80%

    // ===== Structs =====

    /// Ritual offering for breeding enhancement
    public struct RitualOffering has store, drop {
        ritual_type: u8,
        kawsay_offered: u64,
        performed_epoch: u64,
    }

    /// Ancestral memory - stores traits from all previous generations
    public struct AncestralMemory has store, copy, drop {
        /// DNA fragments from each generation (up to G7)
        generation_dna: vector<vector<u8>>,
        /// Lineages encountered in ancestry
        lineages_in_ancestry: vector<u8>,
        /// Special traits accumulated
        inherited_traits: u64,
        /// Number of generations tracked
        depth: u64,
    }

    /// Breeding pair registration
    public struct BreedingPair has key, store {
        id: UID,
        parent1_id: ID,
        parent2_id: ID,
        parent1_lineage: u8,
        parent2_lineage: u8,
        parent1_generation: u64,
        parent2_generation: u64,
        initiated_epoch: u64,
        lunar_phase: u8,
        season: u8,
        gestation_period: u64,
        offspring_lineage: u8,
        offspring_type: u8,
        is_complete: bool,
        owner: address,
        // NEW: Enhanced breeding features
        ritual: Option<RitualOffering>,
        elemental_combination: u8,
        compatibility_bonus: u64,
        is_twins: bool,
        ancestral_memory: Option<AncestralMemory>,
    }

    /// Breeding statistics for a Guardian
    public struct BreedingStats has key, store {
        id: UID,
        guardian_id: ID,
        total_offspring: u64,
        last_breeding_epoch: u64,
        cooldown_until: u64,
        successful_tinkuys: u64,
        legendary_offspring: u64,
        twins_produced: u64,
        rituals_performed: u64,
    }

    // ===== Events =====

    public struct TinkuyInitiated has copy, drop {
        pair_id: ID,
        parent1_id: ID,
        parent2_id: ID,
        lunar_phase: u8,
        season: u8,
        gestation_period: u64,
        ritual_type: u8,
        is_compatible_elements: bool,
    }

    public struct OffspringBorn has copy, drop {
        pair_id: ID,
        offspring_lineage: u8,
        offspring_type: u8,
        generation: u64,
        is_special: bool,
        is_twin: bool,
        ancestral_depth: u64,
    }

    public struct CosmicTwinsBorn has copy, drop {
        pair_id: ID,
        twin1_lineage: u8,
        twin2_lineage: u8,
        generation: u64,
    }

    public struct RitualPerformed has copy, drop {
        pair_id: ID,
        ritual_type: u8,
        kawsay_offered: u64,
        bonus_applied: u64,
    }

    public struct BreedingCancelled has copy, drop {
        pair_id: ID,
        reason: vector<u8>,
    }

    // ===== Core Functions =====

    /// Check if a Guardian can breed
    public fun can_breed(
        level: u64,
        age_epochs: u64,
        generation: u64,
        is_hibernating: bool,
        cooldown_until: u64,
        current_epoch: u64,
    ): bool {
        !is_hibernating &&
        level >= MIN_LEVEL_FOR_BREEDING &&
        age_epochs >= MIN_AGE_EPOCHS &&
        generation < MAX_GENERATION &&
        current_epoch >= cooldown_until
    }

    /// Check if lineages are compatible for breeding
    public fun are_lineages_compatible(lineage1: u8, lineage2: u8): bool {
        lineage1 <= 4 && lineage2 <= 4
    }

    /// Get elemental combination type (for special offspring)
    public fun get_elemental_combination(lineage1: u8, lineage2: u8): u8 {
        // Sort lineages to ensure consistent combinations
        let (l1, l2) = if (lineage1 <= lineage2) { (lineage1, lineage2) } else { (lineage2, lineage1) };

        // IGNIS(2) + LOTUS(3) = Steam
        if (l1 == LINEAGE_IGNIS && l2 == LINEAGE_LOTUS) { return 1 };
        // ALTUS(0) + AMARU(4) = Storm
        if (l1 == LINEAGE_ALTUS && l2 == LINEAGE_AMARU) { return 2 };
        // IGNIS(2) + UMBRA(1) = Volcanic
        if (l1 == LINEAGE_UMBRA && l2 == LINEAGE_IGNIS) { return 3 };
        // LOTUS(3) + UMBRA(1) = Garden
        if (l1 == LINEAGE_UMBRA && l2 == LINEAGE_LOTUS) { return 4 };
        // ALTUS(0) + LOTUS(3) = Rainbow
        if (l1 == LINEAGE_ALTUS && l2 == LINEAGE_LOTUS) { return 5 };
        // UMBRA(1) + AMARU(4) = Abyss
        if (l1 == LINEAGE_UMBRA && l2 == LINEAGE_AMARU) { return 6 };

        0 // No special combination
    }

    /// Get compatibility bonus for elemental combination
    public fun get_compatibility_bonus(combination: u8): u64 {
        if (combination == 1) { COMPAT_BONUS_STEAM }
        else if (combination == 2) { COMPAT_BONUS_STORM }
        else if (combination == 3) { COMPAT_BONUS_VOLCANIC }
        else if (combination == 4) { COMPAT_BONUS_GARDEN }
        else if (combination == 5) { COMPAT_BONUS_RAINBOW }
        else if (combination == 6) { COMPAT_BONUS_ABYSS }
        else { 0 }
    }

    /// Get elemental combination name
    public fun get_combination_name(combination: u8): String {
        if (combination == 1) { string::utf8(b"Steam") }
        else if (combination == 2) { string::utf8(b"Storm") }
        else if (combination == 3) { string::utf8(b"Volcanic") }
        else if (combination == 4) { string::utf8(b"Garden") }
        else if (combination == 5) { string::utf8(b"Rainbow") }
        else if (combination == 6) { string::utf8(b"Abyss") }
        else { string::utf8(b"None") }
    }

    /// Check if cosmic twins should be born
    public fun should_produce_twins(
        lineage1: u8,
        lineage2: u8,
        lunar_phase: u8,
        seed: u64,
    ): bool {
        let mut chance = TWINS_CHANCE_BASE;

        // Solar eclipse bonus
        if (lunar_phase == PHASE_SOLAR_ECLIPSE) {
            chance = chance + TWINS_CHANCE_SOLAR_ECLIPSE;
        };

        // Same lineage bonus
        if (lineage1 == lineage2) {
            chance = chance + TWINS_CHANCE_SAME_LINEAGE;
        };

        // Roll
        (seed % 10000) < chance
    }

    /// Get ritual bonus (in basis points)
    public fun get_ritual_bonus(ritual_type: u8): u64 {
        if (ritual_type == RITUAL_PACHAMAMA) { 1000 }      // +10%
        else if (ritual_type == RITUAL_INTI) { 1500 }      // +15%
        else if (ritual_type == RITUAL_QUILLA) { 2000 }    // +20%
        else if (ritual_type == RITUAL_VIRACOCHA) { 5000 } // +50%
        else { 0 }
    }

    /// Get ritual cost in KAWSAY
    public fun get_ritual_cost(ritual_type: u8): u64 {
        if (ritual_type == RITUAL_PACHAMAMA) { RITUAL_COST_PACHAMAMA }
        else if (ritual_type == RITUAL_INTI) { RITUAL_COST_INTI }
        else if (ritual_type == RITUAL_QUILLA) { RITUAL_COST_QUILLA }
        else if (ritual_type == RITUAL_VIRACOCHA) { RITUAL_COST_VIRACOCHA }
        else { 0 }
    }

    /// Get optimal season for a lineage
    public fun get_optimal_season(lineage: u8): u8 {
        if (lineage == LINEAGE_ALTUS) { SEASON_SPRING }
        else if (lineage == LINEAGE_UMBRA) { SEASON_AUTUMN }
        else if (lineage == LINEAGE_IGNIS) { SEASON_SUMMER }
        else if (lineage == LINEAGE_LOTUS) { SEASON_WINTER }
        else { SEASON_EQUINOX } // AMARU
    }

    /// Get optimal lunar phase for a lineage
    public fun get_optimal_lunar_phase(lineage: u8): u8 {
        if (lineage == LINEAGE_ALTUS) { PHASE_WAXING }
        else if (lineage == LINEAGE_UMBRA) { PHASE_NEW_MOON }
        else if (lineage == LINEAGE_IGNIS) { PHASE_FULL_MOON }
        else if (lineage == LINEAGE_LOTUS) { PHASE_WAXING }
        else { PHASE_LUNAR_ECLIPSE } // AMARU
    }

    /// Check if breeding conditions are optimal
    public fun is_optimal_conditions(
        lineage: u8,
        current_season: u8,
        current_lunar_phase: u8,
    ): bool {
        let optimal_season = get_optimal_season(lineage);
        let optimal_phase = get_optimal_lunar_phase(lineage);

        if (lineage == LINEAGE_LOTUS) {
            return current_season == optimal_season
        };

        if (lineage == LINEAGE_AMARU) {
            return current_season == SEASON_EQUINOX &&
                   (current_lunar_phase == PHASE_LUNAR_ECLIPSE ||
                    current_lunar_phase == PHASE_SOLAR_ECLIPSE)
        };

        current_season == optimal_season && current_lunar_phase == optimal_phase
    }

    /// Get gestation period based on lunar phase
    public fun get_gestation_period(lunar_phase: u8): u64 {
        if (lunar_phase == PHASE_NEW_MOON) { GESTATION_NEW_MOON }
        else if (lunar_phase == PHASE_WAXING) { GESTATION_WAXING }
        else if (lunar_phase == PHASE_FULL_MOON) { GESTATION_FULL_MOON }
        else if (lunar_phase == PHASE_WANING) { GESTATION_WANING }
        else if (lunar_phase == PHASE_LUNAR_ECLIPSE) { GESTATION_LUNAR_ECLIPSE }
        else { GESTATION_SOLAR_ECLIPSE }
    }

    /// Get cooldown period based on generation
    public fun get_cooldown(generation: u64): u64 {
        if (generation == 0) { COOLDOWN_G0 }
        else if (generation == 1) { COOLDOWN_G1 }
        else if (generation == 2) { COOLDOWN_G2 }
        else if (generation == 3) { COOLDOWN_G3 }
        else if (generation == 4) { COOLDOWN_G4 }
        else if (generation == 5) { COOLDOWN_G5 }
        else { COOLDOWN_G6 }
    }

    /// Determine offspring lineage from parents (with lineage dominance)
    public fun determine_offspring_lineage(
        parent1_lineage: u8,
        parent2_lineage: u8,
        seed: u64,
    ): u8 {
        // Same lineage = 80% inheritance chance
        if (parent1_lineage == parent2_lineage) {
            let roll = seed % 10000;
            if (roll < SAME_LINEAGE_INHERITANCE) {
                return parent1_lineage
            } else {
                // 20% chance of random mutation
                return ((seed / 100) % 5) as u8
            }
        };

        // Different lineages: 45% each, 10% random
        let roll = seed % 100;
        if (roll < 45) {
            parent1_lineage
        } else if (roll < 90) {
            parent2_lineage
        } else {
            ((seed / 100) % 5) as u8
        }
    }

    /// Determine offspring type with ritual and compatibility bonuses
    public fun determine_offspring_type(
        seed: u64,
        is_optimal: bool,
        lunar_phase: u8,
        ritual_bonus: u64,
        compatibility_bonus: u64,
    ): u8 {
        let total_bonus = ritual_bonus + compatibility_bonus;

        // Eclipse bonus
        let eclipse_bonus = if (lunar_phase == PHASE_LUNAR_ECLIPSE) { 20u64 }
                           else if (lunar_phase == PHASE_SOLAR_ECLIPSE) { 50u64 }
                           else { 0u64 };

        let roll = seed % 10000;

        // Legendary check (0.001% base + bonuses)
        let legendary_threshold = 1 + eclipse_bonus + (total_bonus / 100);
        if (roll < legendary_threshold) {
            return OFFSPRING_VIRACOCHA
        };

        // Malditos (2% - reduced by ritual)
        let cursed_threshold = 200 - (ritual_bonus / 10);
        if (roll < cursed_threshold) {
            let sub_roll = (seed / 100) % 100;
            if (sub_roll < 50) { return OFFSPRING_DEFORME }
            else if (sub_roll < 75) { return OFFSPRING_SOMBRIO }
            else if (sub_roll < 90) { return OFFSPRING_INCOMPLETO }
            else { return OFFSPRING_SILENTE }
        };

        // Raros (8% + compatibility bonus)
        let rare_threshold = 1000 + (compatibility_bonus / 5);
        if (roll < rare_threshold) {
            let sub_roll = (seed / 100) % 100;
            if (sub_roll < 38) { return OFFSPRING_QUIMERA }
            else if (sub_roll < 63) { return OFFSPRING_ANCESTRAL }
            else if (sub_roll < 81) { return OFFSPRING_ESPEJO }
            else if (sub_roll < 94) { return OFFSPRING_FASE }
            else { return OFFSPRING_VACIO }
        };

        // Especiales (30% + ritual bonus)
        let special_threshold = 4000 + (ritual_bonus / 2);
        if (roll < special_threshold) {
            let sub_roll = (seed / 100) % 100;
            if (sub_roll < 33) { return OFFSPRING_MUTANTE_MENOR }
            else if (sub_roll < 60) { return OFFSPRING_MUTANTE_MAYOR }
            else if (sub_roll < 77) { return OFFSPRING_ALBINO }
            else if (sub_roll < 90) { return OFFSPRING_MELANISTICO }
            else if (sub_roll < 97) { return OFFSPRING_GIGANTE }
            else { return OFFSPRING_ENANO }
        };

        // Estándar (60%)
        let sub_roll = (seed / 100) % 100;
        if (sub_roll < 42) { OFFSPRING_HEREDERO }
        else if (sub_roll < 75) { OFFSPRING_MEZCLADO }
        else { OFFSPRING_RECESIVO }
    }

    /// Create ancestral memory from parent DNAs
    public fun create_ancestral_memory(
        parent1_dna: &vector<u8>,
        parent2_dna: &vector<u8>,
        parent1_lineage: u8,
        parent2_lineage: u8,
        parent1_memory: &Option<AncestralMemory>,
        parent2_memory: &Option<AncestralMemory>,
    ): AncestralMemory {
        let mut generation_dna = vector::empty<vector<u8>>();
        let mut lineages = vector::empty<u8>();
        let mut inherited_traits = 0u64;
        let mut depth = 1u64;

        // Add parent lineages
        vector::push_back(&mut lineages, parent1_lineage);
        if (parent1_lineage != parent2_lineage) {
            vector::push_back(&mut lineages, parent2_lineage);
        };

        // Merge DNA fragments (take first 8 bytes as signature)
        let mut p1_sig = vector::empty<u8>();
        let mut p2_sig = vector::empty<u8>();
        let mut i = 0;
        while (i < 8 && i < vector::length(parent1_dna)) {
            vector::push_back(&mut p1_sig, *vector::borrow(parent1_dna, i));
            i = i + 1;
        };
        i = 0;
        while (i < 8 && i < vector::length(parent2_dna)) {
            vector::push_back(&mut p2_sig, *vector::borrow(parent2_dna, i));
            i = i + 1;
        };
        vector::push_back(&mut generation_dna, p1_sig);
        vector::push_back(&mut generation_dna, p2_sig);

        // Merge ancestral memories if they exist
        if (option::is_some(parent1_memory)) {
            let mem = option::borrow(parent1_memory);
            // Cap depth to prevent unbounded growth across generations
            let parent_depth = if (mem.depth > MAX_ANCESTRAL_DEPTH) { MAX_ANCESTRAL_DEPTH } else { mem.depth };
            depth = depth + parent_depth;
            if (depth > MAX_ANCESTRAL_DEPTH) { depth = MAX_ANCESTRAL_DEPTH };
            inherited_traits = inherited_traits | mem.inherited_traits;

            // Add ancestral lineages
            let len = vector::length(&mem.lineages_in_ancestry);
            i = 0;
            while (i < len) {
                let lin = *vector::borrow(&mem.lineages_in_ancestry, i);
                if (!vector::contains(&lineages, &lin)) {
                    vector::push_back(&mut lineages, lin);
                };
                i = i + 1;
            };
        };

        if (option::is_some(parent2_memory)) {
            let mem = option::borrow(parent2_memory);
            // Cap depth to prevent unbounded growth
            let parent_depth = if (mem.depth > MAX_ANCESTRAL_DEPTH) { MAX_ANCESTRAL_DEPTH } else { mem.depth };
            if (parent_depth + 1 > depth) {
                depth = if (parent_depth + 1 > MAX_ANCESTRAL_DEPTH) { MAX_ANCESTRAL_DEPTH } else { parent_depth + 1 };
            };
            inherited_traits = inherited_traits | mem.inherited_traits;

            let len = vector::length(&mem.lineages_in_ancestry);
            i = 0;
            while (i < len) {
                let lin = *vector::borrow(&mem.lineages_in_ancestry, i);
                if (!vector::contains(&lineages, &lin)) {
                    vector::push_back(&mut lineages, lin);
                };
                i = i + 1;
            };
        };

        AncestralMemory {
            generation_dna,
            lineages_in_ancestry: lineages,
            inherited_traits,
            depth,
        }
    }

    /// Internal function to create breeding pair without KAWSAY handling
    fun create_breeding_pair_internal(
        parent1_id: ID,
        parent2_id: ID,
        parent1_lineage: u8,
        parent2_lineage: u8,
        parent1_generation: u64,
        parent2_generation: u64,
        lunar_phase: u8,
        season: u8,
        seed: u64,
        ritual_type: u8,
        ritual_kawsay: u64,
        parent1_dna: &vector<u8>,
        parent2_dna: &vector<u8>,
        parent1_memory: &Option<AncestralMemory>,
        parent2_memory: &Option<AncestralMemory>,
        ctx: &mut TxContext
    ): BreedingPair {
        // Validate ritual type (0-4: NONE, PACHAMAMA, INTI, QUILLA, VIRACOCHA)
        assert!(ritual_type <= RITUAL_VIRACOCHA, EInvalidRitual);

        let gestation = get_gestation_period(lunar_phase);
        let is_optimal = is_optimal_conditions(parent1_lineage, season, lunar_phase) ||
                        is_optimal_conditions(parent2_lineage, season, lunar_phase);

        // Calculate bonuses
        let elemental_combination = get_elemental_combination(parent1_lineage, parent2_lineage);
        let compatibility_bonus = get_compatibility_bonus(elemental_combination);
        let ritual_bonus = get_ritual_bonus(ritual_type);

        // Check for cosmic twins
        let is_twins = should_produce_twins(parent1_lineage, parent2_lineage, lunar_phase, seed);

        // Determine offspring
        let offspring_lineage = determine_offspring_lineage(parent1_lineage, parent2_lineage, seed);
        let offspring_type = determine_offspring_type(
            seed,
            is_optimal,
            lunar_phase,
            ritual_bonus,
            compatibility_bonus
        );

        // Create ancestral memory
        let ancestral_memory = create_ancestral_memory(
            parent1_dna,
            parent2_dna,
            parent1_lineage,
            parent2_lineage,
            parent1_memory,
            parent2_memory
        );

        // Create ritual offering if applicable
        let ritual = if (ritual_type > 0 && ritual_kawsay >= get_ritual_cost(ritual_type)) {
            option::some(RitualOffering {
                ritual_type,
                kawsay_offered: ritual_kawsay,
                performed_epoch: tx_context::epoch(ctx),
            })
        } else {
            option::none()
        };

        let pair = BreedingPair {
            id: object::new(ctx),
            parent1_id,
            parent2_id,
            parent1_lineage,
            parent2_lineage,
            parent1_generation,
            parent2_generation,
            initiated_epoch: tx_context::epoch(ctx),
            lunar_phase,
            season,
            gestation_period: gestation,
            offspring_lineage,
            offspring_type,
            is_complete: false,
            owner: tx_context::sender(ctx),
            ritual,
            elemental_combination,
            compatibility_bonus,
            is_twins,
            ancestral_memory: option::some(ancestral_memory),
        };

        // Emit events
        event::emit(TinkuyInitiated {
            pair_id: object::id(&pair),
            parent1_id,
            parent2_id,
            lunar_phase,
            season,
            gestation_period: gestation,
            ritual_type,
            is_compatible_elements: elemental_combination > 0,
        });

        if (option::is_some(&pair.ritual)) {
            event::emit(RitualPerformed {
                pair_id: object::id(&pair),
                ritual_type,
                kawsay_offered: ritual_kawsay,
                bonus_applied: ritual_bonus,
            });
        };

        pair
    }

    /// Create a new breeding pair with enhanced features
    public fun create_breeding_pair(
        parent1_id: ID,
        parent2_id: ID,
        parent1_lineage: u8,
        parent2_lineage: u8,
        parent1_generation: u64,
        parent2_generation: u64,
        lunar_phase: u8,
        season: u8,
        seed: u64,
        ritual_type: u8,
        ritual_kawsay: u64,
        parent1_dna: &vector<u8>,
        parent2_dna: &vector<u8>,
        parent1_memory: &Option<AncestralMemory>,
        parent2_memory: &Option<AncestralMemory>,
        ctx: &mut TxContext
    ): BreedingPair {
        create_breeding_pair_internal(
            parent1_id,
            parent2_id,
            parent1_lineage,
            parent2_lineage,
            parent1_generation,
            parent2_generation,
            lunar_phase,
            season,
            seed,
            ritual_type,
            ritual_kawsay,
            parent1_dna,
            parent2_dna,
            parent1_memory,
            parent2_memory,
            ctx
        )
    }


    /// Create breeding stats for a Guardian
    public fun create_breeding_stats(
        guardian_id: ID,
        ctx: &mut TxContext
    ): BreedingStats {
        BreedingStats {
            id: object::new(ctx),
            guardian_id,
            total_offspring: 0,
            last_breeding_epoch: 0,
            cooldown_until: 0,
            successful_tinkuys: 0,
            legendary_offspring: 0,
            twins_produced: 0,
            rituals_performed: 0,
        }
    }

    /// Check if gestation is complete
    public fun is_gestation_complete(pair: &BreedingPair, current_epoch: u64): bool {
        current_epoch >= pair.initiated_epoch + pair.gestation_period
    }

    /// Complete the breeding and return offspring data
    public fun complete_breeding(
        pair: &mut BreedingPair,
        current_epoch: u64,
    ): (u8, u8, u64, bool, bool, u64) {
        assert!(is_gestation_complete(pair, current_epoch), EGestationNotComplete);
        assert!(!pair.is_complete, ENoActiveGestation);

        pair.is_complete = true;

        // Calculate offspring generation (max of parents + 1, capped at MAX_GENERATION)
        let max_parent_gen = if (pair.parent1_generation > pair.parent2_generation) {
            pair.parent1_generation
        } else {
            pair.parent2_generation
        };
        let offspring_generation = if (max_parent_gen >= MAX_GENERATION) {
            MAX_GENERATION
        } else {
            max_parent_gen + 1
        };

        let is_special = pair.offspring_type >= OFFSPRING_MUTANTE_MENOR;
        let ancestral_depth = if (option::is_some(&pair.ancestral_memory)) {
            option::borrow(&pair.ancestral_memory).depth
        } else {
            0
        };

        event::emit(OffspringBorn {
            pair_id: object::id(pair),
            offspring_lineage: pair.offspring_lineage,
            offspring_type: pair.offspring_type,
            generation: offspring_generation,
            is_special,
            is_twin: pair.is_twins,
            ancestral_depth,
        });

        if (pair.is_twins) {
            // Second twin has chance of different lineage
            let twin2_lineage = if (pair.parent1_lineage != pair.parent2_lineage) {
                if (pair.offspring_lineage == pair.parent1_lineage) {
                    pair.parent2_lineage
                } else {
                    pair.parent1_lineage
                }
            } else {
                pair.offspring_lineage
            };

            event::emit(CosmicTwinsBorn {
                pair_id: object::id(pair),
                twin1_lineage: pair.offspring_lineage,
                twin2_lineage,
                generation: offspring_generation,
            });
        };

        (pair.offspring_lineage, pair.offspring_type, offspring_generation, is_special, pair.is_twins, ancestral_depth)
    }

    /// Update breeding stats after successful breeding
    public fun update_stats_after_breeding(
        stats: &mut BreedingStats,
        offspring_type: u8,
        is_twins: bool,
        had_ritual: bool,
        current_epoch: u64,
        cooldown: u64,
    ) {
        stats.total_offspring = stats.total_offspring + 1;
        if (is_twins) {
            stats.total_offspring = stats.total_offspring + 1;
            stats.twins_produced = stats.twins_produced + 1;
        };
        stats.last_breeding_epoch = current_epoch;
        stats.cooldown_until = current_epoch + cooldown;
        stats.successful_tinkuys = stats.successful_tinkuys + 1;

        if (offspring_type == OFFSPRING_VIRACOCHA) {
            stats.legendary_offspring = stats.legendary_offspring + 1;
        };

        if (had_ritual) {
            stats.rituals_performed = stats.rituals_performed + 1;
        };
    }

    // ===== View Functions =====

    // BreedingPair views
    public fun pair_parent1_id(pair: &BreedingPair): ID { pair.parent1_id }
    public fun pair_parent2_id(pair: &BreedingPair): ID { pair.parent2_id }
    public fun pair_initiated_epoch(pair: &BreedingPair): u64 { pair.initiated_epoch }
    public fun pair_gestation_period(pair: &BreedingPair): u64 { pair.gestation_period }
    public fun pair_offspring_lineage(pair: &BreedingPair): u8 { pair.offspring_lineage }
    public fun pair_offspring_type(pair: &BreedingPair): u8 { pair.offspring_type }
    public fun pair_is_complete(pair: &BreedingPair): bool { pair.is_complete }
    public fun pair_lunar_phase(pair: &BreedingPair): u8 { pair.lunar_phase }
    public fun pair_season(pair: &BreedingPair): u8 { pair.season }
    public fun pair_is_twins(pair: &BreedingPair): bool { pair.is_twins }
    public fun pair_elemental_combination(pair: &BreedingPair): u8 { pair.elemental_combination }
    public fun pair_compatibility_bonus(pair: &BreedingPair): u64 { pair.compatibility_bonus }

    // BreedingStats views
    public fun stats_guardian_id(stats: &BreedingStats): ID { stats.guardian_id }
    public fun stats_total_offspring(stats: &BreedingStats): u64 { stats.total_offspring }
    public fun stats_cooldown_until(stats: &BreedingStats): u64 { stats.cooldown_until }
    public fun stats_successful_tinkuys(stats: &BreedingStats): u64 { stats.successful_tinkuys }
    public fun stats_legendary_offspring(stats: &BreedingStats): u64 { stats.legendary_offspring }
    public fun stats_twins_produced(stats: &BreedingStats): u64 { stats.twins_produced }
    public fun stats_rituals_performed(stats: &BreedingStats): u64 { stats.rituals_performed }

    // AncestralMemory views
    public fun memory_depth(memory: &AncestralMemory): u64 { memory.depth }
    public fun memory_lineages(memory: &AncestralMemory): &vector<u8> { &memory.lineages_in_ancestry }
    public fun memory_inherited_traits(memory: &AncestralMemory): u64 { memory.inherited_traits }

    // ===== Offspring Type Helpers =====

    public fun get_offspring_type_name(offspring_type: u8): String {
        if (offspring_type == OFFSPRING_HEREDERO) { string::utf8(b"Heredero") }
        else if (offspring_type == OFFSPRING_MEZCLADO) { string::utf8(b"Mezclado") }
        else if (offspring_type == OFFSPRING_RECESIVO) { string::utf8(b"Recesivo") }
        else if (offspring_type == OFFSPRING_MUTANTE_MENOR) { string::utf8(b"Mutante Menor") }
        else if (offspring_type == OFFSPRING_MUTANTE_MAYOR) { string::utf8(b"Mutante Mayor") }
        else if (offspring_type == OFFSPRING_ALBINO) { string::utf8(b"Albino") }
        else if (offspring_type == OFFSPRING_MELANISTICO) { string::utf8(b"Melanistico") }
        else if (offspring_type == OFFSPRING_GIGANTE) { string::utf8(b"Gigante") }
        else if (offspring_type == OFFSPRING_ENANO) { string::utf8(b"Enano") }
        else if (offspring_type == OFFSPRING_QUIMERA) { string::utf8(b"Quimera") }
        else if (offspring_type == OFFSPRING_ANCESTRAL) { string::utf8(b"Ancestral") }
        else if (offspring_type == OFFSPRING_ESPEJO) { string::utf8(b"Espejo") }
        else if (offspring_type == OFFSPRING_FASE) { string::utf8(b"Fase") }
        else if (offspring_type == OFFSPRING_VACIO) { string::utf8(b"Vacio") }
        else if (offspring_type == OFFSPRING_DEFORME) { string::utf8(b"Deforme") }
        else if (offspring_type == OFFSPRING_SOMBRIO) { string::utf8(b"Sombrio") }
        else if (offspring_type == OFFSPRING_INCOMPLETO) { string::utf8(b"Incompleto") }
        else if (offspring_type == OFFSPRING_SILENTE) { string::utf8(b"Silente") }
        else if (offspring_type == OFFSPRING_GEMELO) { string::utf8(b"Gemelo Cosmico") }
        else { string::utf8(b"VIRACOCHA") }
    }

    public fun is_offspring_special(offspring_type: u8): bool {
        offspring_type >= OFFSPRING_MUTANTE_MENOR
    }

    public fun is_offspring_rare(offspring_type: u8): bool {
        offspring_type >= OFFSPRING_QUIMERA && offspring_type <= OFFSPRING_VACIO
    }

    public fun is_offspring_cursed(offspring_type: u8): bool {
        offspring_type >= OFFSPRING_DEFORME && offspring_type <= OFFSPRING_SILENTE
    }

    public fun is_offspring_legendary(offspring_type: u8): bool {
        offspring_type == OFFSPRING_VIRACOCHA
    }

    // ===== Constants Getters =====

    public fun min_level_for_breeding(): u64 { MIN_LEVEL_FOR_BREEDING }
    public fun min_age_epochs(): u64 { MIN_AGE_EPOCHS }
    public fun max_generation(): u64 { MAX_GENERATION }
    public fun ritual_pachamama(): u8 { RITUAL_PACHAMAMA }
    public fun ritual_inti(): u8 { RITUAL_INTI }
    public fun ritual_quilla(): u8 { RITUAL_QUILLA }
    public fun ritual_viracocha(): u8 { RITUAL_VIRACOCHA }

    // SUI fee getters for breeding actions
    public fun get_sui_fee_breeding(): u64 { SUI_FEE_BREEDING_BASE }
    public fun get_sui_fee_ritual(ritual_type: u8): u64 {
        if (ritual_type == RITUAL_PACHAMAMA) { SUI_FEE_RITUAL_PACHAMAMA }
        else if (ritual_type == RITUAL_INTI) { SUI_FEE_RITUAL_INTI }
        else if (ritual_type == RITUAL_QUILLA) { SUI_FEE_RITUAL_QUILLA }
        else if (ritual_type == RITUAL_VIRACOCHA) { SUI_FEE_RITUAL_VIRACOCHA }
        else { 0 }
    }

    /// Get total SUI fee for a breeding operation (base + ritual if any)
    public fun get_total_sui_fee(ritual_type: u8): u64 {
        SUI_FEE_BREEDING_BASE + get_sui_fee_ritual(ritual_type)
    }

    // ===== Test Functions =====
    #[test_only]
    public fun create_breeding_pair_for_testing(
        parent1_id: ID,
        parent2_id: ID,
        parent1_lineage: u8,
        parent2_lineage: u8,
        parent1_generation: u64,
        parent2_generation: u64,
        lunar_phase: u8,
        season: u8,
        seed: u64,
        ctx: &mut TxContext
    ): BreedingPair {
        let empty_dna = vector::empty<u8>();
        let none_memory: Option<AncestralMemory> = option::none();
        create_breeding_pair(
            parent1_id, parent2_id,
            parent1_lineage, parent2_lineage,
            parent1_generation, parent2_generation,
            lunar_phase, season, seed,
            RITUAL_NONE, 0,
            &empty_dna, &empty_dna,
            &none_memory, &none_memory,
            ctx
        )
    }
}
