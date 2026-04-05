/// Guardian NFT - Core module for Pachamama Protocol
/// Genesis collection of 3,333 Guardians with DNA system, lineages, and frequencies
#[allow(unused_const, lint(public_entry), lint(public_random), untyped_literal)]
module pachamama::guardian {
    use std::string::{Self, String};
    use sui::url::{Self, Url};
    use sui::event;
    use sui::display;
    use sui::package;
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;
    use sui::random::{Self, Random};
    use sui::table::{Self, Table};
    use pachamama::numbers;
    use pachamama::breeding;
    use pachamama::calendar::{Self, CalendarState};

    // ===== Error codes =====
    const EInvalidLineage: u64 = 0;
    const EInvalidElement: u64 = 1;
    const ENotAuthorized: u64 = 2;
    const EMaxSupplyReached: u64 = 3;
    const ELineageSupplyReached: u64 = 4;
    const EMintingNotActive: u64 = 5;
    const EInvalidLevel: u64 = 6;
    const EGuardianHibernating: u64 = 7;
    const EInsufficientPayment: u64 = 8;
    const EMaxMintsPerWallet: u64 = 9;
    const EMintCooldown: u64 = 10;
    const EAlreadyHibernating: u64 = 11;
    const ENotHibernating: u64 = 12;
    const ESameGuardian: u64 = 13;
    const ELevelTooLow: u64 = 14;
    const EMaxGenerationReached: u64 = 15;
    const EZeroAddress: u64 = 16;

    // ===== Constants =====

    // Total supply
    const MAX_SUPPLY: u64 = 3333;

    // Supply per lineage
    const MAX_ALTUS: u64 = 1000;
    const MAX_UMBRA: u64 = 800;
    const MAX_IGNIS: u64 = 666;
    const MAX_LOTUS: u64 = 534;
    const MAX_AMARU: u64 = 333;

    // Lineage IDs
    const LINEAGE_ALTUS: u8 = 0;  // Air - Condor/Eagle
    const LINEAGE_UMBRA: u8 = 1;  // Earth - Jaguar
    const LINEAGE_IGNIS: u8 = 2;  // Fire - Dragon/Serpent
    const LINEAGE_LOTUS: u8 = 3;  // Ether - Lotus
    const LINEAGE_AMARU: u8 = 4;  // Water - Cosmic Serpent

    // Element IDs
    const ELEMENT_AIR: u8 = 0;
    const ELEMENT_EARTH: u8 = 1;
    const ELEMENT_FIRE: u8 = 2;
    const ELEMENT_ETHER: u8 = 3;
    const ELEMENT_WATER: u8 = 4;

    // Evolution levels
    const LEVEL_SEED: u64 = 1;      // 0 days
    const LEVEL_SPROUT: u64 = 2;    // 7 days
    const LEVEL_FLOWER: u64 = 3;    // 30 days
    const LEVEL_FRUIT: u64 = 4;     // 90 days
    const LEVEL_TREE: u64 = 5;      // 180 days
    const LEVEL_FOREST: u64 = 6;    // 365 days

    const MAX_LEVEL: u64 = 6;
    const MAX_GENERATION: u64 = 7;

    // DNA size
    const DNA_SIZE: u64 = 64;

    // Mint limits
    const MAX_MINTS_PER_WALLET: u64 = 5;
    const MINT_COOLDOWN_EPOCHS: u64 = 1; // 1 epoch cooldown between mints

    // Lineage weights for random distribution (out of 10000)
    // ALTUS: 30%, UMBRA: 24%, IGNIS: 20%, LOTUS: 16%, AMARU: 10%
    const WEIGHT_ALTUS: u64 = 3000;
    const WEIGHT_UMBRA: u64 = 5400;  // 3000 + 2400
    const WEIGHT_IGNIS: u64 = 7400;  // 5400 + 2000
    const WEIGHT_LOTUS: u64 = 9000;  // 7400 + 1600
    // AMARU: remaining 10% (9000-10000)

    // ===== Structs =====

    /// One-Time-Witness for the module
    public struct GUARDIAN has drop {}

    /// AdminCap - Capability for admin operations
    public struct AdminCap has key, store {
        id: UID,
    }

    /// MintTracker - Tracks per-wallet mint limits
    public struct MintTracker has key {
        id: UID,
        /// address -> (mint_count, last_mint_epoch)
        mints: Table<address, MintRecord>,
    }

    /// Record of mints per address
    public struct MintRecord has store, drop {
        count: u64,
        last_epoch: u64,
    }

    /// Collection - Manages the Guardian collection
    public struct Collection has key {
        id: UID,
        name: String,
        description: String,
        max_supply: u64,
        current_supply: u64,
        minting_active: bool,
        mint_price: u64,

        // Supply per lineage
        altus_minted: u64,
        umbra_minted: u64,
        ignis_minted: u64,
        lotus_minted: u64,
        amaru_minted: u64,

        // Treasury balance (in MIST)
        treasury_balance: u64,

        // Treasury address for mint payments
        treasury_address: address,
    }

    /// Guardian NFT - The core NFT representing a Guardian
    /// Fields reduced to ~25 to stay under Move's MAX_FIELD_DEFINITIONS limit
    /// Computed fields (is_fibonacci, is_prime, etc.) are calculated on-demand via view functions
    public struct Guardian has key, store {
        id: UID,

        // === Identification (5 fields) ===
        token_id: u64,
        name: String,
        description: String,
        image_url: Url,

        // === Lineage & DNA (3 fields) ===
        lineage: u8,              // 0-4 (ALTUS, UMBRA, IGNIS, LOTUS, AMARU)
        dna: vector<u8>,          // 64 bytes (includes colors, element, frequency encoded)

        // === Evolution (3 fields) ===
        level: u64,               // 1-6
        experience: u64,
        generation: u64,          // G0=genesis, G1+

        // === Lineage (2 fields) ===
        parent1_id: Option<ID>,
        parent2_id: Option<ID>,

        // === Numerology (1 field - others computed from token_id) ===
        sacred_number: u64,

        // === Affirmation (2 fields) ===
        current_affirmation: String,
        affirmation_count: u64,

        // === State (4 fields) ===
        birth_timestamp: u64,
        last_interaction: u64,
        is_hibernating: bool,
        health_status: u8,        // 0=healthy, 1+=sick

        // === Breeding (3 fields) ===
        breeding_count: u64,
        last_breeding: u64,
        fertility_bonus: u8,

