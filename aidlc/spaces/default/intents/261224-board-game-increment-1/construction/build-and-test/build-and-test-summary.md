# Build and test summary: Increment 1

## Status

The scripts have no syntax errors and all 104 automated tests pass. The owner played the game from disk and answered the three questions about the lesson. **Ready**, with the known limitations below.

## Tests

- **Automated, in Node:** game rules, wording and figures, page files, and the 200-game balance check. See `../code-generation/unit-test-instructions.md`.
- **By hand, in a real browser:** drags, clicks and layout. See `test-results.md`.
- No separate integration, performance or security test files, because this is a small game with no server, no text entry and no stored data.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | `requirements.md` | A policy gives the same result in any round position | Same result | `tests/engine.test.js` | build-and-test | Met |
| NFR2 | `requirements.md` | Cycle time: Round 3 < Round 2 < Round 1 | 2.69 < 4.21 < 7.40 days | `tests/balance.test.js` | build-and-test | Met |
| NFR3 | `requirements.md` | Delivered: Round 3 at least Round 2 | 15 and 14 | `tests/balance.test.js` | build-and-test | Met |
| NFR4 | `requirements.md` | A limit of 1 delivers fewer than sensible limits | 10 and 15 | `tests/balance.test.js` | build-and-test | Met |
| NFR5 | `requirements.md` | Limits never reached: longer cycle time than sensible limits | 4.21 and 2.69 days | `tests/balance.test.js` | build-and-test | Met |
| NFR6 | `requirements.md` | Plays start to finish from disk | The owner reported "It all worked" | `test-results.md`, owner's play-through | build-and-test | Met |
| NFR7 | `requirements.md` | At least one card delivered in every round of all 200 games | True for all 200 | `tests/balance.test.js` | build-and-test | Met |
| NFR8 | `requirements.md` | Medians shown with hopping on and off | Both shown | `test-results.md` | build-and-test | Met |
| NFR9 | `requirements.md` | The owner's three answers are written down | Yes, partly, yes | `test-results.md`, owner's play-through | build-and-test | Met |

Coverage: no floor in Increment 1 (`project.md`).

## Known limitations

- The results screen makes the difference between the rounds only partly obvious to the owner. Pile-up snapshots and charts are noted for the next increments.
- **R-02:** when a column is full, the "can now" list does not mention cards that could be pulled elsewhere. Accepted by the owner.
- **R-03:** a quick second press of End day on day 10 can skip the final board. Accepted by the owner.
- **R-04:** a single game can differ from the typical result. Accepted by the owner.
- **R-05:** the record of tests failing first is not in the build notes. Accepted by the owner.
- Dragging and clicking have no automated tests.
- Taking a card needs a mouse. Other browsers, touch screens and screen readers were not tried.
