# Build and test summary: Increment 8

## Status

All 631 automated tests pass and the game plays from disk. The owner played it and could lead a game for a class with it. One fault that the owner found, cards leaving their column, is fixed. It is ready to be published when the owner says so.

## Tests

- **Automated, in Node:** the rules, the words, the page files, the balance for each size, random moves, the timer, the stacks, and the saved games of a team of 4.
- **By script, in real browsers:** layout, contrast, pace and opening from disk. See `test-results.md`.
- No separate performance or security test files, because this is a small game with no server and no stored data. Typed names are covered by NFR63 and NFR64.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR58 | `requirements.md` | A team of 4 plays exactly as before | All saved games match, no saved file edited | `tests/unchanged-rules.test.js` | build-and-test | Met |
| NFR59 | `requirements.md` | The same setup in all three rounds, for every size | Equal | `tests/team.test.js` | build-and-test | Met |
| NFR60 | `requirements.md` | The lesson holds at every size, over at least 60 games | It holds over 200 games for each size | `tests/team-balance.test.js` | build-and-test | Met |
| NFR61 | `requirements.md` | Bad limits lose at every size | They lose from Round 2 | `tests/team-balance.test.js` | build-and-test | Met |
| NFR62 | `requirements.md` | Never locks up | Random moves pass with 2, 3, 4, 7 and 12 people | `tests/no-lock-ups.test.js` | build-and-test | Met |
| NFR63 | `requirements.md` | Typed names are plain text | They show as typed | `tests/team-words.test.js`, `tests/page.test.js` | build-and-test | Met |
| NFR64 | `requirements.md` | No storage and no network | None used | `tests/page-files.test.js` | build-and-test | Met |
| NFR65 | `requirements.md` | Fits with 12 people, text at least 12 pixels high, contrast at least 4.5 to 1 | Failed at first: cards left their column in Round 1. Fixed, and measured again at six window widths. Stacks 8.3 to 1. The other new parts use colours that were there already | `test-results.md` | build-and-test | Met |
| NFR66 | `requirements.md` | A try with 12 people within 1 second | About 0.7 seconds, measured in Code Generation | `../code-generation/code-summary.md` | build-and-test | Met |
| NFR67 | `requirements.md` | Labels, and works without a mouse | Every new part has a label and works with keys. No real screen reader was used | `tests/page-files.test.js`, `tests/page.test.js`, `tests/stacks.test.js` | build-and-test | Met |
| NFR68 | `requirements.md` | Plays start to finish from disk | Played to the results in Edge | `test-results.md` | build-and-test | Met |
| NFR69 | `requirements.md` | The owner's answers are written down | "Yes, although…", "Felt okay, yeah" and "Yes" | Owner's play-through in `test-results.md` | build-and-test | Met |
| NFR70 | `requirements.md` | A round with 12 takes at most 1.5 times as long as with 4 | 1.15 to 1.24 times | `test-results.md` | build-and-test | Met |

Coverage: no floor (`project.md`).

## Known limitations

- With 12 people Round 1 still scrolls, because every card that someone works on stays single. In a small window most rounds scroll from 7 people on.
- With 3 people a single game can go against the lesson, mostly with limits other than the hint's.
- Layout has no automated tests in a real browser. Testing it would need a new package.
- The game is made for windows of at least 940 pixels wide.
- Everyone plays on one screen, so people wait for each other's turns. Playing from their own computers is Increment 9.
