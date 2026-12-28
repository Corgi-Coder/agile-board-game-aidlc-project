# Code plan: Increment 9, choose a theme

## Summary

- Builds: three themes on the start screen (Professional, Nature, Adventure), 24 new characters, a window to choose a character, also one that someone else has, and full forms such as "Bob the Barbarian"
- Touches: a new `js/themes.js`, `js/faces.js`, `js/page.js`, `js/view.js`, a little of `js/engine.js`, `index.html`, `css/styles.css`, one new test file, and some existing tests
- Tests: about 40 new automated tests, all existing ones kept (some updated, and five about double names turned around or removed, as listed below), and a check in the browser in all three themes

## What this plan follows

- `inception/requirements-analysis/requirements.md`: what to build, and how each point is checked (FR39 to FR41, NFR71 to NFR78)
- `construction/functional-design/`: the rules, words, colours and drawings you approved, with the nine fixes, and the three changes you asked for when you saw this plan: a lighter blue, other hair for Kofi, and double characters and names

## How it is built

| File | What changes |
|---|---|
| `js/themes.js` (new) | The three themes and their 36 characters. Picking a theme or a character, whether a name was typed, and full forms. It knows nothing about the game, the page or the drawings |
| `js/faces.js` | The 24 new drawings, as approved, with the new hair for Kofi. The animals, the moods and the mug stay as they are |
| `js/engine.js` | Animals go out of the game. An empty name can get the ready-made name of a character. The check for double names goes away. No other rule changes |
| `js/view.js` | Labels of faces, what screen readers hear, and "Playing" or "Their turn" beside the role in a small team |
| `js/page.js` | The theme buttons, the faces beside the names, the window, and the new theme when going back to a game |
| `index.html`, `css/styles.css` | Places for these, three sets of 14 colours, and the solid edge of a column where a card can go |

**What the page remembers**

| Item | Fields | Asked for by |
|---|---|---|
| Theme | `id`, `label`, `face` and 12 `characters` | FR39.1, FR40.1 |
| Character | `name`, `kind` (Nature and Adventure), `look` (Professional) and `drawing` | FR40.1, FR40.7, NFR74 |
| Cast: the start screen, for all 12 places | `theme`, `characters`, `names`, and `typed`: whether a name was typed | FR39.5, FR40.4 to FR40.6 |

`animals` goes out of the game (FR40.11). Nothing is stored or sent.

## Steps

In each "Red" step the tests are written first, run, and their failure is written down below. In each "Green" step the code is written until they pass. "Refactor" tidies up with the whole suite passing. There are no user stories, so each step names its requirements.

**Before any code changes**

- [x] Step 1: Run the first command in `unit-test-instructions.md`, and confirm that all existing tests pass
- [x] Step 2: Take the last pictures of the design again: Nature's greens, and the boards and start screens with the lighter blue

**Themes and characters**

- [x] Step 3: Red: tests for three themes of 12 characters, the first order, changing the theme and back, choosing a character, also the same one twice, typed names that stay (also "Mike" in Adventure), empty boxes, and full forms (FR39.1, FR39.2, FR40.1 to FR40.8). A choice never changes another place
- [x] Step 4: Red: tests that the game knows no character, that a team with double names starts and plays like any other, and that all saved games match (FR40.9 to FR40.11, NFR71)
- [x] Step 5: Green: `js/themes.js` and `js/engine.js`. The files with saved games and their test do not change
- [x] Step 6: Refactor

**The drawings**

- [x] Step 7: Red: tests that all 36 characters can be drawn in three moods, that no two in a theme have the same shapes, and that the ring, the sweat and the mug are the same everywhere (FR40.1, FR41.2, FR41.3)
- [x] Step 8: Green: `js/faces.js`, then refactor

**The words**

- [x] Step 9: Red: tests for the label of a face, what is said after a choice, and "Playing" and "Their turn" in a small team (FR40.3, FR40.7, NFR74). Also with `<b>Al</b>` (NFR76)
- [x] Step 10: Green: `js/view.js`, then refactor

**The page and the colours**

- [x] Step 11: Red: tests that click through it: themes, faces, the window, closing without a choice, the focus, starting and going back with double names, and a next game (FR39.3, FR39.5, FR40.3, FR40.4, FR40.9)
- [x] Step 12: Red: tests for another theme during a game: the board has the new faces and names. In the review and the comparison the shown results, the opened parts, the tries and the timer are as they were (FR39.4)
- [x] Step 13: Red: tests for the files: exactly 14 colours for each theme, the same meaning colours in all, no colour anywhere else, the contrast in each theme, the solid edge, labels and a `data-testid` for each new button, and no storage or network (FR41.4 to FR41.6, NFR72, NFR74, NFR75, NFR77)
- [x] Step 14: Green: `index.html`, `js/page.js` and `css/styles.css`
- [x] Step 15: Refactor, then run the whole suite

