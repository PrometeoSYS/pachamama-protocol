/// Time Travel Module - Crononauts and Historical Events
/// Guardians can travel through time to witness historical events
/// Master Crononauts talent unlocks advanced abilities
#[allow(unused_const, unused_field)]
module pachamama::time_travel {
    use sui::event;
    use sui::clock::{Self, Clock};

    // ===== Error codes =====
    const ENotAuthorized: u64 = 0;
    const ETimeTravelCooldown: u64 = 1;
    const EInsufficientEnergy: u64 = 2;
    const EEventNotActive: u64 = 3;
    const EAlreadyWitnessed: u64 = 4;
    const EInvalidEra: u64 = 5;
    const ENotCrononaut: u64 = 6;
    const EParadoxRisk: u64 = 7;

    // ===== Era Constants =====
    const ERA_PRIMORDIAL: u8 = 1;      // Before creation
    const ERA_PACHAMAMA: u8 = 2;       // Birth of Pachamama
    const ERA_FIRST_GUARDIANS: u8 = 3; // First Guardians emerge
    const ERA_GOLDEN_AGE: u8 = 4;      // Golden Age of harmony
    const ERA_GREAT_CATACLYSM: u8 = 5; // The fall/cataclysm
    const ERA_AWAKENING: u8 = 6;       // Current era - rebirth

    // ===== Event Type Constants =====
    const EVENT_CREATION: u8 = 1;       // Pachamama's creation
    const EVENT_FIRST_LINEAGE: u8 = 2;  // First lineage emerges
    const EVENT_GOLDEN_TINKUY: u8 = 3;  // Legendary breeding event
    const EVENT_CATACLYSM: u8 = 4;      // The great disaster
    const EVENT_PROPHECY: u8 = 5;       // Future prophecy glimpse
    const EVENT_ANCESTOR: u8 = 6;       // Meeting ancestors

    // ===== Time Travel Costs (in KAWSAY) =====
    const COST_SHORT_JUMP: u64 = 50_000_000_000;       // 50 KAWSAY
    const COST_ERA_JUMP: u64 = 200_000_000_000;        // 200 KAWSAY
    const COST_PRIMORDIAL_JUMP: u64 = 500_000_000_000;  // 500 KAWSAY
    const COST_PROPHECY_GLIMPSE: u64 = 1_000_000_000_000; // 1,000 KAWSAY

    // ===== Cooldown Constants (in milliseconds) =====
    const COOLDOWN_SHORT: u64 = 86400000;   // 24 hours
    const COOLDOWN_ERA: u64 = 259200000;    // 3 days
    const COOLDOWN_PRIMORDIAL: u64 = 604800000; // 7 days

    // ===== Reward Constants =====
    const REWARD_FIRST_WITNESS: u64 = 100;  // First to witness event
    const REWARD_ERA_COMPLETE: u64 = 500;   // Witnessed all events in era
    const REWARD_PARADOX_SOLVED: u64 = 1000; // Solved temporal paradox

    // ===== Structs =====

    /// Admin capability
    public struct TimeTravelAdminCap has key, store {
        id: UID,
    }

    /// Global time travel state
    public struct TimeTravelState has key {
        id: UID,
        /// Total time jumps performed
        total_jumps: u64,
        /// Total events witnessed
        total_witnesses: u64,
        /// Active historical events
        active_events_count: u64,
        /// Total paradoxes resolved
        paradoxes_resolved: u64,
        /// Is time travel enabled
        time_travel_enabled: bool,
        /// Total KAWSAY spent on time travel
        total_kawsay_spent: u64,
    }

    /// Record of a guardian's time travel activities
    public struct CrononautRecord has key, store {
        id: UID,
        /// Guardian ID
        guardian_id: ID,
        /// Lineage
        lineage: u8,
        /// Total jumps performed
        total_jumps: u64,
        /// Era completion bitfield (bit = era witnessed all events)
        eras_completed: u64,
        /// Events witnessed bitfield per era (6 bits per era)
        events_witnessed: u64,
        /// Last jump timestamp
        last_jump_at: u64,
        /// Current era location
        current_era: u8,
        /// Is Master Crononaut (has talent)
        is_master: bool,
        /// Paradoxes solved
        paradoxes_solved: u64,
        /// Total rewards earned
        total_rewards: u64,
    }

