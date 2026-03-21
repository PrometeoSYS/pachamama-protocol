/// Tests for Codex Kawsay module
#[test_only]
module pachamama::codex_tests {
    use sui::test_scenario::{Self as ts, Scenario};
    use sui::clock::{Self, Clock};
    use pachamama::codex::{Self, CodexState, CodexAdminCap, ContributionEntry, Chapter};

    // Test addresses
    const ADMIN: address = @0xAD;
    const USER: address = @0xB0B;

    // ===== Helper Functions =====

    fun setup_test(): Scenario {
        let mut scenario = ts::begin(ADMIN);
        {
            codex::init_for_testing(ts::ctx(&mut scenario));
        };
        scenario
    }

    fun get_clock(scenario: &mut Scenario): Clock {
        ts::next_tx(scenario, ADMIN);
        clock::create_for_testing(ts::ctx(scenario))
    }

    // ===== Init Tests =====

    #[test]
    fun test_init_creates_admin_cap() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            assert!(ts::has_most_recent_for_sender<CodexAdminCap>(&scenario), 0);
        };
        ts::end(scenario);
    }

    #[test]
    fun test_init_creates_state() {
        let mut scenario = setup_test();
        ts::next_tx(&mut scenario, ADMIN);
        {
            let state = ts::take_shared<CodexState>(&scenario);
            let (total, genesis, awakening, flowering, illumination, rewards) =
                codex::get_state_stats(&state);

            assert!(total == 0, 0);
            assert!(genesis == 0, 1);
            assert!(awakening == 0, 2);
            assert!(flowering == 0, 3);
            assert!(illumination == 0, 4);
            assert!(rewards == 0, 5);

            ts::return_shared(state);
        };
        ts::end(scenario);
    }

    // ===== Level Up Contribution Tests =====

    #[test]
    fun test_add_level_up_contribution() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);
            let guardian_id = object::id_from_address(@0x123);

            let entry = codex::add_level_up_contribution(
                &mut state,
                guardian_id,
                0, // ALTUS lineage
                1, // level 1
                b"hash_of_content",
                &clock,
                ts::ctx(&mut scenario),
            );

            let (gid, lineage, ctype, book, reward, synthesized) =
                codex::get_contribution_info(&entry);

            assert!(gid == guardian_id, 0);
            assert!(lineage == 0, 1);
            assert!(ctype == codex::contribution_level_up(), 2);
            assert!(book == codex::book_genesis(), 3);
            assert!(reward == codex::reward_level_up(), 4);
            assert!(!synthesized, 5);

            transfer::public_transfer(entry, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_level_up_updates_state() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);
            let guardian_id = object::id_from_address(@0x123);

            let entry = codex::add_level_up_contribution(
                &mut state,
                guardian_id,
                0,
                1,
                b"hash",
                &clock,
                ts::ctx(&mut scenario),
            );

            let (total, genesis, _, _, _, rewards) = codex::get_state_stats(&state);
            assert!(total == 1, 0);
            assert!(genesis == 1, 1);
            assert!(rewards == codex::reward_level_up(), 2);

            transfer::public_transfer(entry, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_level_to_book_mapping() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        // Test level 1 -> Genesis
        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);
            let entry = codex::add_level_up_contribution(
                &mut state,
                object::id_from_address(@0x1),
                0, 1, b"h1", &clock, ts::ctx(&mut scenario),
            );
            let (_, _, _, book, _, _) = codex::get_contribution_info(&entry);
            assert!(book == codex::book_genesis(), 0);
            transfer::public_transfer(entry, USER);
            ts::return_shared(state);
        };

        // Test level 2 -> Awakening
        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);
            let entry = codex::add_level_up_contribution(
                &mut state,
                object::id_from_address(@0x2),
                0, 2, b"h2", &clock, ts::ctx(&mut scenario),
            );
            let (_, _, _, book, _, _) = codex::get_contribution_info(&entry);
            assert!(book == codex::book_awakening(), 1);
            transfer::public_transfer(entry, USER);
            ts::return_shared(state);
        };

        // Test level 4 -> Flowering
        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);
            let entry = codex::add_level_up_contribution(
                &mut state,
                object::id_from_address(@0x3),
                0, 4, b"h3", &clock, ts::ctx(&mut scenario),
            );
            let (_, _, _, book, _, _) = codex::get_contribution_info(&entry);
            assert!(book == codex::book_flowering(), 2);
            transfer::public_transfer(entry, USER);
            ts::return_shared(state);
        };

        // Test level 6 -> Illumination
        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);
            let entry = codex::add_level_up_contribution(
                &mut state,
                object::id_from_address(@0x4),
                0, 6, b"h4", &clock, ts::ctx(&mut scenario),
            );
            let (_, _, _, book, _, _) = codex::get_contribution_info(&entry);
            assert!(book == codex::book_illumination(), 3);
            transfer::public_transfer(entry, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Mutation Contribution Tests =====

    #[test]
    fun test_add_mutation_contribution() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);
            let guardian_id = object::id_from_address(@0x456);

            let entry = codex::add_mutation_contribution(
                &mut state,
                guardian_id,
                2, // IGNIS lineage
                3, // level 3
                b"mutation_hash",
                &clock,
                ts::ctx(&mut scenario),
            );

            let (gid, lineage, ctype, book, reward, _) =
                codex::get_contribution_info(&entry);

            assert!(gid == guardian_id, 0);
            assert!(lineage == 2, 1);
            assert!(ctype == codex::contribution_mutation(), 2);
            assert!(book == codex::book_awakening(), 3);
            assert!(reward == codex::reward_mutation(), 4);

            transfer::public_transfer(entry, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Death Contribution Tests =====

    #[test]
    fun test_add_death_contribution() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);
            let guardian_id = object::id_from_address(@0x789);

            let entry = codex::add_death_contribution(
                &mut state,
                guardian_id,
                4, // AMARU lineage
                5, // level 5
                b"final_words_hash",
                &clock,
                ts::ctx(&mut scenario),
            );

            let (gid, lineage, ctype, book, reward, _) =
                codex::get_contribution_info(&entry);

            assert!(gid == guardian_id, 0);
            assert!(lineage == 4, 1);
            assert!(ctype == codex::contribution_death(), 2);
            // Death always goes to Illumination book
            assert!(book == codex::book_illumination(), 3);
            assert!(reward == codex::reward_death(), 4);

            transfer::public_transfer(entry, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    fun test_death_contribution_bypasses_accepting_check() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        // Disable contributions
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<CodexAdminCap>(&scenario);
            let mut state = ts::take_shared<CodexState>(&scenario);

            codex::toggle_contributions(&admin_cap, &mut state, false);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        // Death contribution should still work (final words are always accepted)
        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);

            let entry = codex::add_death_contribution(
                &mut state,
                object::id_from_address(@0xDEAD),
                0, 6, b"goodbye", &clock, ts::ctx(&mut scenario),
            );

            transfer::public_transfer(entry, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Reflection Contribution Tests =====

    #[test]
    fun test_add_reflection_contribution() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);
            let guardian_id = object::id_from_address(@0xABC);

            let entry = codex::add_reflection_contribution(
                &mut state,
                guardian_id,
                3, // LOTUS lineage
                2, // level 2
                b"reflection_hash",
                &clock,
                ts::ctx(&mut scenario),
            );

            let (gid, lineage, ctype, book, reward, _) =
                codex::get_contribution_info(&entry);

            assert!(gid == guardian_id, 0);
            assert!(lineage == 3, 1);
            assert!(ctype == codex::contribution_reflection(), 2);
            assert!(book == codex::book_awakening(), 3);
            assert!(reward == codex::reward_reflection(), 4);

            transfer::public_transfer(entry, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Synthesis Tests =====

    #[test]
    fun test_mark_synthesized() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        // Create a contribution
        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);

            let entry = codex::add_level_up_contribution(
                &mut state,
                object::id_from_address(@0x111),
                0, 1, b"content", &clock, ts::ctx(&mut scenario),
            );

            transfer::public_transfer(entry, USER);
            ts::return_shared(state);
        };

        // Mark as synthesized by admin
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<CodexAdminCap>(&scenario);
            let mut state = ts::take_shared<CodexState>(&scenario);
            let mut entry = ts::take_from_address<ContributionEntry>(&scenario, USER);

            let (_, _, _, _, _, synthesized_before) = codex::get_contribution_info(&entry);
            assert!(!synthesized_before, 0);

            codex::mark_synthesized(
                &admin_cap,
                &mut state,
                &mut entry,
                b"synthesis_hash",
            );

            let (_, _, _, _, _, synthesized_after) = codex::get_contribution_info(&entry);
            assert!(synthesized_after, 1);

            let syntheses = codex::get_syntheses_count(&state);
            assert!(syntheses == 1, 2);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
            transfer::public_transfer(entry, USER);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Chapter Tests =====

    #[test]
    fun test_create_chapter() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<CodexAdminCap>(&scenario);

            let chapter = codex::create_chapter(
                &admin_cap,
                1, // chapter number
                codex::book_genesis(),
                0, // ALTUS lineage focus
                b"chapter_title_hash",
                ts::ctx(&mut scenario),
            );

            let (num, book, lineage, count, is_open) = codex::get_chapter_info(&chapter);

            assert!(num == 1, 0);
            assert!(book == codex::book_genesis(), 1);
            assert!(lineage == 0, 2);
            assert!(count == 0, 3);
            assert!(is_open, 4);

            transfer::public_transfer(chapter, ADMIN);
            ts::return_to_sender(&scenario, admin_cap);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_toggle_chapter() {
        let mut scenario = setup_test();

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<CodexAdminCap>(&scenario);

            let mut chapter = codex::create_chapter(
                &admin_cap,
                1,
                codex::book_genesis(),
                255, // general focus
                b"title",
                ts::ctx(&mut scenario),
            );

            // Chapter starts open
            let (_, _, _, _, is_open) = codex::get_chapter_info(&chapter);
            assert!(is_open, 0);

            // Close chapter
            codex::toggle_chapter(&admin_cap, &mut chapter, false);
            let (_, _, _, _, is_open) = codex::get_chapter_info(&chapter);
            assert!(!is_open, 1);

            // Reopen chapter
            codex::toggle_chapter(&admin_cap, &mut chapter, true);
            let (_, _, _, _, is_open) = codex::get_chapter_info(&chapter);
            assert!(is_open, 2);

            transfer::public_transfer(chapter, ADMIN);
            ts::return_to_sender(&scenario, admin_cap);
        };

        ts::end(scenario);
    }

    // ===== Admin Control Tests =====

    #[test]
    fun test_toggle_contributions() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<CodexAdminCap>(&scenario);
            let mut state = ts::take_shared<CodexState>(&scenario);

            codex::toggle_contributions(&admin_cap, &mut state, false);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = codex::ENotAuthorized)]
    fun test_level_up_fails_when_contributions_disabled() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        // Disable contributions
        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<CodexAdminCap>(&scenario);
            let mut state = ts::take_shared<CodexState>(&scenario);

            codex::toggle_contributions(&admin_cap, &mut state, false);

            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(state);
        };

        // Try to add contribution - should fail
        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);

            let entry = codex::add_level_up_contribution(
                &mut state,
                object::id_from_address(@0x1),
                0, 1, b"hash", &clock, ts::ctx(&mut scenario),
            );

            transfer::public_transfer(entry, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    // ===== Constants Access Tests =====

    #[test]
    fun test_contribution_type_constants() {
        assert!(codex::contribution_level_up() == 0, 0);
        assert!(codex::contribution_mutation() == 1, 1);
        assert!(codex::contribution_death() == 2, 2);
        assert!(codex::contribution_reflection() == 3, 3);
        assert!(codex::contribution_ai_synthesis() == 4, 4);
    }

    #[test]
    fun test_book_constants() {
        assert!(codex::book_genesis() == 1, 0);
        assert!(codex::book_awakening() == 2, 1);
        assert!(codex::book_flowering() == 3, 2);
        assert!(codex::book_illumination() == 4, 3);
    }

    #[test]
    fun test_reward_constants() {
        assert!(codex::reward_level_up() == 10, 0);
        assert!(codex::reward_mutation() == 25, 1);
        assert!(codex::reward_death() == 100, 2);
        assert!(codex::reward_reflection() == 5, 3);
    }

    #[test]
    fun test_get_book_name() {
        assert!(codex::get_book_name(1) == b"Genesis", 0);
        assert!(codex::get_book_name(2) == b"Awakening", 1);
        assert!(codex::get_book_name(3) == b"Flowering", 2);
        assert!(codex::get_book_name(4) == b"Illumination", 3);
    }

    #[test]
    fun test_get_contribution_type_name() {
        assert!(codex::get_contribution_type_name(0) == b"Level Up", 0);
        assert!(codex::get_contribution_type_name(1) == b"Mutation", 1);
        assert!(codex::get_contribution_type_name(2) == b"Final Words", 2);
        assert!(codex::get_contribution_type_name(3) == b"Reflection", 3);
        assert!(codex::get_contribution_type_name(4) == b"AI Synthesis", 4);
    }

    // ===== Multiple Contributions Test =====

    #[test]
    fun test_multiple_contributions_across_books() {
        let mut scenario = setup_test();
        let clock = get_clock(&mut scenario);

        ts::next_tx(&mut scenario, USER);
        {
            let mut state = ts::take_shared<CodexState>(&scenario);

            // Level 1 -> Genesis
            let e1 = codex::add_level_up_contribution(
                &mut state, object::id_from_address(@0x1),
                0, 1, b"h1", &clock, ts::ctx(&mut scenario),
            );

            // Level 3 -> Awakening
            let e2 = codex::add_mutation_contribution(
                &mut state, object::id_from_address(@0x2),
                1, 3, b"h2", &clock, ts::ctx(&mut scenario),
            );

            // Level 5 -> Flowering
            let e3 = codex::add_reflection_contribution(
                &mut state, object::id_from_address(@0x3),
                2, 5, b"h3", &clock, ts::ctx(&mut scenario),
            );

            // Death -> Illumination
            let e4 = codex::add_death_contribution(
                &mut state, object::id_from_address(@0x4),
                3, 6, b"h4", &clock, ts::ctx(&mut scenario),
            );

            let (total, genesis, awakening, flowering, illumination, rewards) =
                codex::get_state_stats(&state);

            assert!(total == 4, 0);
            assert!(genesis == 1, 1);
            assert!(awakening == 1, 2);
            assert!(flowering == 1, 3);
            assert!(illumination == 1, 4);

            // Total rewards: 10 + 25 + 5 + 100 = 140
            assert!(rewards == 140, 5);

            transfer::public_transfer(e1, USER);
            transfer::public_transfer(e2, USER);
            transfer::public_transfer(e3, USER);
            transfer::public_transfer(e4, USER);
            ts::return_shared(state);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }
}
