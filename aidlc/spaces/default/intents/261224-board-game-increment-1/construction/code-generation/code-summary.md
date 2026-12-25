# Code summary: Increment 1, the thinnest whole game

## How to run it

- **Game:** double-click `index.html`.
- **All tests:** `node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js`
- **Balance figures only:** `node --test --test-reporter=spec tests/balance.test.js`

## Files created

| File | Holds |
|---|---|
| `js/engine.js` | All game rules, the shared numbers, the three policies, automatic players and results |
| `js/view.js` | All words, figures, limit counts, refusal messages and highlights |
| `js/page.js` | Drawing the page, drags and clicks |
| `index.html`, `css/styles.css` | The page and its look |
| `tests/engine.test.js`, `tests/view.test.js`, `tests/page-files.test.js`, `tests/balance.test.js` | The tests |

No existing project file was changed. The work is on the branch `increment-1`, not committed.

## Test results

104 tests, all passing. Balance check over seeds 1 to 200, with 10-day rounds and the other planned numbers unchanged (medians):

| | Cycle time (days) | Delivered | Unfinished | Average age (days) | Busy |
|---|---|---|---|---|---|
| Round 1: push | 7.40 | 10 | 14 | 5.08 | 100% |
| Round 2: pull | 4.21 | 14 | 9 | 2.89 | 96% |
| Round 3: limits | 2.69 | 15 | 3 | 1.67 | 96% |
| Limit of 1 everywhere | 2.00 | 10 | 1 | 1.00 | 64% |
| Round 1, hopping off | 7.40 | 10 | 14 | 5.08 | 100% |
| Round 2, hopping off | 3.97 | 16 | 7 | 2.50 | 100% |
| Round 3, hopping off | 2.55 | 16 | 3 | 1.50 | 98% |

Limits that are never reached give exactly Round 2's result, card for card, in all 200 games.

## Checked in a browser

Served from this computer at 1280 x 720: all three rounds to the end screen, mostly by pressing End day, plus real mouse drags. A drag onto a full column was refused with the full message and highlights. There were no console errors.

## Key decisions

- **New round:** the board waits until the player presses "Start the round". Round 1's first cards are handed out then.
- **End of a round:** the final board stays on screen until the player moves on, so the pile-ups can be seen.
- **Refusal message:** it lists only finishing, helping and passing, as FR5.4 says. It does not mention that a card could be taken elsewhere.
- **Turn label:** someone who has started their turn and has points left shows "Can still work". Points they do not use are lost at the end of the day (FR3.9), so the first press of End day warns and the second ends it.

## Changed after the owner's first play-through

- **Waiting cards (FR2.2, FR4.3):** in Round 1 they name the cards they wait for, or say "Waits for someone free". In Rounds 2 and 3 they say "Drag to Dev" or "Drag to Test".
- **Dragging (FR2.5):** the column where a card can go lights up. A full column does not.
- **Round 2 introduction (FR1.5):** it says that cards no longer move on by themselves.
- **Length of a round (FR1.2):** 10 days instead of 8, to match a two-week sprint.
- **Round 1 hand-outs (FR4.2):** specialty first, and other work only when there is none. In a trial of this rule, people started about 27% of their days outside their specialty, down from 69%.
- **Why the limits are 2, 3 and 2 (FR4.5):** shown before Round 3.
- **Explanations (FR7.1):** a "?" beside each figure on the results screen, using a coffee shop.
- **Simulation slider (FR3.11):** from off to fast in four speeds. It plays one action at a time, until it is set to off or the round is over.
- **What the simulation shows (FR3.12):** whose turn it is, cards sliding between columns, and the work taken off a card popping up like damage in a game.
- **Narrow or zoomed windows:** cards and people boxes stay compact. Checked at 940 x 640.

## Not run or not verified

- **Playing from disk:** the browser tool cannot click a page opened from a file, so the owner needs to confirm it (NFR6). A test does check that the page loads only local classic scripts.
- **Dragging and layout** have no automated tests, because that needs a new package.
- **NFR9** (is the lesson visible?) needs the owner to play.
- Other browsers, touch screens and screen readers were not tried.

## Differences from the plan

- 104 tests instead of about 45. Three cover the End day warning, which the owner asked for at approval.
- Seven of the eight balance tests passed the first time they ran, because the rules were already finished. So did the FR4.4 and FR4.5 tests and two page-file checks. One extra message test (FR4.3) was written after its code.

## Known limits

- With about nine or more cards in one part of a column, the page scrolls.
- Taking a card needs a mouse.
- "New game" starts at once, without asking, even in the middle of a game.
