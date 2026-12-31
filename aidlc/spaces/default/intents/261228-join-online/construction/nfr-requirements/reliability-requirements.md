# Reliability requirements: join from different computers

A game in front of a class must not get lost. This is a free service run by one person, so it has no guaranteed uptime. It has to fail in a clear way, and come back by itself.

## Aims

| What | Aim | How we know |
|---|---|---|
| Accepted moves that are lost | 0 | Tests (FR46.7) |
| Games without an error in our own program | All | Every error in the log is looked at, for as long as the log is kept |
| Connecting | Within 3 seconds, if Cloudflare works and the daily limit is not used up | Tried when publishing (NFR81.5). In a class, people tell us |

These are aims and not promises. We do not measure percentages over 30 days: there are too few games, the free log is kept for a few days only, and a page that cannot connect cannot report it either. See `observability-requirements.md`.

## Requirements

| ID | Requirement | Pass when |
|---|---|---|
| NFR92.1 | Page and service compare a version number first. If they differ, the page says "Reload the page" and shows no board. | A test with an older and a newer page. |
| NFR92.2 | A stored game has its own version number. A new service can go on with games of the version before, or says that the game cannot be continued. | A test with a stored game of the earlier version and one of an unknown version. |
| NFR92.3 | The service is published before the page. Between the two, an open page keeps working or asks for a reload. | It is a step in the plan for publishing. |
| NFR92.4 | No publishing during a class. Restarting the service takes a few seconds, and everyone comes back by themselves. | It is a step in the plan for publishing. |
| NFR89.1 | The online game and the local game give the same figures for the same cards and moves. | A test plays 20 games in both ways and compares everything. All saved games still match. |
| NFR89.2 | The service uses the same files for the rules, the themes and the timer, not copies in the project. | A test. |
| NFR89.3 | The changes put together on a page are the same as the whole state in the service. | A test compares them after every move of whole games. |

## When something fails

| What fails | What people notice | What happens |
|---|---|---|
| One player's connection | Only their own page says so | Away after 30 seconds, and their own place when they are back |
| The facilitator's connection | Everyone waits, with a message | It goes on by itself |
| The facilitator's computer, for good | The game stays paused | Known limit, accepted by the owner. After 24 hours it is deleted |
| The service restarts | "No connection" for a few seconds | The stored game is read, and everyone comes back |
| Storing fails | The move is refused, with "Something went wrong. Try again" | Nothing is shown that is not stored |
| A wake-up fails or comes twice | Nothing | Cloudflare tries again 6 times, and the rules look at the time and not at the number of wake-ups. After that, NFR87.10 takes over |
| The daily limit is used up | A message with the time it is back | The game stays, and goes on afterwards (NFR80.2) |
| Cloudflare is down | "Not available right now" | The local game works |
| GitHub Pages is down | The page does not open | Pages that are already open keep playing |
| A mistake in our program | "Something went wrong" for one action | The game stays as it was before that action |

## No backups

We make no copies of games, because names would then stay longer than promised. Losing a game after it was stored is a risk of Cloudflare, which keeps several copies itself. The facilitator can save the results.

## Going back

If a new version is wrong, the version before is published again, for both the page and the service. Because of NFR92.2, a stored game of the newer version may then not go on. That is accepted, because it is only done when no class is playing.
