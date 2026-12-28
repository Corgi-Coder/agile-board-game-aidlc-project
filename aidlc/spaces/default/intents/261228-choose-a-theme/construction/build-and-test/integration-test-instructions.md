# Integration test instructions: Increment 9

## Setup

No extra tools. There is no server and no stored data. Every new game draws its own cards.

## In Node: the scripts together

These run with the second command in `../code-generation/unit-test-instructions.md`. All of them must pass. There is no coverage floor.

| File | What it joins |
|---|---|
| `tests/page.test.js` | Runs the real page script on a stand-in for the browser's page, with themes, faces and names |
| `tests/page-files.test.js` | Compares the page, the styles and the scripts: colours, contrast, labels |
| `tests/unchanged-rules.test.js` | Compares whole games with those saved from earlier increments |
| `tests/team-balance.test.js` | Plays 200 whole games for each size from 2 to 12 |

## In a real browser: the page

Check these at 940 and 1280 pixels wide, in each theme:

1. Open `index.html` by double-clicking. It opens in "At the Office". Each theme has its own outlines behind the white panel.
2. Set up 12 people. Nothing scrolls sideways, and every full form takes one line.
3. Click a face and pick another character. The name goes along, but a typed name stays.
4. Give two people the same character and name. The game starts.
5. During a round, use "New game", pick another theme and go back. The day and the cards are the same, and the message says that the theme changed.
6. Do the same in a review with the timer running. The results and the timer stay.
7. Drag a card. Columns where it can go get a green edge.
8. Do steps 3 and 5 with the keyboard only.
9. Play the simulation. Coins that fall stand out.
