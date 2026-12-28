# Screens: choose a theme

What changes on the screens, from `requirements.md` (FR39 to FR41, NFR72 to NFR74). The pictures are in `pictures/`, taken from a trial copy of the game.

## The start screen

From top to bottom (`pictures/start-screens.png`):

| Part | What it shows |
|---|---|
| Themes, new | Three buttons in one row, above the title: a face of 44 pixels and the name. The chosen one has a thick edge, a pale background and a check mark. Screen readers hear the group "Theme", and "In the Wild, chosen" or "In the Wild" |
| Title, line, list | As now |
| Names | As now, with a round face of 52 pixels to the left of each box. The face is a button, with a visible edge of its own when the pointer or the focus is on it |
| Full form, new | A small line of 12 pixels below the box, such as "Bob the Barbarian". Empty for a typed name and in Professional, but it keeps its place, so nothing moves |
| Message and buttons | As now |
| Background, new | Outlines of 58 pixels in the colour of dividing lines, turned a little, in a pattern that repeats. They lie behind the white panel and below the top bar, and do not move when the page scrolls (FR41.9) |

- **A face reads** "Bob, barbarian. Change character", "Jack, barbarian. Change character" or, in Professional, "Leo: short brown hair, glasses. Change character".
- **While typing,** the full form goes away as soon as the name is a typed one, and comes back when the box is empty or has the ready-made name again.

## The window with characters

It opens with a click on a face. It works like the window for the limits.

| Part | Text |
|---|---|
| Title | "Choose a character for Jack" |
| Line | "More than one person can have the same one." |
| Characters | All 12, in 2 rows of 6, in the order of the table. Each is a button with a face of 56 pixels, and the full form (in Professional the name) |
| Their own | A thick edge, a pale background and "Jack now" below it |
| Button | "Close" |

- A click on a character gives it and closes the window. "Close" and Escape change nothing. In both cases the focus goes back to the face.
- The focus starts on the person's own character. The Tab key goes from one to the next.
- Screen readers hear what happened, from a hidden line below the names, always with the new name: "1 is now Bob the Barbarian." A typed name: "1 is now Jack, barbarian." In Professional: "1 is now Priya: long black hair, earrings." The number is the one in front of the role.

## The board

- **At the top** the people show their full form.
- **Who is played, or acts:** "Playing as Bob the Barbarian" takes two lines, and the whole board would jump at every turn. So with 2, 3 and 4 people the name stands alone, and "Playing" or "Their turn" stands beside the role, where "Not played yet" stands (BR33.7). Screen readers still hear "Playing as Bob the Barbarian" or "Bob the Barbarian's turn". This is the same in all themes, and changes how Increment 3 and 8 showed it.
- **On cards,** in messages, in pile-ups and in reviews: the face and the name only.
- **While a card is dragged,** the columns where it can go are pale green with a solid green edge (BR34.4).

## The colours

They are in `entities.md`, and in use in `pictures/boards.png`.

| Theme | In words | Lowest contrast of text | Lowest contrast of marks |
|---|---|---|---|
| Professional | Light blue, with a clear, bright blue for the buttons and the bar | 4.7, amber on amber stripes | 3.0, edges of cards on a column |
| Nature | Pale green, with a dark leaf green for buttons and the bar | 4.7, the same | 3.1, "Being worked on" in the chart |
| Adventure | As the game is now | 4.7, the same | 3.0, edges of cards on a column |

This was calculated for 30 pairs of text and background, and 11 pairs of a mark and what is beside it.

**Three greens in Nature** (`pictures/nature-greens.png`). The first green for Nature was too close to the green for "a card can go here", so the theme got a darker, more yellow green. That one, the drop green and the teal of rework now differ clearly in how light they are or in colour, and the drop green also has its edge.

**The lighter blue** is in `pictures/professional-board.png`, and the window in `pictures/character-window.png`.

## The drawings

**Changed after the owner played (2026-12-28):** `pictures/new-characters.png` shows Tess, Noor and Leo as they are now, and Vera the Valkyrie and Pippa the Pirate, who replace the dwarf and the gnome. `start-screens.png` and `character-window.png` are of the game as it is now. The other pictures still show the earlier five.

- Professional: `pictures/professional.png`. Adventure: `pictures/adventure.png`. Each is shown large, on the board (40 pixels) and on a card (18 pixels) in its three moods, and once in grey. The 12 animals of Nature stay as they are.
- The shapes and colours are in `drawings-draft.txt`, in the same form as those of the animals.

## Checks on the page

- In each theme, with 2, 4, 7 and 12 people, at 940 and 1280 pixels wide: nothing scrolls sideways, no text is cut off and no card leaves its column, with typed names of 14 characters and with the full forms.
- Themes, faces and the window work with the keyboard only.
- No purple is left in Professional and Nature, except in a drawing.
