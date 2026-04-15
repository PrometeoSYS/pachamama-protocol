/// Shared Constants Module - Pachamama Protocol
/// Centralizes lineage, element, level, and generation constants
/// used across multiple modules to eliminate duplication and ensure consistency
module pachamama::constants {
    // ===== Lineage IDs =====
    /// Air - Condor/Eagle
    const LINEAGE_ALTUS: u8 = 0;
    /// Earth - Jaguar
    const LINEAGE_UMBRA: u8 = 1;
    /// Fire - Dragon/Serpent
    const LINEAGE_IGNIS: u8 = 2;
    /// Ether - Lotus
    const LINEAGE_LOTUS: u8 = 3;
    /// Water - Cosmic Serpent
    const LINEAGE_AMARU: u8 = 4;

    // ===== Element IDs =====
    const ELEMENT_AIR: u8 = 0;
    const ELEMENT_EARTH: u8 = 1;
    const ELEMENT_FIRE: u8 = 2;
    const ELEMENT_ETHER: u8 = 3;
    const ELEMENT_WATER: u8 = 4;

    // ===== Evolution Levels =====
    const LEVEL_SEED: u64 = 1;
    const LEVEL_SPROUT: u64 = 2;
    const LEVEL_FLOWER: u64 = 3;
    const LEVEL_FRUIT: u64 = 4;
    const LEVEL_TREE: u64 = 5;
    const LEVEL_FOREST: u64 = 6;

    const MAX_LEVEL: u64 = 6;
    const MAX_GENERATION: u64 = 7;

    // ===== Lineage Supply Limits =====
    const MAX_ALTUS: u64 = 1000;
    const MAX_UMBRA: u64 = 800;
    const MAX_IGNIS: u64 = 666;
    const MAX_LOTUS: u64 = 534;
    const MAX_AMARU: u64 = 333;
    const MAX_TOTAL_SUPPLY: u64 = 3333;

    // ===== Mint Limits =====
    const MAX_MINTS_PER_WALLET: u64 = 5;
    const MINT_COOLDOWN_EPOCHS: u64 = 1;

    // ===== Lineage Weighted Distribution (out of 10000) =====
    const WEIGHT_ALTUS: u64 = 3000;
    const WEIGHT_UMBRA: u64 = 5400;
    const WEIGHT_IGNIS: u64 = 7400;
    const WEIGHT_LOTUS: u64 = 9000;
    // AMARU: remaining 10% (9000-10000)

    // ===== DNA Constants =====
    const DNA_SIZE: u64 = 64;

    // ===== Time Constants (milliseconds) =====
    const MS_PER_DAY: u64 = 86_400_000;
    const MS_PER_HOUR: u64 = 3_600_000;

    // ===== Basis Points =====
    const BPS_DENOMINATOR: u64 = 10_000;

    // ===== KAWSAY Decimals =====
    const KAWSAY_DECIMALS: u8 = 9;
    const KAWSAY_UNIT: u64 = 1_000_000_000; // 1 KAWSAY = 10^9 smallest units

    // ===== Lineage Getters =====
    public fun lineage_altus(): u8 { LINEAGE_ALTUS }
    public fun lineage_umbra(): u8 { LINEAGE_UMBRA }
    public fun lineage_ignis(): u8 { LINEAGE_IGNIS }
    public fun lineage_lotus(): u8 { LINEAGE_LOTUS }
    public fun lineage_amaru(): u8 { LINEAGE_AMARU }

    /// Validate that a lineage ID is valid (0-4)
    public fun is_valid_lineage(lineage: u8): bool {
        lineage <= LINEAGE_AMARU
    }

    // ===== Element Getters =====
    public fun element_air(): u8 { ELEMENT_AIR }
    public fun element_earth(): u8 { ELEMENT_EARTH }
    public fun element_fire(): u8 { ELEMENT_FIRE }
    public fun element_ether(): u8 { ELEMENT_ETHER }
    public fun element_water(): u8 { ELEMENT_WATER }

    // ===== Level Getters =====
    public fun level_seed(): u64 { LEVEL_SEED }
    public fun level_sprout(): u64 { LEVEL_SPROUT }
    public fun level_flower(): u64 { LEVEL_FLOWER }
    public fun level_fruit(): u64 { LEVEL_FRUIT }
    public fun level_tree(): u64 { LEVEL_TREE }
    public fun level_forest(): u64 { LEVEL_FOREST }
    public fun max_level(): u64 { MAX_LEVEL }
    public fun max_generation(): u64 { MAX_GENERATION }

