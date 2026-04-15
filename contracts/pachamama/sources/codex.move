/// Codex Kawsay - The Living Book
/// Stores hashes of contributions and metadata on-chain
/// Content and AI processing handled off-chain by El Tejedor
#[allow(unused_const, unused_field)]
module pachamama::codex {
    use sui::event;
    use sui::clock::{Self, Clock};

    // ===== Error codes =====
    const ENotAuthorized: u64 = 0;
    const EContributionAlreadyExists: u64 = 1;
    const EInvalidContributionType: u64 = 2;
    const EChapterFull: u64 = 3;
    const EInvalidChapter: u64 = 4;

    // ===== Contribution Type Constants =====
    const CONTRIBUTION_LEVEL_UP: u8 = 0;      // NFT reached new level
    const CONTRIBUTION_MUTATION: u8 = 1;       // NFT mutated
    const CONTRIBUTION_DEATH: u8 = 2;          // Final words (Ofrenda Final)
    const CONTRIBUTION_REFLECTION: u8 = 3;     // Holder's written reflection
    const CONTRIBUTION_AI_SYNTHESIS: u8 = 4;   // Tejedor's narrative
    const CONTRIBUTION_PROPHECY: u8 = 5;       // High-level prophecy

    // ===== Book/Chapter Constants =====
    const BOOK_GENESIS: u8 = 1;        // Level 1 affirmations
    const BOOK_AWAKENING: u8 = 2;      // Level 2-3
    const BOOK_FLOWERING: u8 = 3;      // Level 4-5
    const BOOK_ILLUMINATION: u8 = 4;   // Level 6

    // ===== Reward Constants (basis points) =====
    const REWARD_LEVEL_UP: u64 = 10;       // +10 KAWSAY
    const REWARD_MUTATION: u64 = 25;       // +25 KAWSAY
    const REWARD_DEATH: u64 = 100;         // +100 KAWSAY
    const REWARD_REFLECTION: u64 = 5;      // +5 KAWSAY

    // ===== Structs =====

    /// Admin capability
    public struct CodexAdminCap has key, store {
        id: UID,
    }

    /// Individual contribution entry
    public struct ContributionEntry has key, store {
        id: UID,
        /// Hash of the contribution content (stored off-chain)
        content_hash: vector<u8>,
        /// Guardian ID that contributed
        guardian_id: ID,
        /// Guardian lineage
        lineage: u8,
        /// Contribution type
        contribution_type: u8,
        /// Guardian level at time of contribution
        level: u64,
        /// Which book/chapter
        book: u8,
        /// Timestamp
        contributed_at: u64,
        /// Reward distributed
        reward_amount: u64,
        /// Parent contribution (for threaded narratives)
        parent_id: Option<ID>,
        /// Has been synthesized by Tejedor
        synthesized: bool,
        /// Synthesis hash (if processed)
        synthesis_hash: Option<vector<u8>>,
    }

    /// Chapter within the Codex
    public struct Chapter has key, store {
        id: UID,
        /// Chapter number
        chapter_number: u8,
        /// Which book this chapter belongs to
        book: u8,
        /// Lineage focus (0-4, or 255 for general)
        lineage_focus: u8,
        /// Title hash
        title_hash: vector<u8>,
        /// Number of contributions
        contribution_count: u64,
        /// Total KAWSAY rewards from this chapter
        total_rewards: u64,
        /// Last contribution timestamp
        last_contribution_at: u64,
        /// Is open for contributions
        is_open: bool,
    }

    /// Global Codex state
    public struct CodexState has key {
        id: UID,
        /// Total contributions
        total_contributions: u64,
        /// Contributions per book
        book_genesis_count: u64,
        book_awakening_count: u64,
        book_flowering_count: u64,
        book_illumination_count: u64,
        /// Total KAWSAY distributed as rewards
        total_rewards_distributed: u64,
        /// Total synthesis count
        total_syntheses: u64,
        /// Is accepting contributions
        accepting_contributions: bool,
    }

    // ===== Events =====

    public struct ContributionAdded has copy, drop {
        contribution_id: ID,
        guardian_id: ID,
        lineage: u8,
        contribution_type: u8,
        book: u8,
        reward_amount: u64,
        content_hash: vector<u8>,
    }

