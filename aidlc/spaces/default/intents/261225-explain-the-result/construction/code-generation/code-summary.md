# Code summary: Increment 2, explain the result

A review now follows every round, and the results screen opens with why Round 3 won. The rules of the game are unchanged.

## Files

| File | Change |
|---|---|
| `js/engine.js` | Records each finished day in `round.days`. Adds `findWorstPileUp`, `averageInProgress` and `game.reviews`. |
| `js/view.js` | Adds the words and figures for pile-ups, charts, the review, the headline and the group questions. |
| `js/page.js` | Adds the review screen, pile-up cards, SVG charts with a table of numbers, and the new results screen. |
| `index.html`, `css/styles.css` | Add the new screen parts and their look, from the approved mockup. |
| `tests/engine.test.js`, `tests/view.test.js`, `tests/page-files.test.js` | Add tests for the new requirements. |
| `tests/unchanged-rules.test.js`, `tests/saved-results.json` | New. All 200 games against results saved before the code changed. |

## Decisions

- The history is kept in `game.reviews`, apart from `game.results`, because Increment 1's tests fix what `results` holds.
- The day is recorded before the next day begins, because Round 1 hands out waiting cards at the start of a day.
- The reason a card waited comes from the round's policy, never from the round number.
- The address of the SVG format is read from a drawing in the page, so no web address appears in the game's files.

## Tests

`node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js`

139 tests, 139 pass. That is the 104 existing tests and 35 new ones. No written test was left out of the run.

**Test-first record**

| Step | Result before the code was written |
|---|---|
| 3 | 9 of 73 failed, for example "engine.findWorstPileUp is not a function" |
| 6 | 9 of 36 failed, for example "view.describePileUp is not a function" |
| 7 | 18 of 45 failed, 9 of them from step 6, for example "view.describeReview is not a function" |
| 10 | 4 of 9 failed, for example "review-title is missing" |

**The unchanged-rules test can fail.** Doubling the switching cost made it fail on the first game. After changing it back, the engine file was identical to before.

## Changed after the review

The owner approved the code with two fixes.

- **A hollow win.** A player who mostly stood still in Round 3 could finish one card fast. The screen then praised Round 3, with "about 0 cards in progress". Now, when Round 3 is faster but delivered fewer cards than Round 1, the headline says both and gives no reason. An average that rounds to 0 reads "less than 1 card". Both new tests failed before the change.
- **A weak test.** The hand-made round for "waited for someone to be free" now has nobody free, and a new test works out every Round 1 reason separately in 50 full games. The game was already right, so that test passed at once. It failed when the reason was broken on purpose.

The requirements (FR12.2, FR12.3) and the wording table in `mockups.md` say the same.

## Changed after the play-through

The owner found the pile-ups busy, and missed the summaries on the results screen.

- **Short labels.** Cards say "Nobody free", "Nobody pulled", "Batch: 4, 5" or "Dev full".
- **A summary that stands out.** "10 cards stuck before Dev" in large bold text, with "Day 3 · 9 nobody free · 1 batch" below it.
- **Folded cards.** On the results screen the cards open with "Show the cards". The reviews still show them.

Five new or rewritten tests failed before the change. There are now 140 tests, 36 of them new in this increment. The requirements (FR10.1, FR10.2, FR10.4) and `mockups.md` say the same.

## Checked in the browser

At 940 by 640 pixels, in the built-in browser, served from this computer:

- One game through all three rounds, reviews and results. The figures on the last review and the results screen were identical.
- No sideways scrolling, no cut-off text, no script errors. The three charts were in one row, at the same size.
- The lowest text contrast was 6.8 to 1.
- The review, the group questions and the chart's numbers open with the keyboard. "New game" works from a review.

## Differences from the plan

- 36 new tests instead of about 25.
- New screens now scroll to the top when they open. Otherwise the screen after a long review would open part-way down.
- The sliding cards on the board now ignore the cards in a pile-up picture, because both share the same style.
- The helper `listCards` now takes card numbers instead of cards, so the pile-ups can use it too.

## Not checked yet

- Opening the finished game by double-clicking `index.html`, and a whole round with the simulation: Build and Test does both.
- A real screen reader, other browsers, phones and zooming in.
- NFR14, whether it explains the result: only the owner can answer that.
