# Code plan: Increment 5, look and feel

## Summary

- Builds: the purple colours on every screen, eight drawn animals with three moods, and the shorter words on the cards
- Touches: a new `js/faces.js`, `js/engine.js`, `js/view.js`, `js/page.js`, `css/styles.css`, `index.html`, and the tests. The five approved fixes go into the design first
- Tests: about 35 new automated tests, all existing ones kept (some updated, as listed below), 200 games compared with Increment 4, and a check in the browser

## What this plan follows

- `inception/requirements-analysis/requirements.md`: what to build, and how each point is checked (FR23 to FR25, NFR34 to NFR39)
- `inception/refined-mockups/`: the approved drawing and its four documents, with the five fixes you approved (R-01 to R-05)

## How it is built

| File | What changes |
|---|---|
| `js/engine.js` | Draws four animals for a new game, and remembers for each person whether they had time to spare and how yesterday ended |
| `js/faces.js` (new) | The shapes of the eight animals and the three moods, taken from the approved drawing |
| `js/view.js` | The mood of a person with its words, and the shorter words on a card with the full ones for screen readers |
| `js/page.js` | Draws the faces beside the people and the names on the cards |
| `css/styles.css` | The new colours, each named in one place, and the new layout of a person and of a name on a card |
| `index.html` | Loads `js/faces.js`, explains the faces in "How to play", and has the round shape that every face is cut to |

**What the game remembers**

| Item | Fields | Asked for by |
|---|---|---|
| Game | `animals`: one name for each person, kept for all three rounds | FR24.2, FR24.3 |
| A person's day | `hadTimeToSpare`: they stopped with at least one point left and nothing useful to do | FR25.1, R-01 |
| A person's day | `yesterday`: how many extra cards they held, and whether they had time to spare. Empty on day 1 | FR25.7 |

- **Same seed, same game:** the animals come from the seed, but from a series of random numbers of their own. No card, move or result changes. (FR24.2, NFR34)
- **Time to spare:** it is decided when someone passes. For a player who ends the day without passing, it is decided when "End day" is pressed, before the teammates play. It asks the same question for everyone: would the habits of a teammate still find something to do? (R-01)
- **Moods are only shown.** No rule of the game reads them.

## Steps

In each "Red" step the tests are written first, run, and their failure is written down below. In each "Green" step the code is written until they pass. "Refactor" tidies up with the whole suite passing. There are no user stories, so each step names its requirements.

**Before any code changes**

- [x] Step 1: Put the five approved fixes in `requirements.md`, the design documents and `mockup.html`: when the coffee shows (R-01), the animals' own colours as an exception (R-02), stressed for the rest of the day (R-03), almost black labels (R-04), and hidden full words for screen readers (R-05)
- [x] Step 2: Run the first command in `unit-test-instructions.md`, and confirm that all existing tests pass
- [x] Step 3: Save the results of 200 games from the unchanged code, with all rules on, in a new file, `tests/saved-results-4.json`. Add a test that compares with it, and see it pass. The two older files are not touched. (NFR34)

**What the game remembers**

- [x] Step 4: Red: tests for four different animals in each of 200 games, all eight used for every person, the same for the same seed and in all three rounds (FR24.2, FR24.3)
- [x] Step 5: Red: tests for time to spare: passing with nothing useful left, with work left, and with no points left; ending the day without passing; teammates who stop; yesterday kept overnight and empty on day 1; the same test in every round (FR25.1, FR25.3, FR25.7)
- [x] Step 6: Green: the animals and the two new fields in `js/engine.js`
- [x] Step 7: Refactor

**The drawings**

- [x] Step 8: Red: tests that all eight animals can be drawn in all three moods, that the names match those in the engine, that no two animals and no two moods of one animal have the same shapes, and that the red ring uses the game's named red (FR24.1, FR24.6, NFR37)
- [x] Step 9: Green: `js/faces.js`
- [x] Step 10: Refactor

**Moods and words**

- [x] Step 11: Red: tests for each line of the table of moods, for staying stressed all day after switching, for yesterday's mood until someone acts, and for the words that go with each mood (FR25.1 to FR25.4, FR25.7)
- [x] Step 12: Red: tests for the shorter words on cards, for "Needs card 3" on the top edge with the points left below, and for the full words for screen readers (FR24.7)
- [x] Step 13: Green: `js/view.js`
- [x] Step 14: Refactor

**The page**

- [x] Step 15: Red: tests that every person has a large face, that every name on a card has a small one with the same animal and mood, that a card without a name has none, that a face changes as soon as someone takes a second card, that screen readers skip the faces, and that "How to play" explains them (FR24.4, FR24.5, FR25.2, FR25.5, FR25.6)
- [x] Step 16: Red: tests that every colour is named in one place, that none of the replaced colours is left, that waiting, problem, rework, urgent and tagged cards keep their edges and bands, that the coins keep their gold, that text has enough contrast, and that no face moves by itself (FR23.2 to FR23.5, NFR37, NFR38)
- [x] Step 17: Green: `js/page.js`, `css/styles.css` and `index.html`
- [x] Step 18: Refactor, then run the whole suite

**Finish**

- [x] Step 19: Check all screens in the browser at 940 by 640 and 1280 by 720 pixels, and once from disk. Measure many boards against Increment 4: no card and no person is taller, also with three names on a card, nothing is cut off or covered, and nothing scrolls sideways. Check the keyboard and the contrast (FR23.1, NFR35 to NFR38)
- [x] Step 20: Record what was built, and link each requirement to its code or test

