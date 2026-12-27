# Screens: find the limits yourself

What changes on the screens, from `requirements.md` (FR28 to FR32, NFR56). Colours and pictures stay as they are.

## The introduction

Just above "Start the round", in this order:

| Part | Rounds | Text |
|---|---|---|
| Title | 3 | "Choose your limits" |
| Hint | 3 | "You have 1 analyst, 2 developers and 1 tester. Many teams start with 1 or 2 cards per specialist." |
| Three lists | 3 | "Analysis", "Dev", "Test", each with "Choose" and 1 to 6 |
| Title | 2 and 3 | "Make a guess" |
| Question | 2 and 3 | "How much value will the team deliver, compared with last round?" |
| Three choices | 2 and 3 | "More", "About the same", "Less". Below them: "About the same means a difference of 2 coins or less." |
| Message | 2 and 3 | Empty, until something is missing: "Choose a limit for Dev and Test first." or "Make a guess first." |

The box "Why these limits?" goes. The new introduction text is in FR28.2.

## The board in Round 3

- **"Change limits"** is in the top bar, left of "New game". After the change it says "Limits changed" and is off. It is there only while Round 3 is being played.
- **The window** has the title "Change the limits", the three lists, the line "You can do this once. Cards that are already in a column stay there.", and the buttons "Change limits" and "Cancel". It blocks the page behind it, and opens with the focus on the first list. Escape cancels. Afterwards the focus goes back to the button, or to "End day" when the button is off.
- **A column over its limit** shows "4 of 2, full", in the look of a full column.

## The reviews

Directly below the title:

- **The guess**, after Rounds 2 and 3: "You guessed: more. It was about the same: 22.9 coins, against 21.8 in Round 2."
- **The limits**, after Round 3: "Limits: Analysis 2, Dev 3, Test 2." After a change also: "From day 5: Analysis 2, Dev 4, Test 2." For a change on day 1: "Changed on day 1: Analysis 2, Dev 4, Test 2."

## The results screen

- **A loss to Round 2** has a line of its own, after the headline and its reason or note: "Round 3 delivered less than Round 2 this time: 16.9 coins instead of 21.8. Would other limits do better? Try some below."
- **The limits used** are one line directly below the table: "Limits in Round 3: Analysis 2, Dev 3, Test 2." After a change, the second set follows as in the review.
- **"What if you had chosen other limits?"** comes next, before the pile-ups:

| Part | Text |
|---|---|
| Line | "The simulation plays every row below by itself, so your own result above can differ. The first try of any limits uses your cards. Try the same limits again to use new ones." |
| Lists and button | The three lists, and "Try these limits" |
| Table, first heading row | "Limits" with "Analysis / Dev / Test" below it, "One game" over three columns, "Typical of 200 games" over three columns |
| Table, second heading row | "Value delivered", "Cards delivered" and "Average cycle time", twice. The first three have the "?" of the table above |
| First rows | "Your limits: 2 / 3 / 2", or "Your limits after the change: 2 / 4 / 2", and "No limits" |
| A try | "2 / 4 / 2", and "Latest" beside it for the last one. The same limits again: "2 / 4 / 2, new cards 1" |
| For screen readers | "Analysis 2, Dev 4, Test 2: 24.1 coins with your cards, typically 25.1 coins." With new cards: "24.1 coins with new cards 1" |

A round without a finished card shows "No card finished" for its cycle time.

## Checks on the page

- At 940 by 640 and 1280 by 720 pixels nothing scrolls sideways and no text is cut off: the introduction to Round 3, the window, the board with a change, both reviews, and the results with 10 tries.
- The three lists, the guess, the window and the tries all work with the keyboard only.
