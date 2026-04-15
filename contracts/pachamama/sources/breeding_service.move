/// Breeding Service - Integration layer for breeding with KAWSAY payment
/// This module breaks the circular dependency by providing a wrapper that handles KAWSAY
#[allow(unused_function)]
module pachamama::breeding_service {
    use sui::coin::{Self, Coin};
    use pachamama::kawsay::{Self, KAWSAY, KawsayTreasury};
    use pachamama::breeding;

    // ===== Error codes ===== (use breeding module's error codes)
    const EInsufficientKAWSAY: u64 = 14; // Matches breeding::EInsufficientKAWSAY

    /// Create breeding pair with KAWSAY payment - validates and burns KAWSAY before creating pair
    public fun create_breeding_pair_with_kawsay(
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
        mut kawsay_payment: Coin<KAWSAY>,
        parent1_dna: &vector<u8>,
        parent2_dna: &vector<u8>,
        parent1_memory: &Option<breeding::AncestralMemory>,
        parent2_memory: &Option<breeding::AncestralMemory>,
        kawsay_treasury: &mut KawsayTreasury,
        ctx: &mut TxContext
    ): breeding::BreedingPair {
        // Validate and burn KAWSAY ritual payment
        let ritual_cost = breeding::get_ritual_cost(ritual_type);
        if (ritual_cost > 0) {
            assert!(coin::value(&kawsay_payment) >= ritual_cost, EInsufficientKAWSAY);
            // Refund excess if overpaid
            if (coin::value(&kawsay_payment) > ritual_cost) {
                let refund_amount = coin::value(&kawsay_payment) - ritual_cost;
                let refund = coin::split(&mut kawsay_payment, refund_amount, ctx);
                transfer::public_transfer(refund, tx_context::sender(ctx));
            };
            // Burn the ritual payment
            kawsay::burn_for_action(kawsay_treasury, kawsay_payment, ritual_type, b"breeding_ritual", ctx);
        } else {
            // No cost for RITUAL_NONE, transfer back
            transfer::public_transfer(kawsay_payment, tx_context::sender(ctx));
        };

        // Create the breeding pair using the internal function
        breeding::create_breeding_pair(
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
            ritual_cost, // Use the actual cost as ritual_kawsay
            parent1_dna,
            parent2_dna,
            parent1_memory,
            parent2_memory,
            ctx
        )
    }

    /// Entry function that wraps guardian::initiate_tinkuy with KAWSAY payment
    entry fun initiate_tinkuy_with_kawsay(
        parent1: &mut pachamama::guardian::Guardian,
        parent2: &mut pachamama::guardian::Guardian,
        calendar_state: &pachamama::calendar::CalendarState,
        r: &sui::random::Random,
        ritual_type: u8,
        mut kawsay_payment: Coin<KAWSAY>,
        kawsay_treasury: &mut KawsayTreasury,
        ctx: &mut TxContext
    ) {
        // Validate and burn KAWSAY ritual payment
        let ritual_cost = breeding::get_ritual_cost(ritual_type);
        if (ritual_cost > 0) {
            assert!(coin::value(&kawsay_payment) >= ritual_cost, EInsufficientKAWSAY);
            // Refund excess if overpaid
            if (coin::value(&kawsay_payment) > ritual_cost) {
                let refund_amount = coin::value(&kawsay_payment) - ritual_cost;
                let refund = coin::split(&mut kawsay_payment, refund_amount, ctx);
                transfer::public_transfer(refund, tx_context::sender(ctx));
            };
            // Burn the ritual payment
            kawsay::burn_for_action(kawsay_treasury, kawsay_payment, ritual_type, b"breeding_ritual", ctx);
        } else {
            // No cost for RITUAL_NONE, transfer back
            transfer::public_transfer(kawsay_payment, tx_context::sender(ctx));
        };

        // Call the guardian's initiate_tinkuy (without KAWSAY parameters)
        pachamama::guardian::initiate_tinkuy(
            parent1,
            parent2,
            calendar_state,
            r,
            ritual_type,
            ctx
        );
    }
}