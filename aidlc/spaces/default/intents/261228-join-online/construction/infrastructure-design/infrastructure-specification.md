# Infrastructure: join from different computers

Where the online game runs, and how it is set up. Facts about Cloudflare were read in its documentation on 2026-12-28 and 2026-12-29. The parts of the program are in `components.md`, and what they do is in `functional-spec.md`.

**In short:** the page stays on GitHub Pages. One small program at Cloudflare runs the online games. A second copy of it is only for trying things out. Everything is on the free plan, and every setting is in one file in the project.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | One Cloudflare Worker, `board-game-online`. It is the front door, and passes each connection on to the program of that game (a Durable Object) | One program for each game (ADR-001). It sleeps when nobody does anything, so it costs almost nothing (NFR79.4) |
| The page | GitHub Pages, from `master`, as now | The local game must not depend on Cloudflare (NFR80.3) |
| The way in | `https://board-game-online.<name>.workers.dev`, only encrypted. The owner picks `<name>` when making the account. It is public, so it should not be a full name | Free, with an encrypted address included. An address of our own costs money every year |
| Storage | The storage inside each Durable Object (SQLite) | The only kind on the free plan |
| Place | Cloudflare picks it, close to the person who starts the game | The class is usually in one place, so moves travel a short way (NFR81.1) |
| Environments | Three: on this computer, trial and public. See below | The owner has to try the real thing before the public page changes (NFR93.1) |
| Settings as a file | `service/wrangler.jsonc` in the project. Nothing is set by hand on the website, except what the table "By hand" lists | It can be repeated, and changes show in git |
| Size | No choice to make: 128 MB of memory for each program, and one game needs less than 1 MB. The front door may calculate 10 ms for each connection, and only checks the origin and address | Within the free plan |
| Network inside | None. The service calls nobody else | Nothing to protect or to pay for (NFR87.4) |

## Environments

| | On this computer | Trial | Public |
|---|---|---|---|
| For | Tests while building | Trying it with real computers, and measuring | Everyone |
| Service | Wrangler runs it, only reachable from this computer | `board-game-online-trial` | `board-game-online` |
| Page | A small local server, or the test script | The trial service gives out a copy of the page itself, at its own address | GitHub Pages |
| Connections accepted from | This computer | The trial address only | `https://corgi-coder.github.io` only |
| Stored games | In a folder of the tools, thrown away afterwards | Apart from the public ones | Apart from the trial ones |
| Lifetime | While testing | Removed after the trial | Stays |

- The same program and settings file are used for all three. Only the name, the accepted origin and the page's copy differ.
- Trial and public share the daily limits of the account. So measuring is never done on a day with a class.
- The trial page is the way for the owner to open the game on a second computer, without changing the public page. Its address is not announced, but anyone who has it can use it.

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Worker `board-game-online` | front door | Answers `/health`, `/new` and `/join/<scrambled link>`, and refuses everything else. `/new` and `/join` accept one origin, and `/new` answers with the headers that let the public page read it. `/health` answers everyone. Extra addresses for each version (previews) are off | Holds no data (NFR84.4) |
| Durable Object `GameRoom` | one game: rules, connections, storage | One for each game, found by the scrambled link (NFR82.3). Connections that let the program sleep. One wake-up at a time | Stores the game as one piece, once for each move (NFR79.3) |
| Durable Object `GameList` | a list for the service itself | One in total: when to check which game, how many games a network started, and the daily secret for scrambling network addresses | Only used when a game is made, moved on in the list or deleted. No names or links (NFR87.1, NFR87.2) |
| Daily check | cleaning up | A scheduled start (cron) every day at 00:15 UTC, just after the daily limits start again | The second safeguard of NFR87.10. The free plan allows five of these |
| Static files | the trial page | Only in the trial: `index.html`, `css/` and `js/`, copied by a script. Nothing else from the project | Giving these out is free |
| Logs | see `monitoring-design.md` | On for our own lines, off for Cloudflare's line for each request | The lines for requests hold addresses (NFR87.3) |

## Against misuse

| What | Where | Limit |
|---|---|---|
| Messages from one connection, and from one game in a day | `GameRoom` | NFR85.1 and NFR85.4 |
| Connections to one game | `GameRoom` | NFR85.2 |
| New games from one network | `GameList` | 20 in an hour, exactly counted (NFR85.3) |

