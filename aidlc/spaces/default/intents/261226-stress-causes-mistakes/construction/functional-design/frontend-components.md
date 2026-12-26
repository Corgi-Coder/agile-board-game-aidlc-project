# Screens: stress causes mistakes

What changes on the screens, from `requirements.md` (FR27, NFR46). No screen, button, colour or picture is added.

## The message when testing finds one

It appears where messages appear now. Only the sentence in **bold** is new.

| Who was stressed | Text |
|---|---|
| The builder | "Tess found a defect in Card 7. Sam took it into Dev. **Sam was stressed while working on it.** Dev was finished 3 days ago. Fixing it takes 5 points." |
| A helper | "... Sam took it into Dev. **Priya was stressed while working on it.** ..." |
| Two people | "... **Sam and Priya were stressed while working on it.** ..." |
| Three or more | "... **Sam, Priya and Amir were stressed while working on it.** ..." |
| Nobody, a planned defect | As now |

The parts that follow in Round 1, about who gets the card back and what switching costs, stay as they are.

## The new row

It comes below "Stressed days", on the review and on the results screen. That makes eleven rows.

| Part | Text |
|---|---|
| Name | "Mistakes made under stress" |
| Hint | "Found means that testing saw it. Fewer is better" |
| "?" | "In a coffee shop: wrong drinks made in a rush. The ones nobody tasted are still on their way to a customer." |
| Values | "3 cards (1 found)", "1 card (1 found)", "2 cards (none found)", "None" |

## How to play

After the line about the faces comes one more sentence: "Stressed people make more mistakes."

## Checks on the page

- At 940 by 640 pixels and 1280 by 720, both tables with eleven rows and the longest message are fully readable. Nothing scrolls sideways.
- A sensitive card and an ordinary one give the same text, classes and screen reader words until a defect is found.
