# Screens: a team of any size

What changes on the screens, from `requirements.md` (FR33 to FR36, NFR65 to NFR67). Colours stay as they are.

## The setup screen

| Part | Text |
|---|---|
| Top bar | Only the title of the game. No round, day, loss or "New game" |
| Title | "Who is playing?" |
| Line | "Pick the number of people and give them names. The game picks the roles." |
| List | "Number of people", with 2 to 12 |
| Boxes | One for each person, in up to 3 columns, read row by row. The label is the place and the role, such as "3. Developer". In a team of 2: "1. Analyst and tester" |
| Message | Empty, until two names are the same: "Two people are called Sam. Change one of them." |
| Buttons without a game | "Start the game" |
| Buttons during a game | "Back to the game" and "Start a new game", with the line "Your game is still there. A new game ends it. Going back keeps its 4 people, with the names above." |

Enter in a box does the safe thing: "Back to the game" when there is one, and otherwise "Start the game".

## The introduction

- **The hint** names this team (BR26.6), and **the lists of limits** go up to the highest limit for it. The same goes for the window and for "What if?".
- **The note below the guess** says "About the same means a difference of 1 coin or less." for 2 and 3 people.

## The board

With **2, 3 or 4 people** it looks as it does now, with as many boxes in a row as there are people. With **5 or more** it gets a compact look:

| Part | At 1280 pixels | At 940 pixels |
|---|---|---|
| People in a row | All for 5 and 6. Half, rounded up, for more: 12 people take two rows of 6 | 3 for 5, 6 and 9 people, and otherwise 4 |
| A person | Face, name, role and turn, points. The mood takes the whole width below | As now |
| Who is played, or acts | The name only. The colour of the box shows it, and screen readers still hear "Playing as Noor" or "Noor's turn" | The same |
| Backlog, Done, and Waiting in Round 1 | In stacks, see below | The same |
| Cards in "Doing" | Two beside each other in Dev | One |
| Cards in "Waiting" | Small, two beside each other in Dev | Small, one |

- **A small waiting card** shows its name, its coins and, in Round 1, its batch. "Waits for someone free" and "Drag to Dev" are only read out. What it needs is a tag, "Needs 12", read out as "Needs card 12". The urgent card is "Urgent", read out as "Urgent card". A tag and coins never cover each other.
- **The board** takes the rest of the window and scrolls by itself. The titles of the columns, their limits and the counts stay on top. A card that gets the focus is never hidden below them. In a very low window the board keeps a height of 260 pixels, and the page scrolls.
- **A name on a card** goes on a second line when it is too long. It is never cut off.
- **Falling coins** come only from cards and stacks that are in view.

**A stack** looks like a pile: a card with the edges of two more behind it.

| Stack | What it says |
|---|---|
| By coins | "14 cards", "3 coins each at first", a coin with "31 of 42 left", "Top: Card 7" |
| Cards that need another | "6 cards", "Need another card first", the coins and the top card in the same way |
| By batch, in the backlog and in Waiting | "Batch 3", "4 cards", a coin with "7.5 of 8", read out as "7.5 of 8 coins left" |
| Done | "18 cards", a coin with "47.2 earned" |

The number of cards, or the batch, is a button that opens and closes the stack. A click anywhere on the stack does the same. An open stack keeps its first line as a bar across the list, with "Close", and its cards follow below it as they look without stacks.

## The review

| Part | Before | After "Show the results" |
|---|---|---|
| Title | "Round 1 review: Push in batches" | The same |
| Timer | Shown | Shown, and stays at the top while the page scrolls |
| Question | "What do you think happened in this round, and why?" | The same |
| Guess | "You guessed: more." | "You guessed: more. It was about the same: 22.9 coins, against 21.8 in Round 2." |
| Limits | "Limits: Analysis 2, Dev 3, Test 2." and a change, if there was one | The same |
| Button | "Show the results" | Gone |
| Title of the results | Not there | "What happened", with the focus |
| Table | Not there | The four key figures |
| Pile-up | Not there | As in Increment 7 |
| "More details" | Not there | Closed. Holds the other seven figures and the chart |
| Questions for the group, way on | Not there | As in Increment 7 |

**The timer** is one line: the label "Discussion time", the list "2 minutes", "3 minutes", "5 minutes" and "10 minutes", the time left such as "4:59", and the buttons "Start", then "Pause" or "Continue", and "Reset". The list is off while the timer is not ready. At the end "Time is up" stands in place of the time, in white on red, with "Reset" beside it. Announcements: "Timer started: 5 minutes.", "1 minute left." and "Time is up."

## The comparison

From top to bottom: the headline and its reason, the four key figures, the limits, "What if you had chosen other limits?", "More details" (closed), and "Play a new game". "More details" holds the other seven figures, the pile-ups and the charts.

## The tables

The explanation of "Stressed days" says "out of 40" for 4 people, "out of 120" for 12, and so on (BR26.10).

## The new animals

A dog, a pig, a koala and a tiger, each happy, stressed and relaxed, in the style of the others. They differ from the other eight in the shape of ears and nose, not only in colour.

## Checks on the page

- At 940 by 640 and 1280 by 720 pixels, with 12 names of 14 characters: nothing scrolls sideways and no text is cut off, on every screen.
- With 2, 3, 5, 7 and 9 people: the boxes fill their rows, and the board looks right.
- All 12 animals can be told apart at the size on a card, in all three moods.
- The setup, the timer and "Show the results" work with the keyboard only.
