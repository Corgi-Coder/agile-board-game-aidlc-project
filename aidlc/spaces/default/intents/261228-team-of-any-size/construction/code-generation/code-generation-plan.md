# Code plan: Increment 8, a team of any size

## Summary

- Builds: a setup screen for 2 to 12 named people, a game that fits that team, reviews that hold back the results, a discussion timer, and four new animals
- Touches: `js/engine.js`, `js/view.js`, `js/page.js`, `js/faces.js`, `index.html`, `css/styles.css`, a new `js/timer.js`, four new test files, and some existing tests
- Tests: about 65 new automated tests, all existing ones kept (some updated, as listed below), 200 games for each team size, and a check in the browser
- Added on 2026-12-28, after you had seen it: stacks of cards on a big board, four key figures with the rest under "More details", and a better hint for 3 people

## What this plan follows

- `inception/requirements-analysis/requirements.md`: what to build, and how each point is checked (FR33 to FR36, NFR58 to NFR70)
- `construction/functional-design/`: the exact rules, steps, words and places, with the seven fixes you approved

## How it is built

| File | What changes |
|---|---|
| `js/engine.js` | Makes a team and its numbers, tidies names and finds doubles. Setups, rounds, games and tries get a team |
| `js/view.js` | Takes names from the round. New words for the setup, the hint, the two states of a review, the timer and the end of a round |
| `js/timer.js` (new) | The timer: ready, running, paused or up. It knows nothing about the page, and gets the time passed in |
| `js/faces.js` | A dog, a pig, a koala and a tiger |
| `js/page.js` | The setup screen, going back to a game, showing the results, the timer, the compact board, and shorter steps for a big team |
| `index.html`, `css/styles.css` | Places for all of these, and the compact look from 5 people on |

**How the team gets into the game**

- The team belongs to the game. Each round refers to that same team, so a corrected name shows everywhere at once.
- Every rule takes the people and the numbers from the round. The one shared team that the code uses today is no longer read by any rule.
- Without a team, everything uses the four people of today. So the saved games and the older checks of the rules keep running as they are.
- The cards of a team of 4 are drawn from the same random numbers in the same order. That is what keeps its results the same.
- A card itself says whether it is urgent. Today some words work that out from its number, 25, which is an ordinary card in a big team.
- Functions in `js/view.js` that name a person or a card always get the round. None of them falls back on the ready-made names, because then a forgotten name would go unnoticed.

**What the game remembers**

| Item | Fields | Asked for by |
|---|---|---|
| Person | `id`, `name`, and `specialties`: one, or two in a team of 2. This replaces `specialty` | FR33.2, FR33.3, FR34.3 |
| Game and Round | `team`: the same list of people in both | FR33.7, FR33.8 |
| Round | `numbers`: the deck, what can go wrong, the highest limit, and what is about the same | FR34.1, FR34.2, FR34.5, FR34.7 |
| Page only | The number of people and 12 names, whether the results are shown, and the timer | FR33.5, FR33.6, FR35.3, FR36 |

## Steps

In each "Red" step the tests are written first, run, and their failure is written down below. In each "Green" step the code is written until they pass. "Refactor" tidies up with the whole suite passing. There are no user stories, so each step names its requirements.

**Before any code changes**

- [x] Step 1: Run the first command in `unit-test-instructions.md`, and confirm that all existing tests pass

**The rules**

- [x] Step 2: Red: tests for a team: the roles and their order for all 11 sizes, ready-made names, tidying, and doubles, whatever the capitals (FR33.2 to FR33.5)
- [x] Step 3: Red: tests for the deck: the numbers for all 11 sizes, a smaller last batch, the number of the urgent card, the same setup in all three rounds, and a different animal for everyone (FR34.1, FR34.2, FR34.9, NFR59)
- [x] Step 4: Red: tests for playing: two specialties at full speed and offered first, the highest limit, about the same, and tries with this team. A corrected name shows in the round that is being played (FR33.7, FR34.3 to FR34.5, FR34.7, FR34.8)
- [x] Step 5: Green: `js/engine.js`. All saved games of a team of 4 must match, with their files and their test unchanged (NFR58)
- [x] Step 6: Refactor