        // === Epigenetics (1 field) ===
        epigenetic_flags: u64,
    }

    // ===== Events =====

    public struct GuardianMinted has copy, drop {
        guardian_id: ID,
        token_id: u64,
        lineage: u8,
        generation: u64,
        sacred_number: u64,
        minter: address,
        recipient: address,
    }

    public struct GuardianEvolved has copy, drop {
        guardian_id: ID,
        new_level: u64,
        new_stage: String,
    }

    public struct GuardianHibernated has copy, drop {
        guardian_id: ID,
        hibernated: bool,
    }

    public struct MintingToggled has copy, drop {
        enabled: bool,
    }

    public struct MintPriceChanged has copy, drop {
        old_price: u64,
        new_price: u64,
    }

    public struct TreasuryAddressChanged has copy, drop {
        old_address: address,
        new_address: address,
    }

    // ===== Init =====

    fun init(otw: GUARDIAN, ctx: &mut TxContext) {
        let sender = tx_context::sender(ctx);

        // Create Display keys
        let mut keys = vector::empty<String>();
        vector::push_back(&mut keys, string::utf8(b"name"));
        vector::push_back(&mut keys, string::utf8(b"description"));
        vector::push_back(&mut keys, string::utf8(b"image_url"));
        vector::push_back(&mut keys, string::utf8(b"token_id"));
        vector::push_back(&mut keys, string::utf8(b"lineage"));
        vector::push_back(&mut keys, string::utf8(b"level"));
        vector::push_back(&mut keys, string::utf8(b"generation"));
        vector::push_back(&mut keys, string::utf8(b"frequency"));
        vector::push_back(&mut keys, string::utf8(b"affirmation"));
        vector::push_back(&mut keys, string::utf8(b"project_url"));
        vector::push_back(&mut keys, string::utf8(b"creator"));

        // Create Display values
        let mut values = vector::empty<String>();
        vector::push_back(&mut values, string::utf8(b"{name}"));
        vector::push_back(&mut values, string::utf8(b"{description}"));
        vector::push_back(&mut values, string::utf8(b"{image_url}"));
        vector::push_back(&mut values, string::utf8(b"#{token_id}"));
        vector::push_back(&mut values, string::utf8(b"{lineage_name}"));
        vector::push_back(&mut values, string::utf8(b"Level {level} - {evolution_stage}"));
        vector::push_back(&mut values, string::utf8(b"G{generation}"));
        vector::push_back(&mut values, string::utf8(b"{base_frequency} Hz"));
        vector::push_back(&mut values, string::utf8(b"{current_affirmation}"));
        vector::push_back(&mut values, string::utf8(b"https://pachamamaprotocol.com"));
        vector::push_back(&mut values, string::utf8(b"Pachamama Protocol"));

        let publisher = package::claim(otw, ctx);
        let mut display = display::new_with_fields<Guardian>(
            &publisher, keys, values, ctx
        );
        display::update_version(&mut display);

        // Create Collection
        let collection = Collection {
            id: object::new(ctx),
            name: string::utf8(b"Pachamama Protocol Genesis"),
            description: string::utf8(b"3,333 Guardianes - Mentores vivos conectados con el cosmos y la sabiduria ancestral"),
            max_supply: MAX_SUPPLY,
            current_supply: 0,
            minting_active: false,
            mint_price: 1_000_000_000, // 1 SUI in MIST
            altus_minted: 0,
            umbra_minted: 0,
            ignis_minted: 0,
            lotus_minted: 0,
            amaru_minted: 0,
            treasury_balance: 0,
            treasury_address: sender, // Deployer is initial treasury
        };

        // Create AdminCap
        let admin_cap = AdminCap {
            id: object::new(ctx),
        };

        // Create MintTracker for per-wallet limits
        let mint_tracker = MintTracker {
            id: object::new(ctx),
            mints: table::new(ctx),
        };

        // Transfer objects
        transfer::public_transfer(publisher, sender);
        transfer::public_transfer(display, sender);
        transfer::share_object(collection);
        transfer::share_object(mint_tracker);
        transfer::transfer(admin_cap, sender);
    }

    // ===== Admin Functions =====

    /// Toggle minting active state
    public entry fun toggle_minting(
        _admin: &AdminCap,
        collection: &mut Collection,
    ) {
        collection.minting_active = !collection.minting_active;

        event::emit(MintingToggled {
            enabled: collection.minting_active,
        });
    }

    /// Set mint price
    public entry fun set_mint_price(
        _admin: &AdminCap,
        collection: &mut Collection,
        price: u64,
    ) {
        let old_price = collection.mint_price;
        collection.mint_price = price;

        event::emit(MintPriceChanged {
            old_price,
            new_price: price,
        });
    }

    /// Set treasury address for mint payments (admin only)
    public entry fun set_treasury_address(
        _admin: &AdminCap,
        collection: &mut Collection,
        new_address: address,
    ) {
        // Prevent setting to zero address
        assert!(new_address != @0x0, EZeroAddress);

        let old_address = collection.treasury_address;
        collection.treasury_address = new_address;

        event::emit(TreasuryAddressChanged {
            old_address,
            new_address,
        });
    }

    /// Set image URL for a guardian (admin only)
    public entry fun set_image_url(
        _admin: &AdminCap,
        guardian: &mut Guardian,
        new_url: vector<u8>,
    ) {
        guardian.image_url = url::new_unsafe_from_bytes(new_url);
    }

    /// Update Display template field (admin only)
    /// Use this to change image_url template to dynamic API URL
    /// Example: set field "image_url" to "https://api.pachamama.io/guardian/{id}"
    public entry fun update_display_field(
        _admin: &AdminCap,
        display_obj: &mut display::Display<Guardian>,
        field: String,
        value: String,
    ) {
        display::edit(display_obj, field, value);
        display::update_version(display_obj);
    }

    /// Admin mint with cryptographic randomness (M-05 fix)
    /// Note: AdminCap required prevents MEV attacks on randomness
    public entry fun admin_mint(
        _admin: &AdminCap,
        collection: &mut Collection,
        r: &Random,
        lineage: u8,
        recipient: address,
        ctx: &mut TxContext
    ) {
        assert!(collection.current_supply < collection.max_supply, EMaxSupplyReached);
        assert!(lineage <= 4, EInvalidLineage);
        assert!(can_mint_lineage(collection, lineage), ELineageSupplyReached);

        let mut generator = random::new_generator(r, ctx);
        mint_internal_secure(collection, lineage, recipient, &mut generator, ctx);
    }

