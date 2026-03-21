/// Calendar - Maya/Andean astronomical calendar for Pachamama Protocol
/// 13 Moon system, lunar phases, seasons, and long cycles
#[allow(unused_const, unused_field, lint(public_entry))]
module pachamama::calendar {
    use std::string::{Self, String};

    // ===== Error codes =====
    const EInvalidMoon: u64 = 0;
    const EInvalidPhase: u64 = 1;
    const EInvalidSeason: u64 = 2;

    // ===== Constants =====

    // Days per epoch (for calculations)
    const DAYS_PER_EPOCH: u64 = 1;

    // ===== Lunar Phases =====
    const PHASE_NEW_MOON: u8 = 0;
    const PHASE_WAXING_CRESCENT: u8 = 1;
    const PHASE_FIRST_QUARTER: u8 = 2;
    const PHASE_WAXING_GIBBOUS: u8 = 3;
    const PHASE_FULL_MOON: u8 = 4;
    const PHASE_WANING_GIBBOUS: u8 = 5;
    const PHASE_LAST_QUARTER: u8 = 6;
    const PHASE_WANING_CRESCENT: u8 = 7;
    const PHASE_LUNAR_ECLIPSE: u8 = 8;
    const PHASE_SOLAR_ECLIPSE: u8 = 9;

    // Simplified phases for breeding compatibility
    const SIMPLE_NEW_MOON: u8 = 0;
    const SIMPLE_WAXING: u8 = 1;
    const SIMPLE_FULL_MOON: u8 = 2;
    const SIMPLE_WANING: u8 = 3;
    const SIMPLE_LUNAR_ECLIPSE: u8 = 4;
    const SIMPLE_SOLAR_ECLIPSE: u8 = 5;

    // ===== Seasons =====
    const SEASON_SPRING: u8 = 0;   // Mar 21 - Jun 20
    const SEASON_SUMMER: u8 = 1;   // Jun 21 - Sep 22
    const SEASON_AUTUMN: u8 = 2;   // Sep 23 - Dec 20
    const SEASON_WINTER: u8 = 3;   // Dec 21 - Mar 20
    const SEASON_EQUINOX: u8 = 4;  // Equinox days (Mar 20-21, Sep 22-23)
    const SEASON_SOLSTICE: u8 = 5; // Solstice days (Jun 20-21, Dec 21-22)

    // ===== 13 Moon System =====
    // Based on 28-day lunar months
    const MOON_LOBO: u8 = 1;       // Dic 21 - Ene 17: Supay activo
    const MOON_HIELO: u8 = 2;      // Ene 18 - Feb 14: Hibernación bonus
    const MOON_DESPERTAR: u8 = 3;  // Feb 15 - Mar 14: Fin hibernación
    const MOON_SEMILLAS: u8 = 4;   // Mar 15 - Abr 11: Breeding ALTUS
    const MOON_FLORES: u8 = 5;     // Abr 12 - May 9: Evolución +25%
    const MOON_MIEL: u8 = 6;       // May 10 - Jun 6: Breeding universal
    const MOON_SOL: u8 = 7;        // Jun 7 - Jul 4: IGNIS dominante
    const MOON_TRUENO: u8 = 8;     // Jul 5 - Ago 1: Mutaciones +50%
    const MOON_GRANO: u8 = 9;      // Ago 2 - Ago 29: $KAWSAY +25%
    const MOON_COSECHA: u8 = 10;   // Ago 30 - Sep 26: Breeding UMBRA
    const MOON_SANGRE: u8 = 11;    // Sep 27 - Oct 24: Supay hunting
    const MOON_NIEBLA: u8 = 12;    // Oct 25 - Nov 21: Genes ocultos visibles
    const MOON_LARGA: u8 = 13;     // Nov 22 - Dic 20: Preparación Pachakuti

    // ===== Long Cycles (in days) =====
    const CYCLE_METONIC: u64 = 6940;      // 19 years - Gran reset breeding
    const CYCLE_SAROS: u64 = 6585;        // 18.03 years - Eclipse prediction
    const CYCLE_VENUS: u64 = 2922;        // 8 years - Return of Quetzalcoatl
    const CYCLE_SATURN: u64 = 10767;      // 29.5 years - New legendaries
    const CYCLE_MAYA_JUBILEE: u64 = 18993; // 52 years - Gran Pachakuti
    const CYCLE_TZOLKIN: u64 = 260;       // Maya sacred calendar