**Balance and lock-ups**

- [x] Step 7: Add checks over 200 games for each size: Round 2 beats Round 1, the lowest, middle and highest limits of the hint beat Round 2, and far too high limits with 1 for Test lose. Add random moves for 2, 3, 7 and 12 people with random limits. These describe rules that exist by then, so they may pass at once (NFR60 to NFR62)

**The words**

- [x] Step 8: Red: tests for names in every message, on cards and for screen readers, also `<b>Al</b>` and `"]`. No ready-made name may appear once others were typed (FR33.8, NFR63)
- [x] Step 9: Red: tests for the hint for all 11 sizes, the note below the guess, stressed days, and the short words on small cards with the full ones for screen readers (FR34.6, FR34.7, NFR65)
- [x] Step 10: Red: tests for a review before and after the results are shown, and for the end of a round (FR35.1, FR35.2, FR35.5)
- [x] Step 11: Green: `js/view.js`
- [x] Step 12: Refactor

**The timer and the animals**

- [x] Step 13: Red: tests for the timer with a clock that the test moves: counting, a jump of the clock, pausing, continuing, resetting, running out, and three announcements (FR36.1 to FR36.3, FR36.5)
- [x] Step 14: Red: tests for 12 animals that differ in shape, each with three moods (FR34.9)
- [x] Step 15: Green: `js/timer.js` and `js/faces.js`, then refactor

**The page**

- [x] Step 16: Red: tests that click through the setup: every number of people, names that stay when the number changes, a double name, starting again with one click, and going back to a game from each screen with nothing changed but a name (FR33.1, FR33.3 to FR33.7)
- [x] Step 17: Red: tests for the review: nothing of the results is on the page before the click, everything after it, and the focus. The timer runs on over the reveal and a visit to the setup, and stops when the review is left (FR35.1 to FR35.4, FR36.4)
- [x] Step 18: Red: tests for a big team: the compact look from 5 people, the people in a row, the time for a step, and coins that fall only from cards in view (NFR65, NFR70)
- [x] Step 19: Red: tests for the files: labels and a `data-testid` for every new choice, box and button, the new script, the order of the parts, and no storage or network anywhere (NFR64, NFR67, NFR68)
- [x] Step 20: Green: `index.html`, `js/page.js` and `css/styles.css`
- [x] Step 21: Refactor, then run the whole suite

**Finish**

- [x] Step 22: Check in the browser at 940 by 640 and 1280 by 720 pixels, with 12 names of 14 characters, with 2, 3, 5, 7 and 9 people, with the keyboard only, and once from disk. Look at all 12 animals at the size on a card. Measure a try with 12 people, and a round at all four speeds with 4 and with 12 (NFR65 to NFR68, NFR70)
- [x] Step 23: Record what was built, and link each requirement to its code or test

**After you had seen it (FR34.6, FR37 and FR38)**

- [x] Step 24: Red: tests for which cards are stacked, what a stack says, opening and dragging it, its coins, the four key figures, "More details", and the hint for 3 people
- [x] Step 25: Green: `js/view.js`, `js/page.js`, `index.html` and `css/styles.css`. The rules in `js/engine.js` do not change
- [x] Step 26: Refactor, run the whole suite, and check both window sizes, the mouse, the keyboard and the pace again

## Existing tests that change

| Test | Why |
|---|---|
| Two checks of the roles, in `engine.test.js` and `view.test.js` | A person now has a list of specialties (FR34.3) |
| Calls in `view.test.js`, `stress.test.js` and `limits.test.js` to words that name a person or a card, or that depend on the size of the team | They now pass the round or the team too. What they check stays the same |
| The two checks of "Round 1 is over: …", in `view.test.js` | The message has no figures any more (FR35.5) |
| "FR24.2 in 200 games no two people share an animal…", in `faces.test.js` | There are 12 animals instead of eight (FR34.9) |
| The helpers in `page.test.js` that start a game and leave a review | They start the game on the setup screen, and show the results first, as a player must |
| Tests in `page.test.js` of what a review shows when it opens, and of "New game" | The results come after a click (FR35), and "New game" opens the setup (FR33.6) |
| The stand-in for the browser's page, in `page.test.js` | It learns about text boxes and a clock |
| The list of scripts and the order of the review, in `page-files.test.js` | There is a new script, and the review has new parts |

