# Test results: Increment 3

## Build

No build step. All three scripts pass `node --check`.

## Automated tests (Node)

Command: `node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js`

Exit code 0. **242 tests: 242 passed, 0 failed, 0 skipped.** No coverage floor applies.

Typical results over 200 automatic games:

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Time per card | 7.7 days | 5.0 days | 3.2 days |
| Cards delivered | 3 | 12 | 13 |
| Started but not finished | 21 | 11 | 4 |
| Time a stuck card waited | 4.5 days | 2.0 days | 0.75 days |
| Points to fix each defect | 5.0 | 3.0 | 2.3 |
| Total points spent on defects | 1 | 6 | 10 |
| Defects found / fixed | 1 / 0 | 2 / 2 | 3 / 2 |
| Cards held up by a dependency | 3 | 3 | 1 |
| Games with nothing delivered | 4 | 0 | 0 |

## Checked in a real browser

**From disk, in Microsoft Edge without a window:**

- `index.html` itself opened at Round 1, with the new introduction.
- A copy was played through all three rounds by a small added script. Every review and the results had seven rows. No script errors.

**At 940 by 640 pixels, in the desktop app's built-in browser, served from this computer:**

- 20 whole games with "End day": no sideways scrolling and no cut-off text.
- Cards were compared with the old layout 14,400 times, and none was taller. A first check found 54 of 7,200 one line taller, because "Waits for card 16" wrapped. The "Doing" part was made slightly narrower to fix that.
- The lowest text contrast on the board was 6.1 to 1.
- A card was dragged from the backlog into Analysis with the mouse.
- A defect was fixed from the keyboard.
- No script errors.

**Not checked:** a real screen reader, other browsers, phones and zooming in.

## Owner's play-through

The owner played the game on 2026-12-25.

**Did the problems and defects feel like real work?**

> close enough

**Did the limits help the team recover when something went wrong, and what on the screen showed that?**

> yes, it forced people to resolve/clear the work

The answer names what the limits did, and not one part of the screen.

**Were the new labels and edges easy to read, including the full-width backlog cards?**

> yes

Nobody new to the game has played it yet.