    /// Batch admin mint with cryptographic randomness
    /// Note: AdminCap required prevents MEV attacks on randomness
    public entry fun admin_mint_batch(
        _admin: &AdminCap,
        collection: &mut Collection,
        r: &Random,
        lineages: vector<u8>,
        recipients: vector<address>,
        ctx: &mut TxContext
    ) {
        let len = vector::length(&lineages);
        assert!(len == vector::length(&recipients), EInvalidLineage);

        let mut generator = random::new_generator(r, ctx);
        let mut i = 0;
        while (i < len) {
            let lineage = *vector::borrow(&lineages, i);
            let recipient = *vector::borrow(&recipients, i);

            assert!(collection.current_supply < collection.max_supply, EMaxSupplyReached);
            assert!(lineage <= 4, EInvalidLineage);
            assert!(can_mint_lineage(collection, lineage), ELineageSupplyReached);

            mint_internal_secure(collection, lineage, recipient, &mut generator, ctx);
            i = i + 1;
        };
    }

    /// Admin level up - for testing purposes
    /// Sets guardian to specified level directly
    public entry fun admin_level_up(
        _admin: &AdminCap,
        guardian: &mut Guardian,
        new_level: u64,
    ) {
        assert!(new_level >= 1 && new_level <= 6, EInvalidLevel);
        guardian.level = new_level;
        guardian.experience = 0; // Reset XP for new level

        event::emit(GuardianEvolved {
            guardian_id: object::id(guardian),
            new_level,
            new_stage: get_evolution_stage_name(new_level),
        });
    }

    /// Admin add experience - for testing
    public entry fun admin_add_xp(
        _admin: &AdminCap,
        guardian: &mut Guardian,
        xp_amount: u64,
    ) {
        add_experience(guardian, xp_amount);
    }

    // ===== EMERGENCY / RECOVERY FUNCTIONS =====

    /// Emergency pause - stops all minting immediately
    /// Use when critical issues detected
    public entry fun emergency_pause(
        _admin: &AdminCap,
        collection: &mut Collection,
    ) {
        collection.minting_active = false;
        // Emit event for monitoring
        event::emit(MintingToggled {
            enabled: false,
        });
    }

    /// Admin fix guardian stats - repair corrupted guardian data
    /// Use when guardian has invalid state that needs correction
    public entry fun admin_fix_guardian(
        _admin: &AdminCap,
        guardian: &mut Guardian,
        new_level: u64,
        new_xp: u64,
        new_generation: u64,
        is_hibernating: bool,
    ) {
        assert!(new_level >= 1 && new_level <= 6, EInvalidLevel);
        assert!(new_generation <= 7, EInvalidLineage); // Max G7

        guardian.level = new_level;
        guardian.experience = new_xp;
        guardian.generation = new_generation;
        guardian.is_hibernating = is_hibernating;

        event::emit(GuardianEvolved {
            guardian_id: object::id(guardian),
            new_level,
            new_stage: get_evolution_stage_name(new_level),
        });
    }

    /// Admin reset breeding cooldown - allow guardian to breed again
    /// Use when breeding state is stuck or for special events
    /// Note: Tinkuy state is tracked in BreedingStats, not Guardian
    public entry fun admin_reset_tinkuy_cooldown(
        _admin: &AdminCap,
        _guardian: &Guardian,
    ) {
        // Breeding cooldowns are managed in breeding.move BreedingStats
        // This function exists as a placeholder for admin UI
        // Actual cooldown reset requires BreedingStats modification
    }

    /// Admin withdraw treasury - emergency fund recovery
    /// Use only in critical situations (hack recovery, migration)
    public entry fun admin_emergency_withdraw(
        _admin: &AdminCap,
        collection: &mut Collection,
        amount: u64,
        _recipient: address,
        _ctx: &mut TxContext
    ) {
        assert!(amount <= collection.treasury_balance, EInsufficientPayment);
        collection.treasury_balance = collection.treasury_balance - amount;

        // Note: This creates a withdrawal record but actual SUI was already
        // transferred to treasury_address during mints. This is for tracking only.
        // For actual fund recovery, use sui client transfer from treasury wallet.
    }

    /// Admin update treasury address - change where funds go
    /// Use for treasury migration or security rotation
    public entry fun admin_update_treasury(
        _admin: &AdminCap,
        collection: &mut Collection,
        new_treasury: address,
    ) {
        collection.treasury_address = new_treasury;
    }

    // ===== Public Mint Functions (with secure randomness) =====

    /// Public mint with secure on-chain randomness
    /// Lineage is determined randomly based on weighted probabilities
    /// DNA is generated with cryptographic randomness
    entry fun public_mint(
        collection: &mut Collection,
        tracker: &mut MintTracker,
        r: &Random,
        payment: Coin<SUI>,
        name: String,
        ctx: &mut TxContext
    ) {
        let sender = tx_context::sender(ctx);
        let current_epoch = tx_context::epoch(ctx);

        // === CHECKS ===

        // Check minting is active
        assert!(collection.minting_active, EMintingNotActive);

        // Check supply
        assert!(collection.current_supply < collection.max_supply, EMaxSupplyReached);

        // Check payment
        assert!(coin::value(&payment) >= collection.mint_price, EInsufficientPayment);

        // Check per-wallet limits
        if (table::contains(&tracker.mints, sender)) {
            let record = table::borrow(&tracker.mints, sender);
            assert!(record.count < MAX_MINTS_PER_WALLET, EMaxMintsPerWallet);
            assert!(current_epoch >= record.last_epoch + MINT_COOLDOWN_EPOCHS, EMintCooldown);
        };

        // === EFFECTS ===

        // Update mint tracker
        if (table::contains(&tracker.mints, sender)) {
            let record = table::borrow_mut(&mut tracker.mints, sender);
            record.count = record.count + 1;
            record.last_epoch = current_epoch;
        } else {
            table::add(&mut tracker.mints, sender, MintRecord {
                count: 1,
                last_epoch: current_epoch,
            });
        };

        // Add payment to treasury tracking and transfer to treasury address
        collection.treasury_balance = collection.treasury_balance + coin::value(&payment);
        transfer::public_transfer(payment, collection.treasury_address);

        // === RANDOMNESS & MINT ===

        // Generate random lineage
        let mut generator = random::new_generator(r, ctx);
        let lineage = determine_random_lineage(&mut generator, collection);

        // Mint with randomness
        mint_internal_random(collection, &mut generator, lineage, name, sender, ctx);
    }

