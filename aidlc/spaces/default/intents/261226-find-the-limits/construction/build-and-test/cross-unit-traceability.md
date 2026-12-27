# Requirement coverage: Increment 7

**Verdict: pass.** Every requirement is linked to code, a test or a check, or was answered by the owner. This work was built as one piece in Code Generation, so there are no separate units.

| Requirements | Linked to |
|---|---|
| FR28.3, FR28.4, FR29.2, FR29.3, FR30.2, FR30.3, FR31.2 | `js/engine.js` |
| FR28.2, FR28.5, FR29.4, FR30.4, FR31.3, FR31.7, FR32.1 | `js/view.js` |
| FR28.1, FR29.1, FR29.5, FR31.1, FR31.4, FR31.6, NFR52 | `js/page.js` |
| FR30.1, FR31.5 | `index.html` |
| FR30.5 | `tests/limits.test.js` |
| NFR48, NFR53 | `tests/unchanged-rules.test.js` |
| NFR49, NFR50, NFR51 | `tests/balance.test.js` |
| NFR54 | `tests/no-lock-ups.test.js` |
| NFR55 | `tests/page-files.test.js`, and the check from disk |
| NFR56 | The check in a real browser, in `test-results.md` |
| NFR57 | No file. The owner answered it by playing, in `test-results.md`. |

Uncovered: none.
