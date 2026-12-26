# Integration test instructions: Increment 6

## Setup

No extra tools. There is no server and no stored data. Every new game draws its own cards.

## In Node: the scripts together

These run with the normal test command in `../code-generation/unit-test-instructions.md`. All of them must pass. There is no coverage floor.

| File | What it joins |
|---|---|
| `tests/stress.test.js` | Plays mistakes from stress through building, testing and fixing, and checks the words on the screens |
| `tests/balance.test.js` | Plays 200 whole games with everything switched on, and reports the mistakes made and found |
| `tests/unchanged-rules.test.js` | Compares 200 games with those saved from Increment 5, with stress switched off |
| `tests/no-lock-ups.test.js` | Plays random moves, then checks that every card can still be finished |
| `tests/page.test.js` | Runs the real page script on a stand-in for the browser's page |

## In a real browser: the page

Check these at 940 by 640 pixels:

1. "How to play" says that stressed people make more mistakes.
2. Let someone with two or more cards do Dev work. When testing finds a mistake they made under stress, the message says who was stressed.
3. Before testing finds it, nothing on the board gives the mistake away.
4. The review and the results show "Mistakes made under stress" below "Stressed days".
5. Nothing scrolls sideways and no text is cut off.
6. Open `index.html` by double-clicking and play to the results.
