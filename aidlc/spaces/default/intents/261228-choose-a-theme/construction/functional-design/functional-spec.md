# Functional specification: choose a theme

How the rules in `rules.md` play out, step by step. It is built on `requirements.md`. The existing split stays, with one new part:

| Part | What of this increment lives there |
|---|---|
| `js/themes.js`, new | The three themes, their 36 characters, and the form of the start screen: picking a theme or character, typed or not, full forms. It knows nothing about the game, the page or the drawings |
| `js/faces.js` | The 36 drawings |
| `js/outlines.js`, new | The outlines behind the start screen, 9 for each theme (FR41.9) |
| `js/view.js` | The words: labels of faces, what screen readers hear |
| `js/engine.js` | Only less: no animals any more, and no check for double names. Tidying a name can be told which ready-made name an empty box gets. A team made without names still gets those of today |
| `css/styles.css` | The three sets of 14 colours, together at the top. Professional stands with the colours that never change, and the other two replace only the 14 |
| `js/page.js` | Marks the page with the chosen theme, which switches the colours, and draws the start screen and the window |

The present test that allows only one set of colours then checks each of the three sets, and still allows no colour anywhere else.

## Workflow 1: starting a game

1. The page opens in Professional, with 4 people: Amir, Priya, Sam and Tess (BR32.1).
2. The facilitator can click another theme. The colours, faces and ready-made names change at once (BR32.2).
3. People type their names, or leave the ready-made ones. A typed name stays, whatever happens to the face or the theme (BR33.2).
4. Whoever wants another character clicks the face beside their name, and picks one (workflow 2).
5. "Start the game" starts it, also when two people have the same name (BR33.4).

## Workflow 2: choosing a character

1. A click on a face tidies the names in the boxes, and opens the window with the 12 characters of the theme.
2. The person picks one:
   - **Their own:** nothing changes.
   - **Any other:** they get it, also when someone else has it. Nobody else changes (BR33.1).
3. A ready-made name goes along with its character (BR33.2).
4. The window closes, and the faces, names and full forms are drawn again.

| Before | Picked | After |
|---|---|---|
| 1 Mike, mage. 3 Bob, barbarian | 1 picks the barbarian | 1 Bob, barbarian. 3 Bob, barbarian |
| 1 Jack, mage. 3 Bob, barbarian | 1 picks the barbarian | 1 Jack, barbarian. 3 Bob, barbarian |
| 1 Jack, mage | The orc | 1 Jack, orc. Nobody else changes |

## Workflow 3: another theme during a game

1. "New game" stops the simulation and opens the start screen, with this team, its characters and its theme.
2. A click on a theme changes the page at once, also here.
3. "Back to the game" takes over the names of this team, and returns to the screen that was open, in the new theme. Only the board is drawn again (BR32.3).

**Special cases**

- **A message on the board** is replaced when a name changed, as in Increment 8 (BR25.7). When only faces or colours changed, it stays.
- **A double name** is fine. Both people show the same name, and the same face if they picked the same one.
- **"Start a new game"** takes the theme, the characters and the names on the screen.
- **Another number of people** hides or shows places. Those that were hidden keep their character and name. "Back to the game" uses the places of the game that is running.
- **A typed name stays typed.** "Mike" typed in Professional is still "Mike" in Adventure, without a full form although he has the mage, and still "Mike" back in Professional.
- **Leaving a ready-made name in its box,** or typing exactly that name while having its character, counts as ready-made (A6).
- **"bob" is not "Bob".** Other capitals make it a typed name, so it stays and has no full form.

## States

```mermaid
stateDiagram-v2
    [*] --> Setup: the page opens
    Setup --> Setup: pick a theme
    Setup --> Choosing: click a face
    Choosing --> Setup: pick a character, or close
    Setup --> Playing: start, or go back
    Playing --> Setup: New game
```

In words: themes and characters are chosen on the start screen. The window with characters always returns to it. From a game, "New game" leads back there without ending the game.

## Entities (derived from entities.md)

