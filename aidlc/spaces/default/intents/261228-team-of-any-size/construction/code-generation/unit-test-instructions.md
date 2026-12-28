# Test instructions: Increment 8

## Setup

- Node's built-in test runner. No packages, no install step and no configuration file.
- `js/engine.js`, `js/view.js`, `js/faces.js` and the new `js/timer.js` load in Node with `require`.

## Commands

Run from the project folder. The existing tests, before anything changes:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js tests/stress.test.js tests/limits.test.js
```

All tests of this increment, together with the existing ones:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js tests/stress.test.js tests/limits.test.js tests/team.test.js tests/team-words.test.js tests/team-balance.test.js tests/timer.test.js tests/stacks.test.js
```

Node runs the files side by side.

## What is tested

| File | Covers |
|---|---|
| `tests/team.test.js` (new) | FR33.2 to FR33.5, FR34 and NFR59: roles, names, decks, two specialties, limits, tries and animals for all 11 sizes |
| `tests/team-words.test.js` (new) | FR33.8, FR34.6, FR34.7, FR35 and NFR63: names, the hint, the review before and after, and the end of a round |
| `tests/team-balance.test.js` (new) | NFR60 and NFR61: 200 games for each size |
| `tests/stacks.test.js` (new) | FR37: which cards are stacked, and what a stack says |
| `tests/view.test.js` | FR38.1 and FR38.2: four key figures, and the other seven |
| `tests/timer.test.js` (new) | FR36, with a clock that the test moves |
| `tests/no-lock-ups.test.js` | NFR62: random moves for teams of 2, 3, 7 and 12, beside those of 4 |
| `tests/unchanged-rules.test.js` | NFR58: all saved games, for a team of 4. This file does not change |
| `tests/faces.test.js` | FR34.9: 12 animals, three moods each |
| `tests/page.test.js` | FR33, FR35, FR36, FR37.4, FR37.5, FR38.2 and NFR70 on the page |
| `tests/page-files.test.js` | NFR64, NFR67 and NFR68: the files, the labels, the order of the parts, and nothing stored or sent |

At least one test per requirement that can be tested without a browser, and five to eight for each part. Each test name starts with its requirement ID.

## Coverage target

No coverage floor is set (`project.md`). The existing tests must stay green.

## Stand-ins

`tests/page.test.js` uses a small stand-in for the browser's page and clock. Elsewhere there are no mocks. Tests use fixed seeds or small hand-made boards.

## Test data

The five files with saved results. They are not edited or made again. No new file is needed, because a team of 4 must give the same results as before.

## Test-first record

For each Red step, record the command and its failing output in the plan before writing the code.
