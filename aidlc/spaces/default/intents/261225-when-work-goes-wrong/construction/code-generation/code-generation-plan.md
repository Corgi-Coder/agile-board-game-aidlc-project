# Code plan: Increment 3, when work goes wrong

## Summary

- Builds: problems, dependencies, defects and "someone else tests it", with the habits, labels, messages, two new figures and new review questions that go with them
- Touches: `js/engine.js`, `js/view.js`, `js/page.js`, `css/styles.css` and the tests, with two new test files
- Tests: about 60 new automated tests, all 140 existing ones kept (about 10 of them updated, as listed below), plus a check in the browser
- Adds: a running count, `cardsHeldUp`, on the round being played (see Assumptions)

## What this plan follows

- `inception/requirements-analysis/requirements.md`: what to build, and how each point is checked (FR13 to FR18, NFR15 to NFR24)
- `construction/functional-design/`: `rules.md` has the decisions, `entities.md` what the game remembers, `functional-spec.md` the steps, and `frontend-components.md` the words and looks

## How it is built

| File | What changes |
|---|---|
| `js/engine.js` | The new rules. Clicking a card clears, fixes or works, whichever the card needs. |
| `js/view.js` | Labels, messages, introductions, the two new figures and the review questions |
| `js/page.js` | The small tag on a card, the looks of the new states, and the message when a problem appears or a defect is found |
| `css/styles.css` | A thick solid edge for a problem, a double edge for rework, and the tag. Dashed edges stay for waiting cards. |

`index.html` is not expected to change: no screen, button or box is added.

**What the game remembers**

| Item | Fields | Asked for by |
|---|---|---|
| Shared numbers | `problemCount`, `problemCost`, `defectCount`, `defectBaseCost`, `defectCostPerDay`, `defectMaxCost`, `dependencyCount` | NFR15, NFR16 |
| Setup | `troubleIsOn`, `dayCount` (both only changed by tests), and for each card in the deck its problem, defect and needed card | FR13.1, FR14.1, FR16.1, NFR18, NFR19 |
| Card | `neededCardId`, `builderId`, `devFinishedDay`, `gotStuck`, `stuckDays`, `problem`, `defect` | FR14.3, FR17.1, FR16.3, FR18.5 |
| Problem, on a card | `column`, `textNumber`, `state`, `appearsAt`, `pointsLeft`, `appearedDay`, `isDue` | FR13.1 to FR13.4, FR15.2, FR15.3 |
| Defect, on a card | `state`, `cost`, `pointsLeft`, `capacitySpent` | FR16.1 to FR16.4, FR18.6 |
| Round result | `averageBlocked`, `defectPoints`, `averageDefectCost`, `defectsFound`, `defectsFixed`, `cardsHeldUp` | FR18.5, FR18.6, NFR17 |
| Waiting card, in a day record | `reason` can now also be `needs` | FR18.7 |

The new random draws come after the existing ones, and extra days after those. So the same seed still gives the same cards, capacity and hops.

## Steps

In each "Red" step the tests are written first and their failure is recorded. In each "Green" step the code is written until they pass. "Refactor" tidies up with the whole suite passing. There are no user stories, so each step names its requirements.

**Before any code changes**

- [x] Step 1: Run the first command in `unit-test-instructions.md`, and confirm that all 140 tests pass.

**What goes wrong, and where**

- [x] Step 2: Red: tests for how many cards are affected and how they are spread, that all three rounds match, that a needed card comes from the batch just before, that old seeds keep their cards and capacity, and that the switch turns everything off (FR13.1, FR14.1, FR14.2, FR16.1, NFR15, NFR18)
- [x] Step 3: Green: the numbers, the new draws in the setup, the two test options, and the new fields on a card. `tests/unchanged-rules.test.js` now plays with the new rules off.
- [x] Step 4: Refactor

**Problems and dependencies**

- [x] Step 5: Red: tests for a problem appearing halfway, keeping the unused capacity and the work done, clearing at the same speed for everyone, sharing it, and who may clear it (FR13.2 to FR13.5). Tests for refusing to start a card too early, refusing its Dev work or its move into Dev, still allowing its Analysis, and becoming free on the day the other card is done (FR14.3 to FR14.7).
- [x] Step 6: Green: clearing problems, and the checks for a needed card
- [x] Step 7: Refactor

**A different person tests, and defects**

- [x] Step 8: Red: tests for the builder being refused in Test, helpers and the analyst being allowed, and the builder clearing and fixing (FR17.1, FR17.2, FR17.4). Tests for finding a defect, the three costs in the worked example, fixing speed, who holds it, the switching charge, needing no room, and being done at once (FR16.2 to FR16.7).
- [x] Step 9: Green: the builder, finding defects and fixing them
- [x] Step 10: Refactor

**What people do about it**

- [x] Step 11: Red: tests for Round 1: another card at once, the order of work, the refusal when the player clicks too early, a free choice between two problems, the manager looking further when someone may not test, and Sam's whole day from the design (FR15.1, FR15.2, FR16.5, FR17.3)
- [x] Step 12: Red: tests for Rounds 2 and 3: each habit in order, the order of helping, hopping first, a full column leading to clearing at once, and stuck cards taking up room (FR15.3 to FR15.7)
- [x] Step 13: Green: handing out cards, the Round 1 order, and the new list of habits
- [x] Step 14: Refactor

