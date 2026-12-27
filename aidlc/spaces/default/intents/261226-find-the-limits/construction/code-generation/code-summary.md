# Code summary: Increment 7, find the limits yourself

## What was built

- The team chooses its own limits before Round 3, from 1 to 6 for each column. It can change them once during the round.
- Before Rounds 2 and 3 the players guess whether the team will deliver more, about the same or less value. The review shows the guess beside the result.
- The results screen has "What if you had chosen other limits?". Each try is one row, with the team's own cards and with 200 other games.
- When Round 3 delivers less than Round 2, the results screen says so.

## Files

| File | Change |
|---|---|
| `js/engine.js` | Starting a round with the team's choices, changing the limits, comparing two rounds, and playing a try |
| `js/view.js` | All new words, and the "What if?" table |
| `js/page.js` | The lists, the guess, the window, the button in the top bar, and "What if?" |
| `index.html`, `css/styles.css` | The places and the look of these, with colours that were there already |
| `tests/limits.test.js` (new) | 38 tests of the rules and the words |
| `tests/saved-results-6.json` (new) | 200 games, saved from the code of Increment 6 before anything changed |
| `tests/page.test.js`, `page-files.test.js`, `unchanged-rules.test.js`, `balance.test.js`, `no-lock-ups.test.js` | 30 new tests, and the changes that the plan lists |
| `tests/view.test.js` | Two tests of the introduction, changed as the plan lists |

## Tests

494 tests, all pass (426 before). With 2 / 3 / 2 as the team's choice, all 200 games of Increment 6 come back exactly. So do all older saved games.

As a check on the tests, eleven rules were broken one at a time in a copy. The tests caught each one.

## Balance over 200 games

All older balance checks pass with their limits as they were.

| Limits | Typical value |
|---|---|
| Round 2, no limits | 21.8 coins |
| The 12 sets of the hint | 23.8 to 26.0 coins |
| 6 / 6 / 1 | 16.9 coins |

## Checked in the browser

- 940 by 640 and 1280 by 720 pixels: the introduction, the window, the board after a change, the reviews, and the results with 10 rows. Nothing scrolls sideways or is cut off. At the larger size 12 whole games were played.
- With all three columns too full after a change, the message takes two lines and the board stays where it is.
- A try takes about 0.1 seconds. The results screen opens in 0.24 seconds.
- Keyboard: three limits were picked and tried with the keyboard only. Escape closes the window, and the focus goes back to the button.
- Opening the window stops the simulation. A waiting "End day" warning is still there after confirming the same limits.
- From disk: three rounds and a try, without an error.

## Decisions during the build

- "Choose" cannot be picked again once a limit is chosen, so the window can never be half empty.
- The typical figures of a set are kept while the page is open, because they are the same for every game.
- "What if?" shows the cycle time without the number of cards behind it, because that number has its own column.

## Deviations from the design

Found while looking at the page, and written into the design:

- Below the heading "Limits" in the "What if?" table is "Analysis / Dev / Test", so that "2 / 3 / 2" can be read.
- After a change to a limit of 1, the message says "until it is empty" instead of "until it holds fewer than 1".

There are 68 new tests instead of about 40.

## Fixed after the review

- A change on day 1 reads "Changed on day 1: Analysis 2, Dev 4, Test 2."
- When more than one column is too full after a change, one short sentence names them all.
- `README.md` describes Increment 7, as the owner asked.

## Changed after the owner played

- Trying the same limits again plays them with a new set of cards and adds a row, such as "2 / 3 / 2, new cards 1". Before, it only marked the row that was there. New set 1 is the same for all limits, so those rows can be compared with each other.
- The heading "Your cards" became "One game".

## Not executed

Every test was run. Whether players can find good limits for themselves (NFR57) needs the owner to play.
