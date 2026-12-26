# Build and test summary: Increment 6

## Status

All 426 automated tests pass and the game plays from disk. The owner played it and saw that stress caused mistakes. It is ready to be published when the owner says so.

## Tests

- **Automated, in Node:** the rules, the words, the page files, the 200-game balance check, random moves, and the saved games of Increments 2 to 5.
- **By script, in real browsers:** layout and opening from disk. See `test-results.md`.
- No performance or security test files, because this is a small game with no server, no text entry and no stored data.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR40 | `requirements.md` | No rule refers to a round's number | Same cards and effect in all rounds | `tests/stress.test.js` | build-and-test | Met |
| NFR41 | `requirements.md` | All balance checks pass with their present limits | They pass | `tests/balance.test.js` | build-and-test | Met |
| NFR42 | `requirements.md` | The figures are shown to the owner | Reported for all three rounds | `test-results.md` | build-and-test | Met |
| NFR43 | `requirements.md` | With the rule off, all 200 saved games match | All match, no saved file edited | `tests/unchanged-rules.test.js` | build-and-test | Met |
| NFR44 | `requirements.md` | The random-moves test passes | It passes | `tests/no-lock-ups.test.js` | build-and-test | Met |
| NFR45 | `requirements.md` | Plays start to finish from disk | Played to the results in Edge from disk | `test-results.md` | build-and-test | Met |
| NFR46 | `requirements.md` | At 940 by 640 nothing scrolls sideways or is cut off, contrast at least 4.5 to 1 | As expected in a real browser. No colour changed | `test-results.md` | build-and-test | Met |
| NFR47 | `requirements.md` | The owner's two answers are written down | Saw it: "Yes". Like real work: "Mostly, yes" | Owner's play-through in `test-results.md` | build-and-test | Met |

Coverage: no floor (`project.md`).

## Known limitations

- In about a third of the rounds testing finds no mistake from stress, so no message appears. The new row still shows what was made.
- Layout has no automated tests in a real browser. Testing it would need a new package.
- Nobody new to the game has played it yet.
