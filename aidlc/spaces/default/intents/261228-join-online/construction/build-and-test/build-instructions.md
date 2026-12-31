# Build instructions: Increment 10

There is nothing to build. The page is plain HTML, CSS and JavaScript, and opens by double-clicking `index.html`. These steps follow `code-generation-plan.md`, `unit-test-instructions.md` and `code-summary.md`.

## What is needed

| For | Needed |
|---|---|
| Playing on one computer | A browser |
| The tests | Node (used here: 26.15.1). No packages |
| Playing online on this computer | Wrangler 4.177.0, in `C:\Users\Ramage\agile-board-game-tools`, outside the project |

## Checking the files

```
node --check service/worker.mjs
```

The same for every file in `js/`, `service/` and `service/checks/`.

## Playing online on this computer

In two terminals, from the project folder. In Bash:

```
CLOUDFLARE_CF_FETCH_ENABLED=false WRANGLER_SEND_METRICS=false node C:/Users/Ramage/agile-board-game-tools/node_modules/wrangler/bin/wrangler.js dev --config service/wrangler.jsonc --env local --ip 127.0.0.1 --port 8791
node service/checks/serve-page.mjs --port 8790 --service http://localhost:8791
```

Then open http://localhost:8790. The two settings in front keep Wrangler from contacting Cloudflare.

## If something does not work

| What | Why |
|---|---|
| The page shows only the local game | The address in `js/online-address.js` is empty. That is right until publishing. Use `serve-page.mjs` |
| "Online play is not available right now" | The service is not running, or the page was opened at another address than http://localhost:8790 |
| A second tab becomes the facilitator | Tabs of one browser share what is stored. Use a private window or another browser for a player |
