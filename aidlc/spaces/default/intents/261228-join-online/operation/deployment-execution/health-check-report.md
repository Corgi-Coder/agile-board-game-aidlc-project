# Health of the online service: Increment 10

This follows the targets in `test-results.md`. The steps for trouble are in `service/README.md`.

## Now

| Check | Result |
|---|---|
| `/health` of the public service, 2026-12-30 | `ok`, release 2026-12-30.1 |
| Starting, joining and closing a game on it, as the public page would | Passed |
| An online game from the public page | Works |
| `/health` of the trial, 2026-12-30 | `ok`, release 2026-12-30.3, until it was deleted |

## What to watch

| What | Goal | Look closer when |
|---|---|---|
| Health: `/health` answers `ok` | 99% of the checks in 30 days | It fails twice in a row |
| Errors: lines with `"event":"error"` in the log | None in 7 days | There is one |
| Speed: from a move to every screen | 95% within 1 second in a whole game | A measurement is over 0.5 seconds |
| Use of each daily limit | Under 50% | It is over half |

Nobody is warned automatically. The owner looks before a class and after it. That is enough for a free game that one person runs, and no extra service is needed.

## When something is wrong

1. The owner of the project is the only contact, and decides.
2. Open `/health`, and then the log on Cloudflare's website.
3. Use the table "Go back" in `service/README.md`. The quickest way is an empty address in `js/online-address.js`: the game on one computer goes on.
4. Write down what happened, why, and what stops it from happening again, in `docs/feedback.md`.

## Not checked

- Cloudflare's own figures for the daily use. The script counted about 0.1% for one big game.
- Firefox, Safari and a screen reader.
