# Code plan: Increment 10, join from different computers

## Summary

- Builds: online games with one link: a first page with two choices, a lobby, everyone playing the same day at once, alerts and "Away", the facilitator's bar, results to print or save, and the service behind it. It all runs on your own computer first, and nothing goes online in this step
- Touches: `js/page.js` (its drawing moves to a new `js/screens.js`), small additions to `js/engine.js`, seven other new files in `js/`, a new folder `service/`, `index.html`, `css/styles.css`, new and existing tests, and `.gitignore` only if Wrangler needs it. Installs Wrangler 4.177.0 next to the project
- Tests: about 150 new automated tests, all 685 existing ones kept (some look in another file or click "Play here" first), a script that plays over real connections on this computer, and a check in two browsers

## What this plan follows

- `inception/requirements-analysis/requirements.md`: FR42 to FR49, and NFR79 to NFR93
- `inception/domain-design/`: the parts, and why they are separate
- `construction/functional-design/`: the rules (BR35.1 to BR45.3), what is remembered, what a page may know, and all texts and pictures you approved
- `construction/nfr-requirements/`: the 63 limits
- `construction/infrastructure-design/`: how it runs at Cloudflare, with your eight fixes

## How it is built

| File | Part | What it does |
|---|---|---|
| `js/engine.js` | GameRules | Two additions: whether someone has a possible move, and one computer move for one person without hopping. No rule changes |
| `js/screens.js` (new) | Screens | The drawing that is in `js/page.js` now. It shows any game it is given, and reports what was clicked |
| `js/page.js` | LocalGame | What stays: the start screen, the moves and the simulation of the local game |
| `js/messages.js` (new) | Messages | The form of every message, its checks, the version number, and turning two states into a set of changes |
| `js/online-words.js` (new) | GameWords | The words of the lobby, alerts, waiting, connection and the facilitator's bar |
| `js/online-address.js` (new) | setting | The address of the service. It stays empty until publishing, and then the page offers only the local game |
| `js/service-link.js` (new) | ServiceLink | Connecting, coming back, and the pass in the browser. The only file that may connect or store something |
| `js/online-page.js` (new) | OnlinePage | The lobby, the alert, the facilitator's bar, and the shared screens for an online game |
| `js/results-sheet.js` (new) | ResultsSheet | The results to print or save |
| `js/entrance.js` (new) | Entrance | The first page, and reading the link |
| `service/online-room.js` (new) | OnlineRoom | Everything that is decided about an online game. It gets the time and random numbers from outside |
| `service/disclosure.js` (new) | Disclosure | What each page may know |
| `service/worker.mjs` (new) | GameService | The front door, one program for each game (`GameRoom`), and the list for cleaning up (`GameList`). The only file that knows Cloudflare |
| `service/wrangler.jsonc`, `service/README.md`, `service/checks/` (new) | setup | The settings, the guide for publishing, and three scripts: play with pretended players, copy the page for the trial, and serve the page on this computer |

The room and the disclosure are in `service/`, because the page never loads them. The rules, themes and timer are the same files on both sides (NFR89.2).

**What is remembered**

All of it is described in `functional-design/entities.md`. Nothing is added that no requirement asks for.

| Item | Fields | Where | Asked for by |
|---|---|---|---|
| OnlineGame | `gameId`, `phase`, `themeId`, `facilitatorPass`, `isFacilitatorConnected`, `facilitatorLostAt`, `places`, `removedPasses`, `game`, `limitsSoFar`, `guessSoFar`, `isRevealed`, `timer`, `isPausedByFacilitator`, `latest`, `lastDayEnd`, `lastUsedAt`, `revision`, `formVersion`, `logNumber`, `messagesToday` | Service, one record | FR43 to FR49, ADR-008, NFR92.2, NFR87.8, NFR85.4 |
| Place | `placeId`, `pass`, `name`, `isTyped`, `characterNumber`, `personId`, `isConnected`, `isAway`, `isRemoved`, `clockStartedAt` | In the record | FR43, FR45, FR46 |
| Connection | `role`, `placeId`, `lastSignOfLife`, `messagesThisSecond`, and for the other limits `messagesThisMinute` and the moments a pass was cut off | Memory only | BR40.2, BR45.2, NFR85.1, NFR85.5 |
| NewGameCount | `scrambledAddress`, `count`, `endsAt` | `GameList` | NFR85.3 |
| GameToCheck | `scrambledGameId`, `checkAfter` | `GameList` | NFR87.10 |
| Daily secret | `secret`, `madeOn` | `GameList` | NFR87.2 |
| StoredPass | `gameId`, `pass`, `lastUsedAt` | Browser | FR46.2, FR46.5, NFR87.6 |