    /// Historical event that can be witnessed
    public struct HistoricalEvent has key, store {
        id: UID,
        /// Event type
        event_type: u8,
        /// Era this event belongs to
        era: u8,
        /// Title hash (content stored off-chain)
        title_hash: vector<u8>,
        /// Description hash
        description_hash: vector<u8>,
        /// Maximum witnesses allowed (0 = unlimited)
        max_witnesses: u64,
        /// Current witness count
        witness_count: u64,
        /// First witness guardian ID
        first_witness: Option<ID>,
        /// Is active
        is_active: bool,
        /// Creation timestamp
        created_at: u64,
        /// Required lineage (0-4, or 255 for any)
        required_lineage: u8,
        /// Required level
        required_level: u64,
    }

    /// Witness receipt proving a guardian saw an event
    public struct WitnessReceipt has key, store {
        id: UID,
        /// Guardian ID
        guardian_id: ID,
        /// Event ID
        event_id: ID,
        /// Event type
        event_type: u8,
        /// Era
        era: u8,
        /// Timestamp witnessed
        witnessed_at: u64,
        /// Was first witness
        was_first_witness: bool,
        /// Reward received
        reward_amount: u64,
    }

    /// Temporal paradox that can be solved
    public struct TemporalParadox has key, store {
        id: UID,
        /// Era where paradox occurs
        era: u8,
        /// Description hash
        description_hash: vector<u8>,
        /// Required witnesses to solve
        required_witnesses: u64,
        /// Current witnesses
        current_witnesses: u64,
        /// Is solved
        is_solved: bool,
        /// Solver guardian IDs
        solver_ids: vector<ID>,
        /// Reward pool
        reward_pool: u64,
        /// Created at
        created_at: u64,
    }

    // ===== Events =====

    public struct TimeJumpPerformed has copy, drop {
        guardian_id: ID,
        from_era: u8,
        to_era: u8,
        cost: u64,
    }

    public struct EventWitnessed has copy, drop {
        guardian_id: ID,
        event_id: ID,
        event_type: u8,
        era: u8,
        was_first: bool,
        reward: u64,
    }

    public struct ParadoxSolved has copy, drop {
        paradox_id: ID,
        solver_count: u64,
        reward_per_solver: u64,
    }

    public struct MasterCrononautUnlocked has copy, drop {
        guardian_id: ID,
        total_jumps: u64,
        eras_completed: u64,
    }

    // ===== Init =====

    /// Package initializer - called automatically on publish
    fun init(ctx: &mut TxContext) {
        create_and_share_state(ctx);
    }

    public fun create_admin_cap(ctx: &mut TxContext): TimeTravelAdminCap {
        TimeTravelAdminCap { id: object::new(ctx) }
    }

    public fun create_state(ctx: &mut TxContext): TimeTravelState {
        TimeTravelState {
            id: object::new(ctx),
            total_jumps: 0,
            total_witnesses: 0,
            active_events_count: 0,
            paradoxes_resolved: 0,
            time_travel_enabled: true,
            total_kawsay_spent: 0,
        }
    }

    /// Create TimeTravelAdminCap (transferred to sender) and TimeTravelState (shared)
    /// Called from initialize::init() during package deployment
    public fun create_and_share_state(ctx: &mut TxContext) {
        let admin_cap = create_admin_cap(ctx);
        transfer::transfer(admin_cap, tx_context::sender(ctx));
        let state = create_state(ctx);
        transfer::share_object(state);
    }

    // ===== Crononaut Functions =====