**Finish**

- [x] Step 16: Check in the browser, in each theme, with 2, 4, 7 and 12 people, at 940 and 1280 pixels wide, with typed names of 14 characters and with full forms: nothing cut off, nothing out of its column. Use the keyboard only. Drag a card. Look at every screen for left-over purple. Play once from disk in each theme (FR41.4, FR41.6, NFR73, NFR74, NFR77)
- [x] Step 17: Record what was built, and link each requirement to its code or test

## Existing tests that change

| Test | Why |
|---|---|
| Three tests of the animals of a game (FR24.2, FR24.3) in `faces.test.js`, and FR34.9 in `team.test.js` | The game no longer draws animals at random. New tests check the first order, and that everyone keeps their character for three rounds |
| Five tests of double names (FR33.4, FR33.7): two in `team.test.js`, one in `team-words.test.js`, two in `page.test.js` | Double names are fine now. The four about refusing check instead that such a team starts and goes on. The one about the message goes, together with the message |
| FR24.1, FR24.6 and FR34.9 in `faces.test.js` | They check 36 characters instead of 12 animals |
| The colour tests (FR23.1 to FR23.3, NFR37) in `page-files.test.js` | There are three approved sets of colours. The contrast is checked in each |
| The list of scripts and the order of the start screen in `page-files.test.js` | There is a new script, and the start screen has new parts |
| Tests in `page.test.js` that expect "Playing as Amir" at the top, or name an animal | Those words moved beside the role, and faces now follow from the theme |
| The stand-in for the browser's page, in `page.test.js` | It learns about the theme of the page and the new window |

No old rule is dropped from the tests, except where the requirements changed it. If another existing test fails, it is reported and not quietly edited.

## Not covered by automated tests

- **Layout, colours to the eye, and the real behaviour of the keyboard.** Testing this automatically would need a new package. Step 16 and the next stage check it in the browser.
- **A real screen reader.** The words are tested, not how they sound.
- **Whether you would open it in front of any class (NFR78).** Only you can answer that, by playing.

## Test-first record

Filled in during the build: for each Red step, which tests failed and why.

**Step 1, before any change.** The first command of `unit-test-instructions.md`: 631 tests, 631 passed, in 24 seconds.

**Step 3.** `node --test tests/themes.test.js`: the whole file failed, because there is no such part yet.

```
Error: Cannot find module '../js/themes.js'
```

**Step 4.** `node --test tests/team.test.js`: 4 of 26 failed. The test that a whole game with double names plays like any other passed at once: the rules already told people apart by their place. `node --test tests/unchanged-rules.test.js`: 6 of 6 passed, as they must before and after.

```
✖ FR40.9 FR33.4 a team with double names starts, and the people are told apart by their place
  + [Function: whyNotTeam]  - undefined
✖ FR40.8 an empty name can get another ready-made name than that of its place
✖ FR40.9 FR33.7 a double name is fine when correcting too
  + ok: false, reason: 'same-name'  - ok: true, isChanged: true
✖ FR40.10 FR40.11 the game knows no character and no theme
  AssertionError: animals
```

**Step 7.** `node --test tests/faces.test.js`: 4 of 35 failed.

```
✖ FR24.1 FR40.1 there is a drawing for exactly the 36 characters of the three themes
  AssertionError: Expected values to be strictly equal (12 and 36)
✖ FR24.6 FR41.2 no two characters have the same shapes, whatever their colours, in a theme or in all three
✖ FR41.3 the ring, the sweat and the mug are the same drawing for all 36 characters
  Error: Unknown animal: bob
✖ FR24.1 an unknown character or mood is an error, never an empty face
  Error: Unknown animal: dragon
```

**Step 9.** `node --test tests/team-words.test.js`: 7 of 27 failed.

```
✖ FR39.1 NFR74 the button of a theme says whether it is the chosen one
  TypeError: view.describeTheme is not a function
✖ FR40.3 NFR74 a face says who it is, what they look like, and that it can be changed
  TypeError: view.describeFaceButton is not a function
✖ FR40.3 NFR74 after a choice it says who has which character now, with the new name
  TypeError: view.describeNewCharacter is not a function
✖ FR40.3 FR40.7 the window names the person, and marks their own character
  TypeError: view.describeCharacterWindow is not a function
✖ FR40.7 with up to 4 people "Playing" and "Their turn" stand beside the role, and with more they do not
✖ FR40.7 "Playing" replaces "Can still work", while "Turn used" and "Day ended" stay because they say more
✖ FR40.7 NFR74 screen readers hear the full form with who is played or acts, and a typed name as it is
  AssertionError: Expected values to be strictly deep-equal
```

