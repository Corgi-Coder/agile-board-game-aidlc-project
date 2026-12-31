# Test instructions: Increment 10

## Setup

- Node's built-in test runner. No packages, no install step and no configuration file. The tests below never need Wrangler or a network.
- All files in `js/` that hold logic, and `service/online-room.js` and `service/disclosure.js`, load in Node with `require`. `service/worker.mjs` loads with `import()`.
- Only the script with real connections needs Wrangler, in `C:\Users\Ramage\agile-board-game-tools`.

## Commands

Run from the project folder. The existing tests, before anything changes:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js tests/stress.test.js tests/limits.test.js tests/team.test.js tests/team-words.test.js tests/team-balance.test.js tests/timer.test.js tests/stacks.test.js tests/themes.test.js tests/outlines.test.js
```

All tests of this increment, together with the existing ones:

```
node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js tests/stress.test.js tests/limits.test.js tests/team.test.js tests/team-words.test.js tests/team-balance.test.js tests/timer.test.js tests/stacks.test.js tests/themes.test.js tests/outlines.test.js tests/away-moves.test.js tests/messages.test.js tests/online-room.test.js tests/disclosure.test.js tests/online-games.test.js tests/service.test.js tests/service-link.test.js tests/online-words.test.js tests/online-page.test.js tests/results-sheet.test.js tests/project-files.test.js
```

Real connections on this computer. The script starts the service with Wrangler, plays, and stops it again:

```
node service/checks/play.mjs --on-this-computer --tools C:/Users/Ramage/agile-board-game-tools
```

Node runs the test files side by side.

## What is tested

| File | Covers |
|---|---|
| `tests/away-moves.test.js` (new) | BR38.1, BR38.3, BR38.5: possible moves, and the computer that does not hop |
| `tests/messages.test.js` (new) | NFR84.1, NFR86.2, NFR89.3, NFR92.1, BR45.1, BR45.3: messages, names, versions, and changes |
| `tests/online-room.test.js` (new) | FR43 to FR47, FR49, NFR83, NFR92.2, BR36 to BR41, BR44: the lobby, rights, the day, clocks, pauses and rounds |
| `tests/disclosure.test.js` (new) | FR47.5, NFR83.3, NFR83.4, BR42: what a page may know |
| `tests/online-games.test.js` (new) | NFR81.2, NFR81.4, NFR89.1: whole games with dropouts, the same figures as locally, sizes and speed |
| `tests/service.test.js` (new) | NFR79.3 to NFR79.5, NFR80.1, NFR80.2, NFR80.4, NFR82, NFR84, NFR85, NFR87: the front door, storing, limits, deleting and logs |
| `tests/service-link.test.js` (new) | FR43.9, FR46, NFR80.1, NFR82.3, NFR87.6, BR40: connecting and coming back |
| `tests/online-words.test.js` (new) | BR37.6, BR37.7, BR42.4: all online words |
| `tests/online-page.test.js` (new) | FR42 to FR49, NFR86.1, NFR90.2: the first page, the lobby, the board, the alert and the bar |
| `tests/results-sheet.test.js` (new) | FR48, NFR86.3, BR43 |
| `tests/project-files.test.js` (new) | NFR79.1, NFR81.7, NFR87.4, NFR88.1, NFR91.1, NFR91.2: addresses, packages, keys, size and settings |
| `tests/page.test.js`, `tests/page-files.test.js` | FR42.1 and NFR90.1: the local game, and the look of the new parts |
| `tests/unchanged-rules.test.js` | NFR89.1: all saved games. This file does not change |
| `service/checks/play.mjs` (new) | FR46.7, NFR81.1, NFR84.2, NFR85.1 over real connections |

At least one test per requirement that can be tested without a browser, and five to eight for each part. More where rights, secrets or clocks are concerned. Each test name starts with its requirement or rule ID.

## Coverage target

No coverage floor is set (`project.md`). The existing tests must stay green. The limits of NFR Requirements are not made easier to make a test pass.

## Stand-ins

- The small stand-in for the browser's page and clock moves from `tests/page.test.js` to `tests/helpers/stand-in-page.js`, so that the online page can use it too.
- `tests/helpers/stand-in-cloudflare.js` stands in for storage, connections and wake-ups. The script with real connections checks that it is right about them.
- Time, random numbers and secrets are passed in. No test waits for real seconds.

## Test data

The files with saved results. They are not edited or made again. Whole online games are made from fixed seeds.

## Test-first record

For each Red step, record the command and its failing output in the plan before writing the code.
