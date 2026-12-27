# Code plan: Increment 7, find the limits yourself

## Summary

- Builds: limits the team chooses and can change once, a guess before Rounds 2 and 3, and "What if?" on the results screen
- Touches: `js/engine.js`, `js/view.js`, `js/page.js`, `index.html`, `css/styles.css`, a new `tests/limits.test.js`, and some existing tests
- Tests: about 40 new automated tests, all existing ones kept (some updated, as listed below), 200 games compared with Increment 6, and a check in the browser

## What this plan follows

- `inception/requirements-analysis/requirements.md`: what to build, and how each point is checked (FR28 to FR32, NFR48 to NFR57)
- `construction/functional-design/`: the exact rules, steps, words and places, with the six fixes you approved

## How it is built

| File | What changes |
|---|---|
| `js/engine.js` | Starts a round of the game with the chosen limits and the guess, changes the limits once, compares two rounds, and plays a try |
| `js/view.js` | All new words: the introduction, what is missing, the change, the guess and the limits in the review, the loss to Round 2, and the "What if?" table |
| `js/page.js` | The lists, the guess, the window, the button in the top bar, and the "What if?" part |
| `index.html` | Places for all of these |
| `css/styles.css` | How they look, with the colours that are there already |

`js/faces.js` does not change.

**How the limits get into the game**

- The game starts a round through one new function. It refuses when limits are needed and missing, or when a guess is needed and missing.
- The round gets a copy of its policy with the team's limits in it. The shared policy is never written to, so a choice cannot reach the next game.
- Everything that reads limits today reads them from that copy, so the rules for a full column stay as they are.
- Whether a round asks for limits depends on its policy having them, never on its number. In the same way, a guess is asked for when an earlier round has been played.
- The existing function that starts a day stays as it is. Tests, saved games and tries use it with limits of their own.

**What the game remembers**

| Item | Fields | Asked for by |
|---|---|---|
| Round | `limitHistory`: the limits used, each with the day they began. At most two | FR28.5, FR29.2 |
| Game | `guesses`: more, same or less, for each round that had one | FR30.4 |
| Page only | The tries on the results screen, and the typical figures of each set that was played already | FR31.3, FR31.6 |

## Steps

In each "Red" step the tests are written first, run, and their failure is written down below. In each "Green" step the code is written until they pass. "Refactor" tidies up with the whole suite passing. There are no user stories, so each step names its requirements.

**Before any code changes**

- [x] Step 1: Run the first command in `unit-test-instructions.md`, and confirm that all existing tests pass
- [x] Step 2: Save the results of 200 games from the unchanged code, with all rules on, in a new file, `tests/saved-results-6.json`. Add a test that compares with it, and see it pass. The four older files are not touched. (NFR48, NFR53)

**The rules**

- [x] Step 3: Red: tests for starting a round: refused without limits, without a guess, and with anything but whole numbers from 1 to 6. The limits hold for players and simulated teammates. A choice does not reach the next game or the shared policy. With 2 / 3 / 2 chosen, the 200 games match Step 2 (FR28.1, FR28.3, FR28.4, FR30.2, NFR48)
- [x] Step 4: Red: tests for changing the limits: once, not with the same limits, not in a round without limits or when it is over, free, at once, and cards over a lowered limit stay while new ones are refused (FR29.1 to FR29.4)
- [x] Step 5: Red: tests for comparing two rounds: more, about the same and less, at differences of 2.0 and 2.1 coins, with 2.4 against 4.4 among them. A guess never changes a game (FR30.3, FR30.5)
- [x] Step 6: Red: tests for a try: its figures match games played one by one, a try without limits matches Round 2 with the same cards, medians leave out rounds without a finished card, and the game stays as it was (FR31.2, FR31.3, FR31.6)
- [x] Step 7: Green: `js/engine.js`
- [x] Step 8: Refactor

**Balance and lock-ups**

- [x] Step 9: Add checks over 200 games: all 12 sets of the hint beat Round 2, and 6 / 6 / 1 does worse. The random-moves test also runs with random limits, and with a change at a random moment. These describe rules that exist by then, so they may pass at once. All older balance checks pass unchanged (NFR49 to NFR51, NFR54)

**The words**

