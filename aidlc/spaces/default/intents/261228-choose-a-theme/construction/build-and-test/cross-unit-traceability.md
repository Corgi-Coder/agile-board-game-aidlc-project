# Requirement coverage: Increment 9

**Verdict: pass.** Every requirement is linked to code or a test, but for NFR78, which only the owner can answer by playing. This work was built as one piece in Code Generation, so there are no separate units.

| Requirements | Built in | Checked by |
|---|---|---|
| FR39.1, FR39.2 | `js/themes.js` | `tests/themes.test.js` |
| FR39.3, FR39.4, FR39.5 | `js/page.js` | `tests/page.test.js` |
| FR40.1 | `js/faces.js` | `tests/themes.test.js`, `tests/faces.test.js` |
| FR40.2, FR40.4, FR40.5, FR40.6 | `js/themes.js` | `tests/themes.test.js`, `tests/page.test.js` |
| FR40.3, FR40.7, FR40.8 | `js/page.js` | `tests/page.test.js`, `tests/team-words.test.js` |
| FR40.9, FR40.11 | `js/engine.js` | `tests/team.test.js`, `tests/page.test.js` |
| FR40.10 | `js/page.js` | `tests/page.test.js` |
| FR41.1, FR41.2, FR41.3 | `js/faces.js` | `tests/faces.test.js`, and the owner in Functional Design |
| FR41.4, FR41.5, FR41.6, FR41.7 | `css/styles.css`, `index.html` | `tests/page-files.test.js` |
| FR41.8 | `js/faces.js` | The owner approved the drawings in Functional Design |
| FR41.9 | `js/outlines.js`, `js/page.js`, `index.html`, `css/styles.css` | `tests/outlines.test.js`, `tests/page.test.js`, `tests/page-files.test.js` |
| NFR71 to NFR77 | The whole game | The matrix in `build-and-test-summary.md` |
| NFR78 | Not something to build | The owner answers it by playing, in `test-results.md` |

Uncovered: none.