    /// Determine lineage randomly based on weighted distribution and remaining supply
    fun determine_random_lineage(generator: &mut random::RandomGenerator, collection: &Collection): u8 {
        let roll = random::generate_u64_in_range(generator, 0, 10000);

        // Try lineages based on roll, but check if supply available
        if (roll < WEIGHT_ALTUS && can_mint_lineage(collection, LINEAGE_ALTUS)) {
            LINEAGE_ALTUS
        } else if (roll < WEIGHT_UMBRA && can_mint_lineage(collection, LINEAGE_UMBRA)) {
            LINEAGE_UMBRA
        } else if (roll < WEIGHT_IGNIS && can_mint_lineage(collection, LINEAGE_IGNIS)) {
            LINEAGE_IGNIS
        } else if (roll < WEIGHT_LOTUS && can_mint_lineage(collection, LINEAGE_LOTUS)) {
            LINEAGE_LOTUS
        } else if (can_mint_lineage(collection, LINEAGE_AMARU)) {
            LINEAGE_AMARU
        } else {
            // Fallback: find any available lineage
            find_available_lineage(collection)
        }
    }

    /// Find any lineage with remaining supply
    fun find_available_lineage(collection: &Collection): u8 {
        if (can_mint_lineage(collection, LINEAGE_ALTUS)) { LINEAGE_ALTUS }
        else if (can_mint_lineage(collection, LINEAGE_UMBRA)) { LINEAGE_UMBRA }
        else if (can_mint_lineage(collection, LINEAGE_IGNIS)) { LINEAGE_IGNIS }
        else if (can_mint_lineage(collection, LINEAGE_LOTUS)) { LINEAGE_LOTUS }
        else { LINEAGE_AMARU }
    }

    /// Internal mint with secure randomness
    fun mint_internal_random(
        collection: &mut Collection,
        generator: &mut random::RandomGenerator,
        lineage: u8,
        custom_name: String,
        recipient: address,
        ctx: &mut TxContext
    ) {
        // Increment supply
        collection.current_supply = collection.current_supply + 1;
        let token_id = collection.current_supply;

        // Increment lineage supply
        increment_lineage_supply(collection, lineage);

        // Generate DNA with SECURE randomness
        let dna = generate_dna_secure(generator, token_id, lineage);

        // Get lineage info
        let (lineage_name, _element, affirmation) = get_lineage_info(lineage);

        // Calculate sacred number from DNA
        let sacred_number = numbers::calculate_sacred_from_dna(&dna);

        // Use custom name or generate default
        let name = if (string::length(&custom_name) > 0) {
            custom_name
        } else {
            build_guardian_name(lineage_name, token_id)
        };

        // Build image URL placeholder
        let image_url = url::new_unsafe_from_bytes(
            b"https://aggregator.walrus.site/v1/PLACEHOLDER"
        );

        let guardian = Guardian {
            id: object::new(ctx),
            token_id,
            name,
            description: string::utf8(b"Un Guardian de Pachamama Protocol - Mentor vivo conectado con el cosmos"),
            image_url,
            lineage,
            dna,
            level: LEVEL_SEED,
            experience: 0,
            generation: 0, // Genesis
            parent1_id: option::none(),
            parent2_id: option::none(),
            sacred_number,
            current_affirmation: affirmation,
            affirmation_count: 1,
            birth_timestamp: tx_context::epoch(ctx),
            last_interaction: tx_context::epoch(ctx),
            is_hibernating: false,
            health_status: 0,
            breeding_count: 0,
            last_breeding: 0,
            fertility_bonus: 0,
            epigenetic_flags: 0,
        };

        event::emit(GuardianMinted {
            guardian_id: object::id(&guardian),
            token_id,
            lineage,
            generation: 0,
            sacred_number,
            minter: tx_context::sender(ctx),
            recipient,
        });

        transfer::public_transfer(guardian, recipient);
    }

    /// Generate DNA with cryptographic randomness
    fun generate_dna_secure(generator: &mut random::RandomGenerator, token_id: u64, lineage: u8): vector<u8> {
        let mut dna = vector::empty<u8>();

        // Byte 0: Lineage
        vector::push_back(&mut dna, (lineage << 4) | lineage);

        // Byte 1: Element
        let element = get_element_for_lineage(lineage);
        vector::push_back(&mut dna, element);

        // Bytes 2-4: Primary color (deterministic per lineage)
        let (primary, _) = get_lineage_colors(lineage);
        vector::push_back(&mut dna, *vector::borrow(&primary, 0));
        vector::push_back(&mut dna, *vector::borrow(&primary, 1));
        vector::push_back(&mut dna, *vector::borrow(&primary, 2));

        // Bytes 5-7: Secondary color (deterministic per lineage)
        let (_, secondary) = get_lineage_colors(lineage);
        vector::push_back(&mut dna, *vector::borrow(&secondary, 0));
        vector::push_back(&mut dna, *vector::borrow(&secondary, 1));
        vector::push_back(&mut dna, *vector::borrow(&secondary, 2));

        // Bytes 8-15: Visible genes (SECURE RANDOM)
        let mut i = 0;
        while (i < 8) {
            let byte = random::generate_u8(generator);
            vector::push_back(&mut dna, byte);
            i = i + 1;
        };

        // Bytes 16-23: Hidden genes (SECURE RANDOM)
        i = 0;
        while (i < 8) {
            let byte = random::generate_u8(generator);
            vector::push_back(&mut dna, byte);
            i = i + 1;
        };

        // Bytes 24-31: Ancestral genes (empty for genesis)
        i = 0;
        while (i < 8) {
            vector::push_back(&mut dna, 0);
            i = i + 1;
        };

        // Bytes 32-47: Epigenetic layer (SECURE RANDOM)
        i = 0;
        while (i < 16) {
            let byte = random::generate_u8(generator);
            vector::push_back(&mut dna, byte);
            i = i + 1;
        };

        // Bytes 48-51: Frequency gene (deterministic per lineage)
        let freq = get_lineage_frequency(lineage);
        vector::push_back(&mut dna, (((freq >> 24) & 0xFF) as u8));
        vector::push_back(&mut dna, (((freq >> 16) & 0xFF) as u8));
        vector::push_back(&mut dna, (((freq >> 8) & 0xFF) as u8));
        vector::push_back(&mut dna, ((freq & 0xFF) as u8));

        // Bytes 52-55: Sacred number (based on token_id)
        let sacred = (token_id % 1000) + 1;
        vector::push_back(&mut dna, (((sacred >> 24) & 0xFF) as u8));
        vector::push_back(&mut dna, (((sacred >> 16) & 0xFF) as u8));
        vector::push_back(&mut dna, (((sacred >> 8) & 0xFF) as u8));
        vector::push_back(&mut dna, ((sacred & 0xFF) as u8));

        // Byte 56: Mutation potential (SECURE RANDOM)
        let mutation = random::generate_u8_in_range(generator, 0, 100);
        vector::push_back(&mut dna, mutation);

        // Bytes 57-63: Reserved
        i = 0;
        while (i < 7) {
            vector::push_back(&mut dna, 0);
            i = i + 1;
        };

        dna
    }

