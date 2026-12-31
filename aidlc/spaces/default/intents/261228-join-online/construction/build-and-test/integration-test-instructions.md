# Integration test instructions: Increment 10

## With stand-ins, in Node

```
node --test tests/*.test.js
```

`tests/online-page.test.js` runs the real page of everyone against the real service, on stand-ins for the browser and for Cloudflare. `tests/online-games.test.js` plays whole games online and locally and compares the figures. No network, no waiting, and random numbers that are the same every time.

## Over real connections, on this computer

```
node service/checks/play.mjs --on-this-computer --tools C:/Users/Ramage/agile-board-game-tools
```

It starts the service with Wrangler, plays three rounds with 33 connections, breaks connections, sends broken messages and floods, restarts the service, and stops everything again. It takes about 3 minutes. Port 8791 has to be free, so stop your own service first. Run it alone: on a busy computer messages arrive in bunches, and the check of the limits fails.

## In a real browser

Start as in `build-instructions.md`. To fill a game with pretend players:

```
node service/checks/play.mjs --service http://localhost:8791 --fill "<link of the game>" --players 12
```

## Coverage

No floor is set. Every requirement that can be tested without a browser has at least one test.

## Test data

Only made-up names. The games of these tests are in `service/.wrangler`, which is not in Git and can be deleted.
