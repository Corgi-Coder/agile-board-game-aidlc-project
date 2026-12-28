# Build instructions: Increment 8

## Install and set up

Nothing to install. The game needs a web browser. The tests need Node (checked with 26.15.1).

## Build

There is no build step. Double-click `index.html` to play.

## Check the files

```
node --check js/engine.js
node --check js/view.js
node --check js/timer.js
node --check js/faces.js
node --check js/page.js
```

No output means the file has no syntax errors. The test command is in `../code-generation/unit-test-instructions.md`.

## If something goes wrong

- **The page is empty or unstyled:** keep `index.html` beside the `js` and `css` folders.
- **A code change does not show:** reload the page. This also ends the game and forgets the typed names.
- **The unchanged-rules test fails:** a rule of the game has changed for a team of 4. Do not make the `tests/saved-results` files again to get it to pass.
