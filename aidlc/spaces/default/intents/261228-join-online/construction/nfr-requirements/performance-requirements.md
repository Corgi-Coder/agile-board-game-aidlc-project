# Performance requirements: join from different computers

A move has to feel immediate, also on other people's screens. "Normal connection" means at least 5 Mbit/s and at most 100 milliseconds to the nearest Cloudflare location.

## Requirements

| ID | Requirement | Pass when |
|---|---|---|
| NFR81.1 | 95% of the moves show on all screens within 1 second, with 12 players, and 99% within 2 seconds. | A script plays a whole game with 33 connections on the published service, and measures from sending to receiving. Drawing is measured separately in a browser. |
| NFR81.2 | The service decides about a move, works out what everyone gets, and stores it in at most 50 milliseconds, for 95% of the moves. | A timed test on the owner's computer, with whole games of 12 people. On the published service it is checked with the processing times in Cloudflare's dashboard, because a program there cannot time its own calculations. |
| NFR81.3 | A page draws a change within 100 milliseconds, with 12 people and the largest board. | Measured in a browser on the owner's computer. |
| NFR81.4 | A change is at most 5 kB for one move, and the whole state at most 100 kB. | A test plays whole games and measures what is sent. |
| NFR81.5 | After opening the link, the lobby or the board shows within 3 seconds. | Measured on a normal connection. |
| NFR81.6 | After a connection comes back, the right board shows within 2 seconds. | A test with a broken connection. |
| NFR81.7 | The files for the online game add at most 115 kB to the page (raised from 100 by the owner, 2026-12-30). The local game does not start later in a noticeable way: at most 100 milliseconds. | The size is checked by a test, and the start is measured once. |

## Where the second goes

| Part | At most |
|---|---|
| From the player to the service | 150 ms |
| Deciding and storing | 50 ms |
| From the service to the others | 150 ms |
| Drawing | 100 ms |
| **Together** | **450 ms** |

That leaves more than half a second for a slow network.

## What was measured already

| What | Result | On |
|---|---|---|
| Making a copy of a whole game of 12 people, which is most of the work of storing it | 0.13 ms | The owner's computer |
| The size of a whole game of 12 people | 46 to 69 kB | |
| What changes with one move | 0.9 kB on average, 1.3 kB at most | |

So the time goes to the network and hardly to the work.

## Waiting on purpose

| What | Time |
|---|---|
| "Your move" | 10 seconds, with a countdown from 20 to 30 seconds |
| Away | 30 seconds, and visible within 2 seconds after that |
| No answer to a move | 5 seconds, then "No connection" |
| Facilitator gone | 10 seconds after a closed connection. After a silent loss on the board it is about 10 to 15 seconds |
