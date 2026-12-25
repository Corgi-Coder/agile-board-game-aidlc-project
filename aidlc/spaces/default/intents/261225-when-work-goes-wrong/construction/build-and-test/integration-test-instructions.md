# Integration test instructions: Increment 3

## Setup

No extra tools. The rules, the wording and the page are three scripts that work together, and there is no server or stored data.

## In Node: rules and wording together

These run with the normal test command in `../code-generation/unit-test-instructions.md`. All of them must pass. There is no coverage floor.

| File | What it joins |
|---|---|
| `tests/view.test.js` | Puts every message and pile-up of 20 whole games into words |
| `tests/balance.test.js` | Plays 200 whole games in each round, with everything switched on |
| `tests/no-lock-ups.test.js` | Plays random moves, then checks that every card can still be finished |
| `tests/unchanged-rules.test.js` | Compares 200 games with the results saved before Increment 2 |

## In a real browser: the page

Clicking and drawing have no automated tests, because that would need a new package. Check these by hand at 940 by 640 pixels:

1. Play all three rounds with "End day". Nothing scrolls sideways and no text is cut off.
2. In Round 2 or 3, drag a card into Analysis, then into Dev. Work on it from the keyboard.
3. Clear a problem and fix a defect from the keyboard.
4. Take a card into Dev and leave it. The next day's message says that it went back.
5. The reviews and the results show seven rows.
6. Open `index.html` by double-clicking and play to the results.

Test data: none. Every new game draws its own cards.