    // ===== Internal Functions =====

    /// Internal mint logic (legacy - uses predictable DNA)
    /// Kept for backwards compatibility, use mint_internal_secure for new mints
    #[allow(unused_function)]
    fun mint_internal(
        collection: &mut Collection,
        lineage: u8,
        recipient: address,
        ctx: &mut TxContext
    ) {
        // Increment supply
        collection.current_supply = collection.current_supply + 1;
        let token_id = collection.current_supply;

        // Increment lineage supply
        increment_lineage_supply(collection, lineage);

        // Generate DNA (encodes colors, element, frequency)
        let dna = generate_genesis_dna(token_id, lineage, ctx);

        // Get lineage info for name and affirmation
        let (lineage_name, _element, affirmation) = get_lineage_info(lineage);

        // Calculate sacred number from DNA
        let sacred_number = numbers::calculate_sacred_from_dna(&dna);

        // Build name
        let name = build_guardian_name(lineage_name, token_id);

        // Build image URL placeholder
        let image_url = url::new_unsafe_from_bytes(
            b"https://aggregator.walrus.site/v1/PLACEHOLDER"
        );

        let guardian = Guardian {
            id: object::new(ctx),
            token_id,
            name,
            description: string::utf8(b"Un Guardian de Pachamama Protocol - Mentor vivo conectado con el cosmos"),
            image_url,
            lineage,
            dna,
            level: LEVEL_SEED,
            experience: 0,
            generation: 0, // Genesis
            parent1_id: option::none(),
            parent2_id: option::none(),
            sacred_number,
            current_affirmation: affirmation,
            affirmation_count: 1,
            birth_timestamp: tx_context::epoch(ctx),
            last_interaction: tx_context::epoch(ctx),
            is_hibernating: false,
            health_status: 0,
            breeding_count: 0,
            last_breeding: 0,
            fertility_bonus: 0,
            epigenetic_flags: 0,
        };

        event::emit(GuardianMinted {
            guardian_id: object::id(&guardian),
            token_id,
            lineage,
            generation: 0,
            sacred_number,
            minter: tx_context::sender(ctx),
            recipient,
        });

        transfer::public_transfer(guardian, recipient);
    }

    /// Internal mint logic with cryptographic randomness (M-05 fix)
    fun mint_internal_secure(
        collection: &mut Collection,
        lineage: u8,
        recipient: address,
        generator: &mut random::RandomGenerator,
        ctx: &mut TxContext
    ) {
        // Increment supply
        collection.current_supply = collection.current_supply + 1;
        let token_id = collection.current_supply;

        // Increment lineage supply
        increment_lineage_supply(collection, lineage);

        // Generate DNA with cryptographic randomness
        let dna = generate_dna_secure(generator, token_id, lineage);

        // Get lineage info for name and affirmation
        let (lineage_name, _element, affirmation) = get_lineage_info(lineage);

        // Calculate sacred number from DNA
        let sacred_number = numbers::calculate_sacred_from_dna(&dna);

        // Build name
        let name = build_guardian_name(lineage_name, token_id);

        // Build image URL placeholder
        let image_url = url::new_unsafe_from_bytes(
            b"https://aggregator.walrus.site/v1/PLACEHOLDER"
        );

        let guardian = Guardian {
            id: object::new(ctx),
            token_id,
            name,
            description: string::utf8(b"Un Guardian de Pachamama Protocol - Mentor vivo conectado con el cosmos"),
            image_url,
            lineage,
            dna,
            level: LEVEL_SEED,
            experience: 0,
            generation: 0, // Genesis
            parent1_id: option::none(),
            parent2_id: option::none(),
            sacred_number,
            current_affirmation: affirmation,
            affirmation_count: 1,
            birth_timestamp: tx_context::epoch(ctx),
            last_interaction: tx_context::epoch(ctx),
            is_hibernating: false,
            health_status: 0,
            breeding_count: 0,
            last_breeding: 0,
            fertility_bonus: 0,
            epigenetic_flags: 0,
        };

        event::emit(GuardianMinted {
            guardian_id: object::id(&guardian),
            token_id,
            lineage,
            generation: 0,
            sacred_number,
            minter: tx_context::sender(ctx),
            recipient,
        });

        transfer::public_transfer(guardian, recipient);
    }

    /// Check if lineage can still be minted
    fun can_mint_lineage(collection: &Collection, lineage: u8): bool {
        if (lineage == LINEAGE_ALTUS) {
            collection.altus_minted < MAX_ALTUS
        } else if (lineage == LINEAGE_UMBRA) {
            collection.umbra_minted < MAX_UMBRA
        } else if (lineage == LINEAGE_IGNIS) {
            collection.ignis_minted < MAX_IGNIS
        } else if (lineage == LINEAGE_LOTUS) {
            collection.lotus_minted < MAX_LOTUS
        } else if (lineage == LINEAGE_AMARU) {
            collection.amaru_minted < MAX_AMARU
        } else {
            false
        }
    }

    /// Increment lineage supply counter
    fun increment_lineage_supply(collection: &mut Collection, lineage: u8) {
        if (lineage == LINEAGE_ALTUS) {
            collection.altus_minted = collection.altus_minted + 1;
        } else if (lineage == LINEAGE_UMBRA) {
            collection.umbra_minted = collection.umbra_minted + 1;
        } else if (lineage == LINEAGE_IGNIS) {
            collection.ignis_minted = collection.ignis_minted + 1;
        } else if (lineage == LINEAGE_LOTUS) {
            collection.lotus_minted = collection.lotus_minted + 1;
        } else if (lineage == LINEAGE_AMARU) {
            collection.amaru_minted = collection.amaru_minted + 1;
        };
    }

