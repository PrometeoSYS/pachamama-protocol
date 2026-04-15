/// Population Control - Supay, Pachakuti, and Hibernation systems
/// Manages the Guardian population lifecycle including hunting, cataclysms, and dormancy
#[allow(unused_const, unused_field, unused_use, unused_variable)]
module pachamama::population {
    use std::string::{Self, String};
    use sui::event;
    use sui::coin::{Self, Coin};
    use sui::balance::{Self, Balance};
    use sui::clock::{Self, Clock};
    use pachamama::kawsay::KAWSAY;

    // ===== Error codes =====
    const ENotAuthorized: u64 = 0;
    const ESupayNotActive: u64 = 1;
    const ESupayCooldown: u64 = 2;
    const EPachakutiNotTime: u64 = 3;
    const EGuardianNotCaptured: u64 = 4;
    const EInsufficientRescuePayment: u64 = 5;
    const ERescueExpired: u64 = 6;
    const EAlreadyHibernating: u64 = 7;
    const ENotHibernating: u64 = 8;
    const EHibernationCooldown: u64 = 9;
    const EGuardianNotHealthy: u64 = 10;
    const EInvalidTarget: u64 = 11;
    const EMaxVictimsReached: u64 = 12;
    const EInvalidOwnerAddress: u64 = 13;

    // ===== Constants =====

    // Supay configuration
    const SUPAY_HUNT_INTERVAL_MS: u64 = 52 * 24 * 60 * 60 * 1000;  // 52 days in ms
    const SUPAY_MAX_VICTIMS_PER_HUNT: u64 = 13;                     // Max victims per hunt
    const SUPAY_CAPTURE_DURATION_MS: u64 = 7 * 24 * 60 * 60 * 1000; // 7 days in Uku Pacha
    const SUPAY_BASE_RESCUE_COST: u64 = 500_000_000_000;            // 500 KAWSAY (9 decimals)

    // Pachakuti configuration
    const PACHAKUTI_SURVIVAL_RATE: u64 = 7000;   // 70% survival (basis points)
    const PACHAKUTI_BONUS_SURVIVORS: u64 = 5000; // 50% KAWSAY bonus for survivors

    // Hibernation configuration
    const HIBERNATION_MIN_DURATION_MS: u64 = 7 * 24 * 60 * 60 * 1000;   // 7 days minimum
    const HIBERNATION_MAX_DURATION_MS: u64 = 90 * 24 * 60 * 60 * 1000;  // 90 days maximum
    const HIBERNATION_COOLDOWN_MS: u64 = 30 * 24 * 60 * 60 * 1000;      // 30 days between hibernations
    const HIBERNATION_PROTECTION_BONUS: u64 = 8000;                     // 80% Supay protection

    // Community pool distribution
    const POOL_RESCUE_FEE_RATE: u64 = 1000;      // 10% of rescue goes to pool
    const POOL_DEATH_ENERGY_RATE: u64 = 5000;   // 50% of death energy goes to pool

    // ===== Structs =====

    /// Admin capability for population operations
    public struct PopulationAdminCap has key, store {
        id: UID,
    }

    /// Population state - shared object tracking overall population metrics
    public struct PopulationState has key {
        id: UID,
        /// Total guardians ever created
        total_created: u64,
        /// Currently alive (not dead, not captured)
        total_alive: u64,
        /// Currently hibernating
        total_hibernating: u64,
        /// Permanently dead (Ofrenda Final, Pachakuti, etc.)
        total_dead: u64,
        /// Currently captured by Supay
        total_captured: u64,

        // Supay state
        /// Last Supay hunt timestamp
        supay_last_hunt: u64,
        /// Total victims this cycle
        supay_victims_this_cycle: u64,
        /// Total victims all time
        supay_total_victims: u64,

        // Pachakuti state
        /// Last Pachakuti timestamp
        last_pachakuti: u64,
        /// Survivors of last Pachakuti
        pachakuti_survivors: u64,
        /// Total Pachakutis occurred
        pachakuti_count: u64,

        // Community pool (tracks KAWSAY units - actual balance held separately)
        community_pool_amount: u64,

        // Rescue pool (actual KAWSAY balance from rescues)
        rescue_pool: Balance<KAWSAY>,

        // Configuration
        supay_enabled: bool,
        pachakuti_enabled: bool,
    }

