# Design decisions: Increment 10, join from different computers

Each decision has its context, what was chosen, what follows from it, and what was rejected. The components are in `components.md`, and the requirements in `requirements.md`. The facts about Cloudflare were read in its documentation on 2026-12-28.

The owner approved these decisions on 2026-12-28, with fixes for all six review points (**R-01** to **R-06** of this step).

| ADR | Decision | Reason in one line |
|---|---|---|
| 001 | The service holds the one true game | Nobody can cheat, and two people cannot take the same card |
| 002 | All decisions are in plain logic, with a thin layer for Cloudflare | Testable without packages, and not tied to one provider |
| 003 | Each browser gets only what it may know, and only the changes | Figures stay secret until the reveal, and moves arrive quickly |
| 004 | One page and one set of screens for both kinds of game | One board to maintain |
| 005 | One rule for the computer's moves and for the end of a day | Present people choose first, and a day can never hang |
| 006 | The rules are one file, used by both sides | The same rules by construction |
| 007 | A secret link gets you in, and a personal pass says who you are | No accounts, and nobody can act for someone else |
| 008 | The whole game is stored after every accepted change | A restart loses nothing |

## ADR-001: The service holds the one true game

- **Context:** up to 12 people act at the same moment (FR44.1). Two of them can want the same card (FR44.3). Any browser can be changed by its user (NFR83, NFR84). The game has to go on when any player drops out (FR46.3).
- **Decision:** the service keeps the only real copy of the game. A browser asks for a move. The service handles the requests of one game one by one, checks each with the rules, and tells everyone what changed. A browser never shows a move as done before the service has accepted it (FR46.1).
- **Consequences:**
  - Good: the first request for a card wins, without extra rules. A changed browser can do no more than a normal one.
  - Bad: every move takes one trip to the service and back. The requirement is 1 second (NFR81), and it will be measured.
  - Bad: without the service there is no online game. The local game still works.
- **Security:** all authority is on the service. What a browser says about itself is never believed.
- **Alternatives rejected:**
  - *The facilitator's browser runs the game:* no program to host, but school networks often block connections between browsers, and closing one laptop ends the game for everyone.
  - *Every browser plays all moves itself and only the moves are shared:* little to send, but every browser would know all hidden problems and figures (FR47.5), and one difference would give two different boards.

## ADR-002: All decisions are in plain logic, with a thin layer for Cloudflare

- **Context:** most new behaviour is about time, order and permission: clocks, away, pausing, coming back. Tests come first and use Node's own test runner, and packages need the owner's yes (PROJECT, NFR91).
- **Decision:** OnlineRoom gets "who, what and when" and returns the new state or a refusal, together with the moment it has to be woken. It has no network, clock or random numbers of its own. GameService only connects, stores and passes on.
- **Consequences:**
  - Good: a test can play a game of 12 people with dropouts in a few milliseconds, without waiting 30 real seconds.
  - Good: a move to another provider replaces one component.
  - Bad: the thin layer itself needs a test with real connections. How that is done, and whether it needs a tool, is decided in Infrastructure Design, and the owner is asked.
- **Security:** permission is checked in one place, and every kind of action is tested for a facilitator, a player, another player, a removed player and a watcher.
- **Alternatives rejected:**
  - *Everything in the Cloudflare program:* fewer parts, but each test needs a simulated Cloudflare.
  - *A ready-made framework for multiplayer games:* saves work on connections, but is a package, brings its own ideas about state, and does nothing for our clocks and roles.

## ADR-003: Each browser gets only what it may know, and only the changes

- **Context:** the state of a round contains hidden problems, hidden defects and the changes that are still to come. The figures must not reach a browser before the reveal (FR47.5). Every move goes to at most 53 screens (12 players, 40 watchers and the facilitator), often on one school network. Measured on a game of 12 people: the visible state is about 38 kB, and one move changes about 0.9 kB of it (1.3 kB at most).
- **Decision:** Disclosure makes the state for each kind of receiver, and leaves out what that receiver may not know. When someone connects they get the whole visible state. After that they get only the changes, with a number. If a number is missing, the browser asks for the whole state.
- **Consequences:**
  - Good: looking into the browser's own tools shows nothing that is secret.
  - Good: about 40 times less to send for each move, so a slow network has less to do.
  - Bad: the browser has to put changes together. This is tested by comparing the result with the whole state after every move of whole games.
  - Bad: a secret that is added to the rules later could be forgotten here. So Disclosure lists what may be sent, not what may not. Something new is left out until it is listed.
  - Accepted: the last board of a round lets someone count finished cards by hand before the reveal, just as in the local game.
