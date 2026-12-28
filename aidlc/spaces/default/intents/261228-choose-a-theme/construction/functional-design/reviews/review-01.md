### Review: Functional Design
**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-28T14:08:02Z
**Iteration:** 1

### Summary

The core idea holds: trading always keeps 12 different characters, the game no longer needs faces, and leaving out the animals changes no other random number. Three gaps would make the build guess or go wrong: the design does not say where the new logic and colours live, redrawing the review and comparison as written would reset them, and words are removed from the board that no requirement asks to remove.

### Prior findings

None.

### New findings

| Severity | Location | Finding | Required action |
|---|---|---|---|
| Major | aidlc/spaces/default/intents/261228-choose-a-theme/construction/functional-design/functional-spec.md > Decisions, and Checking it | The design does not say where the themes, the 36 names and kinds, trading (BR33.1), names going along (BR33.2), the full form (BR33.5) or the theme colours live. The plan is "rules in the engine", yet the engine must know no theme. Today `tidyName(name, place)` fills an empty box with the Professional name of the place, and the box's blur handler, `createTeam` and `correctNames` all use it, so BR33.3 cannot be built without changing that call. The existing colour tests also allow only one set of exact colours in `:root` and no other hex colour outside `faces.js`, so two more sets have no agreed place. | Name the file for each new part (for example a themes file that node can test, added to `index.html` and to the tests' script list). Say how the character's ready-made name reaches the tidying of an empty box. Say where the three sets of 14 colours are written, how the page switches them, and how the existing colour tests change. |
| Major | aidlc/spaces/default/intents/261228-choose-a-theme/construction/functional-design/rules.md > BR32.3 | "Draw the board, the open review or the comparison again" would break things if built as written. The drawing functions there reset the screen: `showResults` calls `startTries`, which throws away the "What if?" tries, and closes "More details"; `showReview` hides results already shown; `showReviewResults` closes the questions and moves the focus. It is also not needed: pile-ups on those screens show card titles and reasons, with no names or faces, and the charts take their colours from the style sheet, so they change by themselves. Today "Back to the game" redraws only the board, which is the only screen with faces and names. | Reword BR32.3: redraw only the board; the review and comparison change colour by themselves and are not drawn again. Add a check that the tries, the opened parts and the shown results are still there after a change of theme. |
| Major | aidlc/spaces/default/intents/261228-choose-a-theme/construction/functional-design/frontend-components.md > The board, "Who is played, or acts" | For teams of 2, 3 and 4 the visible words "Playing as ..." and "...'s turn" are removed, in every theme, also Professional, which has no full forms. No requirement asks for this, it is not listed in "Changes to earlier requirements", no rule covers it, and it is not among the questions for the owner. Watching the simulation, only the box's edge and fill would say whose turn it is. | Ask the owner directly, with before and after pictures. Offer keeping the words where they fit (for example in Professional, or shortening only when the full form is long). Record the answer as a rule and as a change to the earlier requirement. |
| Minor | aidlc/spaces/default/intents/261228-choose-a-theme/construction/functional-design/entities.md > looks | The words about each Professional face, which the owner is asked to approve, exist in two versions. `entities.md` has "short black hair, beard", "bald, brown beard, glasses", "Priya: long black hair, earrings". `drawings-draft.txt` and `pictures/professional.png` have "short black hair and a beard", "no hair, a brown beard and glasses", "long black hair". `frontend-components.md` uses the first. | Keep one list and use it in all three places before the owner approves it. |
| Minor | aidlc/spaces/default/intents/261228-choose-a-theme/construction/functional-design/functional-spec.md > Special cases, "A name that was typed but equals the ready-made one" | A typed name can be lost, not only kept oddly. Type "Mike" for person 1 in Professional, click Adventure (it now counts as ready-made), then click Professional: the name becomes "Amir". This goes against "A typed name stays, whatever happens to the face or the theme" (FR40.5) and "Going to another theme and back gives the same faces and names" (FR40.6). A6 covers only the case of leaving the ready-made name in the box. | Either remember which boxes were typed in, or tell the owner this case plainly and have it accepted. |
| Minor | aidlc/spaces/default/intents/261228-choose-a-theme/construction/functional-design/rules.md > BR34.4 | "No other column has an edge. The one below the pointer gets the dark edge, as it does now" does not match the code. In `css/styles.css`, `.column-can-drop` comes after `.column-drop-target` and sets the whole border, so the column where the card can go keeps its green edge under the pointer; the other columns do get the dark edge there. There is also already a 2 pixel dashed green edge today, so a 3 pixel edge on these columns only would shift their content by a pixel. | Say which edge wins under the pointer, that other columns may still get the dark edge, and that all columns reserve the same edge width. |
| Minor | aidlc/spaces/default/intents/261228-choose-a-theme/construction/functional-design/pictures/nature-greens.png | The picture used to ask about the greens comes from an earlier trial: it shows "Playing as Freya" and no full forms at the top, unlike the text and `boards.png`. | Take it again, or say under it that only the colours are current. |
| Minor | aidlc/spaces/default/intents/261228-choose-a-theme/construction/functional-design/rules.md > BR33.1 | "IF that place is used by this team" does not say which team during a game. If the game has 8 people and the list on the start screen says 4, the character of person 6 shows as "Free"; taking it changes that person's face in the running game without saying so. | Say whether "used" means the number in the list or also the running game's people (for example, show "... has it" for anyone in either). |
| Minor | aidlc/spaces/default/intents/261228-choose-a-theme/construction/functional-design/frontend-components.md > The window with characters | The spoken messages are unclear when the names change with the faces. After Mike picks the barbarian, "Jack is now the barbarian" has no rule for whether the old or the new name is said, and "... and ... traded" likewise. The window's button text also shows each character's own full form, which BR33.5 (full form only for a person with the ready-made name) does not describe. | Say which names the messages use (the new ones), where they are announced, and that the window always shows the character's own full form. |

### What was checked

- Stage instructions, requirements, questions, all design files and all seven pictures; project, team, org and construction rules.
- `js/engine.js`: animals use their own random generator (`seed ^ ANIMAL_SEED_CHANGE`), so removing them leaves other numbers unchanged; ids come from the Professional list by place; `tidyName`, `createTeam`, `correctNames`. The claim about saved games holds by reading the code; the tests were not run.
- `js/page.js`, `js/view.js`, `css/styles.css`, `index.html`, `tests/page-files.test.js`: which screens show names and faces, how review and comparison are drawn, column edges, colour tests.
- Contrast recalculated for a sample of pairs in all three themes; the sampled values agree with the stated lowest values.
- `drawings-draft.txt` loaded in node: 12 and 12 characters, no two with the same shapes within a set; counts for BR34.2 (seven skin tones, six women) match the drawings.
- Every requirement FR39.1 to FR41.8 has a row in `traceability.json`. The traceability tool itself was not run, to avoid writing anything besides this file.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
