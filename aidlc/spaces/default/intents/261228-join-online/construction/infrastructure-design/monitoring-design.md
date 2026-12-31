# Monitoring: join from different computers

How the owner sees whether the online game works. It uses only what Cloudflare's website shows for free. It carries out `observability-requirements.md`.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Errors in our program | Our own error lines in the log | More than 0 | Every error is a mistake of ours. Cloudflare's own error figure stays 0, because our code catches them |
| Requests in a day | Two figures: requests to the front door, and requests to the games (Durable Objects, Metrics). Messages are shown there one by one, and 20 of them count as 1 | Over 50,000 for either | Half of the daily limit |
| Stored rows in a day | Cloudflare, Durable Objects, Metrics | Over 50,000 | The tightest limit |
| Running time in a day | The same | Over 6,500 GB-s | Shows whether games really sleep |
| Processing time | The same, at the 99th percentile. The 95th is not shown | Over 50 ms | A little stricter than NFR81.2 |
| Games started, and never finished or closed | Our own lines in the log | More than half in a week with at least 5 games | People may be getting stuck |
| Connections cut off for flooding | The same | More than 5 in a day | Misuse, or a limit that is too tight |

Where each figure is shown is checked in the trial, and `service/README.md` then names the exact places.

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| None that is sent | | | |
| On the page: online play is used up for today, with the time it is back | The front door reports a used-up limit | The game stops | Everyone in the game |
| On the page: not available, and when it is back if the limit is used up | There is no answer | The game stops | Everyone in the game |

The owner looks after a class, and when someone reports a problem. With this few games that is enough.

## SLIs / SLOs

There are aims and no promises, because there are too few games to measure percentages. (See `reliability-requirements.md`.)

| SLI | SLO target | Measurement window |
|---|---|---|
| Moves that show on all screens within 1 second | 95% | One whole game of 33 connections, in the trial before publishing |
| Accepted moves that are lost | 0 | Every run of the tests, and the same game |
| Errors in our program | 0 | For as long as the log is kept |

## Logs & Tracing

| Topic | Choice |
|---|---|
| Our own lines | On, all of them. The kinds and fields of NFR87.7 and NFR87.8 |
| Cloudflare's line for each request | Off (`invocation_logs: false`), because it holds the requested address |
| Unexpected errors | Caught in one place, and written as kind and place in the code. The message itself is left out, because it could hold something a person typed |
| How long | What the free plan does. The documentation says at most 7 days |
| Following one request through systems | Not used. There is only one program |
| Copies elsewhere | None |

One line looks like this:

```json
{ "event": "game-started", "version": 1, "game": "k3v9", "players": 6, "watchers": 14 }
```

## The simple check

`https://board-game-online.<name>.workers.dev/health` shows `{"ok":true,"version":1,"release":"2026-12-29.1"}`. `version` says whether page and service fit together. `release` is new every time something is published, so it shows whether publishing or going back worked. It touches no game, and any browser can open it.

## Dashboard

No dashboard of our own. `service/README.md` names the three pages on Cloudflare's website to look at: Metrics and Logs of the service, and Metrics of Durable Objects.