    /// Guardian held in Uku Pacha (underworld) by Supay
    public struct UkuPachaHold has key, store {
        id: UID,
        /// ID of the captured Guardian
        guardian_id: ID,
        /// Original owner address
        original_owner: address,
        /// Capture timestamp
        captured_at: u64,
        /// Release timestamp (auto-release if not rescued)
        release_at: u64,
        /// Cost to rescue (increases over time)
        rescue_cost: u64,
        /// Hunt cycle this was captured in
        hunt_cycle: u64,
    }

    /// Hibernation record for a Guardian
    public struct HibernationRecord has key, store {
        id: UID,
        /// Guardian ID
        guardian_id: ID,
        /// Owner address
        owner: address,
        /// Hibernation start
        started_at: u64,
        /// Planned wake time
        planned_wake: u64,
        /// Last hibernation end (for cooldown)
        last_hibernation_end: u64,
        /// Total time spent hibernating
        total_hibernation_time: u64,
        /// Protection level (higher = safer from Supay)
        protection_level: u64,
    }

    /// Pachakuti event record
    public struct PachakutiRecord has copy, drop, store {
        /// Pachakuti number (1, 2, 3...)
        cycle: u64,
        /// Timestamp
        occurred_at: u64,
        /// Season when it occurred
        season: u8,
        /// Number affected
        total_affected: u64,
        /// Number who survived
        survivors: u64,
        /// Energy released to pool
        energy_released: u64,
    }

    // ===== Events =====

    public struct PopulationInitialized has copy, drop {
        state_id: ID,
    }

    public struct SupayHuntStarted has copy, drop {
        hunt_cycle: u64,
        timestamp: u64,
        max_victims: u64,
    }

    public struct GuardianCaptured has copy, drop {
        guardian_id: ID,
        owner: address,
        captured_at: u64,
        rescue_cost: u64,
        release_at: u64,
    }

    public struct GuardianRescued has copy, drop {
        guardian_id: ID,
        rescuer: address,
        cost_paid: u64,
        time_in_uku_pacha: u64,
    }

    public struct GuardianAutoReleased has copy, drop {
        guardian_id: ID,
        time_in_uku_pacha: u64,
    }

    public struct PachakutiOccurred has copy, drop {
        cycle: u64,
        total_affected: u64,
        survivors: u64,
        energy_to_pool: u64,
    }

    public struct GuardianHibernationStarted has copy, drop {
        guardian_id: ID,
        owner: address,
        started_at: u64,
        planned_wake: u64,
    }

    public struct GuardianAwakened has copy, drop {
        guardian_id: ID,
        owner: address,
        total_hibernation_time: u64,
    }

    public struct CommunityPoolUpdated has copy, drop {
        new_balance: u64,
        change: u64,
        reason: String,
    }

    // ===== Init =====

    /// Package initializer - called automatically on publish
    fun init(ctx: &mut TxContext) {
        create_and_share_state(ctx);
    }

    public fun create_admin_cap(ctx: &mut TxContext): PopulationAdminCap {
        PopulationAdminCap { id: object::new(ctx) }
    }

    public fun create_state(ctx: &mut TxContext): PopulationState {
        PopulationState {
            id: object::new(ctx),
            total_created: 0,
            total_alive: 0,
            total_hibernating: 0,
            total_dead: 0,
            total_captured: 0,
            supay_last_hunt: 0,
            supay_victims_this_cycle: 0,
            supay_total_victims: 0,
            last_pachakuti: 0,
            pachakuti_survivors: 0,
            pachakuti_count: 0,
            community_pool_amount: 0,
            rescue_pool: balance::zero<KAWSAY>(),
            supay_enabled: true,
            pachakuti_enabled: true,
        }
    }

    /// Create PopulationAdminCap (transferred to sender) and PopulationState (shared)
    /// Called from initialize::init() during package deployment
    public fun create_and_share_state(ctx: &mut TxContext) {
        let admin_cap = create_admin_cap(ctx);
        transfer::transfer(admin_cap, tx_context::sender(ctx));
        let state = create_state(ctx);
        transfer::share_object(state);
    }

    // ===== Admin Functions =====

    /// Toggle Supay system
    public entry fun toggle_supay(
        _admin: &PopulationAdminCap,
        state: &mut PopulationState,
        enabled: bool,
    ) {
        state.supay_enabled = enabled;
    }

