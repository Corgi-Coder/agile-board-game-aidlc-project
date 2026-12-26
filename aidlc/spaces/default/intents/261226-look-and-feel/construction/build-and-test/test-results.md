# Test results: Increment 5

## Build

No build step. All four scripts pass `node --check`.

## Automated tests (Node)

Command: `node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js`

Exit code 0. **391 tests: 391 passed, 0 failed, 0 skipped.** No coverage floor applies.

The typical results of 200 automatic games are the same as in Increment 4: 8.7, 22.7 and 26.4 coins, and 4, 11 and 12 cards.

How often people were in each mood at the end of a day, over 200 automatic games:

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Stressed | 44% | 34% | 14% |
| Relaxed | 0% | 0% | 5% |

## Checked in a real browser

**From disk, in Microsoft Edge without a window:** `index.html` itself opened at Round 1. A copy was played through all three rounds by a small added script, with faces on every day and no script errors.

**In the desktop app's built-in browser, served from this computer.** Increment 4 and the new game played the same 6 games side by side at 940 by 640 and at 1280 by 720 pixels. This was repeated after the fixes from the review:

- 17,598 cards were compared at each size, 19 of them with three names. No card was taller, and no person at the top was.
- The board was 6 pixels taller in 1 of 757 moments, because two "Needs card" labels in one column get room of their own.
- No face touched a button, a title or the edge of a card. No words were cut off, and nothing scrolled sideways.
- The face on a card always matched the large one. The results tables matched in all 6 games. There were no script errors.

**The new row and question**, at 940 by 640 pixels: seen in the Round 3 review and on the results screen. In 12 more games nothing scrolled sideways, there were no script errors, and the question fitted the results.

**No news break at Fast:** a whole round took 19 seconds. The longest time without a new message was 0.2 seconds, and the news was shown on days 4 and 6.

Checked once, before those fixes, which changed no colours or layout:

- The lowest contrast of text was 5.7 to 1, on the start and board screens.
- People can be chosen with the keyboard, and the focus can be seen.
- In the simulation, the numbers that pop off cards never covered a face.

**Not checked:** a real screen reader, zooming in to 200%, phones, and other browsers than Chrome and Edge.

## Owner's play-through

**First play, 2026-12-26.**

| Question | Answer |
|---|---|
| Is the game nicer to look at? | "Yes, a lot" |
| Could you see who was overloaded without reading the numbers? | "I assume this is what mood is trying to tell me." To be asked again |
| Were the animals easy to tell apart? | "Yes, animals were easy to tell apart" |
| Are the shorter words clear enough? | "Yes, clear enough" |

The owner also asked for a question or a result about "happy teams are productive teams", and chose both. Typical games over 200 automatic ones:

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Stressed days, out of 40 | 17 | 13 | 6 |
| Value delivered | 8.7 coins | 22.7 coins | 26.4 coins |

Round 3 had fewer stressed days than Round 1 in all 200 games. Within one round, more stress went with less value, but only weakly in Rounds 1 and 3. Juggling cards causes both, so this does not show that stress itself costs value.

More rework for a stressed developer is in the backlog, because it changes the rules.

**Second play, 2026-12-26.**

| Question | Answer |
|---|---|
| Are the new row and question clear, and do they make your point? | "Yes, makes it more clear and gives people space to reflect on it" |
| Did the faces show who was overloaded? | "Yes" |

The owner asked for one more change: no news break at Fast, or a new speed without one. Fast now has none.