    public struct ContributionSynthesized has copy, drop {
        contribution_id: ID,
        synthesis_hash: vector<u8>,
    }

    public struct ChapterCreated has copy, drop {
        chapter_id: ID,
        book: u8,
        chapter_number: u8,
        lineage_focus: u8,
    }

    // ===== Init =====

    /// Package initializer - called automatically on publish
    fun init(ctx: &mut TxContext) {
        create_and_share_state(ctx);
    }

    public fun create_admin_cap(ctx: &mut TxContext): CodexAdminCap {
        CodexAdminCap { id: object::new(ctx) }
    }

    public fun create_state(ctx: &mut TxContext): CodexState {
        CodexState {
            id: object::new(ctx),
            total_contributions: 0,
            book_genesis_count: 0,
            book_awakening_count: 0,
            book_flowering_count: 0,
            book_illumination_count: 0,
            total_rewards_distributed: 0,
            total_syntheses: 0,
            accepting_contributions: true,
        }
    }

    /// Create CodexAdminCap (transferred to sender) and CodexState (shared)
    /// Called from initialize::init() during package deployment
    public fun create_and_share_state(ctx: &mut TxContext) {
        let admin_cap = create_admin_cap(ctx);
        transfer::transfer(admin_cap, tx_context::sender(ctx));
        let state = create_state(ctx);
        transfer::share_object(state);
    }

    // ===== Contribution Functions =====

    /// Add a contribution from leveling up
    public fun add_level_up_contribution(
        state: &mut CodexState,
        guardian_id: ID,
        lineage: u8,
        level: u64,
        content_hash: vector<u8>,
        clock: &Clock,
        ctx: &mut TxContext,
    ): ContributionEntry {
        assert!(state.accepting_contributions, ENotAuthorized);

        let book = level_to_book(level);
        let now = clock::timestamp_ms(clock);

        update_book_count(state, book);
        state.total_contributions = state.total_contributions + 1;
        state.total_rewards_distributed = state.total_rewards_distributed + REWARD_LEVEL_UP;

        let entry = ContributionEntry {
            id: object::new(ctx),
            content_hash,
            guardian_id,
            lineage,
            contribution_type: CONTRIBUTION_LEVEL_UP,
            level,
            book,
            contributed_at: now,
            reward_amount: REWARD_LEVEL_UP,
            parent_id: option::none(),
            synthesized: false,
            synthesis_hash: option::none(),
        };

        event::emit(ContributionAdded {
            contribution_id: object::id(&entry),
            guardian_id,
            lineage,
            contribution_type: CONTRIBUTION_LEVEL_UP,
            book,
            reward_amount: REWARD_LEVEL_UP,
            content_hash,
        });

        entry
    }

    /// Add a contribution from mutation
    public fun add_mutation_contribution(
        state: &mut CodexState,
        guardian_id: ID,
        lineage: u8,
        level: u64,
        content_hash: vector<u8>,
        clock: &Clock,
        ctx: &mut TxContext,
    ): ContributionEntry {
        assert!(state.accepting_contributions, ENotAuthorized);

        let book = level_to_book(level);
        let now = clock::timestamp_ms(clock);

        update_book_count(state, book);
        state.total_contributions = state.total_contributions + 1;
        state.total_rewards_distributed = state.total_rewards_distributed + REWARD_MUTATION;

        let entry = ContributionEntry {
            id: object::new(ctx),
            content_hash,
            guardian_id,
            lineage,
            contribution_type: CONTRIBUTION_MUTATION,
            level,
            book,
            contributed_at: now,
            reward_amount: REWARD_MUTATION,
            parent_id: option::none(),
            synthesized: false,
            synthesis_hash: option::none(),
        };

        event::emit(ContributionAdded {
            contribution_id: object::id(&entry),
            guardian_id,
            lineage,
            contribution_type: CONTRIBUTION_MUTATION,
            book,
            reward_amount: REWARD_MUTATION,
            content_hash,
        });

        entry
    }

