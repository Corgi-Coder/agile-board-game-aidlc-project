# Test instructions: Increment 2

## Setup

- Node's built-in test runner. No packages, no install step and no configuration file.
- `js/engine.js` and `js/view.js` load in Node with `require`, as in Increment 1.

## Commands

Run from the project folder. The existing tests, before anything changes:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js
```

All tests of this increment, together with the existing ones in the same files:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js
```

## What is tested

| File | Covers |
|---|---|
| `tests/unchanged-rules.test.js` (new) | NFR10: all 200 games, for every round, against `tests/saved-results.json` |
| `tests/engine.test.js` | FR8.1 to FR8.4 |
| `tests/view.test.js` | FR9.1 to FR9.4, FR10.1 to FR10.4, FR11.1 to FR11.3, FR11.5, FR12.1 to FR12.3 |
| `tests/page-files.test.js` | FR9.4, FR12.4 and NFR11 |

At least one test per requirement that can be tested without a browser. Each test name starts with its requirement ID.

## Coverage target

No coverage floor is set (`project.md`). The existing tests must stay green.

## Stand-ins

No mocks. Tests use fixed seeds or small hand-made rounds, so each expected figure can be worked out by hand.

## Test data

- The worked example in `requirements.md` for the worst pile-up.
- Hand-made figures for the headline cases, because automatic games always show both halves of the reason.
- `docs/increments.md` for the group questions.
- `tests/saved-results.json`, made once from the unchanged rules. It is never made again to get a failing test to pass.

## Test-first record

For each Red step, record the command and its failing output before writing the code.
