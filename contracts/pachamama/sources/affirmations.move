/// Affirmations - Wisdom system for Pachamama Protocol
/// Guardians carry affirmations from world traditions that evolve and contribute to the Codex Kawsay
#[allow(unused_const, unused_field, unused_variable, lint(public_entry))]
module pachamama::affirmations {
    use std::string::{Self, String};
    use sui::event;

    // ===== Error codes =====
    const EInvalidTradition: u64 = 0;
    const EInvalidLineage: u64 = 1;
    const EAffirmationTooLong: u64 = 2;
    const EAffirmationEmpty: u64 = 3;
    const ECooldownActive: u64 = 4;

    // ===== Constants =====

    const MAX_AFFIRMATION_LENGTH: u64 = 256;
    const AFFIRMATION_COOLDOWN: u64 = 7; // epochs between changes

    // ===== Tradition IDs =====
    const TRADITION_ANDEAN: u8 = 0;
    const TRADITION_MAYA: u8 = 1;
    const TRADITION_HINDU: u8 = 2;
    const TRADITION_BUDDHIST: u8 = 3;
    const TRADITION_SUFI: u8 = 4;
    const TRADITION_YORUBA: u8 = 5;
    const TRADITION_NAVAJO: u8 = 6;
    const TRADITION_CELTIC: u8 = 7;
    const TRADITION_EGYPTIAN: u8 = 8;
    const TRADITION_TAOIST: u8 = 9;

    // ===== Lineage IDs =====
    const LINEAGE_ALTUS: u8 = 0;
    const LINEAGE_UMBRA: u8 = 1;
    const LINEAGE_IGNIS: u8 = 2;
    const LINEAGE_LOTUS: u8 = 3;
    const LINEAGE_AMARU: u8 = 4;

    // ===== Frequency associations (Hz * 100) =====
    const FREQ_ANDEAN: u64 = 74100;   // 741 Hz - Sumak Kawsay
    const FREQ_MAYA: u64 = 52800;     // 528 Hz - In Lak'ech
    const FREQ_HINDU: u64 = 41700;    // 417 Hz - Gayatri
    const FREQ_BUDDHIST: u64 = 43200; // 432 Hz - Om Mani Padme Hum
    const FREQ_SUFI: u64 = 39600;     // 396 Hz - La ilaha illallah
    const FREQ_YORUBA: u64 = 28500;   // 285 Hz - Ase
    const FREQ_NAVAJO: u64 = 63900;   // 639 Hz - Hozho
    const FREQ_CELTIC: u64 = 85200;   // 852 Hz - Awen
    const FREQ_EGYPTIAN: u64 = 96300; // 963 Hz - Ankh
    const FREQ_TAOIST: u64 = 13610;   // 136.1 Hz - OM

    // ===== Codex contribution rewards =====
    const REWARD_LEVEL_UP: u64 = 10_000_000_000;       // 10 KAWSAY
    const REWARD_MUTATION: u64 = 25_000_000_000;       // 25 KAWSAY
    const REWARD_DEATH: u64 = 100_000_000_000;         // 100 KAWSAY
    const REWARD_REFLECTION: u64 = 5_000_000_000;      // 5 KAWSAY

    // ===== Structs =====

    /// Affirmation data for a Guardian
    public struct AffirmationData has key, store {
        id: UID,
        guardian_id: ID,
        current_affirmation: String,
        tradition: u8,
        frequency: u64,
        total_affirmations: u64,
        last_change_epoch: u64,
        codex_contributions: u64,
    }

    /// Codex entry - a contribution to the living book
    public struct CodexEntry has key, store {
        id: UID,
        guardian_id: ID,
        affirmation: String,
        tradition: u8,
        lineage: u8,
        level: u64,
        contribution_type: u8, // 0=level_up, 1=mutation, 2=death, 3=reflection
        epoch: u64,
        contributor: address,
    }

    /// Codex Kawsay - The living book (shared object)
    public struct CodexKawsay has key, store {
        id: UID,
        total_entries: u64,
        total_traditions: u64,
        entries_by_lineage: vector<u64>, // Count per lineage
        last_entry_epoch: u64,
    }

