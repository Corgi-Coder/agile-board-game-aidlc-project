# Code plan: Increment 6, stress causes mistakes

## Summary

- Builds: hidden mistakes in cards that someone stressed worked on, the message that names them, and the new row "Mistakes made under stress"
- Touches: `js/engine.js`, `js/view.js`, `index.html`, a new `tests/stress.test.js`, and some existing tests
- Tests: about 20 new automated tests, all existing ones kept (some updated, as listed below), 200 games compared with Increment 5, and a check in the browser

## What this plan follows

- `inception/requirements-analysis/requirements.md`: what to build, and how each point is checked (FR26, FR27, NFR40 to NFR47)
- `construction/functional-design/`: the exact rules, steps and words, with the four fixes you approved

## How it is built

| File | What changes |
|---|---|
| `js/engine.js` | Draws the sensitive cards, remembers who was stressed while building, makes the hidden mistake, keeps 1 point in the morning, and counts the mistakes of a round |
| `js/view.js` | The new sentence in the message, and the eleventh row |
| `index.html` | One sentence in "How to play" |

`js/page.js`, `js/faces.js` and `css/styles.css` should not need to change.

**What the game remembers**

| Item | Fields | Asked for by |
|---|---|---|
| Setup | `stressIsOn`: off only in tests, for all three rounds | NFR43, BR18.6 |
| Card | `isSensitive`: drawn before play. The setup marks its cards with it | FR26.1 |
| Card | `stressedBuilders`: who did Dev work on it while stressed, in order | FR26.2, FR27.1 |
| Defect | `isFromStress` | FR26.3, FR27.1 |
| Result of a round | `stressDefectsMade` and `stressDefectsFound` | FR27.2 |

- **Same seed, same game:** the sensitive cards come from random numbers of their own, made from the seed. Everything drawn before stays the same. (NFR43)
- **Only words that may tell:** the sentence about stress is made only when testing finds a stress mistake. Nothing else on the board reads the new fields. (FR27.4)

## Steps

In each "Red" step the tests are written first, run, and their failure is written down below. In each "Green" step the code is written until they pass. "Refactor" tidies up with the whole suite passing. There are no user stories, so each step names its requirements.

**Before any code changes**

- [x] Step 1: Run the first command in `unit-test-instructions.md`, and confirm that all existing tests pass
- [x] Step 2: Save the results of 200 games from the unchanged code, with all rules on and the stressed days included, in a new file, `tests/saved-results-5.json`. Add a test that compares with it, and see it pass. The three older files are not touched. (NFR43)

**The rules**

- [x] Step 3: Red: tests for the draw: exactly 10 sensitive cards in each of 200 games, 2 in each fifth, none with a planned defect, the same for the same seed and in all three rounds, the urgent card in 40% to 60% of the games where it has no planned defect, and none with stress or all trouble switched off (FR26.1, NFR40)
- [x] Step 4: Red: tests for each example in the design, on small hand-made boards, and for a planned defect, a card that is taken over, a card that goes back, and the urgent card (FR26.2 to FR26.5)
- [x] Step 5: Red: a test of someone who holds 8 cards and is handed a ninth in the morning: they start with 1 point and can finish something. The random-moves test runs with stress on (NFR44)
- [x] Step 6: Red: tests for the counts: made and found, fixed ones, and cards that left the board (FR27.2, FR27.3)
- [x] Step 7: Green: `js/engine.js`
- [x] Step 8: Refactor

**The balance**

- [x] Step 9: Add to the balance report, for each round: mistakes made and found under stress, and the value with and without the rule. Check that every balance check passes, and that the figures match the design (NFR41, NFR42)

**The words**

- [x] Step 10: Red: tests for the message with one, two and three stressed people, with a helper, and for a planned defect in a card that someone stressed worked on (FR27.1)
- [x] Step 11: Red: tests for the new row, its place, its words and each kind of value, and for the sentence in "How to play" (FR27.2, FR27.5)
- [x] Step 12: Red: a test that a sensitive card, and one with a hidden mistake, look exactly like an ordinary card in everything the board shows (FR27.4)
- [x] Step 13: Green: `js/view.js` and `index.html`
- [x] Step 14: Refactor, then run the whole suite

**Finish**

- [x] Step 15: Check in the browser at 940 by 640 and 1280 by 720 pixels, and once from disk: both tables with eleven rows and the longest message can be read, nothing is cut off and nothing scrolls sideways (NFR45, NFR46)
- [x] Step 16: Record what was built, and link each requirement to its code or test

## Existing tests that change

| Test | Why |
|---|---|
| The comparisons with Increments 3 and 4, in `unchanged-rules.test.js` | They run with stress switched off. The saved files stay as they are. (NFR43) |
| How often people are stressed and relaxed, in `faces.test.js` | It compares with the figures of Increment 5, so it runs with stress switched off |
| The announcement at the end of a round, in `view.test.js` | Its example game now delivers 1 card. The test expects "1 cards", so it will be written to work for any number |
| The number and order of rows, in `view.test.js` | Eleven rows instead of ten. (FR27.2) |
| The figures of a round, in `engine.test.js` | It gets the two new counts. (FR27.2) |

No old rule is dropped from the tests. If another existing test fails, it is reported and not quietly edited.

