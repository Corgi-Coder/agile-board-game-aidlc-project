# Security requirements: join from different computers

What must be protected, from whom, and how we know that it works. The game has no accounts. Its only personal data are first names or nicknames.

**In short:** the link gets you in, a personal pass says who you are, and the service decides everything. What a page may not know is never sent to it.

## What could go wrong

| Who | What they could try | What stops it |
|---|---|---|
| A stranger without the link | Guess a link, or list games | NFR82 |
| A stranger with the link | Join with a rude name, or watch | The facilitator removes them, and names lock at the start. Watching with the link is allowed. |
| A curious player | Look in the browser's tools for hidden problems or the figures | NFR83.4 |
| A player who cheats | Move for someone else, use the facilitator's buttons, or make a move that the rules refuse | NFR83, NFR84 |
| Someone who wants to spoil it | Flood the game, or start many games | NFR85, in `scalability-requirements.md` |
| Another website | Use the service from its own page | NFR84.4 |
| Someone who types code as a name | Run it on other people's screens | NFR86 |
| Someone who reads logs | Find names or links | NFR87 |

## Requirements

| ID | Requirement | Pass when |
|---|---|---|
| NFR82.1 | The link and every pass have at least 128 random bits, from the secure random source of the platform. | A test checks the length and the source. It finds no two the same in 10,000. |
| NFR82.2 | There is no way to list games. A wrong link, a closed game and a deleted game get the same answer. | A test compares the three answers. |
| NFR82.3 | The secret of the link is never part of an address that is requested. It stays behind the `#`, and the page asks for the game by a one-way scramble of it. The secret itself goes inside the encrypted connection. | A test looks at every address the page requests. |
| NFR83.1 | The service takes the sender from the connection, and never from the message. | A message that names another person has no effect on that person. |
| NFR83.2 | Every kind of message is only accepted from the roles in the table of `functional-spec.md`. | A test tries every kind for every role, also for a removed player and a stranger. |
| NFR83.3 | A pass is only sent to its owner, once, and is never in an address, a message to others, or a log. | A test searches everything that is sent in whole games. |
| NFR83.4 | A page gets only what the table "What a page may know" lists. | The same test searches for the seed, hidden problems and defects, later points, plans to come, and figures before the reveal. |
| NFR83.5 | The pass of a removed player gives no rights, also after "Start over". | A test removes a player in the lobby and in a game. |
| NFR84.1 | Every message is checked for size, form, kind and values before anything else. At most 2,000 characters. | Tests with empty, broken, too long and unknown messages, wrong types, extra fields, very large numbers, and names of built-in properties such as `__proto__`. |
| NFR84.2 | A message that fails has no effect. After 10 of them the connection is cut. An error in handling one message never stops the game. | A test sends them in the middle of a day. The game before and after is the same. |
| NFR84.3 | A mistake in the service never gives details to a page. | The page gets "Something went wrong", and nothing about the code. |
| NFR84.4 | The service only accepts connections and new games from the public page, and from a developer's own computer only when it is started there. | A test with another origin is refused. This stops other websites, not someone with their own program, who has no more rights than a player. |
| NFR86.1 | A name is always put on the screen as text, in every place where it appears: lobby, board, messages, confirmations, titles for screen readers. | `<b>Al</b>`, `<i id=x>`, `"><s>a'b` and `&lt;b&gt;` show exactly as typed, on another person's page too. Longer ones are sent straight to the service, which makes them 14 characters long, and what is left shows as text. |
| NFR86.2 | Control characters and characters that reverse the direction of text are taken out of a name. | A test with each kind. |
| NFR86.3 | The printed and saved results have the names of the players as text only, no link to the game and no script, and load nothing. | A test searches the file. |
| NFR87.1 | The service stores only what is in the table "What is stored" below. | A test compares what is stored with that table. |
| NFR87.2 | The scramble of a network address uses a random secret that the service makes itself and replaces every day, so nobody can work out the address. | A test. The secret is never in the project files. |
| NFR87.3 | Logs have no names, links, passes, network addresses or contents of messages. Cloudflare's own log of every request is switched off. | A test searches the logs of a whole game, and the setting is checked. |
| NFR87.4 | The page sends nothing to anyone but the service, and only after a click on "Start an online game" or with a game link. | A test finds no other address in the files of the page, and no request from the local game. |
| NFR87.5 | After closing, or after 24 hours without use, the service holds nothing of the game. | A test looks at the storage after both. |
| NFR87.10 | A game is also deleted when wake-ups fail for hours. A wake-up that fails plans the next one itself. As a second safeguard the service looks once a day for games that should be gone. | A test lets every wake-up fail for 48 hours. The game is gone at most 24 hours after the service works again, without anyone opening it. |
| NFR87.6 | The browser keeps only the pass, and throws it away when the game is gone. | A test looks at the browser's storage. |
| NFR88.1 | The page connects only over encrypted connections, and the service refuses others. | A test finds no `http:` or `ws:` in the files, except for the developer's own computer. |
| NFR91.1 | No code of others in the page or the service. | A test checks the list of files, and that nothing is loaded from elsewhere. |

## What is stored

| What | How long |
|---|---|
| The game, with the names, passes and the version of its form | Until it is closed, or 24 hours after it was last used |
| The number of the game that is only used in logs | The same |
| How many messages the game got today | The same |
| When someone was cut off for flooding, under their pass | The same, and moments older than an hour go with the next one |
| For the daily check: the scrambled link of each game, and when it should be gone. No names | Until the game is gone |
| How many games a network started, under its scrambled address | 1 hour |
| The name of someone who watches, with their connection and not in the game | Until they leave |
| The random secret for scrambling network addresses | 1 day |

## Privacy

- The page asks for a first name or nickname, says how long it is kept, and works without a name.
- The players may be students. So no more is asked than is needed, and there is no tracking.
- Cloudflare handles the data for the owner. It can restore storage for up to 30 days, which only the owner of the account can ask for. The lobby and the README say so. (FR49.4)
- Cloudflare itself sees the network addresses of everyone who connects, as any host does. The README says that playing online goes through Cloudflare.
- Where in the world a game is stored is up to Cloudflare, usually near the facilitator. If a class needs its data to stay in one region, that is a new requirement.

## The account

- The owner creates the account, signs in, and is asked to switch on two-step sign-in.
- No password, key or token is in the project files or in a message to me. A test looks for the usual forms of them in the files.

## Security tests

These are part of building and testing, and not optional: the tests named above, and a review of the finished code for security, before it is put online. Tests with broken messages use fixed random numbers, so that a failure can be repeated.
