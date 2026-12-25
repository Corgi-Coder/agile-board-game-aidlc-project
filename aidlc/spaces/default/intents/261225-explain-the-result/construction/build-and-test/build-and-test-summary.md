# Build and test summary: Increment 2

## Status

All 140 automated tests pass and the game plays from disk. The owner has played it and can explain why Round 3 went better. They found the pile-ups busy, so the wording is now shorter and the summaries stand out. **Approved by the owner on 2026-12-25.**

## Tests

- **Automated, in Node:** game rules, wording and figures, page files, the 200-game balance check, and the 200 saved games.
- **By hand, in real browsers:** screens, layout, keyboard, simulation and opening from disk. See `test-results.md`.
- No separate integration, performance or security test files, because this is a small game with no server, no text entry and no stored data.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR10 | `requirements.md` | All 200 games end as before | Identical in every round | `tests/unchanged-rules.test.js` | build-and-test | Met |
| NFR11 | `requirements.md` | Plays start to finish from disk, with only its own files | Played to the results in Edge from disk | `test-results.md`, `tests/page-files.test.js` | build-and-test | Met |
| NFR12 | `requirements.md` | No sideways scrolling or cut-off text at 940 by 640 | None on the reviews or the results | `test-results.md` | build-and-test | Met |
| NFR13 | `requirements.md` | Contrast of at least 4.5 to 1, new buttons work from the keyboard | 6.8 to 1 at the lowest, and they work | `test-results.md` | build-and-test | Met |
| NFR14 | `requirements.md` | The owner explains in their own words why Round 3 went better | All three points covered, the one about waiting after a question about the pile-ups. The pile-ups read as busy, and were shortened afterwards. No newcomer has played | Owner's play-through in `test-results.md` | build-and-test | Met; newcomer question open |

Coverage: no floor (`project.md`).

## Known limitations

- Clicking through the screens and drawing the charts have no automated tests. Testing them would need a new package.
- Taking a card needs a mouse. A real screen reader, other browsers, phones and zooming in were not tried.