After you had seen it, these changed too:

| Test | Why |
|---|---|
| "FR9.2 a review shows the same figures…" in `view.test.js`, and "FR35.3…" in `team-words.test.js` | The 11 figures are now 4 and 7 (FR38.1, FR38.2) |
| "FR34.6 the hint names the team…" in `team-words.test.js` | A team of 3 is told 2 cards per specialist |
| The order of the parts of the review and the results, in `page-files.test.js` | "More details" is a new part (FR38.2) |
| Four tests with 5 or more people in `page.test.js`, and its list of what a review hides | They open the stacks first, or name the new table |

No old rule is dropped from the tests, except where the requirements changed it. If another existing test fails, it is reported and not quietly edited.

## Not covered by automated tests

- **Layout, scrolling, and the real behaviour of the keyboard.** Testing this automatically would need a new package. Step 22 and the next stage check it in the browser.
- **Whether you can set up and lead a game for a class with it (NFR69).** Only you can answer that, by playing.

## Test-first record

Filled in during the build: for each Red step, which tests failed and why.

**Before any code changed (step 1).** The first command in `unit-test-instructions.md`: 496 tests, all passed, in 5.9 seconds.

**Two existing tests that the table above does not name.** "FR20.5 in 200 games it never waits, no card waits for it, and only specialists hold it" in `plans.test.js` read the single specialty of a person, which is now a list (FR34.3): it looks the person up in their round and checks that the list has the column. "FR24.6 no two animals have the same shapes, whatever their colours" in `faces.test.js` expected 8 shapes, and there are now 12 animals (FR34.9). They were reported before anything was changed in them, and the owner approved exactly these two changes on 2026-12-27.

**The rules (steps 2 to 4).** `node --test tests/team.test.js`: 24 tests, 0 passed, 24 failed.

- Step 2: the roles and ids of all 11 sizes, ready-made names, tidying, double names and corrected names failed, because the engine could not make a team or tidy a name.
- Step 3: the numbers of the deck, the smaller last batch, the same setup in three rounds and the 12 animals failed for the same reason.
- Step 4: two specialties, the highest limit, about the same and tries with this team failed too.

```text
✖ FR33.2 for each number of people the roles are those of the table: analysts, then developers, then testers
  AssertionError: Expected values to be strictly deep-equal:
✖ FR33.3 FR33.4 names are tidied: ...
  TypeError: engine.tidyName is not a function
✖ FR34.1 FR34.2 for every size the setup has the cards and the trouble of those numbers, with one urgent request
  TypeError: engine.createTeam is not a function
```

The existing checks of the roles were changed first as well. `node --test tests/engine.test.js tests/view.test.js tests/plans.test.js tests/faces.test.js`: 252 tests, 248 passed, 4 failed: FR1.1, FR4.5 FR28.2, FR20.5 and FR24.6.

**Green (step 5).** With the changed `js/engine.js` all 24 tests of `team.test.js` pass. One of them, FR34.7, first failed because the test itself mixed up tenths and hundredths of a coin; that was corrected in the test. All saved games of a team of 4 match, and their files and `unchanged-rules.test.js` are not touched.

**Balance and lock-ups (step 7).** `node --test tests/team-balance.test.js tests/no-lock-ups.test.js`: 19 tests, 18 passed at once, because they describe rules that exist by now. 1 failed: with 3 people the bad limits did not lose from Round 2 but tied with it.

```text
ℹ 3 people, median value over 60 games: round 1 6.25, round 2 14.45, round 3 1/1/1 15.60, 2/2/2 18.02, 2/2/2 18.02, bad limits 6/6/1 14.45
✖ NFR60 NFR61 with 3 people, ...
  AssertionError: Bad limits should lose from round 2
```

