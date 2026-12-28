# Code summary: Increment 9, choose a theme

## What was built

- The start screen has three themes: Professional (light blue, open at first), Nature (green, the animals) and Adventure (purple, fantasy roles). A click changes the colours, the faces and the ready-made names at once, also during a game.
- Beside every name is a face. A click opens a window with the 12 characters of the theme. Several people can have the same one, and the same name.
- A ready-made name goes with its character, and a typed name stays.
- The full form, such as "Bob the Barbarian", shows on the start screen, in the window and at the top of the board. Everywhere else it is the name only.
- With 2 to 4 people, "Playing" and "Their turn" stand beside the role.
- A column where a card can go has a solid green edge, in every theme.

## Files

| File | Change |
|---|---|
| `js/themes.js` (new) | The themes, their characters, and who has which character and name |
| `js/faces.js` | 24 new drawings, equal to the approved draft. The 12 animals are the same as before |
| `js/engine.js` | No animals and no check for double names any more |
| `js/view.js` | The new words, and "Playing" and "Their turn" beside the role |
| `js/page.js` | The themes, the faces, the window, and going back to a game in another theme |
| `index.html`, `css/styles.css` | The new parts of the start screen, the window, three sets of 14 colours, the green edge |
| `tests/themes.test.js` (new) | 15 tests |
| `tests/page.test.js`, `page-files.test.js`, `faces.test.js`, `team.test.js`, `team-words.test.js` | New tests, and the changes that the plan lists |
| Three pictures and one sentence of the design | Taken again from the finished game |

## Tests

677 tests, all pass (631 before). No test was skipped, and none was written without being run. The saved games and their test were not changed, and all of them match.

## Checked in the browser

Headless Edge, with `index.html` opened from disk, 720 pixels high.

- **48 games of three rounds:** each theme, with 2, 4, 7 and 12 people, at 940 and 1280 pixels wide, with full forms and with typed names of 14 characters. On the start screen, in the window, on every day and on every other screen the places of all text and cards were measured. Nothing scrolled sideways, no card left its column, and every full form took one line. The only text that did not fit was a name of 14 letters M or W in its box.
- **No purple** of Adventure is used in Professional or Nature, on any screen, outside a drawing.
- **Keyboard only:** choosing a theme, opening the window, choosing, Escape, typing a name and starting. The focus was visible and went back to the face.
- **Dragging a card,** in each theme with 2, 4 and 12 people: the edge is solid, 3 pixels and green, also below the pointer, and nothing on the board moved.
- **Another theme during a game:** the review, its timer, the comparison and a try stayed as they were.
- No errors, and nothing was loaded from anywhere else.

Not checked: other browsers, a real screen reader, a window lower than 640 pixels, and coins falling in the new colours (animations were off).

## Decisions during the build

- Only typing in a box decides whether a name is a typed one. So "Mike", typed in Professional, stays "Mike" in Adventure.
- The looks for screen readers are only in `js/themes.js`, not also beside the drawings.
- After a choice the window closes first and the news comes second, because screen readers do not hear a page below a window.

## Deviations from the plan

- **Names in a box are 14 pixels high instead of 16.** Beside a face, a name such as "Wilhelmina Mmm" was cut off.
- **Names on cards may take two lines at every width.** Until now that was only so below 1100 pixels, and a name of 14 letters M left its card. Ordinary names look the same as before.
- **The window with characters is 720 pixels wide,** and was about 640 in the trial.
- **The pictures of Step 2 were taken at the end,** from the finished game.
- One assertion about the old message in the test of NFR67 went away with that message. The plan names the message, but not that test.

## Known, and left as it is

- A name of 14 letters M or W does not fit in its box and scrolls there. The M's did not fit before either.
- With two people, "1. Analyst and tester" takes two lines beside the face.
- `README.md` still says that each person is a drawn animal. It is not changed by the build.

## Changed after the owner played

The text above is about the first build. During Build and Test the owner asked for other looks, and chose from drafts:

- **Theme titles:** At the Office, In the Wild and On a Quest (`js/themes.js`).
- **Characters:** Tess, Noor and Leo are drawn again. Vera the Valkyrie and Pippa the Pirate replace the dwarf and the gnome (`js/themes.js`, `js/faces.js`).
- **Start screen:** outlines behind the panel (`js/outlines.js` is new, with `tests/outlines.test.js`, and small parts in `index.html`, `css/styles.css` and `js/page.js`).
- **R-02:** the message after changing only the theme.

The results are in `../build-and-test/test-results.md`.
