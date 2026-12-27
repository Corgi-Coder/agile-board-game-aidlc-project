# Test instructions: Increment 7

## Setup

- Node's built-in test runner. No packages, no install step and no configuration file.
- `js/engine.js`, `js/view.js` and `js/faces.js` load in Node with `require`.

## Commands

Run from the project folder. The existing tests, before anything changes:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js tests/stress.test.js
```

All tests of this increment, together with the existing ones:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js tests/stress.test.js tests/limits.test.js
```

Node runs the files side by side.

## What is tested

| File | Covers |
|---|---|
| `tests/limits.test.js` (new) | FR28 to FR32: choosing and changing limits, guesses, tries, and all new words |
| `tests/unchanged-rules.test.js` | NFR48 and NFR53: 200 games saved from Increment 6, played with 2 / 3 / 2 as the team's choice, and all older saved games |
| `tests/balance.test.js` | NFR49 to NFR51: the balance checks, the 12 sets of the hint, and 6 / 6 / 1 |
| `tests/no-lock-ups.test.js` | NFR54: random moves with random limits, and with a change at a random moment |
| `tests/page.test.js` | FR28.3, FR29, FR30.2 and FR31 on the page |
| `tests/page-files.test.js` | NFR55 and NFR56: the files, the labels, and the order of the parts |
| `tests/view.test.js` | FR28.2: the introduction to Round 3 |

At least one test per requirement that can be tested without a browser, and five to eight for each part. Each test name starts with its requirement ID.

## Coverage target

No coverage floor is set (`project.md`). The existing tests must stay green.

## Stand-ins

`tests/page.test.js` uses a small stand-in for the browser's page. Elsewhere there are no mocks. Tests use fixed seeds or small hand-made boards.

## Test data

- `tests/saved-results-6.json`, made once from the unchanged code of Increment 6. After that it is not edited or made again.
- The four older files with saved results. They are not edited or made again.

## Test-first record

For each Red step, record the command and its failing output in the plan before writing the code.