    // ===== Events =====

    public struct AffirmationChanged has copy, drop {
        guardian_id: ID,
        old_affirmation: String,
        new_affirmation: String,
        tradition: u8,
    }

    public struct CodexContribution has copy, drop {
        guardian_id: ID,
        affirmation: String,
        contribution_type: u8,
        reward: u64,
    }

    public struct AffirmationFused has copy, drop {
        guardian_id: ID,
        parent1_affirmation: String,
        parent2_affirmation: String,
        fused_affirmation: String,
    }

    // ===== Core Functions =====

    /// Get base affirmation for a lineage
    public fun get_lineage_base_affirmation(lineage: u8): String {
        if (lineage == LINEAGE_ALTUS) {
            string::utf8(b"Miro hacia arriba, donde vuela el Kuntur")
        } else if (lineage == LINEAGE_UMBRA) {
            string::utf8(b"Acepto mi sombra, ella es mi maestra")
        } else if (lineage == LINEAGE_IGNIS) {
            string::utf8(b"La chispa vive en mi")
        } else if (lineage == LINEAGE_LOTUS) {
            string::utf8(b"Del barro nace la belleza")
        } else {
            string::utf8(b"Fluyo como el rio Amaru")
        }
    }

    /// Get affirmation for a tradition
    public fun get_tradition_affirmation(tradition: u8): String {
        if (tradition == TRADITION_ANDEAN) {
            string::utf8(b"Sumak Kawsay - El buen vivir")
        } else if (tradition == TRADITION_MAYA) {
            string::utf8(b"In Lak'ech Ala K'in - Tu eres otro yo")
        } else if (tradition == TRADITION_HINDU) {
            string::utf8(b"Tat Tvam Asi - Tu eres eso")
        } else if (tradition == TRADITION_BUDDHIST) {
            string::utf8(b"Om Mani Padme Hum")
        } else if (tradition == TRADITION_SUFI) {
            string::utf8(b"La ilaha illallah - No hay mas realidad que la Realidad")
        } else if (tradition == TRADITION_YORUBA) {
            string::utf8(b"Ase - Que asi sea")
        } else if (tradition == TRADITION_NAVAJO) {
            string::utf8(b"Hozho - Camino en belleza")
        } else if (tradition == TRADITION_CELTIC) {
            string::utf8(b"Awen - Fluye la inspiracion divina")
        } else if (tradition == TRADITION_EGYPTIAN) {
            string::utf8(b"Ankh Wedja Seneb - Vida, prosperidad, salud")
        } else {
            string::utf8(b"Wu Wei - Accion sin accion")
        }
    }

    /// Get frequency for a tradition
    public fun get_tradition_frequency(tradition: u8): u64 {
        if (tradition == TRADITION_ANDEAN) { FREQ_ANDEAN }
        else if (tradition == TRADITION_MAYA) { FREQ_MAYA }
        else if (tradition == TRADITION_HINDU) { FREQ_HINDU }
        else if (tradition == TRADITION_BUDDHIST) { FREQ_BUDDHIST }
        else if (tradition == TRADITION_SUFI) { FREQ_SUFI }
        else if (tradition == TRADITION_YORUBA) { FREQ_YORUBA }
        else if (tradition == TRADITION_NAVAJO) { FREQ_NAVAJO }
        else if (tradition == TRADITION_CELTIC) { FREQ_CELTIC }
        else if (tradition == TRADITION_EGYPTIAN) { FREQ_EGYPTIAN }
        else { FREQ_TAOIST }
    }

    /// Create affirmation data for a new Guardian
    public fun create_affirmation_data(
        guardian_id: ID,
        lineage: u8,
        ctx: &mut TxContext
    ): AffirmationData {
        let base_affirmation = get_lineage_base_affirmation(lineage);
        let tradition = lineage_to_default_tradition(lineage);

        AffirmationData {
            id: object::new(ctx),
            guardian_id,
            current_affirmation: base_affirmation,
            tradition,
            frequency: get_tradition_frequency(tradition),
            total_affirmations: 1,
            last_change_epoch: tx_context::epoch(ctx),
            codex_contributions: 0,
        }
    }

