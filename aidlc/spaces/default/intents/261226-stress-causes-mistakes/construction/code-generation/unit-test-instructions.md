# Test instructions: Increment 6

## Setup

- Node's built-in test runner. No packages, no install step and no configuration file.
- `js/engine.js`, `js/view.js` and `js/faces.js` load in Node with `require`.

## Commands

Run from the project folder. The existing tests, before anything changes:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js
```

All tests of this increment, together with the existing ones:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js tests/stress.test.js
```

## What is tested

| File | Covers |
|---|---|
| `tests/stress.test.js` (new) | FR26.1 to FR26.5, FR27.1 to FR27.4, NFR40 and NFR44: the draw, the examples, the counts and the words |
| `tests/unchanged-rules.test.js` | NFR43: 200 games saved from Increment 5, and the 600 older ones, with stress switched off |
| `tests/balance.test.js` | NFR41 and NFR42: the balance checks and the report, with stress on |
| `tests/no-lock-ups.test.js` | NFR44: random moves, with stress on |
| `tests/view.test.js` | FR27.2: the eleven rows |
| `tests/page-files.test.js` | FR27.5 and NFR45: "How to play" and the files |

At least one test per requirement that can be tested without a browser, and five to eight for each part. Each test name starts with its requirement ID.

## Coverage target

No coverage floor is set (`project.md`). The existing tests must stay green.

## Stand-ins

`tests/page.test.js` uses a small stand-in for the browser's page. Elsewhere there are no mocks. Tests use fixed seeds or small hand-made boards.

## Test data

- The examples in `functional-spec.md`, Workflow 3.
- `tests/saved-results-5.json`, made once from the unchanged code of Increment 5. After that it is not edited or made again.
- The three older files with saved results. They are not edited or made again.

## Test-first record

For each Red step, record the command and its failing output in the plan before writing the code.