    /// Toggle Pachakuti system
    public entry fun toggle_pachakuti(
        _admin: &PopulationAdminCap,
        state: &mut PopulationState,
        enabled: bool,
    ) {
        state.pachakuti_enabled = enabled;
    }

    /// Register a newly minted Guardian
    public fun register_guardian_birth(state: &mut PopulationState) {
        state.total_created = state.total_created + 1;
        state.total_alive = state.total_alive + 1;
    }

    /// Register a Guardian death (for use by other modules)
    public fun register_guardian_death(
        state: &mut PopulationState,
        energy_released: u64,
    ) {
        state.total_alive = state.total_alive - 1;
        state.total_dead = state.total_dead + 1;

        // Add energy to community pool
        let pool_share = (energy_released * POOL_DEATH_ENERGY_RATE) / 10000;
        state.community_pool_amount = state.community_pool_amount + pool_share;

        event::emit(CommunityPoolUpdated {
            new_balance: state.community_pool_amount,
            change: pool_share,
            reason: std::string::utf8(b"guardian_death"),
        });
    }

    // ===== Supay Functions =====

    /// Check if Supay can hunt
    public fun can_supay_hunt(state: &PopulationState, clock: &Clock): bool {
        if (!state.supay_enabled) return false;

        // If no hunt has ever happened, allow hunting
        if (state.supay_last_hunt == 0) return true;

        let now = clock::timestamp_ms(clock);
        let time_since_hunt = now - state.supay_last_hunt;

        time_since_hunt >= SUPAY_HUNT_INTERVAL_MS
    }

    /// Start a Supay hunt (admin only)
    public entry fun start_supay_hunt(
        _admin: &PopulationAdminCap,
        state: &mut PopulationState,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        assert!(state.supay_enabled, ESupayNotActive);
        assert!(can_supay_hunt(state, clock), ESupayCooldown);

        let now = clock::timestamp_ms(clock);

        // Reset hunt cycle
        state.supay_last_hunt = now;
        state.supay_victims_this_cycle = 0;

        event::emit(SupayHuntStarted {
            hunt_cycle: state.supay_total_victims / SUPAY_MAX_VICTIMS_PER_HUNT + 1,
            timestamp: now,
            max_victims: SUPAY_MAX_VICTIMS_PER_HUNT,
        });
    }

    /// Capture a Guardian (called during Supay hunt)
    /// Returns the UkuPachaHold object
    public fun capture_guardian(
        _admin: &PopulationAdminCap,
        state: &mut PopulationState,
        guardian_id: ID,
        owner: address,
        clock: &Clock,
        ctx: &mut TxContext,
    ): UkuPachaHold {
        // Validate owner is not zero address to prevent orphaned captures
        assert!(owner != @0x0, EInvalidOwnerAddress);
        assert!(state.supay_enabled, ESupayNotActive);
        assert!(
            state.supay_victims_this_cycle < SUPAY_MAX_VICTIMS_PER_HUNT,
            EMaxVictimsReached
        );

        let now = clock::timestamp_ms(clock);

        // Update state
        state.total_alive = state.total_alive - 1;
        state.total_captured = state.total_captured + 1;
        state.supay_victims_this_cycle = state.supay_victims_this_cycle + 1;
        state.supay_total_victims = state.supay_total_victims + 1;

        let hunt_cycle = state.supay_total_victims / SUPAY_MAX_VICTIMS_PER_HUNT;

        let hold = UkuPachaHold {
            id: object::new(ctx),
            guardian_id,
            original_owner: owner,
            captured_at: now,
            release_at: now + SUPAY_CAPTURE_DURATION_MS,
            rescue_cost: SUPAY_BASE_RESCUE_COST,
            hunt_cycle,
        };

        event::emit(GuardianCaptured {
            guardian_id,
            owner,
            captured_at: now,
            rescue_cost: SUPAY_BASE_RESCUE_COST,
            release_at: now + SUPAY_CAPTURE_DURATION_MS,
        });

        hold
    }

    /// Check if a Guardian can be captured by Supay
    /// Returns false if hibernating with protection
    public fun can_be_captured(
        is_hibernating: bool,
        hibernation_protection: u64,
        random_value: u64,
    ): bool {
        if (!is_hibernating) return true;

        // Hibernating guardians have protection chance
        // random_value should be 0-10000
        random_value >= hibernation_protection
    }

