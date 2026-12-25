# Code plan: Increment 1, the thinnest whole game

## Summary

- Builds: a three-round board game that opens by double-clicking `index.html`, with a fixed team of 4, drag and drop, WIP limits and an end screen
- Touches: new files only: `index.html`, `css/styles.css`, `js/engine.js`, `js/view.js`, `js/page.js`, and four test files in `tests/`
- Tests: about 45 automated tests, including the 200-game balance check, plus a play-through in the browser

## Proposed numbers

All rounds share these numbers. Only the WIP limits belong to Round 3's policy.

| What | Proposed | In practice |
|---|---|---|
| Cards in the deck | 24 | Six batches |
| Batch size (Round 1) | 4 cards | |
| Work per card | Analysis 2 to 4, Dev 4 to 8, Test 2 to 4 | Dev needs about twice as much, and there are two developers |
| Daily capacity | 5 to 7 points per person | A specialist usually needs a day or less per column |
| Switching time | 1 point per extra card | Three cards at once costs 2 points a day |
| Hopping chance | 1 in 4 | As we agreed |
| Sensible limits (Round 3) | Analysis 2, Dev 3, Test 2 | At most 7 cards on the board |

Capacity is spent in whole points. One point does 1 point of work in a person's specialty and half a point elsewhere. If only half a point of work is left, finishing it uses a whole point.

### What to expect from these numbers

I ran a quick throwaway model of the rules over 200 simulated games. It isn't part of the game, and the real balance check has to prove the result again. These are the typical (median) results:

| | Round 1: push | Round 2: pull | Round 3: limits | Limit of 1 everywhere |
|---|---|---|---|---|
| Average cycle time, in days | 6.4 | 3.9 | 2.6 | 2.0 |
| Cards delivered | 8 | 11 | 12 | 8 |
| Started but not finished | 8 | 9 | 3 | 1 |
| Percent busy | 100% | 96% | 96% | 64% |

- **The lesson shows up.** Round 1 is the busiest and delivers the least.
- **Hopping doesn't decide it.** With hopping off, cycle time still falls: 6.4, 3.7, 2.5 days.
- **It isn't one lucky set of games.** Twenty other sets of 200 games passed too.
- **Bad limits do worse, but in different ways.** A limit of 1 has the shortest cycle time of all, but delivers a third fewer cards. Limits that are never reached give Round 2's result.
- **The limits need some care.** Limits of 2, 2, 2 delivered 10 cards, fewer than Round 2, so they would fail the check.

## Rules settled in this plan

The first four answer the points left open when you approved the requirements.

| Point | Rule |
|---|---|
| R-02: when Round 1 cards start | A card leaves the backlog when it is handed to someone. The rest of its batch waits in the backlog. |
| R-11: who gets a card in Round 1 | Take the oldest batch with a card to hand out. An idle person with the matching specialty gets it first, then anyone else idle, in the order analyst, developer 1, developer 2, tester. |
| R-12: when a person counts as played | After their first successful drag, click or pass. Selecting them, or a refused move, does not count. |
| R-13: when switching time is charged | At the start of the day for extra cards already held, and at once when another is taken. It depends on the most cards held at once that day. It never takes capacity below zero and is not given back that day. |
| Taking a card with no capacity left | The player may do it. Automatic players do not. |
| What a pass does | It ends that person's day. |
| Names | Amir (analyst), Priya and Sam (developers), Tess (tester). Cards are called "Card 1" to "Card 24". |
| Drag and drop | Works with a mouse. Touch screens are not covered in this version. |

## How it is built

| File | Job |
|---|---|
| `js/engine.js` | All game rules. It knows nothing about the page, and random numbers are passed in. |
| `js/view.js` | Turns the game's state into the words, figures and highlights to show. It does not touch the page, so it can be tested with Node. |
| `js/page.js` | Draws the page and handles drags and clicks. All text is added as plain text. |
| `index.html`, `css/styles.css` | The page and its look. Classic scripts, nothing loaded from the internet. |
| `tests/` | `engine.test.js`, `view.test.js`, `page-files.test.js`, `balance.test.js` |

**Fairness.** A round is played from a policy: `assignment` (push or choose), `batchSize`, `helpingAllowed` and `limits`. The engine never receives a round number, so it cannot favour a round. (NFR1)

**What the game keeps track of**

| Item | Fields | Asked for by |
|---|---|---|
| Card | `id`, `batch`, `work` (per column), `column`, `part` (doing or ready), `workLeft`, `ownerId`, `workedTodayBy`, `startedDay`, `doneDay` | FR1.3, FR2.1, FR2.2, FR3.10, FR4.6, FR7.2, FR7.3 |
| Person | `id`, `name`, `specialty` | FR1.1, FR3.4, FR5.3 |
| Person's day | `capacityLeft`, `mostExtraCards`, `played`, `passed` | FR3.1, FR3.5, FR3.7, FR3.9 |
| Round | `policy`, `day`, `cards`, `dailyCapacity`, `hopRolls`, `capacitySpent`, `capacityTotal` | FR1.2, FR3.3, FR6.4, FR7.4 |
| Game | `seed`, `roundIndex`, `results` | FR1.2, FR1.4, FR3.3, FR7.1 |