```mermaid
erDiagram
    THEME ||--|{ CHARACTER : "has 12"
    THEME ||--|| THEMECOLOURS : has
    TEAMFORM }o--|| THEME : "shows one"
    TEAMFORM ||--|{ CHARACTER : "one for each of 12 places"
    TEAMFORM ||--o{ GAME : "starts, with names only"
```

In words: a theme has 12 characters and its colours. The start screen shows one theme, and gives each of its 12 places a character. A game gets only the names.

## Rules (derived from rules.md)

| Situation | What happens |
|---|---|
| A click on "Adventure" with Amir and Jack | "Mike the Mage", and Jack with the elf |
| An empty box with the barbarian | "Bob" comes back |
| Nature, then Adventure, then Nature again | The same faces and names as before |
| A team of 12, all barbarians called Bob | The game starts and plays as usual |
| The page is loaded again | Professional, with everyone in the first order |

## What the trials show

On a changed copy of the game, with pictures taken at 940 and 1100 pixels wide.

| Question | Answer |
|---|---|
| Do full forms fit at the top? | Yes, with 12 people at 940 pixels wide. With 4 people "Playing as" in front of it made two lines, so those words move (BR33.7) |
| Do themes, names and faces fit on the start screen? | Yes, nothing is cut off at 940 and 1100 pixels wide. With 6 people the whole screen is in view at 1100 by 640, but for a few pixels below the button. With 12 it scrolls |
| Is everything readable? | Yes. The lowest text contrast is above 4.5 to 1 in all three themes, and the lowest for marks above 3 to 1 |
| Can the saved games stay as they are? (NFR71) | The animals were drawn with random numbers of their own, so leaving them out changes no other number. The saved games are run again in the build |

Not tried yet: typed names of 14 characters in this trial, 2 and 7 people, and 1280 pixels. These are part of the checks of the build.

## Checking it (Standard test strategy)

| What | How |
|---|---|
| Each rule | At least one test, written first |
| Characters and names | Tests for choosing, also the same one twice, and for changes of theme. A choice never changes another place |
| No change in results (NFR71) | The saved games match, and their files are not edited. A search shows that the engine knows no theme |
| Colours (NFR72) | A test calculates the contrast of each pair, in each theme, from the real colours of the page. Another checks that each theme has exactly the 14 colours |
| Drawings | Tests that all 36 can be drawn in three moods, that no two in a theme have the same shapes, and that ring, sweat and mug are the same |
| Names as plain text (NFR76) | Tests with `<b>Al</b>` in the box, the window and the full form |
| The page (NFR73, NFR74, NFR77) | By hand in the browser, from disk, in each theme |

## Decisions

| Decision | Instead of | Why |
|---|---|---|
| The start screen holds theme and characters, and the game gets only names | Characters in the game | The rules cannot depend on a face, and a change during a game touches nothing |
| Each place remembers whether its name was typed | Comparing the name with that of its character each time | Otherwise "Mike", typed in Professional, would become "Amir" after a visit to Adventure |
| "Playing" and "Their turn" beside the role | In front of the name, as now, or only in colour | The full form keeps to one line, and no word is lost |
| Several people can have the same character and name | Trading, and refusing double names | The owner sees no need to make people trade. It is also simpler to use and to build |
| Ids of people stay "amir", "priya" and so on | New neutral ids | Saved games match without a change |
| Themes change the values of 14 named colours | A set of styles for each theme | The layout cannot differ, and a new colour cannot be forgotten in one theme |
| Themes above the title | In the top bar | It is part of preparing, and the top bar on the board stays calm |
| No turban among the 12 | Drawing one | The owner approved the 12 faces as drawn, with one headscarf |
| A lighter blue for Professional | The first one, with a deep blue bar | The owner asked for it. White text on it still has a contrast above 4.5 to 1 |
| Short hair with faded sides for Kofi | Short dreadlocks | The owner found those too much of a caricature |
| A darker, more yellow green for Nature | The first try, a middle green | That one was too close to the green for "a card can go here" |