Joining is never limited by network, as agreed (NFR85.3, BR45.2). When a game drops, a whole class behind one address comes back at the same time, and that can be hundreds of tries in a minute. Cloudflare's own filters need an address of our own, which costs money. So the accepted risk in `scalability-requirements.md` stays: someone determined can use up a day, without cost to the owner.

## When a daily limit is used up

| Limit | What still works | What the page is told |
|---|---|---|
| Storage or running time | The front door. It cannot start the program of the game, and notices the error | The front door accepts the connection, sends "used up" with the time it is back, and closes. `/new` answers the same |
| Requests | Nothing of ours. Cloudflare answers with its own page, which our page cannot read | No reason. The page shows one message for both cases: "Online play is not available right now. If today's limit is used up, it is back at 7:00 PM. You can still play on this computer." The owner approved this on 2026-12-29 |

## Files in the project

| Path | What | Used by |
|---|---|---|
| `js/` | Rules, themes, timer, and the new shared parts, as classic scripts | The page and the service |
| `js/online-address.js` | The address of the service. An empty address switches online play off | The page. The trial copy gets the trial address |
| `service/worker.mjs` | `GameService`: the front door, `GameRoom` and `GameList` | The service |
| `service/wrangler.jsonc` | All settings of the service | Wrangler |
| `service/checks/` | Three scripts. One plays with pretended players: a whole game to test and measure, or up to 12 to fill a game for the owner (NFR93.2). One copies the page for the trial. One serves the page on this computer | The owner and the tests |
| `service/README.md` | How to publish, check, go back and remove | The owner |

Our scripts already offer themselves to Node, and Wrangler can put scripts of that form together with the service. So the rules are the same files on both sides (NFR89.2). This is checked first when building.

## Tools

| What | Choice |
|---|---|
| Tool | Wrangler, Cloudflare's own command-line tool. The owner said yes on 2026-12-29, for testing and publishing |
| Where | `C:\Users\Ramage\agile-board-game-tools`, next to the project. One fixed version, which `service/README.md` names |
| What it leaves in the project | Nothing. Its working files go to the tools folder where it allows that. If it still makes a `service/.wrangler` folder, that name is added to `.gitignore`, which the code plan will ask for |
| Reports about usage | Switched off before the first use |

Cloudflare's documentation now names a newer tool, `cf`, for new projects. We use Wrangler, because it is what the owner agreed to, it is still supported, and the guides for Durable Objects use it.

## By hand, by the owner

| What | When |
|---|---|
| Make the Cloudflare account on the free plan, without a payment card. If a card is asked for, stop and decide | Before the trial |
| Switch on two-step sign-in | At the same time |
| Pick the name in the address | At the same time |
| Sign in for Wrangler, in the browser | Before each time of publishing |

## Security

| Topic | Choice |
|---|---|
| Rights of the tool | Only three: see the account, see the user, and change Workers. Without a list, Wrangler asks for all rights. The command is `wrangler login --use-keyring --scopes account:read user:read workers_scripts:write`. It goes in `service/README.md`, after the names were checked with the installed version. `--use-keyring` keeps the sign-in in the safe store of Windows, because Wrangler otherwise writes it in a plain file. Signed out after publishing |
| Keys and secrets | None in the project. The service makes the only secret itself (NFR87.2) |
| Encryption | Cloudflare encrypts connections and stored data |
| Who can see stored games | Only someone signed in to the owner's Cloudflare account |

## Cost

| Part | Cost |
|---|---|
| GitHub Pages | 0 |
| Cloudflare, free plan | 0. When a limit is reached it refuses, and does not charge |
| Address of our own | Not used |

## Risks

| Risk | What we do |
|---|---|
| A school or company network blocks `workers.dev` or this kind of connection | The page then says that online play is not available, and the local game works. The owner opens the page once on the network of the class, some days before |
| Cloudflare says `workers.dev` is meant for hobby projects | That fits this game. If it grows, an address of our own is the next step |
| Cloudflare changes the free plan | NFR79.1: nothing changes to a paid plan by itself |
