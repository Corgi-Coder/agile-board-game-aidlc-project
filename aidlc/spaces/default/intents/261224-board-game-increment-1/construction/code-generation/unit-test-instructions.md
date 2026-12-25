# Test instructions: Increment 1

## Setup

- Node's built-in test runner. Node 26.15.1 is installed.
- No packages, no install step and no configuration file.
- `js/engine.js` and `js/view.js` are classic scripts for the browser. At the end of each file, they also export their functions when `module` exists, so that Node can load them with `require`.

## Commands

Run from the project folder. All of this increment's tests:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js
```

Only the balance check, which also prints the typical results with hopping on and off:

```
node --test --test-reporter=spec tests/balance.test.js
```

## What is tested

| File | Covers |
|---|---|
| `tests/engine.test.js` | FR1 to FR7 rules, and NFR1 |
| `tests/view.test.js` | Words, figures, limit counts, refusal messages and highlights |
| `tests/page-files.test.js` | NFR6: local classic scripts only, and no text inserted as HTML |
| `tests/balance.test.js` | FR5.6, FR6.3, NFR2 to NFR5, NFR7, NFR8 |

At least one test per requirement that can be tested without a browser. Each test name starts with its requirement ID.

These need at least two error or edge cases as well as the normal case: moving a card, working on a card, WIP limits, and results.

## Coverage target

No coverage floor in Increment 1 (`project.md`). The balance check matters more here.

## Stand-ins

No mocks. Tests pass in a fixed seed, or a fixed list of cards, capacities and hopping rolls, so each expected figure can be worked out by hand.

## Test data

- Small hand-made decks inside the tests for single rules.
- The worked example in `requirements.md` for the results.
- Seeds 1 to 200 for the balance check. They stay fixed, so a failure can be repeated. Never pick other seeds to make the check pass.

## Test-first record

For each Red step, record the command and its failing output before writing the code.
