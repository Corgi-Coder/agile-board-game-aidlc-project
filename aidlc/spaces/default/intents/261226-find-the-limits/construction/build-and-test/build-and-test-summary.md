# Build and test summary: Increment 7

## Status

All 496 automated tests pass and the game plays from disk. The owner played it and found out which limits work, with "What if?" at the end. The one thing they missed, running the same limits again, is built.

## Tests

- **Automated, in Node:** the rules, the words, the page, the 200-game balance check, random moves, and the saved games of Increments 1 to 6.
- **By script, in real browsers:** layout and opening from disk. See `test-results.md`.
- No performance or security test files, because this is a small game with no server, no text entry and no stored data. The time of a try was measured in the browser.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR48 | `requirements.md` | 2 / 3 / 2 chosen gives the results of Increment 6 | All 200 games match | `tests/unchanged-rules.test.js` | build-and-test | Met |
| NFR49 | `requirements.md` | All earlier balance checks pass unchanged | They pass | `tests/balance.test.js` | build-and-test | Met |
| NFR50 | `requirements.md` | All 12 sets of the hint beat Round 2 | 23.8 to 26.0 coins, against 21.8 | `tests/balance.test.js` | build-and-test | Met |
| NFR51 | `requirements.md` | 6 / 6 / 1 delivers less than Round 2 | 16.9 coins, against 21.8 | `tests/balance.test.js` | build-and-test | Met |
| NFR52 | `requirements.md` | A try shows its row within 1 second | About 0.1 seconds | `test-results.md` | build-and-test | Met |
| NFR53 | `requirements.md` | All saved games match, no saved file edited | All match, none edited | `tests/unchanged-rules.test.js` | build-and-test | Met |
| NFR54 | `requirements.md` | The random-moves test passes with limits 1 to 6 and a change | It passes | `tests/no-lock-ups.test.js` | build-and-test | Met |
| NFR55 | `requirements.md` | Plays start to finish from disk | Played to the results in Edge from disk | `test-results.md` | build-and-test | Met |
| NFR56 | `requirements.md` | At 940 by 640 nothing scrolls sideways or is cut off, contrast at least 4.5 to 1, works with the keyboard | As expected in a real browser. Only colours with a tested contrast are used | `test-results.md`, `tests/page-files.test.js` | build-and-test | Met |
| NFR57 | `requirements.md` | The owner's two answers are written down | Found the limits: "At the end yes". Expected to run the same limits again, which is now built | Owner's play-through in `test-results.md` | build-and-test | Met |

Coverage: no floor (`project.md`).

## Known limitations

- Any single game can turn out differently from the typical one, so good limits can lose and poor ones can win with one set of cards. That is why each try also shows 200 games.
- Layout has no automated tests in a real browser. Testing it would need a new package.
- Nobody new to the game has played it yet.