- [x] Step 10: Red: tests for the introduction, the hint, and what is missing with one, two and three empty lists (FR28.2, FR28.3, FR30.1, FR30.2)
- [x] Step 11: Red: tests for the message after a change, a column over its limit, the limits used, all nine combinations of guess and result, and the loss to Round 2 beside every kind of headline (FR28.5, FR29.4, FR30.4, FR32.1)
- [x] Step 12: Red: tests for the "What if?" table: its headings, names and figures, a round without a finished card, and the sentence for screen readers (FR31.3 to FR31.5, FR31.7)
- [x] Step 13: Green: `js/view.js`
- [x] Step 14: Refactor

**The page**

- [x] Step 15: Red: tests that click through a game: nothing starts while something is missing, the lists and the guess are empty when they should be, the change stops the simulation and works once, Cancel changes nothing and keeps a waiting "End day" warning, and the button is there only while Round 3 is being played (FR28.3, FR29.1, FR29.2, FR29.5, FR30.2)
- [x] Step 16: Red: tests for "What if?" on the page: two rows from the start, a new row at the bottom marked as the latest, a repeated set marks its own row, and a new game clears everything. Also that every new choice has a label and a `data-testid`, and where the new parts are (FR31.1, FR31.4, FR31.6, FR31.7, NFR55, NFR56)
- [x] Step 17: Green: `index.html`, `js/page.js` and `css/styles.css`
- [x] Step 18: Refactor, then run the whole suite

**Finish**

- [x] Step 19: Check in the browser at 940 by 640 and 1280 by 720 pixels, with the keyboard only, and once from disk: the introduction, the window, the board after a change, the reviews, and the results with 10 tries. Measure how long a try takes (NFR52, NFR55, NFR56)
- [x] Step 20: Record what was built, and link each requirement to its code or test

## Existing tests that change

| Test | Why |
|---|---|
| "FR1.5 each round is introduced…", in `view.test.js` | The text of Round 3 no longer names 2, 3 and 2. (FR28.2) |
| "FR4.5 round 3 explains its limits…", in `view.test.js` | The box "Why these limits?" goes. The test now checks the new hint against the team. (FR28.2) |
| The helpers in `page.test.js` that start a round and play a whole game | They fill in the limits and the guess first, as a player must. What the tests check stays the same |
| The stand-in for the browser's page, in `page.test.js` | It learns about lists, choices and the window |
| "FR12.4 the results screen has the headline first…", in `page-files.test.js` | "What if?" joins the order of the parts |

Tests that play whole games without the page keep using 2 / 3 / 2 from the policy, and do not change. No old rule is dropped from the tests. If another existing test fails, it is reported and not quietly edited.

## Not covered by automated tests

- **Layout, and the real behaviour of the window and the keyboard.** Testing this automatically would need a new package. Step 19 and the next stage check it in the browser.
- **Whether players can find good limits for themselves (NFR57).** Only you can answer that, by playing.

## Test-first record

Filled in during the build: for each Red step, which tests failed and why.

**Before any code changed (steps 1 and 2).** All 426 existing tests passed. `tests/saved-results-6.json` was then made from the unchanged code, and the test that compares with it passed at once, as it should.

**Steps 3 to 6.** `node --test tests/limits.test.js tests/unchanged-rules.test.js`: 29 tests, 5 passed, 24 failed. The 5 that passed are the ones that compare with the saved games of Increments 1 to 6 in the old way. All new tests failed, because the game can't do any of this yet.

- Step 3, starting a round: 10 tests, all failed. One of them is the 200 games with 2 / 3 / 2 as the team's choice
- Step 4, changing the limits: 5 tests, all failed
- Step 5, comparing two rounds: 2 tests, both failed
- Step 6, tries: 7 tests, all failed

```
✖ FR28.3 a round with limits does not start until all three are chosen, and says which are missing, in column order
  TypeError: engine.startRound is not a function
✖ NFR48 with 2, 3 and 2 as the choice of the team, all 200 games give exactly the results saved from Increment 6
  TypeError: engine.startRound is not a function
✖ FR30.3 up to 2 coins of difference, as shown, is about the same, and 2.1 is more or less
  TypeError: engine.compareValues is not a function
✖ FR31.3 the typical figures are the medians of the 200 games with seeds 1 to 200
  TypeError: engine.playTypicalGames is not a function
```

