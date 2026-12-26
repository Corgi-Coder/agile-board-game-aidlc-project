# Code summary: Increment 6, stress causes mistakes

## What was built

- 10 cards in every game are sensitive to stress, the same ones in all three rounds. The urgent card can be one too.
- Someone who is stressed and does Dev work on such a card leaves a hidden mistake in it.
- When testing finds it, the message says who was stressed. The review and the results have an eleventh row, "Mistakes made under stress".
- However many cards someone holds, they start each day with at least 1 point.

## Files

| File | Change |
|---|---|
| `js/engine.js` | The draw of sensitive cards, who was stressed while building, the hidden mistake, the kept point and the two counts |
| `js/view.js` | The new sentence and the new row |
| `index.html` | One line in "How to play" |
| `tests/stress.test.js` (new) | 32 tests |
| `tests/saved-results-5.json` (new) | 200 games, saved from the code of Increment 5 before anything changed |
| `tests/unchanged-rules.test.js`, `balance.test.js`, `page-files.test.js` | One new test each |
| `tests/view.test.js`, `faces.test.js`, `engine.test.js` | Updated as the plan lists |

## Tests

426 tests, all pass (391 before). All 200 games of Increment 5 come back exactly with the new rule switched off, and so do the 600 older ones.

As a check on the tests, seven rules were broken one at a time in a copy. The tests caught each one.

## Balance over 200 games

All balance checks pass with their limits as they were. The figures are those of the trial in the design.

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Value without the rule | 8.7 coins | 22.7 coins | 26.4 coins |
| Value with the rule | 7.8 coins | 21.8 coins | 26.0 coins |
| Mistakes made, typical game | 3 | 2 | 1 |
| Mistakes found, typical game | 1 | 2 | 1 |
| Games where testing found none, so no message named anyone | 68 of 200 | 39 of 200 | 73 of 200 |

So a round without a message about stress is not a fault. The new row still shows what happened.

## Checked in the browser

- 940 by 640 and 1280 by 720 pixels, 12 games of three rounds at each size: both tables have eleven rows, no message about stress was cut off, and nothing scrolls sideways.
- The longest possible message, with four names, takes four lines at 940 by 640 and can be read in full. In 200 automatic games there were never more than two names.
- "How to play" is one line longer. The start screen already scrolled at this size.
- From disk: three rounds played without an error.
- Colours and sizes did not change, so the contrast is as before.

## Decisions during the build

- The setup marks its cards as sensitive, as in the plan. `entities.md` lists the same facts as two fields on the setup.
- The function that spreads cards through the deck can now draw more than one from each part. The new draw uses it.
- The new line in "How to play" is a line of its own, because an existing test holds the line about the faces word for word.
- The three tests that nothing gives a mistake away passed at once, because nothing did yet. They guard that it stays so.

## Deviations from the plan

None in what was built. One more position in a row test had to change than the plan names (step 14 of its record).

## Not executed

Every test was run. Whether players see that stress causes mistakes (NFR47) needs the owner to play.
