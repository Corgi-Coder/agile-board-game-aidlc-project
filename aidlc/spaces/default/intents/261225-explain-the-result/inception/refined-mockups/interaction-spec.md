# Interaction specification

Components new to the game. `mockup.html` shows how each looks. Pointer, keyboard and focus styles are the game's own.

## Review screen

| State | What the player sees |
|---|---|
| Opens | Focus goes to the title, as on the other screens. The questions are hidden. The top bar shows the round's name and "Round over". |
| No pile-up | The sentence "No card was waiting at the end of any day." instead of cards, and no mark on the chart. |
| No card finished | "No card finished" in the figures, as on the results screen today. |

There is no way back to an earlier review. "New game" works from here as it does everywhere else.

## Questions for the group

| State | Button text | Trigger |
|---|---|---|
| Hidden (every time a review opens) | Show questions for the group | |
| Shown | Hide the questions | Click, Enter or Space. Focus stays on the button. |

The button tells a screen reader whether the questions are open (`aria-expanded`, `aria-controls`).

## Flow chart

| Property | Rule |
|---|---|
| Bands | From the bottom: Done, Being worked on, Waiting. The empty space above is the backlog. |
| Scale | 0 to 24 cards upwards, end of day 1 to end of day 10 across, in every chart |
| Mark | A dashed line on the day of the worst pile-up, with "Worst pile-up: day N" above it. On days 1-3 the words start at the line, and on days 8-10 they end at it, so they are never cut off. |
| Pointing at a day | A small label with that day's three counts. An extra only: the same numbers are in the table. |
| Show the numbers | Opens a table of the three counts for each day, headed Waiting, Being worked on and Done. Closed at first. Works with the keyboard. A screen reader hears the round too: "Show the numbers for Round 1". |

The Waiting band counts every waiting card. A pile-up counts one column. So on the marked day the band can be taller than the pile-up number.

## Window width

| Width | Layout |
|---|---|
| 940 pixels and wider | Review: pile-up and chart side by side. Results: three columns. |
| Narrower | Not designed in this increment. |
