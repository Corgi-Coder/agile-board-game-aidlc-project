# Scalability requirements: join from different computers

How much the online game has to handle, and how much of Cloudflare's free plan that takes. The limits were read in Cloudflare's documentation on 2026-12-28.

**In short:** one large game takes less than 3% of any daily limit. About 37 such games fit in a day, and the requirement is 20. Nothing here can lead to a bill, because the free plan refuses instead of charging.

## Requirements

| ID | Requirement | Pass when |
|---|---|---|
| NFR79.1 | The service uses only what the free plan offers, and the account has no paid plan. No payment card is needed. | The settings name nothing that needs a paid plan. If signing up asks for a card, the owner decides first. |
| NFR79.2 | One game with 12 players and 20 watchers, of 90 minutes, takes at most 5% of each daily limit. | Measured once on the published service, with 33 connections made by a script, against the numbers in Cloudflare's dashboard. |
| NFR79.3 | A move is stored once, however many computer moves follow from it. | A test counts what is stored in a whole game: at most one time for each accepted action or wake-up. |
| NFR79.4 | A game that nobody uses costs almost nothing. An open page stops costing anything an hour after the last use. | A test counts the wake-ups of a forgotten game with 13 open pages over 24 hours: at most 200. By the rules it is about 170: 120 in the first 10 minutes, then one a minute until the hour is over, and one to delete the game. |
| NFR79.5 | The service never waits with a timer in memory, because that would count as running time. | A check finds no such timer in the files of the service. |
| NFR80.1 | When a daily limit is reached, a page says so within 10 seconds, with the time at which playing online is back, in the time of the visitor. If nothing of ours can answer any more, it says that online play is not available, and when it is back if the limit is used up. | A test with a service that refuses, and one with a service that does not answer. |
| NFR80.2 | A running game that stops for this reason goes on where it was when the limit starts again, as long as that is within 24 hours after it was last used. | A test stops the service in the middle of a day and starts it again. |
| NFR80.3 | The local game does not notice any of this. | It works with the service switched off. |
| NFR85.1 | One connection can send at most 10 messages in a second. The facilitator and a player can also send at most 120 in a minute, and a watcher or visitor at most 20. More cuts it off for 10 seconds, and after the third time in an hour for the rest of that hour. | A test sends 100 at once, and another player's move still shows within a second. Another sends just under 10 a second for a minute. |
| NFR85.2 | One game takes at most 60 connections, of which 40 watchers. While there are free places in the lobby, that many visitors more can come in. The facilitator and returning players always get in. | A test opens 41 watchers, and then the facilitator reconnects. |
| NFR85.3 | One network can start at most 20 games in an hour. Joining is never limited by network. | A test with 21 games, and one with 53 people behind one address. |
| NFR85.4 | One game takes at most 100,000 messages a day, which is 5% of the daily limit. A normal large game sends about 13,000. | Tests with a counter that is almost full. From half of it, watchers and visitors are cut off and no new ones get in, so that the class can go on playing. At the end, the page says when the game can go on. |
| NFR85.5 | Counting messages adds no stored rows. The count is kept in memory, and goes along with the next thing that is stored anyway. A count that is lost in a restart is accepted. Being cut off is stored, at most three times an hour for each pass. | The test of NFR79.3 also covers this. |

## What one large game takes

12 players, 20 watchers and a facilitator, for 90 minutes, of which 60 on the board. Counted from the rules, with moves from 10 played games.

| What | How often | Counts as requests | Stored rows |
|---|---|---|---|
| Moves, with "Clock out" | 1,400 | 70 | 1,400 |
| Lobby, limits, timer, going on | 200 | 10 | 200 |
| Answers to signs of life, facilitator and players | 9,750 | 488 | 0 |
| Answers to signs of life, watchers | 1,800 | 90 | 0 |
| Wake-ups | 950 | 950 | 950 |
| Connecting, with 3 times coming back for everyone | 130 | 130 | 130 |
| **Total** | | **about 1,740** | **about 2,680** |
| Free each day | | 100,000 | 100,000 |
| **Games in a day** | | **57** | **37** |

20 messages count as one request. Messages from the service to the pages are free.

| Other limits | One game | Free | Room for |
|---|---|---|---|
| Running time, as documented: only while the service works | about 20 GB-s | 13,000 GB-s a day | hundreds of games |
| Running time, if it counted the whole 60 minutes on the board | about 490 GB-s | 13,000 GB-s a day | 26 games |
| Storage | about 0.1 MB, for 24 hours | 5 GB | thousands of games |
| Reading | at most 14,000 rows | 5 million rows a day | hundreds of games |

The number of stored rows is the tightest limit. NFR79.2 checks the count with a real measurement, before the game is announced to anyone.

## How it grows

- Every game is a small program of its own, so games do not slow each other down.
- One program can handle about 1,000 messages a second. A game of 53 people sends at most about 40 in its busiest second.
- More players in one game, or several teams in one game, is out of scope.
- If the free plan is ever too small, the owner decides about a paid plan. Nothing switches to one by itself.

## Accepted risks

Someone with the link can fill the 40 watcher places, so that classmates cannot get in any more. The facilitator then closes the game and shares a new link. The owner was told on 2026-12-28.

Someone who wants to do harm can use up the free limit of a day, for example by calling the service from many computers. Then nobody can play online until the limit starts again. It never costs money, and the local game keeps working. Infrastructure Design looks at whether Cloudflare can stop part of this for free.