No rule, number or target was changed for this. A separate count over 3000 games gives 13.35 coins with bad limits and 14.45 in Round 2, and they lose in all 15 groups of 200 games. So the first 60 games are a coincidence. The check now plays 200 games for every size instead of the 60 in this plan. NFR60 asks for at least 60. With 200 games every size passes.

**The words (steps 8 to 10).** `node --test tests/team-words.test.js`: 21 tests, 1 passed, 20 failed.

- Step 8: names in a whole game, on cards, in messages and after a correction failed, because `view.js` looked people up without their round. "Without a round, no name is made up" passed at once, because the engine already refuses that.
- Step 9: the hint, the lists of limits, the note below the guess, stressed days, small waiting cards, the rows of people and the time for a step failed.
- Step 10: the start of a review and the end of a round failed.

```text
✖ FR33.8 the names show on cards and in messages, in full for screen readers
  Error: Unknown person: undefined
✖ FR34.4 stressed days are out of 10 for each person
  AssertionError: The input did not match the regular expression /, out of 20\./
✖ FR35.1 FR35.2 a review opens with a question, the guess and the limits, and no result at all
  TypeError: view.describeReviewStart is not a function
```

**Green (step 11), then refactor.** All 21 tests of `team-words.test.js` pass. The calls in `view.test.js`, `limits.test.js` and `stress.test.js` that the table names now pass the round. The rows of the results became one list, `FIGURES`, so that a try can use their words without a round. In the whole suite only three tests about the animals failed at this point (FR24.1, FR24.2 and FR24.6), as expected before step 15, and the tests of the page, which step 16 starts from.

**The timer and the animals (steps 13 and 14).** `node --test tests/timer.test.js`: the whole file failed, because there was no timer. `node --test tests/faces.test.js`: 37 tests, 34 passed, 3 failed: FR24.1, FR24.6 and the new FR34.9.

```text
✖ tests\timer.test.js
  Error: Cannot find module '../js/timer.js'
✖ FR34.9 the dog, the pig, the koala and the tiger share no part of their head with another animal but in colour
  Error: Unknown animal: dog
```

**Green for the timer and the animals (step 15).** All tests of `timer.test.js` and `faces.test.js` pass.

**The page (steps 16 to 19).** `node --test tests/page.test.js tests/page-files.test.js`: 114 tests, 39 passed, 75 failed.

- Steps 16 to 18: all 65 tests that open the page failed at once, the new and the old ones alike, because the page still made its lists of limits before there was a game with a team. The stand-in for the browser had already learned about text boxes, a clock and falling coins.
- Step 19: 10 tests of the files failed. The one that looks for storage and network calls (NFR64) passed at once, because there never were any.

```text
✖ FR33.1 FR33.3 the page opens with the setup: 4 people with ready-made names, and nothing of a game
  TypeError: Cannot destructure property 'numbers' of 'undefined' as it is undefined.
✖ FR9.1 FR9.4 FR35.1 the review has its timer, question and guess, then its figures, ...
  AssertionError: review-timer is missing
✖ FR36.3 "Time is up" is white on red
  AssertionError: .time-is-up has no rule
```

**Green for the page (step 20).** `node --test tests/page.test.js tests/page-files.test.js`: 114 tests, 114 passed. On the way, two of the new tests were corrected, not weakened. One forgot to put the focus on "Reset" before pressing it. The other needed the stand-in to find one part of a card.

**One more test, found while looking at the page.** A browser forgets how far a board was scrolled once its screen is hidden, so going back to a game would show another part of a big board (FR33.7). The test failed first (`actual: 0, expected: 150`), and passes since the page puts it back.

**Refactor and the whole suite (step 21).** The second command in `unit-test-instructions.md`: 606 tests, 606 passed, none skipped, in about 24 seconds. The saved games of a team of 4 match, with their files and their test unchanged.

