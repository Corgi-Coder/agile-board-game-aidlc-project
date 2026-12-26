# Test instructions: Increment 5

## Setup

- Node's built-in test runner. No packages, no install step and no configuration file.
- `js/engine.js`, `js/view.js` and the new `js/faces.js` load in Node with `require`.

## Commands

Run from the project folder. The existing tests, before anything changes:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js
```

All tests of this increment, together with the existing ones:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js
```

## What is tested

| File | Covers |
|---|---|
| `tests/faces.test.js` (new) | FR24.1 to FR24.3, FR24.6, and FR25.1 to FR25.4 and FR25.7: the animals, the drawings, and the moods on small hand-made boards |
| `tests/unchanged-rules.test.js` | NFR34: 200 games saved from Increment 4 with all rules on, and the 400 older ones |
| `tests/view.test.js` | FR24.7: the words on a card, short and in full |
| `tests/page.test.js` | FR24.4, FR24.5, FR25.2, FR25.5: what the real `page.js` puts on the page |
| `tests/page-files.test.js` | FR23.2 to FR23.5, FR25.6, NFR35, NFR37 and NFR38: colours, contrast, edges and files |

At least one test per requirement that can be tested without a browser, and five to eight for each part. Each test name starts with its requirement ID.

## Coverage target

No coverage floor is set (`project.md`). The existing tests must stay green.

## Stand-ins

`tests/page.test.js` uses a small stand-in for the browser's page. Elsewhere there are no mocks. Tests use fixed seeds or small hand-made boards.

## Test data

- The examples in the table of moods in `requirements.md` (FR25).
- `tests/saved-results-4.json`, made once from the unchanged code of Increment 4. After that it is not edited or made again.
- `tests/saved-results.json` and `tests/saved-results-3.json`. They are not edited or made again.

## Test-first record

For each Red step, record the command and its failing output in the plan before writing the code.