    /// Rescue a Guardian from Uku Pacha
    public fun rescue_from_supay(
        state: &mut PopulationState,
        hold: UkuPachaHold,
        payment: Coin<KAWSAY>,
        clock: &Clock,
        ctx: &mut TxContext,
    ): ID {
        let now = clock::timestamp_ms(clock);

        // Check payment
        let paid = coin::value(&payment);
        assert!(paid >= hold.rescue_cost, EInsufficientRescuePayment);

        // Check not expired (auto-release already happened)
        assert!(now < hold.release_at, ERescueExpired);

        let UkuPachaHold {
            id,
            guardian_id,
            original_owner: _,
            captured_at,
            release_at: _,
            rescue_cost: _,
            hunt_cycle: _,
        } = hold;

        // Update state
        state.total_captured = state.total_captured - 1;
        state.total_alive = state.total_alive + 1;

        // Add to community pool tracking
        state.community_pool_amount = state.community_pool_amount + paid;

        let time_in_uku = now - captured_at;

        event::emit(GuardianRescued {
            guardian_id,
            rescuer: ctx.sender(),
            cost_paid: paid,
            time_in_uku_pacha: time_in_uku,
        });

        event::emit(CommunityPoolUpdated {
            new_balance: state.community_pool_amount,
            change: paid,
            reason: std::string::utf8(b"rescue_fee"),
        });

        // Add the payment to the rescue pool balance
        let payment_balance = coin::into_balance(payment);
        balance::join(&mut state.rescue_pool, payment_balance);

        // Delete the hold
        object::delete(id);

        guardian_id
    }

    /// Auto-release a Guardian after Uku Pacha duration expires
    public entry fun auto_release_guardian(
        state: &mut PopulationState,
        hold: UkuPachaHold,
        clock: &Clock,
    ) {
        let now = clock::timestamp_ms(clock);

        // Must be past release time
        assert!(now >= hold.release_at, EGuardianNotCaptured);

        let UkuPachaHold {
            id,
            guardian_id,
            original_owner: _,
            captured_at,
            release_at: _,
            rescue_cost: _,
            hunt_cycle: _,
        } = hold;

        // Update state
        state.total_captured = state.total_captured - 1;
        state.total_alive = state.total_alive + 1;

        let time_in_uku = now - captured_at;

        event::emit(GuardianAutoReleased {
            guardian_id,
            time_in_uku_pacha: time_in_uku,
        });

        object::delete(id);
    }

    // ===== Pachakuti Functions =====

    /// Execute Pachakuti cataclysm (admin only, at autumn equinox)
    public entry fun execute_pachakuti(
        _admin: &PopulationAdminCap,
        state: &mut PopulationState,
        current_season: u8,
        affected_count: u64,
        survival_random: u64,  // 0-10000 for randomness
        clock: &Clock,
    ) {
        assert!(state.pachakuti_enabled, EPachakutiNotTime);
        // Season 2 = Autumn, or Season 4 = Equinox day
        assert!(current_season == 2 || current_season == 4, EPachakutiNotTime);

        let now = clock::timestamp_ms(clock);

        // Calculate survivors based on survival rate + random factor
        let base_survivors = (affected_count * PACHAKUTI_SURVIVAL_RATE) / 10000;
        // Add some variance (±10%)
        let variance = (survival_random % 2000);  // 0-1999
        let survivors = if (variance > 1000) {
            base_survivors + (base_survivors * (variance - 1000)) / 10000
        } else {
            let reduction = (base_survivors * variance) / 10000;
            if (base_survivors > reduction) {
                base_survivors - reduction
            } else {
                0
            }
        };

        let dead = affected_count - survivors;

        // Update state
        state.total_alive = state.total_alive - dead;
        state.total_dead = state.total_dead + dead;
        state.last_pachakuti = now;
        state.pachakuti_survivors = survivors;
        state.pachakuti_count = state.pachakuti_count + 1;

        // Energy released to pool (from the dead)
        let energy_released = dead * 100_000_000_000; // 100 KAWSAY per death
        state.community_pool_amount = state.community_pool_amount + energy_released;

        event::emit(PachakutiOccurred {
            cycle: state.pachakuti_count,
            total_affected: affected_count,
            survivors,
            energy_to_pool: energy_released,
        });

        event::emit(CommunityPoolUpdated {
            new_balance: state.community_pool_amount,
            change: energy_released,
            reason: std::string::utf8(b"pachakuti"),
        });
    }