**Step 22.** The check with real keys in the browser found two things that the tests had missed. Enter in a name box went back to the game, and the same key press then pressed "New game", which opened the setup again. Coins that were still falling went on over the next screen. The tests came first: `node --test tests/page.test.js`: 68 tests, 66 passed, 2 failed (`actual: false, expected: true` and `actual: 30, expected: 0`). With the fixes in `js/page.js` the whole suite has 607 tests, and all pass. What else was checked is in `code-summary.md`.

**Stacks and key figures (step 24).** `node --test tests/stacks.test.js tests/page.test.js tests/page-files.test.js tests/view.test.js tests/team-words.test.js`: 244 tests, 220 passed, 24 failed.

```text
✖ FR37.4 a stack says its cards, what they share, their coins and its first card
  TypeError: view.describePiles is not a function
✖ FR38.1 FR38.2 four figures come first, the other seven are apart, and none is dropped
  TypeError: Cannot read properties of undefined (reading 'rounds')
✖ FR34.6 the hint names the team, for every size
  AssertionError: Expected values to be strictly equal:
```

**Green (steps 25 and 26).** All pass. Two things in the new tests were corrected: a blocked and a faulty card made by hand lacked the state that the game gives them, and a batch leaves out the word "left", because it did not fit in a narrow list. The whole suite: 625 tests, 625 passed.

**After your approval, five small points of the review.** The tests came first: `node --test tests/stacks.test.js tests/page.test.js tests/view.test.js`: 179 tests, 170 passed, 9 failed, because stacks had no full name, the questions had no note, and a card named in a message stayed in its stack.

- A stack now has a full name for screen readers, such as "Backlog, 8 cards, 3 coins each at first". No two on a board sound the same.
- The test of a new round now opens the Done stack, and another one checks that every stack has a real button.
- Below the questions for the group, a note names the figures that are under "More details".
- A card that a message names, as in "Start card 37 first", stands outside its stack.
- The steps above are ticked. All were done.

## Left as they are

`README.md`, `LICENSE`, `docs/feedback.md`, `docs/game-rules.md`, `docs/initial-request.md`, `docs/carried-over-decisions.md`, `.gitignore`, `.gitattributes` and `.nojekyll` are not changed by the build. `docs/increments.md` has the notes you asked for: the stacks and key figures, and the messy stack as an idea for later. Nothing is committed, merged or published until you ask.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "tdd",
  "source": "project",
  "ordering": "For each requirement, write a failing test first, then the code that makes it pass, then run the whole suite and keep it green.",
  "scope": "small-rules-increment",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "project",
      "text": "- **Methodology**: tdd\n- **Ordering**: For each requirement, write a failing test first, then the code\n  that makes it pass, then run the whole suite and keep it green.\n- Game engine tests run with `node --test`. Randomness is passed in.\n- The balance check in `docs/increments.md` is part of the suite.\n- No coverage floor in Increment 1.\n- Done means the full suite passes and the owner has played the increment."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "tdd",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - Red: write the failing tests and record the failing command output.",
      "Data model / database behavior - Green: implement only enough behavior to pass.",
      "Data model / database behavior - Refactor: improve the implementation while tests stay green.",
      "Repository / data access - Red: write the failing tests and record the failing command output.",
      "Repository / data access - Green: implement only enough behavior to pass.",
      "Repository / data access - Refactor: improve the implementation while tests stay green.",
      "Business logic - Red: write the failing tests and record the failing command output.",
      "Business logic - Green: implement only enough behavior to pass.",
      "Business logic - Refactor: improve the implementation while tests stay green.",
      "API / endpoint - Red: write the failing tests and record the failing command output.",
      "API / endpoint - Green: implement only enough behavior to pass.",
      "API / endpoint - Refactor: improve the implementation while tests stay green.",
      "Frontend behavior - Red: write the failing tests and record the failing command output.",
      "Frontend behavior - Green: implement only enough behavior to pass.",
      "Frontend behavior - Refactor: improve the implementation while tests stay green.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:e06800669b6f7ff74acbbecd56c4817e1b4f98711032b446bda88d595a68cfa6",
  "contract_sha256": "sha256:d74d41df84700d979426fdf898c7f9b1dd79ddb0535eb161f52fe2f8d616faa1"
}
```