    /// Generate 64-byte DNA for genesis guardian
    fun generate_genesis_dna(token_id: u64, lineage: u8, ctx: &TxContext): vector<u8> {
        let mut dna = vector::empty<u8>();
        let epoch = tx_context::epoch(ctx);

        // Byte 0: Lineage (4 bits primary + 4 bits secondary)
        vector::push_back(&mut dna, (lineage << 4) | lineage);

        // Byte 1: Element
        let element = get_element_for_lineage(lineage);
        vector::push_back(&mut dna, element);

        // Bytes 2-4: Primary color (RGB)
        let (primary, _) = get_lineage_colors(lineage);
        vector::push_back(&mut dna, *vector::borrow(&primary, 0));
        vector::push_back(&mut dna, *vector::borrow(&primary, 1));
        vector::push_back(&mut dna, *vector::borrow(&primary, 2));

        // Bytes 5-7: Secondary color (RGB)
        let (_, secondary) = get_lineage_colors(lineage);
        vector::push_back(&mut dna, *vector::borrow(&secondary, 0));
        vector::push_back(&mut dna, *vector::borrow(&secondary, 1));
        vector::push_back(&mut dna, *vector::borrow(&secondary, 2));

        // Bytes 8-15: Visible genes (pseudo-random based on token_id and epoch)
        let mut i = 0;
        while (i < 8) {
            let byte = (((token_id + epoch + (i as u64) * 7) % 256) as u8);
            vector::push_back(&mut dna, byte);
            i = i + 1;
        };

        // Bytes 16-23: Hidden genes
        i = 0;
        while (i < 8) {
            let byte = (((token_id * 3 + epoch + (i as u64) * 13) % 256) as u8);
            vector::push_back(&mut dna, byte);
            i = i + 1;
        };

        // Bytes 24-31: Ancestral genes (empty for genesis)
        i = 0;
        while (i < 8) {
            vector::push_back(&mut dna, 0);
            i = i + 1;
        };

        // Bytes 32-47: Epigenetic layer (all inactive for genesis)
        i = 0u64;
        while (i < 16) {
            vector::push_back(&mut dna, 0);
            i = i + 1;
        };

        // Bytes 48-51: Frequency gene (4 bytes from u64)
        let freq = get_lineage_frequency(lineage);
        vector::push_back(&mut dna, (((freq >> 24) & 0xFF) as u8));
        vector::push_back(&mut dna, (((freq >> 16) & 0xFF) as u8));
        vector::push_back(&mut dna, (((freq >> 8) & 0xFF) as u8));
        vector::push_back(&mut dna, ((freq & 0xFF) as u8));

        // Bytes 52-55: Sacred number gene (4 bytes from u64)
        let sacred = (token_id % 1000) + 1;
        vector::push_back(&mut dna, (((sacred >> 24) & 0xFF) as u8));
        vector::push_back(&mut dna, (((sacred >> 16) & 0xFF) as u8));
        vector::push_back(&mut dna, (((sacred >> 8) & 0xFF) as u8));
        vector::push_back(&mut dna, ((sacred & 0xFF) as u8));

        // Byte 56: Mutation potential
        let mutation = (((token_id * epoch) % 100) as u8);
        vector::push_back(&mut dna, mutation);

        // Bytes 57-63: Reserved (padding to 64 bytes)
        i = 0;
        while (i < 7) {
            vector::push_back(&mut dna, 0);
            i = i + 1;
        };

        dna
    }

    /// Get element for lineage
    fun get_element_for_lineage(lineage: u8): u8 {
        if (lineage == LINEAGE_ALTUS) { ELEMENT_AIR }
        else if (lineage == LINEAGE_UMBRA) { ELEMENT_EARTH }
        else if (lineage == LINEAGE_IGNIS) { ELEMENT_FIRE }
        else if (lineage == LINEAGE_LOTUS) { ELEMENT_ETHER }
        else { ELEMENT_WATER }
    }

    /// Get lineage info (name, element, base affirmation)
    fun get_lineage_info(lineage: u8): (String, u8, String) {
        if (lineage == LINEAGE_ALTUS) {
            (
                string::utf8(b"ALTUS"),
                ELEMENT_AIR,
                string::utf8(b"Miro hacia arriba, donde vuela el Kuntur")
            )
        } else if (lineage == LINEAGE_UMBRA) {
            (
                string::utf8(b"UMBRA"),
                ELEMENT_EARTH,
                string::utf8(b"Acepto mi sombra, ella es mi maestra")
            )
        } else if (lineage == LINEAGE_IGNIS) {
            (
                string::utf8(b"IGNIS"),
                ELEMENT_FIRE,
                string::utf8(b"La chispa vive en mi")
            )
        } else if (lineage == LINEAGE_LOTUS) {
            (
                string::utf8(b"LOTUS"),
                ELEMENT_ETHER,
                string::utf8(b"Del barro nace la belleza")
            )
        } else {
            (
                string::utf8(b"AMARU"),
                ELEMENT_WATER,
                string::utf8(b"Fluyo como el rio Amaru")
            )
        }
    }

