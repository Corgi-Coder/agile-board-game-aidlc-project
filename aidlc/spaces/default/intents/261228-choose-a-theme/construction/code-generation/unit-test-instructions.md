# Test instructions: Increment 9

## Setup

- Node's built-in test runner. No packages, no install step and no configuration file.
- `js/engine.js`, `js/view.js`, `js/faces.js`, `js/timer.js` and the new `js/themes.js` load in Node with `require`.

## Commands

Run from the project folder. The existing tests, before anything changes:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js tests/stress.test.js tests/limits.test.js tests/team.test.js tests/team-words.test.js tests/team-balance.test.js tests/timer.test.js tests/stacks.test.js
```

All tests of this increment, together with the existing ones:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js tests/stress.test.js tests/limits.test.js tests/team.test.js tests/team-words.test.js tests/team-balance.test.js tests/timer.test.js tests/stacks.test.js tests/themes.test.js tests/outlines.test.js
```

Node runs the files side by side.

## What is tested

| File | Covers |
|---|---|
| `tests/themes.test.js` (new) | FR39.1, FR39.2, FR40.1, FR40.2 and FR40.4 to FR40.8: themes, characters, also the same one twice, typed names and full forms |
| `tests/outlines.test.js` (new) | FR41.9: the outlines behind the start screen |
| `tests/faces.test.js` | FR40.1, FR41.2 and FR41.3: 36 characters, three moods each |
| `tests/view.test.js`, `tests/team-words.test.js` | FR40.3, FR40.7, NFR74 and NFR76: labels, and what screen readers hear |
| `tests/team.test.js` | FR40.9 and FR40.11: double names, and a game without characters |
| `tests/page.test.js` | FR39.3 to FR39.5, FR40.3, FR40.4, FR40.9 and FR40.10 on the page |
| `tests/page-files.test.js` | FR41.4 to FR41.7, NFR72, NFR74, NFR75 and NFR77: colours, contrast, labels, and nothing stored or sent |
| `tests/unchanged-rules.test.js` | NFR71: all saved games. This file does not change |

At least one test per requirement that can be tested without a browser, and five to eight for each part. Each test name starts with its requirement ID.

## Coverage target

No coverage floor is set (`project.md`). The existing tests must stay green.

## Stand-ins

`tests/page.test.js` uses a small stand-in for the browser's page and clock. Elsewhere there are no mocks. Random choices in a test come from fixed seeds.

## Test data

The files with saved results. They are not edited or made again. No new file is needed.

## Test-first record

For each Red step, record the command and its failing output in the plan before writing the code.
