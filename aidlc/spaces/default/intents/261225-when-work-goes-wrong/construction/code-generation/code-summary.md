# Code summary: Increment 3, when work goes wrong

## Files

| File | What changed |
|---|---|
| `js/engine.js` | Problems, dependencies, defects, a different person tests, the Round 1 order, the new habits, and the new figures |
| `js/view.js` | Labels, tags, messages, introductions, two rows of figures, pile-up words and review questions |
| `js/page.js` | The tag on a card, the looks of the new states, and the extra lines in the introductions |
| `css/styles.css` | A thick edge for a problem, a double edge for rework, the tag, and more room for "Doing" and Test on narrow windows |
| `tests/trouble.test.js` (new) | The new rules, on small hand-made boards |
| `tests/no-lock-ups.test.js` (new) | 200 games of random moves in every round |
| `tests/balance.test.js`, `engine.test.js`, `view.test.js`, `page-files.test.js`, `unchanged-rules.test.js` | New tests, and the changes listed below |

`index.html` and `tests/saved-results.json` did not change.

## Decisions

- **All agreed numbers stay.** With them, Round 1 delivers nothing in 4 of the 200 games. The owner chose to allow up to 5 such games, and to check that a card gets stuck in every round, on a problem or a dependency (2026-12-25). It was tried with 1 dependency first, and that was undone.
- **One click does what the card needs**, and never two things: clearing a problem does not run on into work.
- **After the first review**, the owner asked for two changes. The defects row shows the points to fix each defect. A card that its taker leaves untouched in Dev goes back, or goes to the teammate who worked on it (FR17.5).
- **A returned card may put Analysis over its limit**, for example "3 of 2, full". The limit check in the balance tests allows only that case.
- **After approval**, three more fixes. When Tess built a card, any free teammate takes it into Test. In Round 3, one card built by Tess now leaves 12.6 cards delivered on average, and up to three leave 11.9, against 12.9 without. "None found yet: few cards tested" shows when fewer than half of the cards were tested. Taking a card into Dev with no points left warns that it will go back.
- **One stored count was added** that no requirement names: `cardsHeldUp`, for the balance report. It is under Assumptions in the plan.

## Test results

- `node --test`: 242 tests, 242 pass, 0 fail. There were 140 before.
- All 200 saved games match with the new rules off.
- The five balance checks pass. Medians over 200 games:

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Cycle time | 7.7 days | 5.0 days | 3.2 days |
| Delivered | 3 | 12 | 13 |
| Time blocked | 4.5 days | 2.0 days | 0.75 days |
| Points to fix each defect | 5.0 | 3.0 | 2.3 |
| Total points on defects | 1 | 6 | 10 |
| Defects found / fixed | 1 / 0 | 2 / 2 | 3 / 2 |
| Held up by a dependency | 3 | 3 | 1 |

- The lock-up test was shown to fail when a card may start before the one it needs.

## Checked in the browser, at 940 by 640

- 40 whole games, played with "End day", 25 of them after the changes: no sideways scrolling, no text cut off, no tag over another card, and no errors.
- On one Round 1 board, no card is taller than with the old layout, and several are shorter.
- The text on blocked and rework cards has a contrast of at least 13 to 1, and the tag 15 to 1.
- Fixing a defect works with the Enter key.

**Not checked:** opening the game from disk after this change, dragging a card by hand, and a screen reader. The page still loads only its own files, which a test checks.

## Existing tests that changed

- `unchanged-rules.test.js` plays with the new rules off.
- NFR7 in `balance.test.js` allows up to 5 games in Round 1, as the owner decided.
- Two tests of old rules in `engine.test.js` play with the new rules off, and the worked example has five more fields.
- `view.test.js` expects seven rows, the new questions, and new figures for one game.
- `page-files.test.js`: one test name.

## Differences from the design

- "Needs card 5" goes on the second line or on the tag, whichever is free, as designed. In the backlog, a card with a tag takes the full width.
- Wording the design did not give: "Sam now holds Card 1, but has no capacity left to fix it today.", "It needs card 1 before it can go on." and "Sam has to finish Card 3 before clearing Card 1."
- A click on a waiting card that this person cannot move says why, instead of asking for a drag.

## For the owner to judge

- Simulated teammates sometimes cause a return themselves, in about 1 game in 10, when the switching charge takes their last point. The owner kept this.