    /// Add final words from death (Ofrenda Final)
    public fun add_death_contribution(
        state: &mut CodexState,
        guardian_id: ID,
        lineage: u8,
        level: u64,
        content_hash: vector<u8>,
        clock: &Clock,
        ctx: &mut TxContext,
    ): ContributionEntry {
        let book = BOOK_ILLUMINATION; // Final words go to highest book
        let now = clock::timestamp_ms(clock);

        update_book_count(state, book);
        state.total_contributions = state.total_contributions + 1;
        state.total_rewards_distributed = state.total_rewards_distributed + REWARD_DEATH;

        let entry = ContributionEntry {
            id: object::new(ctx),
            content_hash,
            guardian_id,
            lineage,
            contribution_type: CONTRIBUTION_DEATH,
            level,
            book,
            contributed_at: now,
            reward_amount: REWARD_DEATH,
            parent_id: option::none(),
            synthesized: false,
            synthesis_hash: option::none(),
        };

        event::emit(ContributionAdded {
            contribution_id: object::id(&entry),
            guardian_id,
            lineage,
            contribution_type: CONTRIBUTION_DEATH,
            book,
            reward_amount: REWARD_DEATH,
            content_hash,
        });

        entry
    }

    /// Add holder reflection
    public fun add_reflection_contribution(
        state: &mut CodexState,
        guardian_id: ID,
        lineage: u8,
        level: u64,
        content_hash: vector<u8>,
        clock: &Clock,
        ctx: &mut TxContext,
    ): ContributionEntry {
        assert!(state.accepting_contributions, ENotAuthorized);

        let book = level_to_book(level);
        let now = clock::timestamp_ms(clock);

        update_book_count(state, book);
        state.total_contributions = state.total_contributions + 1;
        state.total_rewards_distributed = state.total_rewards_distributed + REWARD_REFLECTION;

        let entry = ContributionEntry {
            id: object::new(ctx),
            content_hash,
            guardian_id,
            lineage,
            contribution_type: CONTRIBUTION_REFLECTION,
            level,
            book,
            contributed_at: now,
            reward_amount: REWARD_REFLECTION,
            parent_id: option::none(),
            synthesized: false,
            synthesis_hash: option::none(),
        };

        event::emit(ContributionAdded {
            contribution_id: object::id(&entry),
            guardian_id,
            lineage,
            contribution_type: CONTRIBUTION_REFLECTION,
            book,
            reward_amount: REWARD_REFLECTION,
            content_hash,
        });

        entry
    }

    /// Mark contribution as synthesized by Tejedor
    public fun mark_synthesized(
        _admin: &CodexAdminCap,
        state: &mut CodexState,
        entry: &mut ContributionEntry,
        synthesis_hash: vector<u8>,
    ) {
        entry.synthesized = true;
        entry.synthesis_hash = option::some(synthesis_hash);
        state.total_syntheses = state.total_syntheses + 1;

        event::emit(ContributionSynthesized {
            contribution_id: object::uid_to_inner(&entry.id),
            synthesis_hash,
        });
    }

    /// Create a new chapter
    public fun create_chapter(
        _admin: &CodexAdminCap,
        chapter_number: u8,
        book: u8,
        lineage_focus: u8,
        title_hash: vector<u8>,
        ctx: &mut TxContext,
    ): Chapter {
        let chapter = Chapter {
            id: object::new(ctx),
            chapter_number,
            book,
            lineage_focus,
            title_hash,
            contribution_count: 0,
            total_rewards: 0,
            last_contribution_at: 0,
            is_open: true,
        };

        event::emit(ChapterCreated {
            chapter_id: object::id(&chapter),
            book,
            chapter_number,
            lineage_focus,
        });

        chapter
    }

    // ===== Admin Functions =====

    /// Toggle contributions
    public fun toggle_contributions(
        _admin: &CodexAdminCap,
        state: &mut CodexState,
        accepting: bool,
    ) {
        state.accepting_contributions = accepting;
    }

    /// Toggle chapter
    public fun toggle_chapter(
        _admin: &CodexAdminCap,
        chapter: &mut Chapter,
        is_open: bool,
    ) {
        chapter.is_open = is_open;
    }

    // ===== Helper Functions =====

    fun level_to_book(level: u64): u8 {
        if (level == 1) {
            BOOK_GENESIS
        } else if (level <= 3) {
            BOOK_AWAKENING
        } else if (level <= 5) {
            BOOK_FLOWERING
        } else {
            BOOK_ILLUMINATION
        }
    }

