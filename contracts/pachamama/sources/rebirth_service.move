/// Rebirth Service - Integration layer for rebirth with KAWSAY minting
/// This module provides entry functions that combine rebirth processing
/// with actual KAWSAY minting, since the rebirth module only calculates
/// amounts without minting tokens.
#[allow(unused_function)]
module pachamama::rebirth_service {
    use pachamama::kawsay::{Self, KawsayTreasury};
    use pachamama::rebirth;

    /// Process a Final Offering and mint KAWSAY to the beneficiary
    /// This wraps rebirth::process_final_offering and mints the calculated KAWSAY
    entry fun process_final_offering_with_kawsay(
        state: &mut rebirth::RebirthState,
        kawsay_treasury: &mut KawsayTreasury,
        guardian_id: ID,
        lineage: u8,
        level: u64,
        tinkuy_count: u64,
        affirmation_count: u64,
        nft_number: u64,
        is_solar_eclipse: bool,
        is_full_moon: bool,
        random_seed: u64,
        clock: &sui::clock::Clock,
        ctx: &mut TxContext
    ) {
        let (artifact_type, rebirth_form, kawsay_amount) = rebirth::process_final_offering(
            state,
            guardian_id,
            lineage,
            level,
            tinkuy_count,
            affirmation_count,
            nft_number,
            is_solar_eclipse,
            is_full_moon,
            random_seed,
            clock,
            ctx
        );

        // Mint KAWSAY to the sender if amount > 0
        if (kawsay_amount > 0) {
            let kawsay_coin = kawsay::mint(
                kawsay_treasury,
                kawsay_amount,
                tx_context::sender(ctx),
                b"final_offering",
                ctx
            );
            transfer::public_transfer(kawsay_coin, tx_context::sender(ctx));
        };

        // Drop unused values to satisfy Move verifier
        let _ = artifact_type;
        let _ = rebirth_form;
    }

    /// Process a non-voluntary death and mint KAWSAY to the beneficiary
    /// This wraps rebirth::process_death and mints the calculated KAWSAY
    entry fun process_death_with_kawsay(
        state: &mut rebirth::RebirthState,
        kawsay_treasury: &mut KawsayTreasury,
        guardian_id: ID,
        lineage: u8,
        level: u64,
        affirmation_count: u64,
        nft_number: u64,
        death_type: u8,
        is_solar_eclipse: bool,
        is_full_moon: bool,
        random_seed: u64,
        clock: &sui::clock::Clock,
        ctx: &mut TxContext
    ) {
        let (artifact_type, rebirth_form, kawsay_amount) = rebirth::process_death(
            state,
            guardian_id,
            lineage,
            level,
            affirmation_count,
            nft_number,
            death_type,
            is_solar_eclipse,
            is_full_moon,
            random_seed,
            clock,
            ctx
        );

        // Mint KAWSAY to the sender if amount > 0
        if (kawsay_amount > 0) {
            let kawsay_coin = kawsay::mint(
                kawsay_treasury,
                kawsay_amount,
                tx_context::sender(ctx),
                b"death_release",
                ctx
            );
            transfer::public_transfer(kawsay_coin, tx_context::sender(ctx));
        };

        // Drop unused values to satisfy Move verifier
        let _ = artifact_type;
        let _ = rebirth_form;
    }
}