    // ===== Bonus percentages (basis points) =====
    const BONUS_EVOLUTION: u64 = 2500;    // 25% (Luna de Flores)
    const BONUS_MUTATION: u64 = 5000;     // 50% (Luna de Trueno)
    const BONUS_KAWSAY: u64 = 2500;       // 25% (Luna de Grano)
    const BONUS_HIBERNATION: u64 = 2000;  // 20% (Luna de Hielo)

    // ===== Structs =====

    /// Calendar state - shared object tracking current astronomical state
    public struct CalendarState has key, store {
        id: UID,
        /// Current moon (1-13)
        current_moon: u8,
        /// Current lunar phase (0-9)
        current_phase: u8,
        /// Current season (0-5)
        current_season: u8,
        /// Days since genesis
        days_since_genesis: u64,
        /// Last update epoch
        last_update_epoch: u64,
        /// Is Supay active
        supay_active: bool,
        /// Is Pachakuti imminent
        pachakuti_imminent: bool,
    }

    /// Moon effect - describes what bonuses are active
    public struct MoonEffect has copy, drop {
        moon: u8,
        name: String,
        supay_active: bool,
        hibernation_bonus: bool,
        evolution_bonus: u64,
        mutation_bonus: u64,
        kawsay_bonus: u64,
        breeding_lineage: Option<u8>, // Which lineage gets breeding bonus
        genes_visible: bool,
    }

    // ===== Core Functions =====

    /// Create initial calendar state
    public fun create_calendar_state(ctx: &mut TxContext): CalendarState {
        CalendarState {
            id: object::new(ctx),
            current_moon: MOON_LOBO,
            current_phase: PHASE_NEW_MOON,
            current_season: SEASON_WINTER,
            days_since_genesis: 0,
            last_update_epoch: tx_context::epoch(ctx),
            supay_active: true, // Luna del Lobo has Supay active
            pachakuti_imminent: false,
        }
    }

    /// Get current moon based on day of year (simplified calculation)
    public fun calculate_moon(day_of_year: u64): u8 {
        // Each moon is ~28 days, starting from Dec 21 (day 355)
        // Adjusted to start from day 1 = Jan 1 for simplicity
        let adjusted_day = if (day_of_year >= 355) {
            day_of_year - 354 // Dec 21 onwards = Moon 1
        } else {
            day_of_year + 11 // Before Dec 21
        };

        let moon = ((adjusted_day / 28) % 13) + 1;
        (moon as u8)
    }

    /// Get simplified lunar phase from epoch (approximation)
    public fun calculate_lunar_phase(epoch: u64): u8 {
        // Lunar cycle is ~29.5 days
        // Simplified: divide epoch by ~4 for phase
        let phase = (epoch % 30) / 4;

        if (phase == 0) { SIMPLE_NEW_MOON }
        else if (phase == 1 || phase == 2) { SIMPLE_WAXING }
        else if (phase == 3 || phase == 4) { SIMPLE_FULL_MOON }
        else { SIMPLE_WANING }
    }

    /// Get season from day of year
    public fun calculate_season(day_of_year: u64): u8 {
        // Check for special days first
        if (day_of_year == 80 || day_of_year == 81) { // Mar 20-21
            return SEASON_EQUINOX
        };
        if (day_of_year == 265 || day_of_year == 266) { // Sep 22-23
            return SEASON_EQUINOX
        };
        if (day_of_year == 172 || day_of_year == 173) { // Jun 20-21
            return SEASON_SOLSTICE
        };
        if (day_of_year == 355 || day_of_year == 356) { // Dec 21-22
            return SEASON_SOLSTICE
        };

        // Regular seasons
        if (day_of_year >= 80 && day_of_year < 172) { SEASON_SPRING }
        else if (day_of_year >= 172 && day_of_year < 266) { SEASON_SUMMER }
        else if (day_of_year >= 266 && day_of_year < 355) { SEASON_AUTUMN }
        else { SEASON_WINTER }
    }