## Steps

In each "Red" step the tests are written first, run, and their failure is written down below. In each "Green" step the code is written until they pass. "Refactor" tidies up with the whole suite passing. There are no user stories, so each step names its requirements.

The order differs from the usual one in one point. After the drawing has moved, a thin game goes through all layers first: two browsers, one lobby, one move. Real connections are the largest unknown, so they are tried before the rest is built on them.

**Before any code changes**

- [x] Step 1: Bring the last two lists up to date with the eight fixes: `functional-design/rules.md` (BR35.4) and `infrastructure-design/traceability.json` (the 12 missing limits). Run the check of both
- [x] Step 2: Run the first command in `unit-test-instructions.md`, and confirm that all 685 tests pass
- [x] Step 3: Install Wrangler 4.177.0 in `C:\Users\Ramage\agile-board-game-tools`, with its usage reports switched off in `service/wrangler.jsonc` before the first use. Make the project structure of `service/`. Check that Wrangler can put `js/engine.js`, `js/themes.js` and `js/timer.js` together with a small service, and run it on this computer. If it cannot, stop and tell the owner (NFR89.2, NFR91.2, NFR91.3)

**The drawing moves, and nothing changes**

- [x] Step 4: Red: the existing tests of the page also load `js/screens.js`, and a new test says that `js/screens.js` makes no moves and starts no game (ADR-004, FR42.1)
- [x] Step 5: Green: move the drawing from `js/page.js` to `js/screens.js`. It is told what to show: the game, who is looking, which controls there are, names and characters, the timer and the message
- [x] Step 6: Refactor, run the whole suite, and play one local game from disk in the browser

**A thin game through everything**

- [x] Step 7: Red: tests for a new game, joining with a name, starting with two players, one move that everyone sees, a refused move, and a page without a pass
- [x] Step 8: Green: the smallest `messages.js`, `online-room.js`, `disclosure.js`, `worker.mjs`, `service-link.js`, `online-page.js` and `entrance.js` that do this
- [x] Step 9: Try it in the browser: two windows in one lobby, and one move that shows in both. Look at a page in the background for several minutes: does it still answer the service? (BR40.2)

**What is remembered and sent**

- [x] Step 10: Red: tests for every message kind with right and wrong values, too long, unknown, wrong types, extra fields, very large numbers and `__proto__`, the version number, and tidying names (NFR84.1, NFR86.2, NFR92.1, BR45.1, BR45.3)
- [x] Step 11: Red: tests that changes put together equal the whole state, and for the record: its fields and nothing else, a game of the version before, and one of an unknown version (NFR87.1, NFR89.3, NFR92.2, BR42.3)
- [x] Step 12: Green: `js/messages.js` and the record in `service/online-room.js`, then refactor

**Storing and deleting**

- [x] Step 13: Red: tests with a stand-in for the storage: stored once for each action or wake-up and before anyone is told, a restart in the middle of a day, closing, 24 hours without use, wake-ups that fail for 48 hours, the daily check, and the hourly count for each network (FR46.7, FR49.1 to FR49.3, NFR79.3, NFR80.2, NFR85.3, NFR85.5, NFR87.2, NFR87.5, NFR87.10)
- [x] Step 14: Green: storing, waking and cleaning up in `service/worker.mjs`, then refactor

