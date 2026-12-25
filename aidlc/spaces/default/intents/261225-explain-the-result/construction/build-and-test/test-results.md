# Test results: Increment 2

## Build

No build step. All three scripts pass `node --check`.

## Automated tests (Node)

Command: `node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js tests/unchanged-rules.test.js`

Exit code 0. **140 tests: 140 passed, 0 failed, 0 skipped.** No coverage floor applies.

All 200 saved games end exactly as they did before this increment.

## Checked in a real browser

**From disk, in Microsoft Edge without a window:**

- `index.html` itself opened at Round 1, with its button.
- A copy of the game was played through all three rounds by a small added script: three reviews with a chart each, then the results with three charts. No script errors.

**At 940 by 640 pixels, in the desktop app's built-in browser, served from this computer:**

- All three rounds, reviews and results, played with End day. No sideways scrolling and no cut-off text. The lowest text contrast was 6.8 to 1.
- "Review this round", the group questions and the chart's numbers, from the keyboard.
- "New game" from a review.
- A whole Round 1 with the simulation on Fast. It stopped on day 10 and offered the review.
- A game in which everyone passed for most of Round 3. The headline said: "In Round 3, a card took 2.7 days instead of 7.5, but only 3 cards were delivered instead of 11." No winning reason was shown.
- No script errors.

**After the pile-ups were shortened, on 2026-12-25:** one whole game with the simulation, at 940 by 640 pixels. The summaries stand out on the reviews and results. "Show the cards" opens from the keyboard. Every card label fits on one line. No sideways scrolling and no script errors. A copy also played from disk to the results in Edge, with no script errors.

**Not checked:** a real screen reader, other browsers, phones and zooming in.

## Owner's play-through

This was before the pile-ups were shortened.

The owner played the game on 2026-12-24.

**Why did Round 3 go better?** In the owner's words, before any hint:

> while round 3 was just shy of having most cards completed things went through the process faster and we ended up with less touched but unfinished work.  This means the team can stay more focused on the right tasks and avoid working on things that get deprioritized.

**What did the pile-ups and charts tell you about the difference between Round 1 and Round 3?** Counted as a yes to "is the difference obvious now?":

> They made it clear

**What did they show happening to the cards in Round 1 that didn't happen as much in Round 3?** This question pointed at the pile-ups:

> Cards were literally just waiting for people to be free because they were busy, also dependencies were not well managed.

**Were the charts and the small text on the pile-up cards easy to read?** Not fully:

> It's definitely busy, we could definitely come up with some shorthand.  "Nobody free" "Nobody pulled" "Waiting pull"  Also there's so much context I find myself not reading the brief summary under each round in the summary.

**Did "cards in progress at once" make sense next to "Started but not finished"?**

> yes

**Did anyone new to the game play it?**

> no, just me still

**Against NFR14:** finishing sooner and starting less came unprompted. Less waiting came after a question about the pile-ups. Whether a newcomer sees the lesson is **still open**.