**Steps 7 and 8.** All 24 new tests passed, and so did all 427 others. No existing test had to change.

**Step 9.** Three new checks over 200 games. As planned, they describe rules that existed by then, so they have no Red step. The two on balance passed at once. The random-moves test never found a lock-up, but failed once on a check of its own: nearly all its changes came in the first days. The test now draws the day of the change itself. All 454 tests passed, with every older balance limit as it was. Over 200 games, Round 2 typically delivers 21.75 coins, and 6 / 6 / 1 delivers 16.88. The 12 sets of the hint:

| | Test 1 | Test 2 |
|---|---|---|
| Analysis 1, Dev 2 | 24.35 coins | 24.93 coins |
| Analysis 1, Dev 3 | 25.02 coins | 25.48 coins |
| Analysis 1, Dev 4 | 25.02 coins | 25.52 coins |
| Analysis 2, Dev 2 | 24.52 coins | 25.00 coins |
| Analysis 2, Dev 3 | 24.30 coins | 25.98 coins |
| Analysis 2, Dev 4 | 23.82 coins | 25.05 coins |

**Steps 10 to 12.** `node --test tests/limits.test.js tests/view.test.js`: 127 tests, 111 passed, 16 failed: 14 of the 15 new ones, and the 2 existing ones in `view.test.js` that the list above changes.

- Step 10, before a round: 4 new tests, all failed, and the 2 changed ones
- Step 11, during and after a round: 7 tests, 6 failed. The one for a column over its limit passed already: "4 of 2" and "full" come from rules that are there
- Step 12, the "What if?" table: 4 tests, all failed

```
✖ FR28.2 the introduction to the round with limits says that the team decides, and names no limits
  actual:   '... each column has room for only a few cards: Analysis 2, Dev 3 and Test 2. When a column is full, ...'
  expected: '... each column has room for only a few cards, and your team decides how many. When a column is full, ...'
✖ FR29.4 the message after a change gives the new limits, and says which columns hold too many cards
  TypeError: view.describeLimitChange is not a function
✖ FR30.4 FR30.5 all nine combinations of guess and result read well, and none says right or wrong
  actual: undefined  expected: 'You guessed: more. It was more: 23.9 coins, against 21.8 in Round 2.'
✖ FR31.3 the table has two groups of the same three figures, with the names and explanations of the table above
  TypeError: view.describeTries is not a function
```

**Steps 13 and 14.** All 15 new tests passed, and so did the 2 changed ones. All 469 tests passed, and no other existing test had to change.

**Steps 15 and 16.** `node --test tests/page.test.js tests/page-files.test.js`: 77 tests, 43 passed, 34 failed. The page has no lists, no guess, no window and no "What if?" yet.

- Step 15, clicking through a game: 12 new tests, all failed
- Step 16, "What if?", the labels and the places: 13 new tests, 12 failed. The one that says nothing on the page is a form passed already, and has to stay so
- 10 existing tests failed too: 9 through the changed helpers in `page.test.js`, which look for lists that are not there yet, and the order of the results screen. All are on the list above

```
✖ FR29.1 the button for the limits is there only while Round 3 is being played
  AssertionError: before Round 1
✖ FR28.3 FR30.2 Round 3 does not start while something is missing: it is named, and the focus goes there
  TypeError: Cannot set properties of undefined (setting 'value')    (there is no list to choose from)
✖ FR29.1 NFR56 the window is a dialog with a title, the lists, what to know, and two buttons
  AssertionError: The input did not match the regular expression. Input: ''
✖ FR12.4 the results screen has the headline first, then the figures, then the pile-ups and charts
  AssertionError: results-loss is missing
```

**Steps 17 and 18.** All 25 new tests passed, and so did the 10 existing ones. All 494 tests passed. Only the existing tests on the list above were changed. How the page looks has not been checked yet: that is step 19.

**Step 19.** The browser check led to four small changes: the window is wider so that its three lists fit beside each other, a message says "until it is empty" for a limit of 1, the table says which of the three numbers is which, and a "?" stays beside its heading. For the message and the numbers the tests were changed first: 38 tests, 36 passed, 2 failed. After the changes all 494 tests passed. What was checked is in `code-summary.md`.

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

