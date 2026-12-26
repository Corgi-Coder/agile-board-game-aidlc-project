# Code summary: Increment 4, when plans change

## Files

| File | What changed |
|---|---|
| `js/engine.js` | Worth and fading, the urgent card, unwanted cards, the new order of work, and the new figures |
| `js/view.js` | Coins in words, the news of days 4 and 6, nine rows, the headline by value, introductions and review questions |
| `js/page.js` | Coins and the urgent look on a card, and a 4 second wait for the simulation on days with news |
| `css/styles.css` | Coins on the top edge, the dark band, and room for the number that pops off |
| `docs/increments.md` | The table of new review questions |
| `tests/plans.test.js` (new) | The new rules |
| `tests/page.test.js` (new) | Runs the real `page.js` on a stand-in for the browser's page |
| `tests/saved-results-3.json` (new) | 200 games saved from Increment 3 before any code changed |
| `tests/balance.test.js`, `engine.test.js`, `no-lock-ups.test.js`, `page-files.test.js`, `unchanged-rules.test.js`, `view.test.js` | New tests, and the changes listed below |

`index.html` and `tests/saved-results.json` did not change.

## Test results

- `node --test`: 319 tests, 319 pass, 0 fail. There were 242 before.
- With the new rules off, all 200 games match Increment 3. The saved results were also checked against the committed Increment 3 engine, and match.
- The five balance checks pass, and no agreed number changed. Medians over 200 games:

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Value delivered | 8.7 coins | 22.7 coins | 26.4 coins |
| Cards delivered | 4 | 11 | 12 |
| Urgent request | 2 days | 4 days | 3 days |
| Games that finished it | 200 | 176 | 199 |
| Wasted work | 12 points, 2 cards | 4 points, 1 card | 0 |
| Cycle time | 6.3 days | 4.7 days | 3.3 days |

- Round 3 delivers more value than Round 1 in all 200 games.
- Round 1 is faster with the urgent request than Round 3 in 155 of the 200 games. Dropping everything works for that one card.

## Checked in the browser, at 940 by 640

- 37 whole games with the simulation, 19 of them after the fix below: no sideways scrolling and no errors.
- **Found and fixed:** on narrow cards three coins covered the end of "Needs card 12". On cards with a tag, the coins now overlap each other a little and the tag starts at the edge. Afterwards no coin, tag, button or popping number overlapped another, or another card, in 19 games.
- "Urgent card" and its button stay on one line.
- The simulation waits 4 seconds on days 4 and 6.
- The results screen has no text below a contrast of 4.5 to 1. White on the dark band and dark amounts on white use the same colours as the "Needs card" tag.
- Working on the urgent card with the Enter key works.
- The game opens from disk, and a copy of it with a small script added played all three rounds from disk without errors.

**Known and left:** the longest message of day 6 took four lines once in the 18 games before the fix, and not in the 19 after it. The message box then grows by one line and the board moves down for that message. Nothing is cut off.

**Checked later, in Build and Test:** dragging the urgent card, and card heights against Increment 3. No card is taller, but done cards and the urgent card have a little more space above them.

**Not checked:** a screen reader.

## Existing tests that changed

- The changes listed in the plan.
- **Not in the plan:** NFR20, "at least one card gets stuck in every round of every game", now plays with plans that never change. In the real game Round 3 misses it in 2 of 200 games (seeds 46 and 119). The owner allows up to 5 such games (2026-12-25), and the test now fails above that.

## After approval

- **Games in which nothing gets stuck:** up to 5 of 200 are allowed, as the owner decided. The test counts them in the real game, and was shown to fail with a limit of 1.
- **"Average cycle time" says how many cards it covers**, for example "2 days (1 card)". In 10 of 200 games the urgent card is the only one Round 1 delivers, which made that round look fast.
- The command that runs all tests now includes `tests/page.test.js`, and three links in `traceability.json` point at the right file.
- The owner judges four visible points while playing: coins that overlap on cards with a tag, tighter letters on "Urgent card", more space above done cards, and a day 6 message that can take four lines.
- In the tables, a line no longer breaks inside brackets, as in "7.6 days (5 / cards)". A test for this failed first.

## Changed after the owner played (2026-12-25)

- New gold coins, larger, with more space between the cards (`css/styles.css`).
- Coins empty as a card loses worth, and fall off each new day. The page shows the loss of the day: `lossesOvernight` in `js/engine.js`, `describeLosses` in `js/view.js`, `dropCoins` in `js/page.js` (FR22.1, FR22.13).
- "News break" and a bar while the simulation waits (FR22.3, FR22.4).
- "Urgent request cycle time", and a stronger example for "Started but not finished".