- **Security:** this is the only way out for game data. A test checks that no pass, seed or hidden value is in anything that is sent.
- **Alternatives rejected:**
  - *Send everything and hide it on the page:* simple, but every secret is one click away for a curious participant.
  - *Send the whole visible state each time:* simpler, but about 2 MB in total for each move with 53 screens.

## ADR-004: One page and one set of screens for both kinds of game

- **Context:** the public link opens a page with a choice (FR42.2). The local game must keep working from disk (FR42.1). The board, review and results look the same in both. Today all drawing is in `js/page.js`, together with how the local game is played (1,331 lines).
- **Decision:** `index.html` stays the only page. The drawing moves out of `js/page.js` into Screens, which shows any game it is given and reports what the user did. LocalGame answers with the rules in the browser, and OnlinePage with the service. The link to an online game is the same page with the game's secret after a `#`, a part that browsers do not send to GitHub.
- **Consequences:**
  - Good: a later change to the board is made once.
  - Good: the link needs no page of its own, and the secret does not end up in GitHub's logs.
  - Bad: a working file is taken apart. This is done first, as a step of its own. The 685 existing tests keep checking the same things, but some have to load or search the new file as well. All must pass before the next step.
  - Bad: today a test forbids web addresses, connections and browser storage in every script. That stays as strict for the files of the local game. The files of the online game get a check of their own: only ServiceLink may connect or store, only to the service, and only the pass. (R-02)
  - Neutral: scripts for the online game are also loaded from disk, but nothing in them runs there.
- **Security:** typed names go through the same drawing code, which never treats text as HTML (NFR86).
- **Alternatives rejected:**
  - *A second page with its own copy of the board:* no risk for the local game now, but everything twice later.
  - *One file with "if online" throughout:* nothing to move, but every function then has two cases.

## ADR-005: One rule for the computer's moves and for the end of a day

- **Context:** the computer plays for people who are away or were removed (FR45.4, FR45.5, FR43.7), after those who are present (R-02). Someone who has points but no possible move is not idle (R-01). Together these leave two gaps. A present tester can be waiting for a developer who is away. And if everyone else is finished, a tester without a possible move would keep the day open forever, because their clock does not run.
- **Decision:** two rules cover all cases.
  1. **The computer makes a move only while nobody who is present has a possible move.** After each of its moves this is checked again, so a waiting person gets their turn as soon as there is something to do.
  2. **A day ends when nobody has a possible move left.** That is so when everyone has used their points, clocked out, or can do nothing more today.

  **Present** is everyone who is neither away nor removed. Someone who lost their connection is present until they are away. If nobody is present, also because everyone was removed, the computer does nothing (FR45.8, R-04).

  Several away or removed people are handled in the order of the team. After each move the computer starts again at the first of them. If someone has nothing to do at that moment, the computer goes to the next one, and never ends that person's day for that reason. So work that appears a moment later is still done (R-01).

  When the facilitator ends the day, the computer first makes the moves of everyone who is not finished, in the same way and without hopping, until nobody has a possible move. Only then does the existing end of the day follow (FR44.6, R-01). This button always works for a facilitator, also while the clocks are paused or everyone is away (R-04). Otherwise the computer does nothing while the clocks are paused (FR45.7). The computer never hops: it uses the choices of a simulated teammate that are already in the rules.
- **Consequences:**
  - Good: people who are present always choose first, and no day can hang.
  - Good: the rules file gets two small additions, and nothing that exists changes. The saved results of all earlier increments prove that.
  - Decided by the owner on 2026-12-28: this also holds on the day when someone becomes away. The computer does not play at once after the 30 seconds (R-03).
  - Bad: a person who can only take over work that suits them badly still has a possible move, so the team waits for them until they act, clock out or become away.