    /// Get the effect of a specific moon
    public fun get_moon_effect(moon: u8): MoonEffect {
        let (name, supay, hibernation, evolution, mutation, kawsay, lineage, genes) =
            if (moon == MOON_LOBO) {
                (b"Luna del Lobo", true, false, 0, 0, 0, option::none(), false)
            } else if (moon == MOON_HIELO) {
                (b"Luna de Hielo", false, true, 0, 0, 0, option::none(), false)
            } else if (moon == MOON_DESPERTAR) {
                (b"Luna del Despertar", false, false, 0, 0, 0, option::none(), false)
            } else if (moon == MOON_SEMILLAS) {
                (b"Luna de Semillas", false, false, 0, 0, 0, option::some(0u8), false) // ALTUS
            } else if (moon == MOON_FLORES) {
                (b"Luna de Flores", false, false, BONUS_EVOLUTION, 0, 0, option::none(), false)
            } else if (moon == MOON_MIEL) {
                (b"Luna de Miel", false, false, 0, 0, 0, option::some(255u8), false) // Universal
            } else if (moon == MOON_SOL) {
                (b"Luna del Sol", false, false, 0, 0, 0, option::some(2u8), false) // IGNIS
            } else if (moon == MOON_TRUENO) {
                (b"Luna de Trueno", false, false, 0, BONUS_MUTATION, 0, option::none(), false)
            } else if (moon == MOON_GRANO) {
                (b"Luna de Grano", false, false, 0, 0, BONUS_KAWSAY, option::none(), false)
            } else if (moon == MOON_COSECHA) {
                (b"Luna de Cosecha", false, false, 0, 0, 0, option::some(1u8), false) // UMBRA
            } else if (moon == MOON_SANGRE) {
                (b"Luna de Sangre", true, false, 0, 0, 0, option::none(), false) // Supay hunting
            } else if (moon == MOON_NIEBLA) {
                (b"Luna de Niebla", false, false, 0, 0, 0, option::none(), true) // Genes visible
            } else {
                (b"Luna Larga", false, false, 0, 0, 0, option::none(), false) // Pachakuti prep
            };

        MoonEffect {
            moon,
            name: string::utf8(name),
            supay_active: supay,
            hibernation_bonus: hibernation,
            evolution_bonus: evolution,
            mutation_bonus: mutation,
            kawsay_bonus: kawsay,
            breeding_lineage: lineage,
            genes_visible: genes,
        }
    }

    /// Check if we're in a Tzolkin sacred day
    public fun is_tzolkin_sacred_day(days_since_genesis: u64): bool {
        days_since_genesis % CYCLE_TZOLKIN == 0 && days_since_genesis > 0
    }

    /// Check if we're in a Pachakuti cycle
    public fun is_pachakuti_cycle(days_since_genesis: u64): bool {
        days_since_genesis % CYCLE_MAYA_JUBILEE == 0 && days_since_genesis > 0
    }

    /// Check if Venus return (Quetzalcoatl)
    public fun is_venus_return(days_since_genesis: u64): bool {
        days_since_genesis % CYCLE_VENUS == 0 && days_since_genesis > 0
    }

    /// Check if Saros cycle (eclipse prediction)
    public fun is_saros_cycle(days_since_genesis: u64): bool {
        days_since_genesis % CYCLE_SAROS == 0 && days_since_genesis > 0
    }

    /// Get breeding bonus for a lineage during current moon
    public fun get_breeding_bonus_for_lineage(moon: u8, lineage: u8): u64 {
        let effect = get_moon_effect(moon);

        if (option::is_some(&effect.breeding_lineage)) {
            let bonus_lineage = *option::borrow(&effect.breeding_lineage);
            if (bonus_lineage == 255 || bonus_lineage == lineage) {
                return 3000 // 30% bonus
            };
        };

        0
    }

    // ===== View Functions =====

    public fun moon_name(moon: u8): String {
        if (moon == MOON_LOBO) { string::utf8(b"Luna del Lobo") }
        else if (moon == MOON_HIELO) { string::utf8(b"Luna de Hielo") }
        else if (moon == MOON_DESPERTAR) { string::utf8(b"Luna del Despertar") }
        else if (moon == MOON_SEMILLAS) { string::utf8(b"Luna de Semillas") }
        else if (moon == MOON_FLORES) { string::utf8(b"Luna de Flores") }
        else if (moon == MOON_MIEL) { string::utf8(b"Luna de Miel") }
        else if (moon == MOON_SOL) { string::utf8(b"Luna del Sol") }
        else if (moon == MOON_TRUENO) { string::utf8(b"Luna de Trueno") }
        else if (moon == MOON_GRANO) { string::utf8(b"Luna de Grano") }
        else if (moon == MOON_COSECHA) { string::utf8(b"Luna de Cosecha") }
        else if (moon == MOON_SANGRE) { string::utf8(b"Luna de Sangre") }
        else if (moon == MOON_NIEBLA) { string::utf8(b"Luna de Niebla") }
        else { string::utf8(b"Luna Larga") }
    }

