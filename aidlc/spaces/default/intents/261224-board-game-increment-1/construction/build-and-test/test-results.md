# Test results: Increment 1

## Build

No build step. All three scripts pass `node --check`.

## Automated tests (Node)

Command: `node --test tests/engine.test.js tests/view.test.js tests/page-files.test.js tests/balance.test.js`

Exit code 0. **104 tests: 104 passed, 0 failed, 0 skipped.** No coverage floor applies in Increment 1.

## Balance check: medians over seeds 1 to 200

| | Cycle time (days) | Delivered | Unfinished | Average age (days) | Busy |
|---|---|---|---|---|---|
| Round 1: push | 7.40 | 10 | 14 | 5.08 | 100% |
| Round 2: pull | 4.21 | 14 | 9 | 2.89 | 96% |
| Round 3: limits | 2.69 | 15 | 3 | 1.67 | 96% |
| Limit of 1 everywhere | 2.00 | 10 | 1 | 1.00 | 64% |
| Round 1, hopping off | 7.40 | 10 | 14 | 5.08 | 100% |
| Round 2, hopping off | 3.97 | 16 | 7 | 2.50 | 100% |
| Round 3, hopping off | 2.55 | 16 | 3 | 1.50 | 98% |

Rounds last 10 days, changed from 8 at the owner's request on 2026-12-24.

Single games vary more than they did with 8 days. In 2,000 automatic games, Round 3 delivered fewer cards than Round 2 in about 20% (13% with 8 days), and the same number in about 25%. In about half of the games, Round 2 starts every card in the backlog before it ends. A deck of 30 cards did not change the lesson, so the deck stays at 24.

## Checked by hand in a real browser

In the desktop app's built-in browser at 1280 x 720, served from this computer rather than opened from disk:

- All three rounds to the end screen, mostly by pressing End day
- A mouse drag that was accepted, and one refused because the column was full, with its message and highlights
- The End day warning: the first press warns, a double-click does not skip it, another action withdraws it, and a second press ends the day
- No console errors

The full three-round run was done before the End day warning was added. After it, Round 1 and the start of Round 2 were played again.

After the first play-through, checked at 940 x 640 and 1280 x 720: the new waiting texts, and the column lighting up for an allowed drag but not for a full column.

After the change to 10 days, all three rounds were run again to the results screen at 940 x 640, using End day. No console errors.

After the specialty-first change, all three rounds were run again at 940 x 640. Round 3's explanation of its limits was shown. The explanations on the results screen opened by pointing, clicking and keyboard, and Escape closed them. No console errors.

The Simulation slider was checked at 940 x 640 by dragging, clicking and with the keyboard: it changes speed while it plays, and nothing moves while it is off. Choosing a person or starting a drag sets it back to off, and so does the end of the round. It gives the same warning about unused points as End day. The timing and the switching off have no automated tests. No console errors.

The simulation now plays one action at a time. Checked at 940 x 640: the person whose turn it is, cards sliding between columns, and the number that pops off a worked card. Switching off halfway through a turn and pressing End day finishes that turn. The slides and pops have no automated tests, and the setting for less motion was not tried. Tests do show that a round played action by action ends exactly like one played day by day.

## Owner's play-through

First session, 2026-12-24: the owner played Round 1 and began Round 2. Waiting cards were not clear, and text wrapped in the owner's window. Both were changed. All of the feedback is in `docs/feedback.md`.

Second round of feedback, 2026-12-24: Round 1 now hands out work by specialty first, Round 3 explains its limits, and every figure on the results screen is explained.

Third session, 2026-12-24: asked whether the game played from start to finish after double-clicking the file (NFR6), among other questions, the owner answered "It all worked".

The owner's answers to the three questions in NFR9:

| Question | Answer |
|---|---|
| Can you say why Round 3 went better? | "Yes, I can explain it" |
| Does the results screen make the difference obvious? | "Partly" |
| Were the pile-ups obvious on the board? | "Yes I could, but would be neat if the application could sense and snapshot when pileups happened to show them in the final review to help people remember" |
