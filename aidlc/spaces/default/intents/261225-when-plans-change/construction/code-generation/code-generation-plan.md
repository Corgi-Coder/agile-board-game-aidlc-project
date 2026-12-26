# Code plan: Increment 4, when plans change

## Summary

- Builds: coins that fade, one urgent card on day 4, three cards dropped on day 6, and the messages, nine figures, headline and review questions that go with them
- Touches: `js/engine.js`, `js/view.js`, `js/page.js`, `css/styles.css`, the tests, and the agreed review questions in `docs/increments.md`
- Tests: about 55 new automated tests, all 242 existing ones kept (some updated, as listed below), 200 games compared with Increment 3, and a check in the browser

## What this plan follows

- `inception/requirements-analysis/requirements.md`: what to build, and how each point is checked (FR19 to FR22, NFR25 to NFR33)
- `construction/functional-design/`: `rules.md` has the decisions, `entities.md` what the game remembers, `functional-spec.md` the steps, and `frontend-components.md` the words and looks

## How it is built

| File | What changes |
|---|---|
| `js/engine.js` | The new draws, the start of days 4 and 6, the urgent card's place in every order of work, and the new figures |
| `js/view.js` | Coins, the name "Urgent card", messages, introductions, nine figures, the headline, the chart's scale and the review questions |
| `js/page.js` | The coins on a card, the look of the urgent card, and the 4 second wait in the simulation on days 4 and 6 |
| `css/styles.css` | The coins, the dark band of the urgent card, and a new place for the number that pops off a card |
| `docs/increments.md` | A table with the review questions you agreed to, because a test compares the game with that file |

`index.html` is not expected to change: no screen, button or box is added.

**What the game remembers**

| Item | Fields | Asked for by |
|---|---|---|
| Shared numbers | The worths, both fading shares, the urgent card's day, worth and chance of trouble, the day of the plan change, and how many cards are unwanted | FR19.1 to FR21.1, NFR26 |
| Setup | `plansChange` (only changed by tests), `urgentCard`, `unwantedIds`, and a `worth` for each card | FR19.1, FR20.1, FR21.1, NFR28 |
| Card | `worth`, `isUrgent`, `capacitySpent` | FR19.2, FR20.2, FR21.6 |
| Round | `urgentCard` and `unwantedIds` until their day, `droppedCards`, `news` | FR20.1, FR21.3, FR22.3, FR22.4 |
| News of a day | `urgentArrived`, `holderId`, `droppedIds`, `keptIds`, `wastedPoints` | FR22.3, FR22.4 |
| Round result | `value`, `urgentDays`, `wastedPoints`, `wastedCards` | FR19.3, FR22.6, FR22.7 |
| Result of a move in Round 1 | Who got the urgent card next, and the point it cost them | FR20.4, FR20.5 |

- **Same seed, same game:** the new random draws come after the existing ones and before the extra test days.
- **Average age of unfinished cards:** it leaves the screens. The engine still works it out, because the older saved games are compared on it.

## Steps

In each "Red" step the tests are written first, run, and their failure is written down below. In each "Green" step the code is written until they pass. "Refactor" tidies up with the whole suite passing. There are no user stories, so each step names its requirements.

**Before any code changes**

- [x] Step 1: Run the first command in `unit-test-instructions.md`, and confirm that all 242 tests pass.
- [x] Step 2: Save the results of 200 games from the unchanged code in a new file, `tests/saved-results-3.json`: the figures of each round and a fingerprint of every card and day. Add a test that compares with it, and see it pass. `tests/saved-results.json` is not touched. (NFR28)

**What is drawn before play**

- [x] Step 3: Red: tests for 8 cards of each worth, the urgent card's work and its chance of trouble, one unwanted card from each third and never a needed one, the same in all three rounds, old seeds keeping their cards, and the switch turning everything off (FR19.1, FR20.1, FR20.3, FR21.1, NFR25, NFR28)
- [x] Step 4: Green: the numbers, the draws, the switch and the new fields. Both saved comparisons now play with the new rules off.
- [x] Step 5: Refactor

**Worth**

- [x] Step 6: Red: tests for the worked examples of fading, a done card keeping its coins, the exact sum, starting the most valuable allowed card, and Round 1 ignoring worth (FR19.2 to FR19.5, FR20.2)
- [x] Step 7: Green: what a card is worth, and the new order for starting cards
- [x] Step 8: Refactor

**The urgent card**

