# Test results: Increment 4

## Build

No build step. All three scripts pass `node --check`.

## Automated tests (Node)

Command: `node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js tests/trouble.test.js tests/no-lock-ups.test.js tests/plans.test.js tests/page.test.js`

Exit code 0. **328 tests: 328 passed, 0 failed, 0 skipped.** No coverage floor applies.

Typical results over 200 automatic games:

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Value delivered | 8.7 coins | 22.7 coins | 26.4 coins |
| Cards delivered | 4 | 11 | 12 |
| Urgent request cycle time | 2 days | 4 days | 3 days |
| Games that finished it | 200 | 176 | 199 |
| Work wasted on unwanted cards | 12 points | 4 points | 0 points |
| Time per card | 6.3 days | 4.7 days | 3.3 days |
| Started but not finished | 18 | 9 | 4 |
| Games with nothing delivered | 0 | 0 | 0 |
| Games with nothing stuck | 0 | 0 | 2 |

## Checked in a real browser

**From disk, in Microsoft Edge without a window:** `index.html` itself opened at Round 1. A copy was played through all three rounds by a small added script. Every review had nine rows, and there were no script errors.

**At 940 by 640 pixels, in the desktop app's built-in browser, served from this computer:**

- 37 whole games with the simulation and 35 with "End day": no sideways scrolling and no script errors.
- Three coins covered the end of "Needs card 12" on narrow cards. This was fixed. In 19 games afterwards no coin, tag, button or popping number overlapped another, or another card.
- Cards were compared with the Increment 3 styles 15,384 times, and none was taller. The board itself was no taller either.
- In the tables, a line broke inside brackets. This was fixed.
- No text on the results screen has a contrast below 4.5 to 1. The new text on cards uses the same dark and white as the tag, measured at 15 to 1 in Increment 3.
- The urgent card was dragged into Analysis with the mouse, and worked on from the keyboard.
- The simulation waited 4 seconds on days 4 and 6.
- The day 6 message took four lines once. The box then grows and the board moves down one line.

**Not checked:** a real screen reader, other browsers, phones and zooming in.

## Owner's play-through

**First play, 2026-12-25.** The owner asked for five changes, all built:

| The owner said | Now |
|---|---|
| The coins don't seem like coins, and touch the card above | Larger gold coins with a ring and a bar (chosen from three), and more space between cards |
| Odd pauses in the simulation | It waited 4 seconds for the news on days 4 and 6 without saying so. It now says "News break", and a bar runs out |
| Losing value doesn't feel painful enough | Coins empty, fall off every unfinished card each day, and the page shows the loss of the day |
| "Urgent request done" sounds like a number of cards | "Urgent request cycle time" |
| "Started but not finished" can hit harder | "half-made drinks that nobody has paid you for. The beans and the work are gone, and the till is empty." |

Checked afterwards: 328 tests pass. At 940 by 640 pixels no coin or label touched another card or a heading in 12 games, and no coin touched a label in 1,473 checks. The cards are further apart, so the board is up to 79 pixels taller: in those 12 games the page scrolled down on 141 of 396 days, where the old spacing gave 81. At 1280 by 720 it was 32 of 240.

**Second play, 2026-12-25.** The owner was asked about the look, whether the urgent request and the change of plan felt like real work, whether the limits helped the team react and what showed it, and whether the nine rows were easy to read. The answer to all of it was: "It all works for me". The owner did not say what on the screen showed that the limits helped.