    /// Get colors for lineage (primary, secondary as RGB vectors)
    fun get_lineage_colors(lineage: u8): (vector<u8>, vector<u8>) {
        let mut primary = vector::empty<u8>();
        let mut secondary = vector::empty<u8>();

        if (lineage == LINEAGE_ALTUS) {
            // Dorado / Blanco
            vector::push_back(&mut primary, 255);
            vector::push_back(&mut primary, 215);
            vector::push_back(&mut primary, 0);
            vector::push_back(&mut secondary, 255);
            vector::push_back(&mut secondary, 255);
            vector::push_back(&mut secondary, 255);
        } else if (lineage == LINEAGE_UMBRA) {
            // Negro / Verde Jade
            vector::push_back(&mut primary, 0);
            vector::push_back(&mut primary, 0);
            vector::push_back(&mut primary, 0);
            vector::push_back(&mut secondary, 0);
            vector::push_back(&mut secondary, 168);
            vector::push_back(&mut secondary, 107);
        } else if (lineage == LINEAGE_IGNIS) {
            // Rojo / Naranja
            vector::push_back(&mut primary, 255);
            vector::push_back(&mut primary, 0);
            vector::push_back(&mut primary, 0);
            vector::push_back(&mut secondary, 255);
            vector::push_back(&mut secondary, 165);
            vector::push_back(&mut secondary, 0);
        } else if (lineage == LINEAGE_LOTUS) {
            // Blanco / Rosa
            vector::push_back(&mut primary, 255);
            vector::push_back(&mut primary, 255);
            vector::push_back(&mut primary, 255);
            vector::push_back(&mut secondary, 255);
            vector::push_back(&mut secondary, 182);
            vector::push_back(&mut secondary, 193);
        } else {
            // AMARU: Turquesa / Plata
            vector::push_back(&mut primary, 64);
            vector::push_back(&mut primary, 224);
            vector::push_back(&mut primary, 208);
            vector::push_back(&mut secondary, 192);
            vector::push_back(&mut secondary, 192);
            vector::push_back(&mut secondary, 192);
        };

        (primary, secondary)
    }

    /// Get base frequency for lineage (Hz * 100 for precision)
    fun get_lineage_frequency(lineage: u8): u64 {
        if (lineage == LINEAGE_ALTUS) {
            85200  // 852 Hz - Third Eye
        } else if (lineage == LINEAGE_UMBRA) {
            39600  // 396 Hz - Root
        } else if (lineage == LINEAGE_IGNIS) {
            52800  // 528 Hz - Miracles
        } else if (lineage == LINEAGE_LOTUS) {
            96300  // 963 Hz - Divine
        } else {
            63900  // 639 Hz - Heart
        }
    }

    /// Build guardian name
    fun build_guardian_name(lineage_name: String, token_id: u64): String {
        // For now, simple name format
        // TODO: Generate unique names
        let mut name = lineage_name;
        string::append_utf8(&mut name, b" #");
        string::append(&mut name, u64_to_string(token_id));
        name
    }

    /// Convert u64 to string
    fun u64_to_string(value: u64): String {
        if (value == 0) {
            return string::utf8(b"0")
        };

        let mut buffer = vector::empty<u8>();
        let mut n = value;

        while (n > 0) {
            let digit = ((n % 10) as u8) + 48; // ASCII '0' = 48
            vector::push_back(&mut buffer, digit);
            n = n / 10;
        };

        // Reverse the buffer
        let len = vector::length(&buffer);
        let mut result = vector::empty<u8>();
        let mut i = len;
        while (i > 0) {
            i = i - 1;
            vector::push_back(&mut result, *vector::borrow(&buffer, i));
        };

        string::utf8(result)
    }

    // ===== View Functions =====

    public fun token_id(guardian: &Guardian): u64 { guardian.token_id }
    public fun name(guardian: &Guardian): &String { &guardian.name }
    public fun lineage(guardian: &Guardian): u8 { guardian.lineage }
    public fun level(guardian: &Guardian): u64 { guardian.level }
    public fun generation(guardian: &Guardian): u64 { guardian.generation }
    public fun sacred_number(guardian: &Guardian): u64 { guardian.sacred_number }
    public fun dna(guardian: &Guardian): &vector<u8> { &guardian.dna }
    public fun is_hibernating(guardian: &Guardian): bool { guardian.is_hibernating }
    public fun health_status(guardian: &Guardian): u8 { guardian.health_status }
    public fun breeding_count(guardian: &Guardian): u64 { guardian.breeding_count }
    public fun current_affirmation(guardian: &Guardian): &String { &guardian.current_affirmation }
    public fun epigenetic_flags(guardian: &Guardian): u64 { guardian.epigenetic_flags }

    /// Get primary color from DNA (bytes 2-4)
    public fun primary_color(guardian: &Guardian): vector<u8> {
        let dna = &guardian.dna;
        let mut color = vector::empty<u8>();
        vector::push_back(&mut color, *vector::borrow(dna, 2));
        vector::push_back(&mut color, *vector::borrow(dna, 3));
        vector::push_back(&mut color, *vector::borrow(dna, 4));
        color
    }

    /// Get secondary color from DNA (bytes 5-7)
    public fun secondary_color(guardian: &Guardian): vector<u8> {
        let dna = &guardian.dna;
        let mut color = vector::empty<u8>();
        vector::push_back(&mut color, *vector::borrow(dna, 5));
        vector::push_back(&mut color, *vector::borrow(dna, 6));
        vector::push_back(&mut color, *vector::borrow(dna, 7));
        color
    }

    /// Get element from lineage (computed)
    public fun element(guardian: &Guardian): u8 {
        get_element_for_lineage(guardian.lineage)
    }

    /// Get base frequency from lineage (computed)
    public fun base_frequency(guardian: &Guardian): u64 {
        get_lineage_frequency(guardian.lineage)
    }

    /// Get lineage name (computed)
    public fun lineage_name_string(guardian: &Guardian): String {
        let (name, _, _) = get_lineage_info(guardian.lineage);
        name
    }

    /// Check if token_id is Fibonacci (computed)
    public fun is_fibonacci(guardian: &Guardian): bool {
        numbers::is_fibonacci(guardian.token_id)
    }

    /// Check if token_id is prime (computed)
    public fun is_prime(guardian: &Guardian): bool {
        numbers::is_prime(guardian.token_id)
    }

    /// Check if token_id is perfect (computed)
    public fun is_perfect(guardian: &Guardian): bool {
        numbers::is_perfect(guardian.token_id)
    }

    /// Check if token_id is special (computed)
    public fun is_special(guardian: &Guardian): bool {
        numbers::is_special_nft(guardian.token_id)
    }

    // Collection views
    public fun current_supply(collection: &Collection): u64 { collection.current_supply }
    public fun max_supply(collection: &Collection): u64 { collection.max_supply }
    public fun is_minting_active(collection: &Collection): bool { collection.minting_active }
    public fun mint_price(collection: &Collection): u64 { collection.mint_price }

    public fun altus_minted(collection: &Collection): u64 { collection.altus_minted }
    public fun umbra_minted(collection: &Collection): u64 { collection.umbra_minted }
    public fun ignis_minted(collection: &Collection): u64 { collection.ignis_minted }
    public fun lotus_minted(collection: &Collection): u64 { collection.lotus_minted }
    public fun amaru_minted(collection: &Collection): u64 { collection.amaru_minted }