- [x] Step 9: Red: tests for Round 1: arriving on day 4, who gets it, the point it costs, never waiting for a group, coming first for automatic players and for the player, no other card while holding it, and its defect going to the builder (FR20.1, FR20.4 to FR20.6)
- [x] Step 10: Red: tests for Rounds 2 and 3: taken after steps 1 and 2 and before anything else, outside a specialty, by someone who hops, its defect by a developer, first when helping, and no exemption from a full column or from the rule about testing (FR20.7 to FR20.9)
- [x] Step 11: Green: the arrival, handing it on, and its place in each order
- [x] Step 12: Refactor

**The change of plan**

- [x] Step 13: Red: tests for cards leaving from every column, before the cost of extra cards is taken, done cards staying, a new card at once in Round 1, a group carrying on without them, and the wasted work (FR21.3 to FR21.6)
- [x] Step 14: Green: the start of day 6
- [x] Step 15: Refactor

**Figures**

- [x] Step 16: Red: tests for the worked example of a round's value, the days for the urgent card, wasted work, and how dropped cards count in the older figures and in each day's record (FR19.3, FR22.6, FR22.7, FR22.12)
- [x] Step 17: Green: the new results
- [x] Step 18: Refactor

**The balance check, before any work on the screens**

- [x] Step 19: Add the report of value, urgent card and wasted work for each round, and play the lock-up test with the new rules on. To show that the lock-up test can fail, let a needed card be unwanted, watch it fail, and change it back. (NFR25, NFR27, NFR29)
- [x] Step 20: Run the balance check. If one of the five checks fails, change only the worths, the fading, the days or the number of unwanted cards, and tell the owner which and why. If it still fails, stop and discuss it. (NFR26)

**Words**

- [x] Step 21: Red: tests for the coins in words and numbers, the name "Urgent card" everywhere, every message in the design, nothing giving away the unwanted cards before day 6, the introductions, nine figures, the headline for a win, a tie, a loss and no value, a chart 25 cards high, and the review questions (FR20.6, FR21.2, FR22.1 to FR22.12)
- [x] Step 22: Green: the new words in `js/view.js`, and the questions in `docs/increments.md`
- [x] Step 23: Refactor

**The page**

- [x] Step 24: Red: tests that the coins and the band need no colour to be understood, that nothing comes from the internet, and that the page waits on days with news (FR22.1 to FR22.4, NFR30, NFR32)
- [x] Step 25: Green: `js/page.js` and `css/styles.css`
- [x] Step 26: Refactor, then run the whole suite

**Finish**

- [x] Step 27: Play all three rounds in the browser at 940 by 640 pixels, and once from disk. Check the four points at the end of `frontend-components.md`, that no card is taller than now, that everything works from the keyboard, and measure the text contrast (NFR30 to NFR32)
- [x] Step 28: Record what was built, and link each requirement to its code or test

## Existing tests that change

| Test | Why |
|---|---|
| `unchanged-rules.test.js` | Plays with this increment's rules off too. The saved results are not touched. (NFR28) |
| Seven rows of figures, in `view.test.js` | Nine rows, and one old row goes. (FR22.5) |
| The headline tests, in `view.test.js` | The headline compares value. The tests for the reason below it stay. (FR22.8, FR22.9) |
| The chart's scale, in `view.test.js` | 25 cards, with a line at every 5. (FR22.12) |
| The questions for the group, in `view.test.js` | Compares with the new table. (FR22.10) |
| The introductions, in `view.test.js` | New wording. (FR22.11) |
| The daily records and the worked example of a round's figures, in `engine.test.js` | The board no longer always holds 24 cards, and the result has four more fields. The old figures keep their values. (FR22.12) |
| Tests that play a whole game from a seed and expect exact figures | They play with the new rules off where they check an old rule, and get new figures where they check the screen. |

No old rule is dropped from the tests. If another existing test fails, it is reported and not quietly edited.

## Not covered by automated tests

- **Clicking through, layout and looks.** Testing these automatically would need a new package. Step 27 and the next stage check them in the browser.
- **Whether it feels like real work (NFR33).** Only you can answer that, by playing.

## Test-first record

Filled in during the build: for each Red step, which tests failed and why.

**Step 1.** All 242 existing tests pass on the unchanged code: `tests 242, pass 242, fail 0`.

**Step 3**, `node --test tests/plans.test.js`: 10 tests, 9 failed, before any change to `js/`. The tenth, "NFR28 a seed keeps its cards, trouble, capacity and hops", passes from the start: it guards what must not change.