**The rules of an online game**

- [x] Step 15: Red: tests for the two additions to the rules, and that all saved games still match (BR38.1, BR38.3, BR38.5, NFR89.1)
- [x] Step 16: Green: `js/engine.js`, then refactor
- [x] Step 17: Red: tests for the lobby and for rights: every message kind for a facilitator, a player, another player, a removed player, a watcher and a stranger (FR43, NFR83.1, NFR83.2, NFR83.5, BR36, BR37.1)
- [x] Step 18: Red: tests for the day: taking the same card, late and double clicks, "Clock out", "End day", the computer after everyone who is present, and days that always end (FR44, FR45.4, FR45.5, BR37, BR38)
- [x] Step 19: Red: tests for the clocks at 9.9, 10, 29.9 and 30 seconds, away and back, the three reasons to pause, and a facilitator who is gone for 9 and for 11 seconds (FR45, FR46.3 to FR46.6, BR39, BR40)
- [x] Step 20: Red: tests for rounds and reviews: only the facilitator moves everyone on, limits and guess, the one change of limits, the timer, and starting over (FR47.1 to FR47.5, FR49.1, BR41, BR44.1)
- [x] Step 21: Green: `service/online-room.js`, one group after the other, then refactor
- [x] Step 22: Red: tests that search everything sent in whole games for passes, the seed, hidden problems and defects, later points, plans to come, and figures before the reveal. Also the size of what is sent (FR47.5, NFR81.4, NFR83.3, NFR83.4, BR42)
- [x] Step 23: Green: `service/disclosure.js`, then refactor
- [x] Step 24: Whole games in both ways: 20 games give the same figures online and locally, and 95% of the moves are decided and stored within 50 milliseconds on this computer (NFR81.2, NFR89.1)

**The front door**

- [x] Step 25: Red: tests for `/health`, `/new` and `/join`, other origins, unknown and closed games with the same answer, secrets of 128 bits, 60 connections and 40 watchers, 53 people behind one address, too many messages, 10 broken messages, an error inside, a used-up limit, signs of life, a forgotten game over 24 hours, and the log lines (NFR79.4, NFR79.5, NFR80.1, NFR80.4, NFR82, NFR84, NFR85, NFR87.3, NFR87.7, NFR87.8, BR45)
- [x] Step 26: Green: `service/worker.mjs`, then refactor

**The page**

- [x] Step 27: Red: tests for coming back: the pauses between tries, a lost move that is never sent again, a missing number, two windows, a dead link, another version, no answer in 10 seconds, the pass in the browser, and no secret in any address (FR46.1, FR46.2, FR46.5, FR46.6, FR43.9, NFR80.1, NFR81.6, NFR82.3, NFR87.6, BR35.4, BR40)
- [x] Step 28: Green: `js/service-link.js`, then refactor
- [x] Step 29: Red: tests for all online words. For every kind of move in whole games, the page says the same as the local game (BR37.6, BR37.7, BR42.4, FR44.3)
- [x] Step 30: Green: `js/online-words.js`, then refactor
- [x] Step 31: Red: tests that click through it: the first page, also from disk and without an address, the lobby for both kinds of people, the board of a player, a watcher and the facilitator, the alert and its countdown, "Away", all confirmations, reviews, the comparison and the connection messages. Names such as `<b>Al</b>` show as typed everywhere (FR42.1 to FR42.4, FR43 to FR49, NFR86.1, NFR90.2)
- [x] Step 32: Red: tests for the results sheet: figures, limits, pile-ups, charts and date, no names, no link, no script, and nothing loaded (FR48, NFR86.3, BR43)
- [x] Step 33: Red: tests for the files: only `service-link.js` connects or stores, no other addresses, encrypted only, no packages, keys or passwords, at most 100 kB more for the page, contrast and labels of the new parts in all three themes, and the settings of the service (NFR79.1, NFR81.7, NFR87.4, NFR88.1, NFR90.1, NFR91.1, NFR91.2)
- [x] Step 34: Green: `js/entrance.js`, `js/online-page.js`, `js/results-sheet.js`, `index.html` and `css/styles.css`
- [x] Step 35: Refactor, then run the whole suite

