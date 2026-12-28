# Test results: Increment 8

## Build

No build step. All five scripts pass `node --check`.

## Automated tests (Node)

Command: the second one in `../code-generation/unit-test-instructions.md`, which names all test files. It was run as `node --test`, which finds the same files.

Exit code 0. **631 tests: 631 passed, 0 failed, 0 skipped.** No coverage floor applies.

Five tests were added after the approval of the build, for the five small points of the review. On the way one older test, FR20.6, failed once, because every refusal had got an extra empty part. The code was corrected and the test was not changed.

Typical value for each size is in the balance table of `../code-generation/code-summary.md`. The rules have not changed since then.

One more was added after the owner had played: the lists on the board never get wider than their column. It failed first, and passes since the fix below.

## Found by the owner, and fixed

With the window about 958 pixels wide, batches in Round 1 stood partly over the next column. The earlier check had missed it, because it looked for text that is cut off and not for cards that leave their column.

Measured before the fix, in whole games with 5 to 12 people: 40 to 55 pixels too wide in windows of 940 to 1100 pixels, and up to 14 at 1280. The lists now never get wider than their column. In windows up to 1100 pixels wide, batches stand below each other instead of side by side. Only `css/styles.css` changed.

Measured again with 2 to 12 people, short and long names, in all three rounds, at 940, 958, 1001, 1100, 1280 and 1366 pixels wide: no card or stack leaves its column, and no text is cut off.

## Found on the live game, and fixed

On 2026-12-28, just after Increment 8 was published, a check of the live game found that the three lists of limits started on 1 instead of "Choose". Someone who did not touch them played Round 3 with 1 / 1 / 1, which does badly, and the game did not ask for a choice (FR28.1, FR28.3). The lists of "What if?" had the same fault. Increment 7 did not have it.

The tests had missed it, because the lists on their stand-in page started empty, and in a browser they do not. The stand-in now does as a browser does: six tests failed, and pass since the fix, one line in `js/page.js`. All 631 tests pass.

Checked in the built-in browser with teams of 4 and 12: all lists start on "Choose", Round 3 does not start without limits, and "Change limits" shows the limits in use.

## Checked in a real browser

**In Microsoft Edge without a window, before the fix above**, whole games with 2, 3, 4, 5, 7, 9 and 12 people and names of 14 characters, at 940 by 640 and at 1280 by 720 pixels:

- Nothing scrolls sideways, no text is cut off, and no tag covers coins.
- Text on stacks is at least 12 pixels high, with a contrast of at least 8.3 to 1.
- At 1280 by 720, a board of 5 people always fits. With 12, Round 2 fits 95% of the time and Round 3 always. Round 1 scrolls.
- At 940 by 640, a board of 7 or more people scrolls most of the time.

**From disk, in Edge:** four games of three rounds, with 4 and with 12 people, played to the results without errors. A round with 12 people took 1.17 to 1.24 times as long at the fastest speed. The other three speeds were measured before the last five small fixes: 1.15 to 1.23.

**With a real mouse and keyboard, before the last five small fixes:** 15 of 15 drags from a stack landed, and Enter and the space bar open and close one.

**Not checked:** a real screen reader, zooming in to 200%, phones, other browsers than Edge and the built-in one, and a timer that runs for several real minutes.

## Owner's play-through

**2026-12-28.** Played from disk, with the browser on half the screen.

| Question | Answer |
|---|---|
| Could you set up and lead a game for a class with this? | "Yes, although with everyone sharing one device I'm likely to not have everyone play a character as people would disengage as they wait for others turns to finish." |
| Did a big team feel right to play and watch? | "Felt okay, yeah" |
| Were the stacks easy to read and use? | "Yeah" |
| Is the final comparison calm enough now? | "Much better" |
| Were 12 people, long names, the new animals and "Time is up" easy to see and read? | "Yes" |
| Did anything look wrong? | Cards left their column. Fixed, see above. |

Noted for later: when the timer is up, show the results or play a small chime.