    public fun phase_name(phase: u8): String {
        if (phase == PHASE_NEW_MOON || phase == SIMPLE_NEW_MOON) {
            string::utf8(b"Luna Nueva")
        } else if (phase == PHASE_WAXING_CRESCENT || phase == SIMPLE_WAXING) {
            string::utf8(b"Cuarto Creciente")
        } else if (phase == PHASE_FULL_MOON || phase == SIMPLE_FULL_MOON) {
            string::utf8(b"Luna Llena")
        } else if (phase == PHASE_WANING_CRESCENT || phase == SIMPLE_WANING) {
            string::utf8(b"Cuarto Menguante")
        } else if (phase == PHASE_LUNAR_ECLIPSE || phase == SIMPLE_LUNAR_ECLIPSE) {
            string::utf8(b"Eclipse Lunar")
        } else if (phase == PHASE_SOLAR_ECLIPSE || phase == SIMPLE_SOLAR_ECLIPSE) {
            string::utf8(b"Eclipse Solar")
        } else {
            string::utf8(b"Fase Desconocida")
        }
    }

    public fun season_name(season: u8): String {
        if (season == SEASON_SPRING) { string::utf8(b"Primavera") }
        else if (season == SEASON_SUMMER) { string::utf8(b"Verano") }
        else if (season == SEASON_AUTUMN) { string::utf8(b"Otono") }
        else if (season == SEASON_WINTER) { string::utf8(b"Invierno") }
        else if (season == SEASON_EQUINOX) { string::utf8(b"Equinoccio") }
        else { string::utf8(b"Solsticio") }
    }

    // CalendarState views
    public fun state_current_moon(state: &CalendarState): u8 { state.current_moon }
    public fun state_current_phase(state: &CalendarState): u8 { state.current_phase }
    public fun state_current_season(state: &CalendarState): u8 { state.current_season }
    public fun state_supay_active(state: &CalendarState): bool { state.supay_active }
    public fun state_pachakuti_imminent(state: &CalendarState): bool { state.pachakuti_imminent }

    // MoonEffect views
    public fun effect_moon(effect: &MoonEffect): u8 { effect.moon }
    public fun effect_name(effect: &MoonEffect): &String { &effect.name }
    public fun effect_supay_active(effect: &MoonEffect): bool { effect.supay_active }
    public fun effect_evolution_bonus(effect: &MoonEffect): u64 { effect.evolution_bonus }
    public fun effect_mutation_bonus(effect: &MoonEffect): u64 { effect.mutation_bonus }
    public fun effect_kawsay_bonus(effect: &MoonEffect): u64 { effect.kawsay_bonus }
    public fun effect_genes_visible(effect: &MoonEffect): bool { effect.genes_visible }

    // ===== Constants Getters =====

    public fun cycle_tzolkin(): u64 { CYCLE_TZOLKIN }
    public fun cycle_venus(): u64 { CYCLE_VENUS }
    public fun cycle_saros(): u64 { CYCLE_SAROS }
    public fun cycle_maya_jubilee(): u64 { CYCLE_MAYA_JUBILEE }

    // ===== Entry Functions =====

    /// Create and share CalendarState (call once during deployment)
    entry fun create_and_share_calendar(ctx: &mut TxContext) {
        let calendar = create_calendar_state(ctx);
        transfer::share_object(calendar);
    }

    /// Update calendar state (can be called by anyone, but only advances if epoch changed)
    entry fun advance_calendar(
        state: &mut CalendarState,
        ctx: &TxContext
    ) {
        let current_epoch = tx_context::epoch(ctx);
        if (current_epoch > state.last_update_epoch) {
            let days_elapsed = current_epoch - state.last_update_epoch;
            state.days_since_genesis = state.days_since_genesis + days_elapsed;
            state.last_update_epoch = current_epoch;

            // Update lunar phase (cycle every 7 days for simplicity)
            state.current_phase = (((state.days_since_genesis / 7) % 6) as u8);

            // Update moon (cycle every 28 days)
            state.current_moon = ((((state.days_since_genesis / 28) % 13) + 1) as u8);

            // Update season (cycle every 91 days = ~3 months)
            state.current_season = (((state.days_since_genesis / 91) % 4) as u8);

            // Check for special events
            state.supay_active = state.current_phase == PHASE_LUNAR_ECLIPSE ||
                                 state.current_phase == PHASE_SOLAR_ECLIPSE;
            state.pachakuti_imminent = state.days_since_genesis % CYCLE_MAYA_JUBILEE == 0 &&
                                       state.days_since_genesis > 0;
        }
    }

    // ===== Test Functions =====
    #[test_only]
    public fun create_calendar_state_for_testing(ctx: &mut TxContext): CalendarState {
        create_calendar_state(ctx)
    }
}
