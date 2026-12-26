# Test results: Increment 6

## Build

No build step. All four scripts pass `node --check`.

## Automated tests (Node)

Command: `node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js tests/faces.test.js tests/stress.test.js`

Exit code 0. **426 tests: 426 passed, 0 failed, 0 skipped.** No coverage floor applies.

One test was added after the review: someone who holds 8 cards keeps 1 point in every round. Its first version failed on the real game because the test gave people 10 points a day, so 8 cards did not use them up. The test was corrected and the game was not changed. It fails when the rule is limited to Round 1 in a copy.

Typical results of 200 automatic games:

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Value without the rule | 8.7 coins | 22.7 coins | 26.4 coins |
| Value with the rule | 7.8 coins | 21.8 coins | 26.0 coins |
| Mistakes made under stress | 3 | 2 | 1 |
| Of those, found by testing | 1 | 2 | 1 |
| Games where testing found none | 68 | 39 | 73 |

## Checked in a real browser

**From disk, in Microsoft Edge without a window:** `index.html` itself opened at Round 1. A copy was played through all three rounds by a small added script, with eleven rows on each screen and no script errors.

**In the desktop app's built-in browser, served from this computer**, 12 games of three rounds each at 940 by 640 and at 1280 by 720 pixels:

- No message about stress was cut off, and nothing scrolled sideways.
- The longest possible message, with four names, could be read in full at 940 by 640.
- The new row was seen on the results screen at 940 by 640.

No colour changed, so the contrast measured in Increment 5 still holds (lowest 5.7 to 1).

**Not checked:** a real screen reader, zooming in to 200%, phones, and other browsers than Edge and the built-in one.

## Owner's play-through

**2026-12-26.**

| Question | Answer |
|---|---|
| Could you see that stress caused mistakes? | "Yes" |
| Did it feel like real work? | "Mostly, yes" |
| Did anything look wrong, or was anything hard to read? | "No" |