**Setup, and trying it for real on this computer**

- [x] Step 36: Finish `service/wrangler.jsonc` with its three setups, the three scripts and `service/README.md`: publishing, checking, going back, removing, the sign-in command with its limited rights (checked against this Wrangler), and where to see the use of each limit (NFR79.6, NFR87.9, NFR92.3, NFR92.4, NFR93.2)
- [x] Step 37: Run the script with real connections on this computer: a whole game with 33 connections, broken connections, a restart, broken messages, 100 messages at once, and just under 10 a second for a minute (NFR81.1, NFR84.2, NFR85.1, FR46.7)
- [x] Step 38: Check in Edge or Chrome, and in Firefox if it is on this computer, with a facilitator, two players and a watcher, at 940 and 1280 pixels wide and in all three themes: nothing cut off, the keyboard only, print preview on A4 and Letter, drawing within 100 milliseconds, and the start of the local game. Then play the local game from disk without the service (NFR80.3, NFR81.3, NFR81.5, NFR81.7, NFR90, FR42.1, FR48.1)
- [x] Step 39: Record what was built, and link each requirement, rule and limit to its code or test

## Existing tests that change

| Test | Why |
|---|---|
| `page.test.js`: how the page is opened | It loads the new files too, and clicks "Play here" first. What it checks stays the same |
| `page-files.test.js`: the list of scripts, and the order of the start screen | There are new scripts, and a first page |
| `page-files.test.js`: checks that search `js/page.js` | They search `js/screens.js` as well, because the drawing is there now |
| `page-files.test.js`: nothing is stored, sent or loaded from elsewhere (NFR64, NFR75) | As strict as now for the files of the local game. The online files get their own check in Step 33 |
| `stress.test.js` and `view.test.js`: one check each that searches `js/page.js` | They search `js/screens.js` as well |

The saved games and `unchanged-rules.test.js` do not change. If another existing test fails, it is reported and not quietly edited.

## Your files

| File | Change |
|---|---|
| `.gitignore` | One line, `service/.wrangler/`, only if Wrangler cannot be told to put its working files elsewhere |
| `README.md` | Not now. It changes when we publish, and you read it first (FR42.5, FR49.4) |
| The sentence "There is no server" in `project.md` | Not now. I ask you when we publish |

`LICENSE`, `docs/`, `.gitattributes` and `.nojekyll` are not changed by the build. Nothing is committed, merged or published until you ask.

## What this step cannot show

- **How it behaves at Cloudflare.** Speed between real computers, the share of the daily limits and Cloudflare's own page for a used-up limit can only be seen on the trial. For that you make the account first. It comes in the last step, before the public page changes (NFR79.2, NFR81.1, NFR93.1).
- **Safari and a real screen reader.** Safari needs a Mac. The words for screen readers are tested, not how they sound.
- **A watcher who is cut off for flooding can come back sooner than agreed.** Watchers have no pass, so the service cannot recognise them and make them wait. Each new connection has the same limits, and from half of the daily messages watchers are cut off anyway.

## Test-first record

Filled in during the build: for each Red step, which tests failed and why.

### Step 4

```text
> node --test tests/page.test.js tests/page-files.test.js tests/stress.test.js tests/view.test.js
Error: ENOENT: no such file or directory, open '...\js\screens.js'
```

After the move all 686 tests passed, but the browser showed "Cannot set properties of null": the drawing used an element that is not in `index.html`. The stand-in for the page made up every element it was asked for. It now only knows the ids of `index.html`, and then the same mistake failed 83 tests:

```text
> node --test tests/page.test.js
TypeError: Cannot set properties of null (setting 'textContent')
pass 15, fail 83
```

### Step 7

```text
> node --test tests/online-room.test.js tests/service.test.js
Error: Cannot find module '../../js/messages.js'
Error: Cannot find module '../../service/online-room.js'
pass 0, fail 2
```