- **Security:** no effect. The computer has no more rights than the player had.
- **Alternatives rejected:**
  - *The computer finishes someone's day at once after 30 seconds:* the day ends sooner, but it could take the last good card before a person who is thinking.
  - *A waiting person has to clock out:* no second rule needed, but one distracted person could hold up everyone, with no clock running.

## ADR-006: The rules are one file, used by both sides

- **Context:** the online game must give exactly the same results as the local one (NFR89). The page needs classic scripts, because modules do not load from disk (PROJECT). The service runs on another platform.
- **Decision:** the service uses the files `js/engine.js`, `js/themes.js` and `js/timer.js` themselves, not copies. They already work in a browser and in Node, and have no dependencies. Files that are shared stay in `js/`, and the service has a folder of its own.
- **Consequences:**
  - Good: a rule cannot be changed on one side only.
  - Good: tests of the rules count for both sides.
  - Bad: page and service are published in two steps. Between those, their versions can differ. So the page and the service compare version numbers when they connect, and an old page says "reload the page" (NFR92).
  - Open: how the files get into the service is decided in Infrastructure Design.
- **Security:** no code of other people is added.
- **Alternatives rejected:**
  - *A copy for the service:* simple to publish, but copies start to differ.
  - *Rewriting the rules as modules:* tidier for the service, but the game would no longer open from disk.

## ADR-007: A secret link gets you in, and a personal pass says who you are

- **Context:** there are no accounts (INC). The link is shared with the class and may reach strangers. Nobody may act for someone else, and the facilitator's controls must be safe from players (NFR83). People must get their own place back after a reload (FR46.2, FR46.5).
- **Decision:** a new game has a random link that cannot be guessed (NFR82). The browser that starts the game gets a facilitator's pass, and every player gets a pass of their own on joining. A pass is a separate random secret. The browser keeps it, and shows it only to the service, inside the encrypted connection and never in an address. The newest connection with a pass is the one that counts (FR46.6).
- **Consequences:**
  - Good: nothing to register or remember, and coming back works by itself.
  - Bad: who clears their browser or changes computers loses their place. For the facilitator this is the known limit in the requirements (R-04).
  - Bad: two players who share one browser cannot both play. In a private window it works.
- **Security:** a link gives no more than joining in the lobby and watching. A removed player's pass is refused for the rest of the game (FR43.7). Someone who was removed could come back as a new watcher, because the link still works, but cannot play. Passes are deleted with the game.
- **Alternatives rejected:**
  - *Accounts:* safest, but out of scope and a barrier for a class.
  - *A second secret link for the facilitator:* would work on another computer, but is easily shared by mistake. The owner chose to look at a better backup later.
  - *The name as identity:* anyone could type someone else's name.

## ADR-008: The whole game is stored after every accepted change

- **Context:** the service can be stopped and started at any moment, also because it sleeps when nothing happens, and then loses its memory. The free plan allows 100,000 stored rows a day. Measured: a game of 12 people is 52 to 69 kB, and copying it takes about 0.15 milliseconds.
- **Decision:** the whole online game is stored as one record after each accepted change, before anyone is told about it. There is one wake-up at a time, for the earliest thing the room waits for: someone becoming away, the facilitator being gone, or the deletion after 24 hours. When it fires too early, the room simply looks again. Nothing waits with a timer in memory, because that would keep the service awake, and awake time is limited on the free plan.
- **Consequences:**
  - Good: after a restart the board is exactly as it was (FR46.7), and deleting is one action (FR49.2).
  - Good: a rough count gives about 1,500 stored moves for a whole game of 12 people, so 20 games stay well inside the daily limit. NFR Requirements counts this in full, with wake-ups and signs of life included.
  - Bad: a small change stores the whole game again. At this size that does not matter.
- **Security:** one record means that nothing is left behind when a game is deleted. Cloudflare itself can restore it for up to 30 days, which people are told (FR49.4).
- **Alternatives rejected:**
  - *Store only the moves and play them again:* less to store, but starting up gets slower during a game, and a new version of the rules could give another board.
  - *Store once per day of the game:* fewer writes, but a restart would undo moves that people have seen.
