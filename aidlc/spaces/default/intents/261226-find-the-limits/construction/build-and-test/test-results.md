# Test results: Increment 7

## Build

No build step. All four scripts pass `node --check`.

## Automated tests (Node)

Command: `node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js tests/stress.test.js tests/limits.test.js`

**496 tests: 496 passed, 0 failed, 0 skipped.** No coverage floor applies. This run was made after the fixes from the review and the change that the owner asked for.

Typical value of 200 automatic games:

| Limits (Analysis / Dev / Test) | Value |
|---|---|
| Round 2, no limits | 21.8 coins |
| 2 / 3 / 2 | 26.0 coins |
| The 12 sets of the hint | 23.8 to 26.0 coins |
| 1 / 1 / 1 | 22.6 coins |
| 6 / 6 / 1 | 16.9 coins |

## Checked in a real browser

**From disk, in Microsoft Edge without a window:** `index.html` itself opened at Round 1. A copy was played through all three rounds by a small added script, with limits, guesses and a try, and no script errors.

**In the desktop app's built-in browser, served from this computer**, at 940 by 640 and 1280 by 720 pixels:

- The introduction, the window, the board after a change, the reviews, and the results with 10 rows: nothing scrolled sideways or was cut off.
- After the fixes, a real game with all three columns too full: the message takes two lines at 940 by 640, and the board stays where it is.
- A try takes about 0.1 seconds. The results screen opens in 0.24 seconds.
- Three limits were picked and tried with the keyboard only. Escape closes the window.
- The same limits again: a new row each time, with other figures for the one game and the same typical figures. Ten rows fit at 940 by 640. Such a try takes less than 0.01 seconds.

**Not checked:** a real screen reader, zooming in to 200%, phones, and other browsers than Edge and the built-in one.

## Owner's play-through

**2026-12-27.**

| Question | Answer |
|---|---|
| Could you find out for yourself which limits work? | "At the end yes, being able to pick other limits and immediately see the results was great." |
| Did anything look wrong, or was anything hard to read? | "I expect to be able to 'rerun' the same limits multiple times, but at least it highlighted the one it had again." |

The second answer led to a change: the same limits again are now played with new cards, in a row of their own.