### Steps 10 and 11

```text
> node --test tests/messages.test.js tests/online-room.test.js
TypeError: Cannot destructure property 'kind' of 'message' as it is null.
TypeError: messages.cleanName is not a function
TypeError: rooms.isReadable is not a function
AssertionError: hello with more / Missing expected exception
pass 8, fail 7
```

The test that changes put together give the whole state passed at once, because the thin game of Step 8 already needed it.

### Step 13

```text
> node --test tests/service.test.js
AssertionError: Expected values to be strictly equal
TypeError: Cannot read properties of undefined (reading 'reason')
TypeError: service.default.scheduled is not a function
TypeError: Cannot destructure property 'storage' of 'service.list(...)' as it is undefined
pass 6, fail 8
```

### Step 15

```text
> node --test tests/away-moves.test.js
TypeError: engine.hasPossibleMove is not a function
TypeError: engine.makeComputerMove is not a function
pass 0, fail 6
```

Afterwards two tests were corrected, because they forgot that a move of one person can give someone else something to do. The code did not change for them.

### Steps 17 to 20

Written and run together, because all of them test `service/online-room.js`.

```text
> node --test tests/online-room.test.js
Error: The day cannot end: not-allowed
TypeError: rooms.whyPaused is not a function
TypeError: Cannot read properties of undefined (reading 'name')
AssertionError: join by removed: undefined
AssertionError: day 1 of round 1 with 2 people never ends
pass 10, fail 34
```

### Step 22

```text
> node --test tests/disclosure.test.js
TypeError: Cannot read properties of undefined (reading 'length')
AssertionError: Expected values to be strictly deep-equal (waitingFor, latest.result)
AssertionError: Expected values to be strictly equal (yourClock)
pass 5, fail 4
```

The five searches for secrets passed at once, because the thin game of Step 8 already sent only what is on the list.

### Step 24

Both tests passed at once, because Steps 21 and 23 already gave this. 20 games, 20 times the same figures.

### Step 25

```text
> node --test tests/service.test.js
TypeError: Cannot read properties of undefined (reading 'reason')
TypeError: Cannot read properties of undefined (reading 'next')
AssertionError: 4 times (wake-ups of a forgotten game)
SyntaxError: Unexpected end of JSON input (/health)
pass 17, fail 22
```

### Step 27

```text
> node --test tests/service-link.test.js
TypeError: onState is not a function
TypeError: Cannot read properties of undefined (reading 'reason')
AssertionError: Missing expected exception (unencrypted addresses)
Error: Offline
pass 1, fail 15
```

### Step 29

```text
> node --test tests/online-words.test.js
TypeError: words.describeRefusal is not a function
TypeError: words.describeNews is not a function
TypeError: words.describeStatus is not a function
(and 11 more words that did not exist)
pass 1, fail 19
```

### Steps 31 to 33

```text
> node --test tests/online-page.test.js tests/results-sheet.test.js
TypeError: browser.setTimeout is not a function (25 times, the thin page of Step 8 still used the first form of the link)
TypeError: sheet.describeSheet is not a function
pass 1, fail 28

> node --test tests/project-files.test.js
AssertionError: .your-move has no rule
TypeError: Cannot convert undefined or null to object (the setups "trial" and "local")
Error: ENOENT: no such file or directory, open '...\service\README.md'
pass 11, fail 6
```

The settings and the guide belong to Step 36, but their tests are here. So both are written before the whole suite runs in Step 35.

**Steps 34 to 36, Green, Refactor and setup**

The whole suite, `node --test tests/*.test.js`: 883 tests, 883 passed. While the page tests were made to pass, mistakes in the tests' own stand-ins were corrected (a real browser adds the `#` to the address by itself, and lets a click reach what is around it). Two mistakes in the page were found and corrected: a page that had left kept trying to connect, and a change of the limits was not told to everyone with the limits before it (FR47.3).