    // ===== Hibernation Functions =====

    /// Start hibernation for a Guardian
    public fun start_hibernation(
        state: &mut PopulationState,
        guardian_id: ID,
        owner: address,
        duration_ms: u64,
        clock: &Clock,
        ctx: &mut TxContext,
    ): HibernationRecord {
        assert!(
            duration_ms >= HIBERNATION_MIN_DURATION_MS &&
            duration_ms <= HIBERNATION_MAX_DURATION_MS,
            EAlreadyHibernating
        );

        let now = clock::timestamp_ms(clock);

        state.total_hibernating = state.total_hibernating + 1;

        let record = HibernationRecord {
            id: object::new(ctx),
            guardian_id,
            owner,
            started_at: now,
            planned_wake: now + duration_ms,
            last_hibernation_end: 0,
            total_hibernation_time: 0,
            protection_level: HIBERNATION_PROTECTION_BONUS,
        };

        event::emit(GuardianHibernationStarted {
            guardian_id,
            owner,
            started_at: now,
            planned_wake: now + duration_ms,
        });

        record
    }

    /// Wake a Guardian from hibernation
    public fun wake_guardian(
        state: &mut PopulationState,
        record: HibernationRecord,
        clock: &Clock,
    ): (ID, u64) {
        let now = clock::timestamp_ms(clock);

        // Must be past minimum duration
        assert!(
            now >= record.started_at + HIBERNATION_MIN_DURATION_MS,
            EHibernationCooldown
        );

        let HibernationRecord {
            id,
            guardian_id,
            owner,
            started_at,
            planned_wake: _,
            last_hibernation_end: _,
            total_hibernation_time,
            protection_level: _,
        } = record;

        let hibernation_duration = now - started_at;
        let new_total = total_hibernation_time + hibernation_duration;

        state.total_hibernating = state.total_hibernating - 1;

        event::emit(GuardianAwakened {
            guardian_id,
            owner,
            total_hibernation_time: new_total,
        });

        object::delete(id);

        (guardian_id, new_total)
    }

    /// Check if Guardian can enter hibernation (cooldown check)
    public fun can_hibernate(
        last_hibernation_end: u64,
        clock: &Clock,
    ): bool {
        if (last_hibernation_end == 0) return true;

        let now = clock::timestamp_ms(clock);
        now >= last_hibernation_end + HIBERNATION_COOLDOWN_MS
    }

    // ===== View Functions =====

    /// Get population statistics
    public fun get_stats(state: &PopulationState): (u64, u64, u64, u64, u64) {
        (
            state.total_created,
            state.total_alive,
            state.total_hibernating,
            state.total_dead,
            state.total_captured,
        )
    }

    /// Get Supay statistics
    public fun get_supay_stats(state: &PopulationState): (u64, u64, u64, bool) {
        (
            state.supay_last_hunt,
            state.supay_victims_this_cycle,
            state.supay_total_victims,
            state.supay_enabled,
        )
    }

    /// Get Pachakuti statistics
    public fun get_pachakuti_stats(state: &PopulationState): (u64, u64, u64, bool) {
        (
            state.last_pachakuti,
            state.pachakuti_survivors,
            state.pachakuti_count,
            state.pachakuti_enabled,
        )
    }

    /// Get community pool balance
    public fun get_community_pool(state: &PopulationState): u64 {
        state.community_pool_amount
    }

    /// Get UkuPachaHold info
    public fun get_hold_info(hold: &UkuPachaHold): (ID, address, u64, u64, u64) {
        (
            hold.guardian_id,
            hold.original_owner,
            hold.captured_at,
            hold.release_at,
            hold.rescue_cost,
        )
    }

    /// Get HibernationRecord info
    public fun get_hibernation_info(record: &HibernationRecord): (ID, address, u64, u64, u64) {
        (
            record.guardian_id,
            record.owner,
            record.started_at,
            record.planned_wake,
            record.protection_level,
        )
    }

    /// Check if Guardian is protected by hibernation
    public fun is_protected(record: &HibernationRecord): bool {
        record.protection_level >= HIBERNATION_PROTECTION_BONUS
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
    public fun create_admin_cap_for_testing(ctx: &mut TxContext): PopulationAdminCap {
        PopulationAdminCap {
            id: object::new(ctx),
        }
    }
}
