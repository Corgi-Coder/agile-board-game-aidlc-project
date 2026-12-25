# Code plan: Increment 2, explain the result

## Summary

- Builds: a review after each round, pile-up pictures, flow charts, and a results screen that opens with the reason Round 3 won
- Touches: `index.html`, `css/styles.css`, `js/engine.js`, `js/view.js`, `js/page.js`, the tests, and one new file of saved results
- Tests: about 25 new automated tests, all 104 existing ones kept, plus a play-through in the browser

## What this plan follows

- `inception/requirements-analysis/requirements.md`: what to build, and how each point is checked
- `inception/refined-mockups/`: how it looks and what it says. `mockup.html` is the look, and `mockups.md` has the wording. `interaction-spec.md`, `design-system-mapping.md` and `accessibility-checklist.md` have the details.

## How it is built

The rules of the game do not change. The game only starts to remember what happened.

| File | What is added |
|---|---|
| `js/engine.js` | At the end of each day, a record of where the cards were and why the waiting ones waited. Two new lookups: the worst pile-up, and the average number of cards in progress. |
| `js/view.js` | The words and figures: headline and reason, pile-up sentences, group questions, and the counts for the chart |
| `js/page.js` | The review screen, the pile-up cards and the chart. The chart is drawn as SVG in the page. |
| `index.html`, `css/styles.css` | The review screen, the new parts of the results screen, and their look from the mockup |

**What the game remembers**

| Item | Fields | Asked for by |
|---|---|---|
| Round | `days`: one record for each finished day | FR8.1 |
| Day record | `day`, `backlog`, `doing`, `done`, `waiting` | FR8.1, FR11.1 |
| Waiting card, in a day record | `cardId`, `column`, `reason` (batch, free, full or pull), `waitsFor` (the cards of its batch) | FR8.1, FR10.2 |
| Worst pile-up | `day`, `column`, `cards` | FR8.2, FR8.3 |
| Game | `reviews`: for each finished round, its `days`, `worstPileUp` and `averageInProgress` | FR8.4, FR9.3, FR10.4 |

`reviews` is separate from the existing `results`, because Increment 1's tests fix exactly what `results` holds.

**When the record is made.** After everyone has had their turn, and before the next day begins. In Round 1 the next day starts by handing out cards, so a later record would miss cards that waited overnight.

**Why a card waited, at that moment**

| Round's policy | Reason |
|---|---|
| Cards are handed out | `batch` if a card of its batch still holds it up, otherwise `free` |
| People choose | `full` if the next column is at its limit, otherwise `pull` |

The code looks at the policy, never at the round number.

## Steps

In each "Red" step the tests are written first and their failure is recorded. In each "Green" step the code is written until they pass. "Refactor" tidies up with the whole suite passing. There are no user stories, so each step names its requirements.

**Before any code changes**

- [x] Step 1: Run the command in `unit-test-instructions.md` for the existing tests, and confirm that all 104 pass.
- [x] Step 2: Save what today's rules give for all 200 balance-check games, for each round, in `tests/saved-results.json`: the five figures, and a fingerprint of when every card was started and finished and where it ended up. Add `tests/unchanged-rules.test.js`, which plays the games again and compares each one. It passes from the start. To show that it can fail, change one number in the rules, watch it fail, and change it back. (NFR10)

**Remembering each day**

- [x] Step 3: Red: tests for the day records and their counts, all four reasons, the worst pile-up with the worked example and both ties, a round where nothing waited, and the average in progress (FR8.1 to FR8.4)
- [x] Step 4: Green: `days`, the record made in `endDay`, `findWorstPileUp`, `averageInProgress`, and `reviews`
- [x] Step 5: Refactor

**Words and figures**

- [x] Step 6: Red: tests for pile-up sentences and card reasons, including one card, one card of a batch, two reasons and no pile-up (FR10.1 to FR10.4). Tests for the headline: a win with both halves, only the first, only the second and neither, plus a tie, a loss, and no finished card in Round 1, Round 3 or both (FR12.1 to FR12.3).
- [x] Step 7: Red: tests for the review's title, figures and button text, for the group questions word for word against `docs/increments.md`, and for the chart's counts, scale, marked day and text version (FR9.1 to FR9.4, FR11.1 to FR11.3, FR11.5)
- [x] Step 8: Green: the new functions in `js/view.js`
- [x] Step 9: Refactor

**The page**

- [x] Step 10: Red: tests that the review and results screens hold their parts in the agreed order, and that the button for the questions says whether they are open (FR9.4, FR12.4). Existing tests already check that every button has a `data-testid` and that no text goes in as HTML.
- [x] Step 11: Green: `index.html`, `css/styles.css` and `js/page.js`: the review screen, the button "Review this round" at the end of a round, the pile-ups, the charts and the new results screen (FR9.1 to FR12.4)
- [x] Step 12: Refactor, then run the whole suite

**Finish**

- [x] Step 13: Look at each new screen in the browser at 940 by 640 pixels, next to the mockup, and measure the text contrast (NFR12, NFR13)
- [x] Step 14: Record what was built, and link each requirement to its code or test

## One existing test changes

`tests/page-files.test.js` refuses every `url(` in the game's files, to make sure nothing comes from the internet. The stripes in the chart need `url(#waiting-stripes)`, which points to a pattern inside the page itself. The test will allow `url(#...)` and still refuse every other address. No test of the rules is edited. (NFR10, NFR11)

## Not covered by automated tests

- **Clicking through, layout and the drawn chart.** Testing these automatically would need a new package. The next stage plays the whole game in the browser instead (FR9.1, FR11.4, NFR11 to NFR13).
- **Whether it explains the result (NFR14).** Only you can answer that, by playing.

## Left as they are

`docs/`, `README.md`, `LICENSE`, `.gitignore`, `.gitattributes` and `.nojekyll` are not changed by the build. Nothing is committed, merged or published until you ask.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "tdd",
  "source": "project",
  "ordering": "For each requirement, write a failing test first, then the code that makes it pass, then run the whole suite and keep it green.",
  "scope": "bugfix",
  "test_strategy": "minimal",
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
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Include a targeted regression for the bug or vulnerability.",
      "Keep the existing test suite green."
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
  "input_sha256": "sha256:bd2884adbab1ca7da20296ab4a5e44d888eb5608b3f12ed3125bf2fb7b1c21bc",
  "contract_sha256": "sha256:20914886141d41305e462187bdd6526a34908781f98c9279bff8755590cd4b8e"
}
```