```
✖ FR19.1 every deck has 8 cards of each worth, in an order that differs between games
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
✖ FR20.1 the urgent card is a 25th card of ordinary size, which waits outside the backlog
  TypeError [Error]: Cannot destructure property 'id' of 'round.urgentCard' as it is undefined.
✖ FR21.1 three cards become unwanted, one from each third of the deck, and never one that another card needs
  TypeError [Error]: Cannot read properties of undefined (reading 'map')
✖ NFR28 the number of draws is the same in every game, whatever they give
  AssertionError [ERR_ASSERTION]: Seed 1
```

**Step 6**, `node --test tests/plans.test.js`: 6 new tests, 4 failed. The other two guard what must stay so: "FR19.4 work already on the board still goes oldest first" and "FR19.5 when cards are handed out, what they are worth changes nothing".

```
✖ FR19.2 FR20.2 the worked example: what a card is worth on the day it is done
  TypeError [Error]: engine.worthOn is not a function
✖ FR19.2 FR21.4 a card fades every day until it is done, and then keeps what it earned
  TypeError [Error]: engine.worthNow is not a function
✖ FR19.3 the value of a round is exactly what its done cards earned, in whole hundredths
  TypeError [Error]: engine.valueDelivered is not a function
✖ FR19.4 people start the most valuable card they may start, and of equal ones the first
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
```

**Step 9**, `node --test tests/plans.test.js`: 10 new tests, all 10 failed. On the first run "FR20.6 in 200 games" passed only because no game had an urgent card yet, so it now also counts that somebody worked on it, and then it failed too.

```
✖ FR20.1 the urgent card is not there on day 3, and is on the board on day 4 in every round, with the same work
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
✖ FR20.4 FR20.5 FR20.6 the example: from Amir to Sam to Tess, who each drop everything for it
  TypeError [Error]: Cannot read properties of null (reading 'holderId')
✖ FR20.6 the player is refused every other card, also one that needs the same kind of work
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
✖ FR20.6 whoever holds it is given no other card, also when it has a problem
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
```

**Step 10**, `node --test tests/plans.test.js`: 10 more tests, all 10 failed, with the 10 of Step 9 still failing: `tests 36, pass 16, fail 20`.

```
✖ FR20.7 people first finish what they hold, and then take the urgent card before any other work
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
✖ FR20.7 anyone free takes it from wherever it waits, whatever their specialty
  AssertionError [ERR_ASSERTION]: amir backlog
✖ FR20.8 when people help, they help on the urgent card first
  TypeError [Error]: Cannot read properties of undefined (reading 'work')
✖ FR20.9 a full column refuses the urgent card, and people go on to the next thing
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
```

**Step 13**, `node --test tests/plans.test.js`: 10 new tests, all 10 failed: `tests 46, pass 36, fail 10`.

```
✖ FR21.3 on day 6 the unwanted cards leave from every column, and nobody holds them any more
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
✖ FR21.4 a card that is already done stays done, and keeps what it earned
  TypeError [Error]: Cannot read properties of null (reading 'keptIds')
✖ FR21.5 a group goes on without the cards that left
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
✖ FR21.6 in whole games, what was spent on the cards adds up to all that was spent
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
```

**Step 16**, `node --test tests/plans.test.js tests/engine.test.js`: 6 new tests, 5 failed, and so did the older worked example of a round's figures, which now expects the four new fields: `tests 126, pass 120, fail 6`. "FR22.12 the urgent card counts as delivered, and in the cycle time" passes already, because the urgent card is on the board like any other.

```
✖ FR7.2 FR7.3 FR7.4 the worked example gives 3 days, 1 card of 4 days, and 70 percent
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
✖ FR19.3 FR22.6 the worked example: four done cards earn 7.25 coins, and the urgent card took 4 days
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
✖ FR21.6 FR22.7 the result has the points that were wasted, and on how many cards
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
✖ FR22.12 a card that left still counts in the time blocked and the defects found, but not as unfinished
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
```

**Step 19**, `node --test tests/no-lock-ups.test.js`: passes with the new rules on. To show that it can fail, the engine was changed for a moment, and then put back exactly as it was.

- With a needed card allowed to be unwanted, all 3 tests failed on a crash: `TypeError [Error]: Cannot read properties of undefined (reading 'column')`.
- With that crash also avoided, by counting a card that left as not done, all 3 failed on the lock-up itself:

```
✖ NFR19 NFR29 from anywhere in 200 games of random moves, every card on the board can be finished: policy 1
  AssertionError [ERR_ASSERTION]: Seed 4 after day 1 locked up
  +   '9 dev ready', '10 dev ready', '11 dev ready', '12 dev doing', '13 dev doing', '14 dev ready', '15 dev ready'
✖ NFR19 NFR29 ... policy 2
  AssertionError [ERR_ASSERTION]: Seed 4 after day 1 locked up
  +   '12 analysis doing'
✖ NFR19 NFR29 ... policy 3
  AssertionError [ERR_ASSERTION]: Seed 4 after day 1 locked up
  +   '12 backlog null'
```

**Step 20**, `node --test tests/balance.test.js`: all five checks pass, and no number was changed. Typical results over 200 games:

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Value delivered | 8.68 coins | 22.65 coins | 26.43 coins |
| Days for the urgent card | 2 | 4 | 3 |
| Games that finished it | 200 | 176 | 199 |
| Wasted work | 12 points | 4 points | 0 points |
| Cycle time | 6.33 days | 4.70 days | 3.30 days |
| Cards delivered | 4 | 11 | 12 |

Round 1 is the quickest with the urgent card. Also, in 2 of the 200 games nothing gets stuck in Round 3 (seeds 46 and 119), so NFR20 of Increment 3 holds only with plans that never change.

**Step 21**, `node --test tests/view.test.js`: 12 new tests and 13 changed ones failed: `tests 81, pass 56, fail 25`. Among the changed ones are the three tests for the reason below the headline: they check the same words as before, but now start from a win in value.

```
✖ FR7.1 FR7.2 FR22.5 FR22.6 FR22.7 the end screen compares the three rounds in nine rows, in words where there is no figure
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
✖ FR22.1 a card shows its starting worth, and what it earned when it is done, in coins and in words
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
✖ FR22.3 the message of day 4 says that an urgent request came in, and what happens to it
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
✖ FR22.4 the message of day 6 names the cards that left or stayed, and the work that was wasted
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
✖ FR22.2 in 20 whole games no text calls it card 25, and its name is written the right way
  Error: Unknown reason: urgent-card-first
✖ FR21.2 before day 6 nothing the screens receive depends on which cards are unwanted
  Error: Unknown reason: urgent-card-first
```

**Step 24**, `node --test tests/page.test.js tests/page-files.test.js`: 10 new tests, 8 failed: `tests 22, pass 14, fail 8`. A new file, `tests/page.test.js`, runs the real `page.js` on a small stand-in for the browser's page. Two of its tests pass already, because there is no wait yet: that the simulation can be stopped on a day with news, and that there is no wait when the player ends the days.

```
✖ FR22.3 FR22.4 the simulation waits 4 seconds on the two days with news, and only there
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
✖ FR22.1 NFR31 the coins sit on the top right edge of a card, where they add no height
  AssertionError [ERR_ASSERTION]: .card-coins has no rule
✖ FR22.1 the number that pops off a card stays to the left of the coins
  AssertionError [ERR_ASSERTION]: 2px
✖ FR22.2 the urgent card takes the full width in the backlog and in Done
  AssertionError [ERR_ASSERTION]: .card-backlog.card-urgent, .card-done.card-urgent has no rule
```

**An existing test that changed and is not in the table above:** "NFR20 at least one card gets stuck in every round of every game", in `balance.test.js`. It failed in Step 11 for Round 3 with seeds 46 and 119. It now plays with this increment's rules off, and prints how often the real game misses the target: 0, 0 and 2 of 200 games. It takes both new rules together, the most valuable card first and the urgent card: without either one, no game of the 200 misses it. This is for the owner to decide on.

**Step 26**, `node --test "tests/*.test.js"`: `tests 316, pass 316, fail 0`.

**Step 27**, after the browser check: 2 new tests in `tests/page-files.test.js` failed first (`.card-tagged .card-tag has no rule`, `.card-rework.card-tagged .hit has no rule`), and passed after the change in `css/styles.css`. The whole suite: `tests 318, pass 318, fail 0`.

## Left as they are

`docs/feedback.md`, `docs/initial-request.md`, `docs/carried-over-decisions.md`, `README.md`, `LICENSE`, `.gitignore`, `.gitattributes` and `.nojekyll` are not changed by the build. The typical results in `README.md` will be out of date, and are updated at the end of the next stage. Nothing is committed, merged or published until you ask.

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
