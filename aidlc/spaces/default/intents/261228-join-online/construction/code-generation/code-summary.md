# Code summary: Increment 10, join from different computers

A facilitator can start an online game, share one link, and lead a class of 2 to 12 players who each play on their own computer. Up to 40 people can watch. It all runs on one computer now. Nothing is online, committed or published, and `js/online-address.js` is empty, so the page still offers only the local game.

Steps 1 to 39 of `code-generation-plan.md` are done.

## Files

**New, for the page (`js/`)**

| File | What it does |
|---|---|
| `screens.js` | The drawing, moved out of `page.js`. Both kinds of game use it |
| `entrance.js` | The first page with two choices, and opening a link |
| `online-page.js` | The lobby, the facilitator's bar, "Your move", and the connection messages |
| `online-words.js` | The words of the online game |
| `service-link.js` | The connection, coming back, and the pass in the browser. The only file that connects or stores |
| `messages.js` | The version number, applying changes, and scrambling the link |
| `results-sheet.js` | The results to print or save |
| `online-address.js` | The address of the service, empty until publishing |

**New, for the service (`service/`)**

| File | What it does |
|---|---|
| `worker.mjs` | The front door, one program for each game, and the list for cleaning up |
| `online-room.js` | The rules of an online game |
| `disclosure.js` | What each page may know |
| `incoming.js` | Checks everything that comes in |
| `wrangler.jsonc`, `README.md` | The settings for three setups, and the guide for publishing, checking, going back and removing |
| `checks/play.mjs`, `copy-page.mjs`, `serve-page.mjs` | Playing over real connections, the copy of the page for the trial, and the page on this computer |

**New tests (`tests/`):** `messages`, `online-room`, `away-moves`, `disclosure`, `service`, `online-games`, `service-link`, `online-words`, `online-page`, `results-sheet` and `project-files`, each ending in `.test.js`, and four stand-ins in `helpers/`.

**Changed:** `js/page.js` (only the local game is left), `js/engine.js` (two functions added, no rule changed), `index.html`, `css/styles.css`, `.gitignore` (the one line `service/.wrangler/`), and four existing tests, as the plan lists.

## Key decisions

- The service decides everything. A page only shows what it gets, and a move shows as done when the service says so.
- Every accepted action is stored once, before anyone is told. A restart in the middle of a day lost nothing.
- What is sent is a written-out list. Passes, hidden problems and defects, later points and plans to come are not on it.
- The computer moves for someone who is away only after everyone who is present has nothing left to do.
- Game rules, themes and timer are the same files in the page and in the service.

## Tests

`node --test tests/*.test.js`: **914 passed, 0 failed**, in 33 seconds. 229 of them are new, and all 685 earlier ones are kept. The failing output of each test-first step is in the plan.

`node service/checks/play.mjs --on-this-computer`: **passed** in every run that was kept. The figures below are from the last one, after the fixes.

| What | Measured | Limit |
|---|---|---|
| From the click to all 33 pages, on this computer | 95% within 80 ms, 99% within 107 ms, slowest 409 ms | 1 s and 2 s |
| Largest move, largest whole state | 1.3 kB, 59 kB | 5 kB, 100 kB |
| Largest other change, such as a new round | 33 kB in an earlier run, 27 kB in the last | none set |
| After a restart in the middle of a game | all 33 back in 0.2 s, nothing lost | nothing lost |
| 100 messages at once | only the sender cut off, next move within 12 ms | 1 s |
| Deciding a move, on stand-ins | 95% within 5 ms | 50 ms |
| Drawing a change with 12 people, in Chrome 156, without the painting itself | 95% within 13 ms, slowest 24 ms | 100 ms |
| Size added to the page | 109,781 bytes | 115,000 bytes, raised from 100,000 by the owner |

**Tried in the browser afterwards:** one whole game with a facilitator, a player and three pretend players, at 1280 pixels wide and the board also at 940, with starting over, closing, and the local game. No errors in the pages.

## Not tested, and why

- **Anything at Cloudflare:** speed between real computers, the share of the daily limits, publishing, going back and the sign-in. It needs the owner's account, and comes with the trial.
- **Two real computers:** all connections came from one.
- **Firefox:** it is not on this computer. **Safari** needs a Mac.
- **A real screen reader:** the words and when they are read out are tested, not how they sound.
- **A stored game of an older version:** there is none yet. An unknown version is tested.

## Differences from the plan

- **`service/incoming.js` is an extra file.** The online game first added 105,554 bytes to the page, over the limit. The checks of incoming messages moved to the service, because the page never uses them. The limit was not changed, and the owner raised the limit to 115,000 on 2026-12-30. About 8,000 bytes are left.
- **One contact with an outside service.** The first test run of Wrangler asked `workers.cloudflare.com` once for example data. No project data was sent, but Cloudflare saw the network address of this computer, and the answer with an approximate location was stored and then deleted. The approved plan says that nothing leaves this computer. The script and the guide now switch this off.
- **The keyboard:** taking a card into a column in Rounds 2 and 3 still needs dragging, as in the local game. NFR90 asks that the new parts work without a mouse. The new parts do, this older part does not.

## Changed after the review, as the owner approved

Each with a failing test first.

| What | Now |
|---|---|
| R-01 | An "Away" player who moves the mouse says "here" once, and not again until the answer. Before, that could cut them off |
| R-02 | The tests use an address of their own, and accept only the one service address in the project. Run once with an example address filled in: the page was 39 bytes over its size limit, so it was made shorter. Now all pass |
| R-03 | Every way to write a newer network address counts as the same network |
| R-04 | Without a connection the moves and the facilitator's buttons are switched off, and look like it |
| R-05 | Visitors who can still join do not take the places of watchers |
| R-06 | When someone was cut off is stored with the game |
| R-07 | An "Away" player also comes back outside the board, such as in a review |
| Names in the lobby | Three boxes in a row, so that names stay whole |
| Day 1 | The facilitator and the watchers no longer read "Click a card" or "Drag a card" |
| Who is watching | Only who chose "Just watch", or cannot join. After a lost connection they still count |

To make room, code and style rules that were written twice are now shared.

## Changed after the owner played it, 2026-12-30

Each with a failing test first.

| What the owner saw | Now |
|---|---|
| With everyone away nothing happened, although the alert said that the computer takes over | The computer finishes the day, and each next one after 30 seconds |
| "Start the clocks" only seemed to reset the timer | It is only there after a pause |
| Both visitors started as Amir | Each starts with a character by chance that nobody has |
| Nobody could see who was watching | Their names are in the lobby, and beside the name of the game |
| The theme changed as a surprise | Everyone in the lobby reads which theme it is |
| The info bar would change all the time with many people | It says how many players have finished. The latest move and the names are gone |
| A new day was easy to miss | It is shown large for 2 seconds |
| The results had no colour, and not who played | They have the colours of the theme, and a column with who played |
| With every player removed the game stopped | The computer plays on, as when everyone is away |
| Someone who was removed read "Too many messages. Wait a moment." and lost the connection for 10 seconds | They keep the limit of a player for a minute, because what they sent as one still counted against the lower limit of a watcher |
| It was hard to notice that the points for the day were used up | "No points left" is shown large, the board turns grey, and the own box says "Finished". Also in the local game |
| Only one of the two ways to play looked highlighted | Both look the same |

## Known, and open for the owner

- Several short texts were written during the build, because the design had none.
- `README.md` and the sentence about "no server" in `project.md` change at publishing, with the owner's yes.