    /// Create a crononaut record for a guardian
    public fun create_crononaut_record(
        guardian_id: ID,
        lineage: u8,
        is_master: bool,
        clock: &Clock,
        ctx: &mut TxContext,
    ): CrononautRecord {
        CrononautRecord {
            id: object::new(ctx),
            guardian_id,
            lineage,
            total_jumps: 0,
            eras_completed: 0,
            events_witnessed: 0,
            last_jump_at: clock::timestamp_ms(clock),
            current_era: ERA_AWAKENING,
            is_master,
            paradoxes_solved: 0,
            total_rewards: 0,
        }
    }

    /// Perform a time jump to a different era
    public fun perform_time_jump(
        state: &mut TimeTravelState,
        record: &mut CrononautRecord,
        target_era: u8,
        clock: &Clock,
        _ctx: &mut TxContext,
    ): u64 {
        assert!(state.time_travel_enabled, ENotAuthorized);
        assert!(target_era >= ERA_PRIMORDIAL && target_era <= ERA_AWAKENING, EInvalidEra);

        let now = clock::timestamp_ms(clock);
        let current_era = record.current_era;

        // Calculate cooldown based on jump type
        let cooldown = if (target_era == ERA_PRIMORDIAL) {
            COOLDOWN_PRIMORDIAL
        } else if (target_era != current_era) {
            COOLDOWN_ERA
        } else {
            COOLDOWN_SHORT
        };

        // Masters have reduced cooldown
        let effective_cooldown = if (record.is_master) {
            cooldown / 2
        } else {
            cooldown
        };

        assert!(now >= record.last_jump_at + effective_cooldown, ETimeTravelCooldown);

        // Calculate cost
        let cost = calculate_jump_cost(current_era, target_era, record.is_master);

        // Update record
        record.current_era = target_era;
        record.last_jump_at = now;
        record.total_jumps = record.total_jumps + 1;

        // Update global state
        state.total_jumps = state.total_jumps + 1;
        state.total_kawsay_spent = state.total_kawsay_spent + cost;

        event::emit(TimeJumpPerformed {
            guardian_id: record.guardian_id,
            from_era: current_era,
            to_era: target_era,
            cost,
        });

        cost
    }

    /// Witness a historical event
    public fun witness_event(
        state: &mut TimeTravelState,
        record: &mut CrononautRecord,
        event: &mut HistoricalEvent,
        clock: &Clock,
        ctx: &mut TxContext,
    ): WitnessReceipt {
        assert!(state.time_travel_enabled, ENotAuthorized);
        assert!(event.is_active, EEventNotActive);
        assert!(record.current_era == event.era, EInvalidEra);

        // Check lineage requirement
        if (event.required_lineage != 255) {
            assert!(record.lineage == event.required_lineage, ENotAuthorized);
        };

        // Check not already witnessed by this guardian
        let event_bit = get_event_bit(event.era, event.event_type);
        assert!((record.events_witnessed & event_bit) == 0, EAlreadyWitnessed);

        // Check max witnesses
        if (event.max_witnesses > 0) {
            assert!(event.witness_count < event.max_witnesses, EEventNotActive);
        };

        let now = clock::timestamp_ms(clock);
        let was_first = event.witness_count == 0;

        // Calculate reward
        let reward = if (was_first) {
            REWARD_FIRST_WITNESS
        } else {
            10 // Base reward for subsequent witnesses
        };

        // Update event
        event.witness_count = event.witness_count + 1;
        if (was_first) {
            event.first_witness = option::some(record.guardian_id);
        };

        // Update record
        record.events_witnessed = record.events_witnessed | event_bit;
        record.total_rewards = record.total_rewards + reward;

        // Check if era completed
        check_era_completion(record, event.era);

        // Update global state
        state.total_witnesses = state.total_witnesses + 1;

        event::emit(EventWitnessed {
            guardian_id: record.guardian_id,
            event_id: object::uid_to_inner(&event.id),
            event_type: event.event_type,
            era: event.era,
            was_first,
            reward,
        });

        WitnessReceipt {
            id: object::new(ctx),
            guardian_id: record.guardian_id,
            event_id: object::uid_to_inner(&event.id),
            event_type: event.event_type,
            era: event.era,
            witnessed_at: now,
            was_first_witness: was_first,
            reward_amount: reward,
        }
    }

