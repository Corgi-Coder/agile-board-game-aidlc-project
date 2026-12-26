# Build instructions: Increment 4

## Install and set up

Nothing to install. The game needs a web browser. The tests need Node (checked with 26.15.1).

## Build

There is no build step. Double-click `index.html` to play.

## Check the files

```
node --check js/engine.js
node --check js/view.js
node --check js/page.js
```

No output means the file has no syntax errors. The test command is in `../code-generation/unit-test-instructions.md`.

## If something goes wrong

- **The page is empty or unstyled:** keep `index.html` beside the `js` and `css` folders.
- **A code change does not show:** reload the page. This also starts a new game.
- **The unchanged-rules test fails:** an older rule of the game has changed. Do not make `tests/saved-results.json` or `tests/saved-results-3.json` again to get it to pass.
