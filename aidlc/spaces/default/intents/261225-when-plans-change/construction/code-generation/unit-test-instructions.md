# Test instructions: Increment 4

## Setup

- Node's built-in test runner. No packages, no install step and no configuration file.
- `js/engine.js` and `js/view.js` load in Node with `require`, as before.

## Commands

Run from the project folder. The existing tests, before anything changes:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js
```

All tests of this increment, together with the existing ones:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js
```

## What is tested

| File | Covers |
|---|---|
| `tests/plans.test.js` (new) | FR19 to FR21, FR22.6, FR22.7, FR22.12 and NFR25: the new rules, on small hand-made boards |
| `tests/unchanged-rules.test.js` | NFR28: the 200 games saved from Increment 3, and the 200 older ones, with the new rules off |
| `tests/balance.test.js` | NFR25 to NFR27: 200 automatic games with the new rules on |
| `tests/no-lock-ups.test.js` | NFR29: 200 games of random moves in every round, then automatic play until every card on the board is done |
| `tests/view.test.js` | FR21.2 and FR22: coins, messages, introductions, figures, headline, chart and questions |
| `tests/page.test.js` (new) | FR22.1 to FR22.4 and FR22.11: what the real `page.js` puts on the page, and the 4 second wait |
| `tests/page-files.test.js` | NFR30, and the looks that need no colour (NFR32) |

At least one test per requirement that can be tested without a browser, and five to eight for each group of rules. Each test name starts with its requirement ID. A test for a refusal also checks that nothing changed.

## Coverage target

No coverage floor is set (`project.md`). The existing tests must stay green.

## Stand-ins

`tests/page.test.js` uses a small stand-in for the browser's page. Elsewhere there are no mocks. Tests use fixed seeds or small hand-made boards, so each expected figure can be worked out by hand.

## Test data

- The worked example of fading in `requirements.md` (FR19.2 and FR20.2).
- The two worked examples in `functional-spec.md`: the urgent card in Round 1, and what a round earned.
- `docs/increments.md` for the group questions.
- `tests/saved-results-3.json`, made once from the unchanged code of Increment 3. After that it is not edited or made again.
- `tests/saved-results.json`. It is not edited or made again.

## Test-first record

For each Red step, record the command and its failing output before writing the code.