    /// Contribute to solving a temporal paradox
    public fun contribute_to_paradox(
        state: &mut TimeTravelState,
        record: &mut CrononautRecord,
        paradox: &mut TemporalParadox,
        _ctx: &mut TxContext,
    ): Option<u64> {
        assert!(state.time_travel_enabled, ENotAuthorized);
        assert!(!paradox.is_solved, EEventNotActive);
        assert!(record.current_era == paradox.era, EInvalidEra);

        // Check guardian hasn't already contributed
        let mut i = 0;
        let len = vector::length(&paradox.solver_ids);
        while (i < len) {
            assert!(*vector::borrow(&paradox.solver_ids, i) != record.guardian_id, EAlreadyWitnessed);
            i = i + 1;
        };

        // Add guardian to solvers
        vector::push_back(&mut paradox.solver_ids, record.guardian_id);
        paradox.current_witnesses = paradox.current_witnesses + 1;

        // Check if paradox is now solved
        if (paradox.current_witnesses >= paradox.required_witnesses) {
            paradox.is_solved = true;

            let reward_per_solver = paradox.reward_pool / paradox.required_witnesses;

            // Update record
            record.paradoxes_solved = record.paradoxes_solved + 1;
            record.total_rewards = record.total_rewards + reward_per_solver;

            // Update state
            state.paradoxes_resolved = state.paradoxes_resolved + 1;

            event::emit(ParadoxSolved {
                paradox_id: object::uid_to_inner(&paradox.id),
                solver_count: paradox.current_witnesses,
                reward_per_solver,
            });

            option::some(reward_per_solver)
        } else {
            option::none()
        }
    }

    /// Upgrade to Master Crononaut status
    public fun unlock_master_crononaut(
        record: &mut CrononautRecord,
    ) {
        assert!(!record.is_master, ENotAuthorized);

        // Requirements: 10+ jumps and at least 3 eras completed
        assert!(record.total_jumps >= 10, ENotCrononaut);

        let completed_count = count_completed_eras(record.eras_completed);
        assert!(completed_count >= 3, ENotCrononaut);

        record.is_master = true;

        event::emit(MasterCrononautUnlocked {
            guardian_id: record.guardian_id,
            total_jumps: record.total_jumps,
            eras_completed: record.eras_completed,
        });
    }

    // ===== Admin Functions =====

    /// Create a historical event
    public fun create_historical_event(
        _admin: &TimeTravelAdminCap,
        state: &mut TimeTravelState,
        event_type: u8,
        era: u8,
        title_hash: vector<u8>,
        description_hash: vector<u8>,
        max_witnesses: u64,
        required_lineage: u8,
        required_level: u64,
        clock: &Clock,
        ctx: &mut TxContext,
    ): HistoricalEvent {
        state.active_events_count = state.active_events_count + 1;

        HistoricalEvent {
            id: object::new(ctx),
            event_type,
            era,
            title_hash,
            description_hash,
            max_witnesses,
            witness_count: 0,
            first_witness: option::none(),
            is_active: true,
            created_at: clock::timestamp_ms(clock),
            required_lineage,
            required_level,
        }
    }

    /// Create a temporal paradox
    public fun create_temporal_paradox(
        _admin: &TimeTravelAdminCap,
        era: u8,
        description_hash: vector<u8>,
        required_witnesses: u64,
        reward_pool: u64,
        clock: &Clock,
        ctx: &mut TxContext,
    ): TemporalParadox {
        TemporalParadox {
            id: object::new(ctx),
            era,
            description_hash,
            required_witnesses,
            current_witnesses: 0,
            is_solved: false,
            solver_ids: vector::empty(),
            reward_pool,
            created_at: clock::timestamp_ms(clock),
        }
    }

    /// Toggle time travel
    public fun toggle_time_travel(
        _admin: &TimeTravelAdminCap,
        state: &mut TimeTravelState,
        enabled: bool,
    ) {
        state.time_travel_enabled = enabled;
    }