## Not covered by automated tests

- **Layout.** Testing this automatically would need a new package. Step 15 and the next stage check it in the browser.
- **Whether players see that stress causes mistakes (NFR47).** Only you can answer that, by playing.

## Test-first record

Filled in during the build: for each Red step, which tests failed and why.

**Before any code changed (steps 1 and 2).** All 391 existing tests passed. `tests/saved-results-5.json` was then made from the unchanged code, and the test that compares with it passed at once, as it should.

**Steps 3 to 6.** `node --test tests/stress.test.js`: 24 tests, 1 passed, 23 failed. The game does not draw sensitive cards yet, a card remembers nobody, nobody gets a point back in the morning, and a round has no counts. The one that passed checks that no point is given back with stress switched off, which is how it already was.

- Step 3, the draw: 4 tests, all failed
- Step 4, the examples and special cases: 15 tests, all failed
- Step 5, the ninth card: 2 tests, 1 failed. The random-moves test passed already, and has to stay so once stress is on
- Step 6, the counts: 3 tests, all failed

```
✖ FR26.1 every deck has exactly 10 sensitive cards, two in each fifth, and none with a planned defect
  AssertionError: Seed 1  actual: []  expected: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]
✖ FR26.2 FR26.3 someone who finished another card first the same day does make one, with only this card left
  AssertionError: actual: undefined  expected: ['sam']
✖ NFR44 someone who holds 8 cards and is handed a ninth in the morning starts with 1 point, and can finish something
  AssertionError: actual: [6, 0, 6, 6]  expected: [6, 1, 6, 6]
✖ FR27.2 the counts of a round are the mistakes made under stress, and those that testing found, fixed or not
  AssertionError: actual: [undefined, undefined, 0]  expected: [0, 0, 0]
```

The existing test of the figures of a round, in `tests/engine.test.js`, now expects the two new counts. It failed too, because they were missing.

**Steps 7 and 8.** All 24 new tests passed. Of all 416 tests, only two existing ones failed, both on the list above: how often people are stressed, and the announcement at the end of a round. They were changed as the list says.

**Step 9.** All 417 tests passed, with every balance limit as it was. Over 200 games the figures are those of the design. This report has no Red step, because it informs and is not a line to pass or fail.

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Value without the rule | 8.68 coins | 22.65 coins | 26.43 coins |
| Value with the rule | 7.75 coins | 21.75 coins | 25.98 coins |
| Mistakes made under stress | 3 | 2 | 1 |
| Of those, found by testing | 1 | 2 | 1 |
| Games without any such mistake | 4 | 33 | 71 |
| Games where testing found none | 68 | 39 | 73 |

**Steps 10 to 12.** `node --test tests/stress.test.js tests/view.test.js tests/page-files.test.js`: 7 tests failed: 4 of the 8 new ones, and the 3 existing ones that count or list the rows.

- Step 10, the message: 3 tests, 2 failed. The one for a planned defect passed already, because that message must stay as it is
- Step 11, the row and "How to play": 2 new tests, both failed, and the 3 existing ones on the rows
- Step 12, nothing gives it away: 3 tests, all passed at once. Nothing on the board reads the new fields yet, so these tests cannot fail first. They guard that it stays so

```
✖ FR27.1 when testing finds a mistake from stress, the message names everyone who was stressed, and a helper alone
  actual:   'Tess found a defect in Card 1. Sam took it into Dev. Dev was finished 3 days ago. ...'
  expected: 'Tess found a defect in Card 1. Sam took it into Dev. Sam was stressed while working on it. Dev was finished 3 days ago. ...'
✖ FR27.2 the new row comes just below the stressed days, with its own words and one kind of value for each case
  AssertionError: actual: [10, undefined]  expected: [11, 'Stressed days']
✖ FR27.5 "How to play" says right after the line about the faces that stressed people make more mistakes
  AssertionError: The input did not match the regular expression
✖ FR7.1 every figure on the end screen is explained with the coffee shop
  AssertionError: 10 !== 11
```

**Step 13.** All 8 new tests passed, and so did the 3 existing ones on the rows. Of all 425 tests, 424 passed and 1 failed: an existing test that is not on the list above by name. It is reported and was not edited.

```
✖ FR22.5 the three new figures have their own hint and coffee shop example
  It picks "Work wasted on unwanted cards" as the row with index 7. The new row above it moved it to index 8.
```

**Step 14.** The code is tidied up, and nothing else fails. The step stays open until that one test is settled.

**Step 14.** One more existing test failed: `FR22.5 the three new figures have their own hint and coffee shop example` picks rows by position, and the new row moves "Work wasted on unwanted cards" down by one. It is part of "The number and order of rows" above. Only the position changed, from 7 to 8. After that all 425 tests passed.

**Step 15.** Twelve games in the browser at each size, three rounds from disk, and the longest message that can exist. The results are in `code-summary.md`.

## Left as they are

`README.md`, `LICENSE`, `docs/feedback.md`, `docs/game-rules.md`, `docs/increments.md`, `docs/initial-request.md`, `docs/carried-over-decisions.md`, `.gitignore`, `.gitattributes` and `.nojekyll` are not changed by the build. Nothing is committed, merged or published until you ask.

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
