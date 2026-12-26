# Integration test instructions: Increment 5

## Setup

No extra tools. The rules, the wording, the faces and the page are four scripts that work together, and there is no server or stored data.

## In Node: the scripts together

These run with the normal test command in `../code-generation/unit-test-instructions.md`. All of them must pass. There is no coverage floor.

| File | What it joins |
|---|---|
| `tests/page.test.js` | Runs the real `page.js` with the rules, the wording and the faces, on a stand-in for the browser's page |
| `tests/faces.test.js` | Plays 200 games to compare the faces after the simulation and after "End day", and to count the moods |
| `tests/balance.test.js` | Plays 200 whole games in each round, with everything switched on |
| `tests/no-lock-ups.test.js` | Plays random moves, then checks that every card on the board can still be finished |
| `tests/unchanged-rules.test.js` | Compares 200 games with the results saved from Increments 1, 3 and 4 |

## In a real browser: the page

Check these by hand at 940 by 640 pixels:

1. Four different animals stand at the top, and stay the same for all three rounds. A new game draws others.
2. Give someone a second card. Their face is stressed at once, at the top and on every card with their name.
3. In Round 3, let the simulation play. Now and then someone is relaxed with a coffee.
4. The simulation waits 4 seconds for the news on days 4 and 6, except at Fast.
5. Nothing scrolls sideways, no text is cut off, and no face covers a button or a title.
6. Choose people and work on cards with Tab and Enter. The focus can be seen.
7. Open `index.html` by double-clicking and play to the results.

Test data: none. Every new game draws its own cards and animals.