    /// Toggle event active status
    public fun toggle_event(
        _admin: &TimeTravelAdminCap,
        event: &mut HistoricalEvent,
        is_active: bool,
    ) {
        event.is_active = is_active;
    }

    // ===== Helper Functions =====

    fun calculate_jump_cost(from_era: u8, to_era: u8, is_master: bool): u64 {
        let base_cost = if (to_era == ERA_PRIMORDIAL) {
            COST_PRIMORDIAL_JUMP
        } else if (to_era == ERA_AWAKENING && from_era != ERA_AWAKENING) {
            // Prophecy glimpse (jumping to current from past)
            COST_PROPHECY_GLIMPSE
        } else if (from_era != to_era) {
            COST_ERA_JUMP
        } else {
            COST_SHORT_JUMP
        };

        // Masters get 25% discount
        if (is_master) {
            base_cost * 75 / 100
        } else {
            base_cost
        }
    }

    fun get_event_bit(era: u8, event_type: u8): u64 {
        // Each era has 6 bits for events, event_type is 1-6
        let bit_position = ((era - 1) as u64) * 6 + ((event_type - 1) as u64);
        1u64 << (bit_position as u8)
    }

    fun check_era_completion(record: &mut CrononautRecord, era: u8) {
        // Check if all 6 events are witnessed for this era
        let era_start_bit = ((era - 1) as u64) * 6;
        let era_mask = 0x3Fu64 << (era_start_bit as u8); // 6 bits = 0x3F

        if ((record.events_witnessed & era_mask) == era_mask) {
            // Mark era as completed
            let era_completion_bit = 1u64 << ((era - 1) as u8);
            record.eras_completed = record.eras_completed | era_completion_bit;

            // Grant era completion reward
            record.total_rewards = record.total_rewards + REWARD_ERA_COMPLETE;
        }
    }

    fun count_completed_eras(eras_completed: u64): u64 {
        let mut count = 0u64;
        let mut bits = eras_completed;
        while (bits > 0) {
            count = count + (bits & 1);
            bits = bits >> 1;
        };
        count
    }

    // ===== View Functions =====

    public fun get_crononaut_info(record: &CrononautRecord): (ID, u8, u64, u8, bool, u64) {
        (
            record.guardian_id,
            record.lineage,
            record.total_jumps,
            record.current_era,
            record.is_master,
            record.total_rewards,
        )
    }

    public fun get_event_info(event: &HistoricalEvent): (u8, u8, u64, u64, bool) {
        (
            event.event_type,
            event.era,
            event.max_witnesses,
            event.witness_count,
            event.is_active,
        )
    }

    public fun get_paradox_info(paradox: &TemporalParadox): (u8, u64, u64, bool, u64) {
        (
            paradox.era,
            paradox.required_witnesses,
            paradox.current_witnesses,
            paradox.is_solved,
            paradox.reward_pool,
        )
    }

    public fun get_state_stats(state: &TimeTravelState): (u64, u64, u64, u64, u64) {
        (
            state.total_jumps,
            state.total_witnesses,
            state.active_events_count,
            state.paradoxes_resolved,
            state.total_kawsay_spent,
        )
    }

    public fun get_receipt_info(receipt: &WitnessReceipt): (ID, ID, u8, u8, bool, u64) {
        (
            receipt.guardian_id,
            receipt.event_id,
            receipt.event_type,
            receipt.era,
            receipt.was_first_witness,
            receipt.reward_amount,
        )
    }

    public fun has_witnessed_event(record: &CrononautRecord, era: u8, event_type: u8): bool {
        let event_bit = get_event_bit(era, event_type);
        (record.events_witnessed & event_bit) != 0
    }

    public fun has_completed_era(record: &CrononautRecord, era: u8): bool {
        let era_bit = 1u64 << ((era - 1) as u8);
        (record.eras_completed & era_bit) != 0
    }

