# Build and test summary: Increment 3

## Status

All 242 automated tests pass and the game plays from disk. The owner has played it: limits helped the team recover, because they "forced people to resolve/clear the work".

## Tests

- **Automated, in Node:** game rules, wording and figures, page files, the 200-game balance check, random moves, and the 200 saved games.
- **By hand, in real browsers:** screens, layout, keyboard, dragging and opening from disk. See `test-results.md`.
- No performance or security test files, because this is a small game with no server, no text entry and no stored data.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR15 | `requirements.md` | No rule refers to a round's number, one shared set of costs | As expected | `tests/trouble.test.js`, `tests/engine.test.js` | build-and-test | Met |
| NFR16 | `requirements.md` | The five balance checks pass, with up to 5 Round 1 games delivering nothing | All pass, 4 such games | `tests/balance.test.js` | build-and-test | Met |
| NFR17 | `requirements.md` | The figures for all three rounds are shown to the owner | In the table in `test-results.md` | `tests/balance.test.js` | build-and-test | Met |
| NFR18 | `requirements.md` | All 200 saved games match with the new rules off | All match | `tests/unchanged-rules.test.js` | build-and-test | Met |
| NFR19 | `requirements.md` | Every card can be finished from any position reached | True after each day of 200 random games in every round | `tests/no-lock-ups.test.js` | build-and-test | Met |
| NFR20 | `requirements.md` | A card gets stuck in every round of all 200 games | True | `tests/balance.test.js` | build-and-test | Met |
| NFR21 | `requirements.md` | Plays start to finish from disk | Played to the results in Edge from disk | `test-results.md` | build-and-test | Met |
| NFR22 | `requirements.md` | No sideways scrolling, cut-off labels or taller cards at 940 by 640 | None | `test-results.md` | build-and-test | Met |
| NFR23 | `requirements.md` | Contrast of at least 4.5 to 1, states clear without colour, new buttons work from the keyboard | 6.1 to 1 at the lowest. Thick, double and dashed edges, each with words. Fixing works from the keyboard | `test-results.md`, `tests/page-files.test.js` | build-and-test | Met |
| NFR24 | `requirements.md` | The owner's three answers are written down | "Close enough" on feeling real, yes on limits helping, yes on the labels | Owner's play-through in `test-results.md`, `docs/feedback.md` | build-and-test | Met |

Coverage: no floor (`project.md`).

## Known limitations

- Clicking through the screens and drawing have no automated tests. Testing them would need a new package.
- Taking a card needs a mouse. A real screen reader, other browsers, phones and zooming in were not tried.
- Nobody new to the game has played it yet.
