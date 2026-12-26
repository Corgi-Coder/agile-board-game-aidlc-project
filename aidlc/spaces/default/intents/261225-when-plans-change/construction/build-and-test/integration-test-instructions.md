# Integration test instructions: Increment 4

## Setup

No extra tools. The rules, the wording and the page are three scripts that work together, and there is no server or stored data.

## In Node: the scripts together

These run with the normal test command in `../code-generation/unit-test-instructions.md`. All of them must pass. There is no coverage floor.

| File | What it joins |
|---|---|
| `tests/page.test.js` | Runs the real `page.js` with the rules and the wording, on a stand-in for the browser's page |
| `tests/view.test.js` | Puts every message and pile-up of 20 whole games into words |
| `tests/balance.test.js` | Plays 200 whole games in each round, with everything switched on |
| `tests/no-lock-ups.test.js` | Plays random moves, then checks that every card on the board can still be finished |
| `tests/unchanged-rules.test.js` | Compares 200 games with the results saved from Increments 1 and 3 |

## In a real browser: the page

Check these by hand at 940 by 640 pixels:

1. Play all three rounds with "End day". Nothing scrolls sideways and no text is cut off.
2. On day 4 the urgent card arrives, and on day 6 the message names the cards nobody wants any more.
3. In Round 2 or 3, drag the urgent card into Analysis, and work on it from the keyboard.
4. Turn the simulation on before day 4. It waits 4 seconds on days 4 and 6.
5. The reviews and the results show nine rows, and the headline is about value.
6. Open `index.html` by double-clicking and play to the results.

Test data: none. Every new game draws its own cards.