    fun update_book_count(state: &mut CodexState, book: u8) {
        if (book == BOOK_GENESIS) {
            state.book_genesis_count = state.book_genesis_count + 1;
        } else if (book == BOOK_AWAKENING) {
            state.book_awakening_count = state.book_awakening_count + 1;
        } else if (book == BOOK_FLOWERING) {
            state.book_flowering_count = state.book_flowering_count + 1;
        } else {
            state.book_illumination_count = state.book_illumination_count + 1;
        };
    }

    // ===== View Functions =====

    public fun get_contribution_info(entry: &ContributionEntry): (ID, u8, u8, u8, u64, bool) {
        (
            entry.guardian_id,
            entry.lineage,
            entry.contribution_type,
            entry.book,
            entry.reward_amount,
            entry.synthesized,
        )
    }

    public fun get_chapter_info(chapter: &Chapter): (u8, u8, u8, u64, bool) {
        (
            chapter.chapter_number,
            chapter.book,
            chapter.lineage_focus,
            chapter.contribution_count,
            chapter.is_open,
        )
    }

    public fun get_state_stats(state: &CodexState): (u64, u64, u64, u64, u64, u64) {
        (
            state.total_contributions,
            state.book_genesis_count,
            state.book_awakening_count,
            state.book_flowering_count,
            state.book_illumination_count,
            state.total_rewards_distributed,
        )
    }

    public fun get_syntheses_count(state: &CodexState): u64 {
        state.total_syntheses
    }

    // ===== Constants Access =====

    public fun contribution_level_up(): u8 { CONTRIBUTION_LEVEL_UP }
    public fun contribution_mutation(): u8 { CONTRIBUTION_MUTATION }
    public fun contribution_death(): u8 { CONTRIBUTION_DEATH }
    public fun contribution_reflection(): u8 { CONTRIBUTION_REFLECTION }
    public fun contribution_ai_synthesis(): u8 { CONTRIBUTION_AI_SYNTHESIS }

    public fun book_genesis(): u8 { BOOK_GENESIS }
    public fun book_awakening(): u8 { BOOK_AWAKENING }
    public fun book_flowering(): u8 { BOOK_FLOWERING }
    public fun book_illumination(): u8 { BOOK_ILLUMINATION }

    public fun reward_level_up(): u64 { REWARD_LEVEL_UP }
    public fun reward_mutation(): u64 { REWARD_MUTATION }
    public fun reward_death(): u64 { REWARD_DEATH }
    public fun reward_reflection(): u64 { REWARD_REFLECTION }

    /// Get book name
    public fun get_book_name(book: u8): vector<u8> {
        if (book == BOOK_GENESIS) {
            b"Genesis"
        } else if (book == BOOK_AWAKENING) {
            b"Awakening"
        } else if (book == BOOK_FLOWERING) {
            b"Flowering"
        } else {
            b"Illumination"
        }
    }

    /// Get contribution type name
    public fun get_contribution_type_name(contribution_type: u8): vector<u8> {
        if (contribution_type == CONTRIBUTION_LEVEL_UP) {
            b"Level Up"
        } else if (contribution_type == CONTRIBUTION_MUTATION) {
            b"Mutation"
        } else if (contribution_type == CONTRIBUTION_DEATH) {
            b"Final Words"
        } else if (contribution_type == CONTRIBUTION_REFLECTION) {
            b"Reflection"
        } else {
            b"AI Synthesis"
        }
    }

    // ===== Test Functions =====

    #[test_only]
    public fun init_for_testing(ctx: &mut TxContext) {
        create_and_share_state(ctx);
    }

    #[test_only]
    public fun create_state_for_testing(ctx: &mut TxContext): CodexState {
        CodexState {
            id: object::new(ctx),
            total_contributions: 0,
            book_genesis_count: 0,
            book_awakening_count: 0,
            book_flowering_count: 0,
            book_illumination_count: 0,
            total_rewards_distributed: 0,
            total_syntheses: 0,
            accepting_contributions: true,
        }
    }

    #[test_only]
    public fun create_admin_cap_for_testing(ctx: &mut TxContext): CodexAdminCap {
        CodexAdminCap {
            id: object::new(ctx),
        }
    }
}