    // MintTracker views
    public fun get_mint_count(tracker: &MintTracker, addr: address): u64 {
        if (table::contains(&tracker.mints, addr)) {
            table::borrow(&tracker.mints, addr).count
        } else {
            0
        }
    }

    public fun can_mint(tracker: &MintTracker, addr: address, current_epoch: u64): bool {
        if (!table::contains(&tracker.mints, addr)) {
            return true
        };
        let record = table::borrow(&tracker.mints, addr);
        record.count < MAX_MINTS_PER_WALLET &&
            current_epoch >= record.last_epoch + MINT_COOLDOWN_EPOCHS
    }

    // ===== Guardian State Modifiers (for other modules) =====

    /// Set hibernation state (friend modules only in production)
    public fun set_hibernating(guardian: &mut Guardian, hibernating: bool) {
        guardian.is_hibernating = hibernating;
        event::emit(GuardianHibernated {
            guardian_id: object::id(guardian),
            hibernated: hibernating,
        });
    }

    /// Set health status
    public fun set_health_status(guardian: &mut Guardian, status: u8) {
        guardian.health_status = status;
    }

    /// Increment breeding count
    public fun increment_breeding_count(guardian: &mut Guardian, timestamp: u64) {
        guardian.breeding_count = guardian.breeding_count + 1;
        guardian.last_breeding = timestamp;
    }

    /// Set affirmation
    public fun set_affirmation(guardian: &mut Guardian, affirmation: String) {
        guardian.current_affirmation = affirmation;
        guardian.affirmation_count = guardian.affirmation_count + 1;
    }

    /// Set epigenetic flags
    public fun set_epigenetic_flags(guardian: &mut Guardian, flags: u64) {
        guardian.epigenetic_flags = flags;
    }

    /// Update last interaction
    public fun update_interaction(guardian: &mut Guardian, timestamp: u64) {
        guardian.last_interaction = timestamp;
    }

    /// Evolve guardian to next level
    public fun evolve(guardian: &mut Guardian): bool {
        if (guardian.level >= MAX_LEVEL) {
            return false
        };

        guardian.level = guardian.level + 1;

        // Get stage name for event
        let stage_name = get_evolution_stage_name(guardian.level);

        event::emit(GuardianEvolved {
            guardian_id: object::id(guardian),
            new_level: guardian.level,
            new_stage: stage_name,
        });

        true
    }

    /// Get evolution stage name from level
    public fun get_evolution_stage_name(level: u64): String {
        if (level == LEVEL_SEED) {
            string::utf8(b"Semilla")
        } else if (level == LEVEL_SPROUT) {
            string::utf8(b"Brote")
        } else if (level == LEVEL_FLOWER) {
            string::utf8(b"Flor")
        } else if (level == LEVEL_FRUIT) {
            string::utf8(b"Fruto")
        } else if (level == LEVEL_TREE) {
            string::utf8(b"Arbol")
        } else {
            string::utf8(b"Bosque")
        }
    }

    /// Add experience points
    public fun add_experience(guardian: &mut Guardian, xp: u64) {
        guardian.experience = guardian.experience + xp;
    }

    // ===== Entry Functions for User Transactions =====

    /// Start hibernation for a Guardian (entry point for frontend)
    entry fun start_hibernation(
        guardian: &mut Guardian,
        ctx: &TxContext
    ) {
        assert!(!guardian.is_hibernating, EAlreadyHibernating);

        guardian.is_hibernating = true;
        guardian.last_interaction = tx_context::epoch(ctx);

        event::emit(GuardianHibernated {
            guardian_id: object::id(guardian),
            hibernated: true,
        });
    }

    /// End hibernation for a Guardian (entry point for frontend)
    entry fun end_hibernation(
        guardian: &mut Guardian,
        ctx: &TxContext
    ) {
        assert!(guardian.is_hibernating, ENotHibernating);

        guardian.is_hibernating = false;
        guardian.last_interaction = tx_context::epoch(ctx);

        event::emit(GuardianHibernated {
            guardian_id: object::id(guardian),
            hibernated: false,
        });
    }

    /// Initiate Tinkuy (breeding) between two Guardians
    /// Creates a BreedingPair that tracks gestation period
    entry fun initiate_tinkuy(
        parent1: &mut Guardian,
        parent2: &mut Guardian,
        calendar_state: &CalendarState,
        r: &Random,
        ritual_type: u8,
        ctx: &mut TxContext
    ) {
        // Validate parents are different
        assert!(object::id(parent1) != object::id(parent2), ESameGuardian);

        // Validate not hibernating
        assert!(!parent1.is_hibernating, EGuardianHibernating);
        assert!(!parent2.is_hibernating, EGuardianHibernating);

        // Validate level requirements (MIN_LEVEL = 3 for breeding)
        assert!(parent1.level >= 3, ELevelTooLow);
        assert!(parent2.level >= 3, ELevelTooLow);

        // Validate generation limits
        assert!(parent1.generation < 7, EMaxGenerationReached);
        assert!(parent2.generation < 7, EMaxGenerationReached);

        // Get calendar info
        let lunar_phase = calendar::state_current_phase(calendar_state);
        let season = calendar::state_current_season(calendar_state);

        // Generate random seed
        let mut generator = random::new_generator(r, ctx);
        let seed = random::generate_u64(&mut generator);

        // Create breeding pair
        let breeding_pair = breeding::create_breeding_pair(
            object::id(parent1),
            object::id(parent2),
            parent1.lineage,
            parent2.lineage,
            parent1.generation,
            parent2.generation,
            lunar_phase,
            season,
            seed,
            ritual_type,
            0, // ritual_kawsay - handled separately if needed
            &parent1.dna,
            &parent2.dna,
            &option::none(),
            &option::none(),
            ctx
        );

        // Update parent breeding counts
        let current_epoch = tx_context::epoch(ctx);
        parent1.breeding_count = parent1.breeding_count + 1;
        parent1.last_breeding = current_epoch;
        parent2.breeding_count = parent2.breeding_count + 1;
        parent2.last_breeding = current_epoch;

        // Transfer breeding pair to initiator
        transfer::public_transfer(breeding_pair, tx_context::sender(ctx));
    }

    // ===== Test Functions =====
    #[test_only]
    public fun init_for_testing(ctx: &mut TxContext) {
        init(GUARDIAN {}, ctx);
    }
}