## Existing tests that change

| Test | Why |
|---|---|
| The words on a card, in `view.test.js` | "3 left" instead of "3 points left", and so on. The full words are still checked, as those for screen readers. (FR24.7) |
| "Needs card 1" in "Doing", in `view.test.js` | It moves to the top edge. (FR24.7) |
| What is shown for a person, in `view.test.js` | The mood is added. (FR25.4) |
| The list of scripts, in `page-files.test.js` | One file more. (FR24.1) |
| The dark band of the urgent card, in `page-files.test.js` | Its colour gets a name of its own. The contrast stays. (R-04) |
| The stand-in for the browser, in `page.test.js` | It must know the new file and the drawings. |

No old rule is dropped from the tests. If another existing test fails, it is reported and not quietly edited.

## Not covered by automated tests

- **Layout and looks.** Testing these automatically would need a new package. Step 19 and the next stage check them in the browser.
- **Whether it is nicer, and tells you more (NFR39).** Only you can answer that, by playing. I will also ask then whether the shorter words are clear enough.

## Test-first record

Filled in during the build: for each Red step, which tests failed and why.

**Before any code changed (steps 2 and 3).** All 328 existing tests passed. `tests/saved-results-4.json` was then made from the unchanged code, and the test that compares with it passed at once, as it should.

**Steps 4 and 5.** `node --test tests/faces.test.js`: 11 tests, 0 passed, 11 failed. The game has no animals yet, and a person's day has neither of the new fields.

```
✖ FR24.2 in 200 games no two people share an animal, and every person gets each of the eight
  AssertionError: Expected values to be strictly equal:  0 !== 8
✖ FR24.3 people keep their animal for all three rounds
  AssertionError: Expected values to be strictly equal:  0 !== 4
✖ FR25.1 someone who passes with points left and nothing useful to do had time to spare
  AssertionError: actual: undefined, expected: false
```

**Steps 6 and 7.** 11 of these 11 pass. One new test had a wrong figure of mine: after both developers took a card, no card is left in Analysis, not one. The figure was corrected. What the test proves is the same.

**Step 8.** `node --test tests/faces.test.js`: the file could not start, because there are no drawings yet. With that one line set aside, the 11 older tests passed and the 6 new ones failed.

```
Error: Cannot find module '../js/faces.js'
✖ FR24.1 there is a drawing for exactly the eight animals that the game draws from
✖ FR24.1 FR25.1 every animal can be drawn in all three moods, from complete shapes
✖ FR24.6 no two animals have the same shapes, whatever their colours
✖ NFR37 no two moods of one animal have the same shapes, whatever their colours
```

**Steps 9 and 10.** All 346 tests passed. A comparison outside the project showed that the new file draws exactly what the approved drawing draws, for all 24 faces.

**Steps 11 and 12.** `node --test tests/faces.test.js tests/view.test.js`: 116 tests, 96 passed, 20 failed: 11 on the moods, 3 new ones on the shorter words, and 6 existing ones that the list above names.

```
✖ FR25.1 FR25.2 FR25.4 someone who takes a second card is stressed at once, and the words say how many cards
  TypeError: view.describeMood is not a function
✖ FR24.7 a card in Doing shows its points left and its people in short, and has the full words too
  TypeError: people.map is not a function
✖ FR3.1 a person shows their specialty, capacity left, switching time and turn
  -   mood: 'happy',  -   moodWords: null,
✖ FR18.1 in round 1 a waiting card keeps its own line and gets a tag, and so does one stuck in Dev
```

**Steps 13 and 14.** All 360 tests passed. Over 200 games people are stressed on 44, 34 and 14% of their days, and relaxed on 0, 0 and 5%, as in `requirements.md`.

**Step 15.** `node --test tests/page.test.js`: 16 tests, 10 passed, 6 failed. The seventh new test, on words that are the same in short and in full, passed already, and guards that it stays so.

```
✖ FR24.3 FR24.4 every person has a large face with their own animal, in every round
  AssertionError: Expected values to be strictly equal:  0 !== 1
✖ FR24.7 on a card the short words are seen, and the full words are heard once
  AssertionError: The input did not match /^\d left Amir$/. Input: '4 left [object Object]'
```

**Step 16.** `node --test tests/page-files.test.js`: 32 tests, 21 passed, 11 failed: 9 new ones, and the 2 existing ones on the list of scripts and the band of the urgent card. The new tests that passed already guard what must not change (stripes, coins) and that no face moves.

```
✖ FR23.1 FR23.4 the game has exactly the approved colours, and the coins keep their gold
  AssertionError: Expected values to be strictly deep-equal
✖ FR23.2 none of the replaced colours is left
  AssertionError: #1d2733
✖ FR22.1 FR22.2 NFR32 a coin has an edge and the urgent card a dark band, so neither needs colour
  AssertionError: The input did not match /background: var\(--label\);/. Input: ... background: var(--ink);
✖ NFR36 a small face is held by its name and adds no height to the card
  AssertionError: .card-person has no rule
```

**Steps 17 and 18.** All 379 tests passed, with the command for all tests of this increment. One new test had first taken the name `#face-circle` for a colour, and now skips such names.

## Left as they are

`README.md`, `LICENSE`, `docs/feedback.md`, `docs/game-rules.md`, `docs/initial-request.md`, `docs/carried-over-decisions.md`, `.gitignore`, `.gitattributes` and `.nojekyll` are not changed by the build. Nothing is committed, merged or published until you ask.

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
