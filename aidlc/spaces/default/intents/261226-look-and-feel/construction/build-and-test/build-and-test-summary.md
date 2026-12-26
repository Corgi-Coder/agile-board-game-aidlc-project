# Build and test summary: Increment 5

## Status

All 391 automated tests pass and the game plays from disk. The owner played it twice. The first time brought an addition about stress, and the second a simulation at Fast without a news break. It is ready to be published when the owner says so.

## Tests

- **Automated, in Node:** game rules, wording and figures, the faces and moods, page files, clicking through the page with a small stand-in for the browser, the 200-game balance check, random moves, and the saved games of Increments 2, 3 and 4.
- **By hand and by script, in real browsers:** layout next to Increment 4, contrast, keyboard, simulation and opening from disk. See `test-results.md`.
- No performance or security test files, because this is a small game with no server, no text entry and no stored data.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR34 | `requirements.md` | The same seed gives the same cards, moves and results as in Increment 4 | All 200 games match | `tests/unchanged-rules.test.js` | build-and-test | Met |
| NFR35 | `requirements.md` | Plays start to finish from disk | Played to the results in Edge from disk | `test-results.md` | build-and-test | Met |
| NFR36 | `requirements.md` | At 940 by 640 nothing scrolls sideways, is cut off or covered, and no card or person is taller | As expected, for 17,598 cards in a real browser | `test-results.md` | build-and-test | Met |
| NFR37 | `requirements.md` | Text at least 4.5 to 1, marks at least 3 to 1, states clear without colour, keyboard works | Lowest text 5.7 to 1 in a real browser. The colours and shapes pass their tests in Node | `test-results.md`, `tests/page-files.test.js`, `tests/faces.test.js` | build-and-test | Met |
| NFR38 | `requirements.md` | Nothing moves by itself | No face has a movement | `tests/page-files.test.js` | build-and-test | Met |
| NFR39 | `requirements.md` | The owner's three answers are written down | Nicer: "Yes, a lot". Overload seen from the faces: "Yes". Animals easy to tell apart: yes | Owner's play-through in `test-results.md` | build-and-test | Met |

Coverage: no floor (`project.md`).

## Known limitations

- Layout and dragging have no automated tests in a real browser. Testing them would need a new package.
- A real screen reader, other browsers, phones and zooming in were not tried.
- Nobody new to the game has played it yet.
