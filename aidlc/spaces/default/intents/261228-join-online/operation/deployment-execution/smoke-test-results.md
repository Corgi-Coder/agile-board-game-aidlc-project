# First checks after publishing: Increment 10

These follow the open targets in `test-results.md`.

## The trial, release 2026-12-30.1

| Check | Asked | Result |
|---|---|---|
| `/health` answers with the new release | Yes | `ok`, 2026-12-30.1 |
| A whole game with 33 connections (NFR81.1) | 95% within 1 s, 99% within 2 s | 95% within 121 ms, 99% within 138 ms, the slowest 537 ms. 1,091 actions in 150 s |
| Opening the page (NFR81.5) | Within 3 s | 1.6 s, measured once in the browser of the desktop app |
| Starting a game, until the lobby shows (NFR81.5) | Within 3 s | 0.9 s, measured once |
| Requests of that whole game (NFR79.2) | At most 5% of a daily limit | About 84, or 0.1%, counted by the script. Cloudflare's own figures are not looked at yet |
| Going back to an earlier release | Works | Practised |

All 33 connections came from one computer on one network.

## The trial, release 2026-12-30.3

| Check | Result |
|---|---|
| All tests, before it went online | 916 passed, also with a service address in the page |
| The end of a round, with three pretend players | The board fades, "Round 1 complete" shows, and the review fades in. About 4.5 seconds in all |
| The owner's trial with a second device (NFR93.1) | On release 2026-12-30.1: playing, leaving and coming back work |

## The public game, 2026-12-30

| Check | Result |
|---|---|
| The 17 files of the page are the same as in git | Yes |
| `/health` of the public service | `ok`, 2026-12-30.1 |
| An online game from the public page with two pretend players: a round, the pause, the review, closing | Works |
| "Play here" opens the game on one computer | Works |
| Errors in the browser | None |

## Still open

- Firefox (NFR90.3).
- A screen reader (NFR90.2).