    public fun get_events_witnessed_in_era(record: &CrononautRecord, era: u8): u64 {
        let era_start_bit = ((era - 1) as u64) * 6;
        (record.events_witnessed >> (era_start_bit as u8)) & 0x3Fu64
    }

    // ===== Constant Accessors =====

    public fun era_primordial(): u8 { ERA_PRIMORDIAL }
    public fun era_pachamama(): u8 { ERA_PACHAMAMA }
    public fun era_first_guardians(): u8 { ERA_FIRST_GUARDIANS }
    public fun era_golden_age(): u8 { ERA_GOLDEN_AGE }
    public fun era_great_cataclysm(): u8 { ERA_GREAT_CATACLYSM }
    public fun era_awakening(): u8 { ERA_AWAKENING }

    public fun event_creation(): u8 { EVENT_CREATION }
    public fun event_first_lineage(): u8 { EVENT_FIRST_LINEAGE }
    public fun event_golden_tinkuy(): u8 { EVENT_GOLDEN_TINKUY }
    public fun event_cataclysm(): u8 { EVENT_CATACLYSM }
    public fun event_prophecy(): u8 { EVENT_PROPHECY }
    public fun event_ancestor(): u8 { EVENT_ANCESTOR }

    public fun cost_short_jump(): u64 { COST_SHORT_JUMP }
    public fun cost_era_jump(): u64 { COST_ERA_JUMP }
    public fun cost_primordial_jump(): u64 { COST_PRIMORDIAL_JUMP }
    public fun cost_prophecy_glimpse(): u64 { COST_PROPHECY_GLIMPSE }

    public fun reward_first_witness(): u64 { REWARD_FIRST_WITNESS }
    public fun reward_era_complete(): u64 { REWARD_ERA_COMPLETE }
    public fun reward_paradox_solved(): u64 { REWARD_PARADOX_SOLVED }

    /// Get era name
    public fun get_era_name(era: u8): vector<u8> {
        if (era == ERA_PRIMORDIAL) {
            b"Primordial"
        } else if (era == ERA_PACHAMAMA) {
            b"Birth of Pachamama"
        } else if (era == ERA_FIRST_GUARDIANS) {
            b"First Guardians"
        } else if (era == ERA_GOLDEN_AGE) {
            b"Golden Age"
        } else if (era == ERA_GREAT_CATACLYSM) {
            b"Great Cataclysm"
        } else {
            b"Awakening"
        }
    }

    /// Get event type name
    public fun get_event_type_name(event_type: u8): vector<u8> {
        if (event_type == EVENT_CREATION) {
            b"Creation"
        } else if (event_type == EVENT_FIRST_LINEAGE) {
            b"First Lineage"
        } else if (event_type == EVENT_GOLDEN_TINKUY) {
            b"Golden Tinkuy"
        } else if (event_type == EVENT_CATACLYSM) {
            b"Cataclysm"
        } else if (event_type == EVENT_PROPHECY) {
            b"Prophecy"
        } else {
            b"Ancestor"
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
    public fun create_state_for_testing(ctx: &mut TxContext): TimeTravelState {
        TimeTravelState {
            id: object::new(ctx),
            total_jumps: 0,
            total_witnesses: 0,
            active_events_count: 0,
            paradoxes_resolved: 0,
            time_travel_enabled: true,
            total_kawsay_spent: 0,
        }
    }

    #[test_only]
    public fun create_admin_cap_for_testing(ctx: &mut TxContext): TimeTravelAdminCap {
        TimeTravelAdminCap {
            id: object::new(ctx),
        }
    }

    #[test_only]
    public fun set_crononaut_last_jump(record: &mut CrononautRecord, timestamp: u64) {
        record.last_jump_at = timestamp;
    }

    #[test_only]
    public fun set_crononaut_jumps(record: &mut CrononautRecord, jumps: u64) {
        record.total_jumps = jumps;
    }

    #[test_only]
    public fun set_crononaut_eras_completed(record: &mut CrononautRecord, eras: u64) {
        record.eras_completed = eras;
    }
}
