# Test instructions: Increment 3

## Setup

- Node's built-in test runner. No packages, no install step and no configuration file.
- `js/engine.js` and `js/view.js` load in Node with `require`, as before.

## Commands

Run from the project folder. The existing tests, before anything changes:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js
```

All tests of this increment, together with the existing ones:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js
```

## What is tested

| File | Covers |
|---|---|
| `tests/trouble.test.js` (new) | FR13 to FR17, FR18.5 to FR18.7 and NFR15: the new rules, on small hand-made boards |
| `tests/no-lock-ups.test.js` (new) | NFR19: 200 games of random moves in every round, then automatic play until every card is done |
| `tests/unchanged-rules.test.js` | NFR18: the 200 saved games with the new rules off |
| `tests/balance.test.js` | NFR16, NFR17, NFR20, FR15.5, FR17.3: 200 automatic games with the new rules on |
| `tests/view.test.js` | FR18.1 to FR18.10: labels, messages, figures, questions and introductions |
| `tests/page-files.test.js` | NFR21, and the looks that tell the new states apart (NFR23) |

At least one test per requirement that can be tested without a browser, and five to eight for each group of rules. Each test name starts with its requirement ID. A test for a refusal also checks that nothing changed.

## Coverage target

No coverage floor is set (`project.md`). The existing tests must stay green.

## Stand-ins

No mocks. Tests use fixed seeds or small hand-made boards, so each expected figure can be worked out by hand.

## Test data

- The worked examples in `requirements.md` for the cost of a defect and for average time blocked.
- The two worked examples in `functional-spec.md`: Sam's day in Round 1, and the same surprise in Rounds 2 and 3.
- `docs/increments.md` for the group questions.
- `tests/saved-results.json`. It is not edited or made again.

## Test-first record

For each Red step, record the command and its failing output before writing the code.