NFR81.7 failed at first: the online game added 105,554 bytes. The checks of incoming messages and `compare` moved to a new file, `service/incoming.js`, because the page never uses them, and repeated code became tables. It is now 99,507 bytes. The limit was not changed.

**Step 37, real connections on this computer**

`node service/checks/play.mjs --on-this-computer --tools C:/Users/Ramage/agile-board-game-tools` passed in 157 seconds: 33 connections, 1024 actions, 95% on every screen within 22 ms and 99% within 31 ms (the slowest 221 ms). Three broken connections and a restart in the middle of a day lost nothing. Broken messages, 100 at once and too many in a minute cut off only their sender.

Earlier runs found one mistake in the service. It did not answer when a page closed its connection, so the other side stayed half open. Red first (`BR40.5 a page that closes its connection gets an answer`: `undefined !== true`), then corrected. Two new tests that failed now and then by chance were corrected as well: they expected a second move from someone who sometimes had no points left.

**Step 9, the last part, and Step 38, in the browser**

In Edge 159, without a window, with an empty profile and every address outside this computer blocked. Firefox is not on this computer.

- A page in the background for 8 minutes kept its one connection and answered all 98 questions. (BR40.2)
- A facilitator, two players and a watcher played a whole game, at 940 and 1280 pixels: nothing cut off, no errors. With 12 people in the lobby in all three themes and on the board. The print preview on A4 and Letter has two pages and no names.
- With the keyboard only, everything can be done except taking a card into a column in Rounds 2 and 3. That needs dragging, as in the local game of today.
- Drawing a change with 12 people: 95% within 10 ms, the slowest 22 ms, without the painting of the screen itself. The local game starts in 26 ms, and before in 25 ms.
- The local game was played from disk to the comparison. Without the service the page says that online play is not available, and "Play here" works.

Mistakes that this found, each corrected after a failing test: no lobby for whoever opened the link when all 12 places were taken (`undefined`, expected `lobby-screen`); "There is nothing you can do right now" for someone who was away and still had work (`null`, expected the words about lost points); and a click in the middle of the end of a day that counted for the new day (BR37.3).

## Testing Contract

```json
{
  "version": 1,
  "methodology": "tdd",
  "source": "project",
  "ordering": "For each requirement, write a failing test first, then the code that makes it pass, then run the whole suite and keep it green.",
  "scope": "refactor",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "project",
      "text": "- **Methodology**: tdd\n- **Ordering**: For each requirement, write a failing test first, then the code\n  that makes it pass, then run the whole suite and keep it green.\n- Game engine tests run with `node --test`. Randomness is passed in.\n- The balance check in `docs/increments.md` is part of the suite.\n- No coverage floor in Increment 1.\n- Done means the full suite passes and the owner has played the increment."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "tdd",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - Red: write the failing tests and record the failing command output.",
      "Data model / database behavior - Green: implement only enough behavior to pass.",
      "Data model / database behavior - Refactor: improve the implementation while tests stay green.",
      "Repository / data access - Red: write the failing tests and record the failing command output.",
      "Repository / data access - Green: implement only enough behavior to pass.",
      "Repository / data access - Refactor: improve the implementation while tests stay green.",
      "Business logic - Red: write the failing tests and record the failing command output.",
      "Business logic - Green: implement only enough behavior to pass.",
      "Business logic - Refactor: improve the implementation while tests stay green.",
      "API / endpoint - Red: write the failing tests and record the failing command output.",
      "API / endpoint - Green: implement only enough behavior to pass.",
      "API / endpoint - Refactor: improve the implementation while tests stay green.",
      "Frontend behavior - Red: write the failing tests and record the failing command output.",
      "Frontend behavior - Green: implement only enough behavior to pass.",
      "Frontend behavior - Refactor: improve the implementation while tests stay green.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:f60f73410693ffa74ebe06f90a9dd29f33cc72332caf62bb81ea620249603ada",
  "contract_sha256": "sha256:c7b464d8df0f8930a73b38643dd3457b7f30f13dbd1453b6f029f3cbf8fec506"
}
```
