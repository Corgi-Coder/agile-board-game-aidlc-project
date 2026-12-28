# Code summary: Increment 8, a team of any size

## What was built

- A setup screen for 2 to 12 people, with a name for each. The game picks the roles. During a game it can correct names or start a new game.
- The deck, the trouble, the limits, the hint and "What if?" follow the size of the team.
- A review first asks what the group thinks. "Show the results" then shows everything.
- A discussion timer of 2, 3, 5 or 10 minutes in every review.
- Stacks of cards on the board from 5 people on. A click opens one, and its top card can be dragged straight off. The simulation always shows the card it acts on.
- Four key figures in the review and the comparison. The other seven, and the charts, are under "More details", closed at first.
- A compact board from 5 people on, and four new animals: a dog, a pig, a koala and a tiger.

## Files

| File | Change |
|---|---|
| `js/engine.js` | Teams of 2 to 12, names, two specialties for one person, and numbers for each size |
| `js/view.js` | Names come from the round. Words for the setup, the review and the timer. Which cards are stacked, and which figures come first |
| `js/timer.js` (new) | The timer. It gets the time passed in |
| `js/faces.js` | The four new animals |
| `js/page.js` | The setup screen, going back to a game, the review in two steps, the timer, the compact board, and opening and dragging stacks |
| `index.html`, `css/styles.css` | The places and the look of these |
| `tests/team.test.js`, `team-words.test.js`, `team-balance.test.js`, `timer.test.js`, `stacks.test.js` (new) | The rules, the words, the balance, the timer and the stacks |
| `tests/page.test.js`, `page-files.test.js`, `no-lock-ups.test.js`, `faces.test.js` | New tests, and the changes that the plan lists |
| `tests/engine.test.js`, `view.test.js`, `limits.test.js`, `stress.test.js`, `plans.test.js` | Only changed where the requirements changed |

## Tests

631 tests, all pass, in about 24 seconds (496 before, in 6). All saved games of a team of 4 come back exactly, and their files and their test were not touched.

## Balance over 200 games for each size

Typical value in coins. Round 3 is shown with the lowest, middle and highest limits of the hint.

| People | Round 1 | Round 2 | Round 3 | Bad limits |
|---|---|---|---|---|
| 2 | 4.8 | 9.3 | 10.8 / 10.7 / 10.7 | 7.7 |
| 3 | 6.0 | 14.5 | 15.2 / 18.0 / 18.0 | 13.8 |
| 4 | 7.8 | 21.8 | 24.4 / 26.0 / 25.1 | 16.9 |
| 5 | 9.1 | 26.8 | 31.9 / 31.7 / 31.5 | 17.7 |
| 6 | 10.4 | 32.1 | 38.6 / 38.7 / 38.7 | 22.6 |
| 7 | 10.7 | 38.3 | 42.4 / 44.7 / 44.3 | 31.9 |
| 8 | 12.2 | 45.6 | 50.3 / 51.0 / 50.6 | 31.1 |
| 9 | 12.5 | 50.6 | 57.1 / 57.2 / 56.1 | 30.1 |
| 10 | 14.3 | 56.3 | 64.2 / 64.5 / 63.0 | 37.3 |
| 11 | 16.1 | 62.2 | 68.1 / 70.0 / 69.9 | 46.2 |
| 12 | 16.4 | 70.1 | 75.5 / 76.3 / 76.0 | 45.3 |

The lesson holds at every size. With 3 people the margin is thin: the lowest limits win by 0.7 coins, and bad limits lose by 0.7.

A single game can go another way. This is how often Round 3 earned more than Round 2, about the same, or less, in 200 games:

| People | Limits | More | Same | Less |
|---|---|---|---|---|
| 3 | 1 / 1 / 1 | 90 | 46 | 64 |
| 3 | 2 / 2 / 2 | 159 | 31 | 10 |
| 3 | 6 / 6 / 1 (bad) | 53 | 55 | 92 |
| 4 | 2 / 2 / 2 | 137 | 55 | 8 |
| 4 | 6 / 6 / 1 (bad) | 9 | 45 | 146 |

So the hint for 3 people now says 2 cards per specialist, not "1 or 2".

## Checked in the browser

- **Size:** whole games at 940 by 640 with 2, 3, 4, 5, 7, 9 and 12 people, and at 1280 by 720 with 2, 3, 5, 7, 9 and 12, all with names of 14 characters. This check missed that batches left their column in Round 1, which the owner found later. It is fixed, see `../build-and-test/test-results.md`. Nothing scrolls sideways, no text is cut off, and no tag covers coins.
- **Room for the board:** with 12 people, 440 pixels of it are in view at 1280 by 720, and 279 at 940 by 640. The rest is reached by scrolling, with the titles of the columns staying in view.
- **What the stacks gain:** the typical height of the board at 1280 by 720, in one game each, without and with stacks:

  | People | In view | Round 1 | Round 2 | Round 3 |
  |---|---|---|---|---|
  | 5 | 526 | 526, now 526 | 526, now 526 | 526, now 526 |
  | 7 | 455 | 646, now 455 | 573, now 455 | 571, now 455 |
  | 12 | 440 | 811, now 543 | 876, now 440 | 978, now 440 |

  Round 1 with 12 people still scrolls, because every card in Doing stays single. In other games its typical height was up to 696. At 940 by 640 a team of 7 or more still scrolls in most rounds.
- **Stacks:** 15 of 15 drags from a stack landed, at the speed of a hand. Enter and the space bar open and close one, and the focus stays on it.
- **Key figures:** no text is cut off in either screen, open or closed. In one game with 12 people the comparison is 1212 pixels high at 940 by 640 while the details are closed, and 2312 when open.
- **Keyboard and mouse:** picking a number, typing names, starting, going back to a game, the timer and "Show the results" with keys only. Dragging a card works on the compact board.
- **Names:** `<b>Al</b>` and `Bo"]` show exactly as typed.
- **Timer:** it counts, announces "1 minute left.", and "Time is up" stays in view while the page scrolls. For the last two the clock was moved forward.
- **Animals:** all 12 can be told apart in all three moods, also at the size on a card.
- **Speed:** a try with 12 people takes about 0.7 seconds. The results screen opens in 1.1 seconds, because it plays two tries.
- **Pace, from disk:** three rounds at all four speeds, twice each, with 4 and with 12 people. A round with 12 people takes 1.15 to 1.24 times as long. These were measured with the browser's clock running ahead, so they leave out delays of a slow computer. No errors.

## Fixed during the check

- Enter in a name box went back to the game, and the same key press then opened the setup again.
- Coins that were still falling went on over the next screen.

## Deviations from the plan

- The balance check plays 200 games for each size instead of 60. With 3 people, bad limits happened to tie with Round 2 in the first 60 games. No rule or limit was changed. Over 3000 games they lose, with 13.4 coins against 14.5.
- Two existing tests that the plan did not list were changed, after the owner said yes: "FR20.5…" in `plans.test.js` and "FR24.6…" in `faces.test.js`.
- The helpers in `no-lock-ups.test.js` now take a team, which the plan did not list. Its checks for 4 people stay the same.
- There are 135 new tests instead of about 65. 23 of them are for the stacks and the key figures, which were added after the owner had seen the build.

## Not executed

Every test was run. Not checked: a real screen reader, a timer that runs for several real minutes, and a measurement of the contrast (the new parts use colours that were there already). Whether you can set up and lead a game for a class with it (NFR69) needs the owner to play.