    /// Change affirmation (with cooldown)
    public fun change_affirmation(
        data: &mut AffirmationData,
        new_affirmation: String,
        new_tradition: u8,
        current_epoch: u64,
    ) {
        assert!(string::length(&new_affirmation) <= MAX_AFFIRMATION_LENGTH, EAffirmationTooLong);
        assert!(string::length(&new_affirmation) > 0, EAffirmationEmpty);
        assert!(current_epoch >= data.last_change_epoch + AFFIRMATION_COOLDOWN, ECooldownActive);
        assert!(new_tradition <= TRADITION_TAOIST, EInvalidTradition);

        let old = data.current_affirmation;

        data.current_affirmation = new_affirmation;
        data.tradition = new_tradition;
        data.frequency = get_tradition_frequency(new_tradition);
        data.total_affirmations = data.total_affirmations + 1;
        data.last_change_epoch = current_epoch;

        event::emit(AffirmationChanged {
            guardian_id: data.guardian_id,
            old_affirmation: old,
            new_affirmation: data.current_affirmation,
            tradition: new_tradition,
        });
    }

    /// Fuse two affirmations (for mutations/breeding)
    public fun fuse_affirmations(
        affirmation1: &String,
        affirmation2: &String,
        seed: u64,
    ): String {
        // Simple fusion: take parts from each
        let len1 = string::length(affirmation1);
        let len2 = string::length(affirmation2);

        // If either is empty, return the other
        if (len1 == 0) { return *affirmation2 };
        if (len2 == 0) { return *affirmation1 };

        // For now, return a combined version
        // In production, this would be more sophisticated
        let mut result = *affirmation1;
        string::append_utf8(&mut result, b" + ");
        string::append(&mut result, *affirmation2);

        // Truncate if too long
        if (string::length(&result) > MAX_AFFIRMATION_LENGTH) {
            // Just return parent1 if fusion is too long
            return *affirmation1
        };

        result
    }

    /// Create a Codex entry
    public fun create_codex_entry(
        guardian_id: ID,
        affirmation: String,
        tradition: u8,
        lineage: u8,
        level: u64,
        contribution_type: u8,
        ctx: &mut TxContext
    ): CodexEntry {
        CodexEntry {
            id: object::new(ctx),
            guardian_id,
            affirmation,
            tradition,
            lineage,
            level,
            contribution_type,
            epoch: tx_context::epoch(ctx),
            contributor: tx_context::sender(ctx),
        }
    }

    /// Get reward for contribution type
    public fun get_contribution_reward(contribution_type: u8): u64 {
        if (contribution_type == 0) { REWARD_LEVEL_UP }
        else if (contribution_type == 1) { REWARD_MUTATION }
        else if (contribution_type == 2) { REWARD_DEATH }
        else { REWARD_REFLECTION }
    }

    /// Create initial Codex Kawsay
    public fun create_codex_kawsay(ctx: &mut TxContext): CodexKawsay {
        let mut entries = vector::empty<u64>();
        vector::push_back(&mut entries, 0); // ALTUS
        vector::push_back(&mut entries, 0); // UMBRA
        vector::push_back(&mut entries, 0); // IGNIS
        vector::push_back(&mut entries, 0); // LOTUS
        vector::push_back(&mut entries, 0); // AMARU

        CodexKawsay {
            id: object::new(ctx),
            total_entries: 0,
            total_traditions: 10,
            entries_by_lineage: entries,
            last_entry_epoch: 0,
        }
    }

    /// Add entry to Codex
    public fun add_to_codex(
        codex: &mut CodexKawsay,
        lineage: u8,
        epoch: u64,
    ) {
        codex.total_entries = codex.total_entries + 1;
        codex.last_entry_epoch = epoch;

        if ((lineage as u64) < vector::length(&codex.entries_by_lineage)) {
            let count = vector::borrow_mut(&mut codex.entries_by_lineage, (lineage as u64));
            *count = *count + 1;
        };
    }

    // ===== Helper Functions =====

