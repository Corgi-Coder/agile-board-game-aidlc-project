# Integration test instructions: Increment 7

## Setup

No extra tools. There is no server and no stored data. Every new game draws its own cards.

## In Node: the scripts together

These run with the normal test command in `../code-generation/unit-test-instructions.md`. All of them must pass. There is no coverage floor.

| File | What it joins |
|---|---|
| `tests/limits.test.js` | Plays rounds with chosen and changed limits, and tries, and checks the words on the screens |
| `tests/balance.test.js` | Plays 200 whole games, also with every set of limits that the hint suggests |
| `tests/unchanged-rules.test.js` | Compares 200 games with those saved from Increment 6, with 2 / 3 / 2 as the team's choice |
| `tests/no-lock-ups.test.js` | Plays random moves with random limits and a change, then checks that every card can still be finished |
| `tests/page.test.js` | Runs the real page script on a stand-in for the browser's page |

## In a real browser: the page

Check these at 940 by 640 pixels:

1. Rounds 2 and 3 do not start without a guess, and Round 3 not without three limits.
2. "Change limits" opens a window and stops the simulation. It works once.
3. Lower a limit below the number of cards in a column: the cards stay, and new ones are refused.
4. The reviews show the guess, and after Round 3 the limits.
5. On the results screen, each try adds one row. The same limits again add a row with new cards.
6. Nothing scrolls sideways and no text is cut off.
7. Open `index.html` by double-clicking and play to the results.