`roundIndex` only picks the next policy and is never passed to the rules.

## Steps

In each "Red" step the tests are written first and their failure is recorded. In each "Green" step the code is written until they pass. "Refactor" tidies up with the whole suite passing. There are no user stories in this plan, so each step names its requirements.

**Setup**

- [x] Step 1: Create the branch `increment-1` from `master`, and the empty structure: `index.html`, `css/styles.css`, `js/engine.js`, `js/view.js`, `js/page.js` (NFR6)
- [x] Step 2: Create the four test files and confirm that the command in `unit-test-instructions.md` runs. Node's built-in runner needs no configuration file and no packages.

**Cards, people and seeded numbers**

- [x] Step 3: Red: tests for the team, the deck, the seeded capacity and hopping rolls, and the same cards and capacity in every round (FR1.1, FR1.3, FR3.3)
- [x] Step 4: Green: the card, person, round and game items listed above, with the shared numbers in one place
- [x] Step 5: Refactor

**Moving and working on cards**

- [x] Step 6: Red: tests for card moves, taking a card, working, half speed, switching time, helping, passing, and who keeps an unfinished card (FR2.1 to FR2.5, FR3.4 to FR3.10)
- [x] Step 7: Green: `takeCard`, `workOn`, `pass`. A refused move returns a reason and changes nothing.
- [x] Step 8: Refactor

**The three policies**

- [x] Step 9: Red: tests for handing out cards, batches waiting for their phase, choosing freely, and WIP limits, including that a refused move changes nothing (FR4.1 to FR4.5, FR5.1, FR5.2, FR5.5)
- [x] Step 10: Green: `handOutCards`, the policy checks and the limit check
- [x] Step 11: Refactor

**Automatic players and the end of the day**

- [x] Step 12: Red: tests for each habit in order, hopping, tie-breaks, one turn per person per day, 8-day rounds, and a new game (FR1.2, FR1.4, FR3.2, FR6.1 to FR6.5)
- [x] Step 13: Green: `playAutomatically`, `endDay`, `startNextRound`, `newGame`
- [x] Step 14: Refactor

**Results and the balance check**

- [x] Step 15: Red: tests for the worked example, a round with nothing finished, and fairness in any round position (FR7.2 to FR7.4, NFR1)
- [x] Step 16: Green: `summariseRound`
- [x] Step 17: Red: the 200-game balance check, including that no column is ever over its limit, plus a run with hopping off that prints both sets of figures (FR5.6, FR6.3, NFR2 to NFR5, NFR7, NFR8)
- [x] Step 18: Green: run it against the finished rules. If it fails, change only the shared numbers or the limits, and record each change. If it still fails, stop and bring it to you.
- [x] Step 19: Refactor

**The page**

- [x] Step 20: Red: tests for the round introductions, card details, limit counts, the refusal message with its allowed actions and highlighted cards, and the end screen figures (FR1.5, FR2.2, FR3.1, FR4.5, FR4.6, FR5.3, FR5.4, FR7.1 to FR7.3). Also a test that the page uses only local classic scripts and never inserts text as HTML (NFR6).
- [x] Step 21: Green: `js/view.js`
- [x] Step 22: Green: `index.html`, `css/styles.css` and `js/page.js`: round introduction, "playing as" buttons, board with drag and drop, Pass and End day buttons, message area, end screen, and New game. Every control gets a `data-testid`.
- [x] Step 23: Refactor, then run the whole suite

**Finish**

- [x] Step 24: Record how to run the game and its tests in this work's own notes, and link each requirement to its code or test

## Not covered by automated tests

- **Dragging, clicking and layout.** Testing these automatically would need a new package. I play all three rounds in the browser in the next stage instead.
- **Whether the lesson is visible (NFR9).** Only you can answer that, by playing.

## Left as they are

`docs/`, `.gitignore` and `.gitattributes` are not changed. Nothing is committed or merged until you ask.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "tdd",
  "source": "project",
  "ordering": "For each requirement, write a failing test first, then the code that makes it pass, then run the whole suite and keep it green.",
  "scope": "poc",
  "test_strategy": "minimal",
  "project_type": "greenfield",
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
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "tdd",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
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
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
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
  "input_sha256": "sha256:04fbfe77764b4215110f2196052e99120abd1c2715147b9a77ec51f29f4205ed",
  "contract_sha256": "sha256:080036b5cf73b17cbfa581f51cb9e190372de058c56b5b25d8cedee8267f1780"
}
```
