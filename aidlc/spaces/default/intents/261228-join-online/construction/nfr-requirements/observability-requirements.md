# Observability requirements: join from different computers

How the owner can see whether the online game works, without collecting anything about people. It uses what Cloudflare's free plan already has. Nothing is added to it.

## Requirements

| ID | Requirement | Pass when |
|---|---|---|
| NFR87.7 | The service writes a line only for: a game that was made, started, finished, closed or deleted, a connection that was cut off for flooding, a version that did not fit, and every error. | A test reads the lines of a whole game. |
| NFR87.8 | A line has the time, what happened, the version, the number of players and watchers, and a random number for the game that is only used in logs. It has no names, links, passes, network addresses or messages. | The same test. |
| NFR87.9 | Lines are kept for as long as the free plan does by default, and not copied to anywhere else. | The setting is checked. The README names the number of days, as documented on the day of publishing. |
| NFR79.6 | The owner can see how much of each daily limit is used, in Cloudflare's dashboard. | The guide for publishing says where. |
| NFR80.4 | A simple check tells whether the service is there, and which version it is. It does not touch any game. | Opening one address shows both. It is used after publishing. |

## What to look at

| Measure | Good | Look into it when |
|---|---|---|
| Errors in our own program | 0 | There is one |
| Games started that were never finished or closed | Fewer than half | It is more than half in a week with at least 5 games |
| Requests and stored rows in a day | Under 50% of the limit | It is over 50% |
| Connections cut off for flooding | 0 | There are more than 5 in a day |

There are no automatic warnings in this increment. The owner looks after a class, or when someone reports a problem. With this few games that is enough, and a warning by email would need an address in the settings.

## When someone reports a problem

1. Ask when it happened, and what the page said.
2. Look at the simple check, and at Cloudflare's own page about disruptions.
3. Look at the used limits, and at the errors around that time.
4. If it is our mistake, write it in `docs/feedback.md`, and publish the version before if it is serious.