    /// Map lineage to default tradition
    fun lineage_to_default_tradition(lineage: u8): u8 {
        if (lineage == LINEAGE_ALTUS) { TRADITION_ANDEAN }
        else if (lineage == LINEAGE_UMBRA) { TRADITION_CELTIC }
        else if (lineage == LINEAGE_IGNIS) { TRADITION_HINDU }
        else if (lineage == LINEAGE_LOTUS) { TRADITION_BUDDHIST }
        else { TRADITION_MAYA } // AMARU
    }

    // ===== View Functions =====

    // AffirmationData views
    public fun data_guardian_id(data: &AffirmationData): ID { data.guardian_id }
    public fun data_current_affirmation(data: &AffirmationData): &String { &data.current_affirmation }
    public fun data_tradition(data: &AffirmationData): u8 { data.tradition }
    public fun data_frequency(data: &AffirmationData): u64 { data.frequency }
    public fun data_total_affirmations(data: &AffirmationData): u64 { data.total_affirmations }
    public fun data_codex_contributions(data: &AffirmationData): u64 { data.codex_contributions }

    // CodexEntry views
    public fun entry_guardian_id(entry: &CodexEntry): ID { entry.guardian_id }
    public fun entry_affirmation(entry: &CodexEntry): &String { &entry.affirmation }
    public fun entry_tradition(entry: &CodexEntry): u8 { entry.tradition }
    public fun entry_lineage(entry: &CodexEntry): u8 { entry.lineage }
    public fun entry_level(entry: &CodexEntry): u64 { entry.level }
    public fun entry_contribution_type(entry: &CodexEntry): u8 { entry.contribution_type }

    // CodexKawsay views
    public fun codex_total_entries(codex: &CodexKawsay): u64 { codex.total_entries }
    public fun codex_entries_for_lineage(codex: &CodexKawsay, lineage: u8): u64 {
        if ((lineage as u64) < vector::length(&codex.entries_by_lineage)) {
            *vector::borrow(&codex.entries_by_lineage, (lineage as u64))
        } else {
            0
        }
    }

    // ===== Name Functions =====

    public fun tradition_name(tradition: u8): String {
        if (tradition == TRADITION_ANDEAN) { string::utf8(b"Andean") }
        else if (tradition == TRADITION_MAYA) { string::utf8(b"Maya") }
        else if (tradition == TRADITION_HINDU) { string::utf8(b"Hindu") }
        else if (tradition == TRADITION_BUDDHIST) { string::utf8(b"Buddhist") }
        else if (tradition == TRADITION_SUFI) { string::utf8(b"Sufi") }
        else if (tradition == TRADITION_YORUBA) { string::utf8(b"Yoruba") }
        else if (tradition == TRADITION_NAVAJO) { string::utf8(b"Navajo") }
        else if (tradition == TRADITION_CELTIC) { string::utf8(b"Celtic") }
        else if (tradition == TRADITION_EGYPTIAN) { string::utf8(b"Egyptian") }
        else { string::utf8(b"Taoist") }
    }

    public fun contribution_type_name(contribution_type: u8): String {
        if (contribution_type == 0) { string::utf8(b"Level Up") }
        else if (contribution_type == 1) { string::utf8(b"Mutation") }
        else if (contribution_type == 2) { string::utf8(b"Final Offering") }
        else { string::utf8(b"Reflection") }
    }

    // ===== Constants Getters =====

    public fun max_affirmation_length(): u64 { MAX_AFFIRMATION_LENGTH }
    public fun affirmation_cooldown(): u64 { AFFIRMATION_COOLDOWN }
    public fun total_traditions(): u64 { 10 }

    // ===== Test Functions =====
    #[test_only]
    public fun create_affirmation_data_for_testing(
        guardian_id: ID,
        lineage: u8,
        ctx: &mut TxContext
    ): AffirmationData {
        create_affirmation_data(guardian_id, lineage, ctx)
    }

    #[test_only]
    public fun create_codex_kawsay_for_testing(ctx: &mut TxContext): CodexKawsay {
        create_codex_kawsay(ctx)
    }
}
