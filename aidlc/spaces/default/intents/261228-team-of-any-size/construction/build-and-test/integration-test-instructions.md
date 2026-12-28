# Integration test instructions: Increment 8

## Setup

No extra tools. There is no server and no stored data. Every new game draws its own cards.

## In Node: the scripts together

These run with the second command in `../code-generation/unit-test-instructions.md`. All of them must pass. There is no coverage floor.

| File | What it joins |
|---|---|
| `tests/team-balance.test.js` | Plays 200 whole games for each size from 2 to 12 |
| `tests/unchanged-rules.test.js` | Compares games of a team of 4 with those saved from earlier increments |
| `tests/no-lock-ups.test.js` | Plays random moves with 2, 3, 4, 7 and 12 people, then checks that every card can still be finished |
| `tests/stacks.test.js` | Checks on every day of whole games that each card is on the board exactly once |
| `tests/page.test.js` | Runs the real page script on a stand-in for the browser's page |

## In a real browser: the page

Check these at 940 by 640 and at 1280 by 720 pixels:

1. Set up 12 people with names of 14 characters. Nothing scrolls sideways and no text is cut off.
2. In Round 1, open and close a stack with a click, and with Tab and Enter.
3. In Round 2, drag the top card off a stack into Analysis.
4. Drag the top card of "Need another card first". The card that the message names stands outside its stack.
5. A review opens with a question. "Show the results" shows four figures, with "More details" closed.
6. Start the timer. It counts down, and "Time is up" stands out.
7. Use "New game" during a game, correct a name, and go back. The game goes on with the new name.
8. Open `index.html` by double-clicking and play to the results.