**Figures**

- [x] Step 15: Red: tests for the worked example of time blocked, no stuck card, points spent on defects, "needs" as a reason to wait, and clearing and fixing counting as busy (FR18.5 to FR18.7, FR18.10)
- [x] Step 16: Green: counting stuck days and the new results
- [x] Step 17: Refactor

**The balance check, before any work on the screens**

- [x] Step 18: Add to `tests/balance.test.js`: a problem in every round, no builder testing their own card, and the report of the new figures for each round (NFR17, NFR20, FR17.3). Add `tests/no-lock-ups.test.js` (NFR19). To show that it can fail, let a card be started before the one it needs, watch it fail, and change it back.
- [x] Step 19: Run the balance check. If one of the five checks fails, change only this increment's seven numbers, and tell the owner which and why. If it still fails, stop and discuss it. (NFR16)

**Words**

- [x] Step 20: Red: tests for the labels and buttons, which label wins, every message in the design, what a person can do now after a refusal, the introductions, the seven figures, pile-ups, and the review questions against `docs/increments.md` (FR14.4, FR17.2, FR18.1 to FR18.9)
- [x] Step 21: Green: the new words in `js/view.js`
- [x] Step 22: Refactor

**The page**

- [x] Step 23: Red: tests that a problem, rework and a waiting card each have their own kind of edge, and that nothing comes from the internet (NFR21, NFR23)
- [x] Step 24: Green: `js/page.js` and `css/styles.css`: the tag, the edges and the messages (FR18.1, FR18.2)
- [x] Step 25: Refactor, then run the whole suite

**Finish**

- [x] Step 26: Play all three rounds in the browser at 940 by 640 pixels. Check that labels fit, that no card is taller than now, that everything works from the keyboard, and measure the text contrast (NFR21 to NFR23)
- [x] Step 27: Record what was built, and link each requirement to its code or test

## Existing tests that change

| Test | Why |
|---|---|
| `unchanged-rules.test.js` | Plays with the new rules off. The saved results are not touched. (NFR18) |
| The questions for the group, in `view.test.js` | Compares with the new questions in the Increment 3 table. (FR18.8) |
| Five rows of figures, in `view.test.js` | Seven rows. (FR18.4) |
| The worked example of a round's figures, in `engine.test.js` | The result has five more fields. The old ones keep their values. (FR18.5, FR18.6) |
| Tests that play a whole game from a seed and expect exact figures | The new rules change what happens. They play with the new rules off where they check an old rule, and get new figures where they check the screen. |

No old rule is dropped from the tests. If another existing test fails, it is reported and not quietly edited.

## Not covered by automated tests

- **Clicking through, layout and looks.** Testing these automatically would need a new package. Step 26 and the next stage check them in the browser.
- **Whether it feels like real work (NFR24).** Only you can answer that, by playing.

## Assumptions

- Added during the build: the round being played keeps a running count, `cardsHeldUp`, of the cards that got stuck on a dependency. The round result needs that number, and `gotStuck` alone does not tell a dependency from a problem.

## Changes after the first review

Asked for by the owner on 2026-12-25, and built tests first:

- The defects row shows the points to fix each defect, instead of the total spent (FR18.6, R-02).
- Taking a card into Dev only counts with work on it that day (FR17.5, BR7.5, R-03). The messages say "took it into Dev", or "did the Dev work" for someone who was given the card or took it over.
- After approval, the owner asked for the remaining fixes: a teammate tests a card the tester built (R-01), "None found yet: few cards tested" (R-05), a warning when a card is taken with no points left (R-06), and the gaps in the written design (R-08, R-09).

## Test-first record

The failing runs of Steps 2 to 25 were not written down, and some Refactor steps ended with failing tests, which were fixed later. For the changes after the first review, the new tests were run and seen to fail before the code was written, except those for the message about a card that changed hands: there the gap was put back afterwards, and the test failed as it should.

## Balance decision

With the agreed numbers, Round 1 delivers nothing in 4 of the 200 games. The owner chose to keep all seven numbers and to allow up to 5 such games (NFR7). NFR20 now asks that a card gets stuck in every round, on a problem or a dependency. (owner, 2026-12-25)

## Left as they are

`docs/`, `README.md`, `LICENSE`, `.gitignore`, `.gitattributes` and `.nojekyll` are not changed by the build. The typical results in `README.md` will be out of date, and are updated at the end of the next stage. Nothing is committed, merged or published until you ask.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "tdd",
  "source": "project",
  "ordering": "For each requirement, write a failing test first, then the code that makes it pass, then run the whole suite and keep it green.",
  "scope": "refactor",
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
  "input_sha256": "sha256:f60f73410693ffa74ebe06f90a9dd29f33cc72332caf62bb81ea620249603ada",
  "contract_sha256": "sha256:c7b464d8df0f8930a73b38643dd3457b7f30f13dbd1453b6f029f3cbf8fec506"
}
```
