# Build and test summary: Increment 4

## Status

All 328 automated tests pass and the game plays from disk. The owner played it twice. The first time brought five changes, and after the second they said: "It all works for me".

## Tests

- **Automated, in Node:** game rules, wording and figures, page files, clicking through the page with a small stand-in for the browser, the 200-game balance check, random moves, and the saved games of Increments 2 and 3.
- **By hand, in real browsers:** layout, keyboard, dragging, falling coins and opening from disk. See `test-results.md`.
- No performance or security test files, because this is a small game with no server, no text entry and no stored data.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR25 | `requirements.md` | No rule refers to a round's number, and Round 3 equals Round 2 when its limits can never be reached | As expected, for all 200 seeds | `tests/plans.test.js` | build-and-test | Met |
| NFR26 | `requirements.md` | The five balance checks pass. A card gets stuck in every round, except in up to 5 of 200 games | All pass. 2 games had a round with nothing stuck | `tests/balance.test.js` | build-and-test | Met |
| NFR27 | `requirements.md` | The figures for all three rounds are shown to the owner | In the table in `test-results.md` | `tests/balance.test.js` | build-and-test | Met |
| NFR28 | `requirements.md` | All 200 games match Increment 3 with the new rules off, and the older check still passes | All match | `tests/unchanged-rules.test.js` | build-and-test | Met |
| NFR29 | `requirements.md` | Every unfinished card on the board can be finished from any position reached | True in 200 random games, in every round | `tests/no-lock-ups.test.js` | build-and-test | Met |
| NFR30 | `requirements.md` | Plays start to finish from disk | Played to the results in Edge from disk | `test-results.md` | build-and-test | Met |
| NFR31 | `requirements.md` | No sideways scrolling, cut-off labels or taller cards at 940 by 640 | None. The cards are further apart, so the page scrolls down more often | `test-results.md` | build-and-test | Met |
| NFR32 | `requirements.md` | Contrast of at least 4.5 to 1, states clear without colour, keyboard works as before | As expected | `test-results.md`, `tests/page-files.test.js` | build-and-test | Met |
| NFR33 | `requirements.md` | The owner's answers are written down | "It all works for me", as one answer to all the questions | Owner's play-through in `test-results.md` | build-and-test | Met |

Coverage: no floor (`project.md`).

## Known limitations

- Dragging, layout and falling coins have no automated tests in a real browser. Testing them would need a new package.
- A real screen reader, other browsers, phones and zooming in were not tried.
- Nobody new to the game has played it yet.