**Steps 11 and 12.** `node --test tests/page.test.js`: 93 of 95 failed. That is more than the new tests: after Step 5 the page cannot start a game until it no longer asks for the check that is gone.

```
73 times  TypeError: engine.whyNotTeam is not a function
 9 times  TypeError: Cannot read properties of undefined (reading 'listeners')   (no theme buttons, no faces)
 9 times  TypeError: box.listeners.input is not a function
 once     TypeError: Cannot read properties of undefined (reading 'attributes')
 once     AssertionError: Expected values to be strictly equal                   (the page has no theme)
```

**Step 13.** `node --test tests/page-files.test.js`: first the whole file failed, because the style sheet had no colours for Nature and Adventure, which it reads at the start (`AssertionError`). With the three sets of colours in place, 6 of 56 failed.

```
✖ NFR6 the page loads only local classic scripts, in the order they need each other
✖ FR33.1 FR33.6 FR39.1 the setup has the themes, its number, the boxes and the buttons in this order, and only it is open at first
  AssertionError: themes is missing
✖ FR40.9 nothing is left of the check and the message for a double name
✖ FR39.1 FR40.3 NFR74 the themes are a named group, and what changed is said in a hidden line
✖ FR40.3 NFR74 the window with characters is a dialog with a title, a line, the characters and "Close"
✖ FR41.6 a column where a card can go has a solid green edge inside it, which takes no room and stays below the pointer
  AssertionError: The input did not match /outline: 3px solid var\(--allowed\);/
```

**Step 16, one more.** The browser check found that a name of 14 wide letters left its card in a small team, in a window wider than 1100 pixels, as it did before this increment (NFR73). `node --test tests/page-files.test.js`: 1 of 57 failed, before the style sheet let such a name take two lines.

```
✖ NFR73 a long name takes two lines rather than leave its card, in a window of any width
```

**Step 2** was finished after Step 14, because the pictures now come from the finished game and no longer from the trial copy.

## Left as they are

`README.md`, `LICENSE`, `docs/feedback.md`, `docs/game-rules.md`, `docs/initial-request.md`, `docs/carried-over-decisions.md`, `.gitignore`, `.gitattributes` and `.nojekyll` are not changed by the build. `docs/increments.md` already has this increment. Nothing is committed, merged or published until you ask.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "tdd",
  "source": "project",
  "ordering": "For each requirement, write a failing test first, then the code that makes it pass, then run the whole suite and keep it green.",
  "scope": "small-rules-increment",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "project",
      "text": "- **Methodology**: tdd\n- **Ordering**: For each requirement, write a failing test first, then the code\n  that makes it pass, then run the whole suite and keep it green.\n- Game engine tests run with `node --test`. Randomness is passed in.\n- The balance check in `docs/increments.md` is part of the suite.\n- No coverage floor in Increment 1.\n- Done means the full suite passes and the owner has played the increment."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "tdd",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - Red: write the failing tests and record the failing command output.",
      "Data model / database behavior - Green: implement only enough behavior to pass.",
      "Data model / database behavior - Refactor: improve the implementation while tests stay green.",
      "Repository / data access - Red: write the failing tests and record the failing command output.",
      "Repository / data access - Green: implement only enough behavior to pass.",
      "Repository / data access - Refactor: improve the implementation while tests stay green.",
      "Business logic - Red: write the failing tests and record the failing command output.",
      "Business logic - Green: implement only enough behavior to pass.",
      "Business logic - Refactor: improve the implementation while tests stay green.",
      "API / endpoint - Red: write the failing tests and record the failing command output.",
      "API / endpoint - Green: implement only enough behavior to pass.",
      "API / endpoint - Refactor: improve the implementation while tests stay green.",
      "Frontend behavior - Red: write the failing tests and record the failing command output.",
      "Frontend behavior - Green: implement only enough behavior to pass.",
      "Frontend behavior - Refactor: improve the implementation while tests stay green.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:e06800669b6f7ff74acbbecd56c4817e1b4f98711032b446bda88d595a68cfa6",
  "contract_sha256": "sha256:d74d41df84700d979426fdf898c7f9b1dd79ddb0535eb161f52fe2f8d616faa1"
}
```