    // ===== Supply Getters =====
    public fun max_altus(): u64 { MAX_ALTUS }
    public fun max_umbra(): u64 { MAX_UMBRA }
    public fun max_ignis(): u64 { MAX_IGNIS }
    public fun max_lotus(): u64 { MAX_LOTUS }
    public fun max_amaru(): u64 { MAX_AMARU }
    public fun max_total_supply(): u64 { MAX_TOTAL_SUPPLY }

    // ===== Mint Getters =====
    public fun max_mints_per_wallet(): u64 { MAX_MINTS_PER_WALLET }
    public fun mint_cooldown_epochs(): u64 { MINT_COOLDOWN_EPOCHS }

    // ===== Weight Getters =====
    public fun weight_altus(): u64 { WEIGHT_ALTUS }
    public fun weight_umbra(): u64 { WEIGHT_UMBRA }
    public fun weight_ignis(): u64 { WEIGHT_IGNIS }
    public fun weight_lotus(): u64 { WEIGHT_LOTUS }

    // ===== Utility Getters =====
    public fun dna_size(): u64 { DNA_SIZE }
    public fun bps_denominator(): u64 { BPS_DENOMINATOR }
    public fun kawsay_decimals(): u8 { KAWSAY_DECIMALS }
    public fun kawsay_unit(): u64 { KAWSAY_UNIT }
    public fun ms_per_day(): u64 { MS_PER_DAY }
    public fun ms_per_hour(): u64 { MS_PER_HOUR }

    /// Get lineage name as utf8 bytes
    public fun get_lineage_name(lineage: u8): vector<u8> {
        if (lineage == LINEAGE_ALTUS) { b"ALTUS" }
        else if (lineage == LINEAGE_UMBRA) { b"UMBRA" }
        else if (lineage == LINEAGE_IGNIS) { b"IGNIS" }
        else if (lineage == LINEAGE_LOTUS) { b"LOTUS" }
        else if (lineage == LINEAGE_AMARU) { b"AMARU" }
        else { b"UNKNOWN" }
    }

    /// Get element name as utf8 bytes
    public fun get_element_name(element: u8): vector<u8> {
        if (element == ELEMENT_AIR) { b"Air" }
        else if (element == ELEMENT_EARTH) { b"Earth" }
        else if (element == ELEMENT_FIRE) { b"Fire" }
        else if (element == ELEMENT_ETHER) { b"Ether" }
        else if (element == ELEMENT_WATER) { b"Water" }
        else { b"Unknown" }
    }

    /// Get max supply for a given lineage
    public fun get_lineage_max_supply(lineage: u8): u64 {
        if (lineage == LINEAGE_ALTUS) { MAX_ALTUS }
        else if (lineage == LINEAGE_UMBRA) { MAX_UMBRA }
        else if (lineage == LINEAGE_IGNIS) { MAX_IGNIS }
        else if (lineage == LINEAGE_LOTUS) { MAX_LOTUS }
        else if (lineage == LINEAGE_AMARU) { MAX_AMARU }
        else { 0 }
    }

    /// Get the element corresponding to a lineage
    public fun get_element_for_lineage(lineage: u8): u8 {
        if (lineage == LINEAGE_ALTUS) { ELEMENT_AIR }
        else if (lineage == LINEAGE_UMBRA) { ELEMENT_EARTH }
        else if (lineage == LINEAGE_IGNIS) { ELEMENT_FIRE }
        else if (lineage == LINEAGE_LOTUS) { ELEMENT_ETHER }
        else { ELEMENT_WATER }
    }

    /// Safe addition with overflow check
    public fun safe_add(a: u64, b: u64): u64 {
        if (b > 18446744073709551615 - a) {
            18446744073709551615 // u64::MAX on overflow
        } else {
            a + b
        }
    }

    /// Safe multiplication with overflow check
    public fun safe_mul(a: u64, b: u64): u64 {
        if (a == 0 || b == 0) { 0 }
        else if (a > 18446744073709551615 / b) { 18446744073709551615 }
        else { a * b }
    }
}