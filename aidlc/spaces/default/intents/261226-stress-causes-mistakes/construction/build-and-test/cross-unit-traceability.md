# Requirement coverage: Increment 6

**Verdict: pass.** Every requirement is linked to code, a test or a check, or was answered by the owner. This work was built as one piece in Code Generation, so there are no separate units.

| Requirements | Linked to |
|---|---|
| FR26.1, FR26.2, FR26.3, FR26.4, FR27.3 | `js/engine.js` |
| FR27.1, FR27.2 | `js/view.js` |
| FR27.5 | `index.html` |
| FR26.5, FR27.4, NFR40 | `tests/stress.test.js` |
| NFR41, NFR42 | `tests/balance.test.js` |
| NFR43 | `tests/unchanged-rules.test.js` |
| NFR44 | `tests/no-lock-ups.test.js` |
| NFR45 | `tests/page-files.test.js`, and the check from disk |
| NFR46 | The check in a real browser, in `test-results.md` |
| NFR47 | No file. The owner answered it by playing, in `test-results.md`. |

Uncovered: none.
