# Build and test summary: Increment 9

## Status

All 685 automated tests pass and the game plays from disk in all three themes. The owner played it and asked for other looks, which are in and checked.

## Tests

- **Automated, in Node:** the themes, the characters and names, the words, the page files, the contrast, the balance, and the saved games.
- **By script, in a real browser (Edge without a window):** layout, themes during a game, and falling coins. See `test-results.md`.
- No separate performance or security test files, because this is a small game with no server and no stored data. Typed names are covered by NFR76.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR71 | `requirements.md` | The theme changes no result | All saved games match, no saved file edited | `tests/unchanged-rules.test.js`, `tests/page.test.js` | build-and-test | Met |
| NFR72 | `requirements.md` | Contrast of text at least 4.5 to 1, of marks at least 3 to 1. Text at least 12 pixels high | No pair below that in any theme | `tests/page-files.test.js`, and a script | build-and-test | Met |
| NFR73 | `requirements.md` | Fits with 2 to 12 people, at 940 and 1280 pixels wide | 48 whole games fit. Only a name of 14 letters M or W scrolls in its box, which the owner accepted with the build (R-01) | `test-results.md`, in Edge | build-and-test | Met |
| NFR74 | `requirements.md` | Works with the keyboard and a screen reader | Every new part has a label and works with keys. No real screen reader was used | `tests/page-files.test.js`, `tests/page.test.js`, `../code-generation/code-summary.md` | build-and-test | Met |
| NFR75 | `requirements.md` | Nothing is stored or sent | None used. Edge loaded nothing from the network | `tests/page-files.test.js`, `test-results.md` | build-and-test | Met |
| NFR76 | `requirements.md` | Typed names are plain text | They show as typed | `tests/page.test.js` | build-and-test | Met |
| NFR77 | `requirements.md` | Plays from start to finish from disk, in each theme | Played to the results in Edge | `test-results.md` | build-and-test | Met |
| NFR78 | `requirements.md` | The owner's answers are written down | Written down, with the changes they led to | `test-results.md`, `docs/feedback.md` | build-and-test | Met |

Coverage: no floor (`project.md`).

## Known limitations

- Two people with the same character and the same name look the same on cards. The owner chose this.
- With 12 people the start button is below the edge of a window of 720 pixels high.
- With 7 or more people Round 1 scrolls, as before.
- The game is made for windows of at least 940 pixels wide.
- Layout has no automated tests in a real browser. Testing it would need a new package.
