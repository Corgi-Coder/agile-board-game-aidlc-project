# Requirements: Increment 10, join from different computers

## Intent analysis

This increment answers one question: **can a whole class play at the same time, each on their own computer?**

Sharing one computer means that most people wait for their turn and lose interest. The owner always pictured everyone playing at once. So the facilitator shares a link, everyone joins from their own computer, and the whole team works through the same day together. The lesson, the rules and the results stay as they are. The game on one computer stays too, for anyone who finds the project on GitHub and for facilitators who want to get to know it.

Sources used below: **INC** = `docs/increments.md`, Increment 10, agreed with the owner on 2026-12-28. **Q1** to **Q4** = the answers in `requirements-analysis-questions.md`. **PROJECT** = `project.md`. **RULES** = `docs/game-rules.md`. **CF** = Cloudflare's pricing pages, read on 2026-12-28. **A1** to **A14** = assumptions below, which the owner can correct. **I1** to **I9** = the requirements of Increments 1 to 9. **R-01** to **R-09** = the review points. The owner approved with fixes for all nine.

The numbers carry on from Increment 9 (FR41, NFR78), because the code refers to those. Earlier requirements still apply, except where "Changes to earlier requirements" says otherwise.

**Words used here**

| Word | Meaning |
|---|---|
| Local game | The game as it is now, on one computer. |
| Online game | A game that people join from their own computers. |
| Service | The small program at Cloudflare that keeps an online game and passes on the moves. |
| Facilitator | The person who started the online game. |
| Player | Someone who joined in the lobby and plays one person in the team. |
| Watcher | Someone who opened the link and only looks. |
| Lobby | The screen where people join before the game starts. |
| Day is finished | This person has no points left, has clocked out, or the computer finished the day for them. |
| Away | A player who did nothing for 30 seconds, and for whom the computer plays. |

## Functional requirements

### FR42: The game on one computer stays

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR42.1 | The local game works as it does now, also by double-clicking `index.html` without a network. | All existing tests pass, and a whole game can be played with the network off. | INC, PROJECT |
| FR42.2 | The public link on GitHub opens a page where the visitor can choose the local game or start an online game. The local game needs no more than one extra click. | A first-time visitor reaches the board of the local game without a facilitator, a name or an account. | INC |
| FR42.3 | The page presents the local game as a way to try the game and as an introduction for facilitators. | The words say both. The owner is asked about them. | INC |
| FR42.4 | Without the service, the online choice says in plain words that it is not available, and the local game still works. A page opened from disk offers only the local game, and names the public page for playing online. | With the service off, one message appears and nothing else changes. From disk there is no online button. | INC, A1 |
| FR42.5 | The README describes both ways to play, and what an online game sends and keeps. | It no longer says that playing from several computers is not built. The owner reads it before it is published. | INC, PROJECT |

### FR43: Starting and joining

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR43.1 | The facilitator starts an online game and gets its link, with a button that copies it. No account is needed. | The link opens the lobby of that game in another browser. | INC |
| FR43.2 | In the lobby, a visitor types a first name or nickname and joins. The box asks for no more than that, takes up to 14 characters, and says how long the name is kept, including the recovery copy (FR49.4). | An empty name gets the ready-made name of the character. | INC, I8, I9 |
| FR43.3 | A game has 2 to 12 players. When all 12 places are taken, a visitor is told so and can watch. Up to 40 people can watch. | The 13th visitor watches, and the 41st watcher is told that the game is full. The start button says why it does not work with fewer than 2 players. | INC, RULES |
| FR43.4 | Everyone in the lobby sees who has joined, at the moment they join or leave. Everyone also sees the names of those who watch, in the lobby and during the game (owner, 2026-12-30). | A new name appears on every screen. | INC |
| FR43.5 | The facilitator picks the theme. Each player can pick their own character. | Both show on every screen, also the name of the theme. A visitor starts with a free character by chance (owner, 2026-12-30). Two players can have the same character or name. | I9, A2 |
| FR43.6 | The facilitator starts the game. From then on names, characters and the number of players are locked, and the game shares out the roles as it does now. | Nobody can join as a player or change a name during a game. | INC, I8 |
| FR43.7 | The facilitator can remove a player. In the lobby the place becomes free. During the game the computer plays for them from then on, their name is replaced by a ready-made one, and the person sees that they were removed. | The removed browser cannot play in this game again. A confirmation names the player first. | Q4 |
| FR43.8 | Someone who opens the link after the start can only watch, and is told so. Watchers see the board and the reviews, and cannot change anything. | No move of a watcher is accepted. | INC |
| FR43.9 | A link to a game that does not exist or was deleted says so, and offers the local game. | No blank page and no endless waiting. | A3 |

### FR44: Playing at the same time

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR44.1 | All players act on the same day, each only for their own person. Everyone sees every move. | Two players move at the same moment, and both moves show on all screens. | INC |
| FR44.2 | The service checks every move by the rules of the game, in the order it receives them. | A move that the local game would refuse is refused here too, with the same words. | INC, RULES |
| FR44.3 | If two players take the same card, the first one gets it. The other is told who did, and loses no points. | The card has one owner, and the second player can choose again. | INC |
| FR44.4 | "Clock out" ends the day for a player. Points they have left are lost, as with "pass" now. | The player sees who is still busy. | INC |
| FR44.5 | The day ends by itself when every player's day is finished, or when nobody has a possible move left, and the next day starts. | No click is needed. A waiting tester with nothing to test does not keep the day open. | INC, ADR-005 |
| FR44.6 | The facilitator can end the day at any moment. The computer first finishes the day of everyone who is not finished. | Nobody loses points because of the facilitator's click. | INC, A4 |
| FR44.7 | Each player always sees which person they are, how many points they have left, and what they can do. Everyone sees how many players have finished, and at each person whether they are busy, waiting or finished (owner, 2026-12-30). Whoever uses their last point sees that large on the board, also in the local game (owner, 2026-12-30). | The owner can tell at a glance. | A5 |
| FR44.8 | The changes at the start of a day, such as an urgent request, and the coins that were lost show on every screen, as they do now. | The same as in the local game. | I4, PROJECT |
| FR44.9 | The simulation slider and "play as" are not in the online game. | Nobody can play for someone else. | A6 |

### FR45: When someone is idle

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR45.1 | Each player has a clock that starts when a day starts and starts again after each move of their own. It stops when their day is finished. It only runs while they have a possible move. Someone who has points but must wait for a teammate sees whom they are waiting for, and their clock starts when a move becomes possible. | Someone who keeps making moves, or who cannot do anything yet, is never marked as away. | INC, R-01 |
| FR45.2 | After 10 seconds the player gets a clear "Your move" alert on their own screen only. | It goes away with the next move. It is not shown by colour alone, and a screen reader says it once. | INC |
| FR45.3 | After 30 seconds the player is away. Everyone sees an "Away" icon with that word, and the facilitator gets a message with the name. | Both appear within 2 seconds after the 30. | INC |
| FR45.4 | The computer then finishes the day of that player, as soon as nobody who is present has a possible move. It makes the same choices in the same order as the simulated teammates (I2, FR15.3), except that it never hops to extra work to stay busy. In Round 1 it works on the assigned cards. | For the same board it makes the same moves as a simulated teammate who does not hop, and stays within the limits in Round 3. | INC, R-03 |
| FR45.5 | While someone is away, the computer plays their next days without waiting 30 seconds again. It does so after everyone who is present has finished, so that it never takes a card before them. The same holds for a removed player. | One absent player does not hold up every day, and the people who are present choose first. | A7, R-02 |
| FR45.6 | An away player who does anything on the page is back at once, and the icon goes away. If the computer already finished their day, they play from the next day. | A message tells them which of the two it is. | INC, A7 |
| FR45.7 | The facilitator can pause the clocks for a discussion and start them again. Everyone sees that they are paused. Players can still move, but the computer makes no moves meanwhile. | Nobody becomes away, and no day ends through the computer, while the clocks are paused. | INC, A8, R-02 |
| FR45.8 | If every player is away or was removed, the computer finishes the day, and each next one after 30 seconds. The facilitator is told. It stops in a pause and without the facilitator (owner, 2026-12-30). | A day passes every 30 seconds until someone comes back. | A7, R-02 |

### FR46: Lost connections

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR46.1 | When a player loses their connection, the page says so and keeps trying to connect. A move that did not arrive is not shown as done. | Pulling the network for 5 seconds loses nothing but time. | INC |
| FR46.2 | A player who comes back in the same browser, also after closing or reloading the page, gets their own person back. | The same name, character, role and cards. | INC |
| FR46.3 | A player who is not connected is treated like one who is idle. | They are away after 30 seconds. | INC, A9 |
| FR46.4 | When the facilitator has been gone for 10 seconds, the game pauses for everyone, with a message that it is waiting for the facilitator. No move is accepted. | It carries on by itself, where it was, when the facilitator is back. A reload of the page does not pause it. | Q1, A9 |
| FR46.5 | The facilitator can come back in the same browser, also after closing or reloading the page. | They have the controls, and the game is as it was. | Q1, INC |
| FR46.6 | If someone opens the game twice in one browser, the newest page is used and the other one says so. | Never two pages that move the same person. | A3 |
| FR46.7 | The game survives a restart of the service. | After a restart in the middle of a day, the board is as it was after the last accepted move. | A3 |

### FR47: Rounds and reviews

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR47.1 | The facilitator starts each round and moves everyone on from each screen. Players see the introduction meanwhile. | All screens change together. | INC |
| FR47.2 | Before Round 3 the facilitator fills in the limits, after the group has talked it over. Everyone sees the numbers change. | A player cannot change them. | Q2 |
| FR47.3 | The one change of limits during the round is also made by the facilitator, and everyone is told. | As in the local game, once only. | Q2, RULES |
| FR47.4 | The guess before Rounds 2 and 3 is one guess for the group. The facilitator fills it in, and everyone sees it. | As with the limits. | Q2, A10 |
| FR47.5 | After a round, everyone sees a short pause that says the round is complete (owner, 2026-12-30). Then they see the question what the group thinks happened, and the discussion timer of the facilitator. The figures appear on every screen when the facilitator reveals them, and not before. | A player's page has not received the figures before that moment. | Q3, I8 |
| FR47.6 | After that, each player can open the details and the questions on their own screen, without changing anything for others. | Two players have different parts open. | Q3 |
| FR47.7 | The comparison at the end and "What if?" work on every screen. Each person tries limits on their own. | A try by one person does not show on other screens. | Q3, A11 |

### FR48: Results to keep

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR48.1 | On the last screen the facilitator can print the results or save them as a file, to share with the participants. | The result is readable without the game, on A4 and Letter paper. | INC |
| FR48.2 | It has the figures of the three rounds side by side, the limits that were used, the worst pile-ups, the charts, the date, and who played, in the colours of the theme (owner, 2026-12-30). | Nothing is cut off, and it is readable in black and white. | INC, A12 |
| FR48.3 | Before a finished game is closed or reset, the facilitator is reminded to print or save the results. | The reminder says that they cannot be brought back. The last screen also says that the game is deleted 24 hours after it was last used. | INC, R-05 |

### FR49: Ending and deleting

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR49.1 | The facilitator can reset the game at any moment, after a confirmation. Everyone goes back to the lobby of the same link, with their names, and new people can join. The next game has new cards. | Someone who was watching can now join as a player. | INC, A13 |
| FR49.2 | The facilitator can close the game, after a confirmation. The game and its names are deleted from the game at once, and everyone sees that it was closed. | The link then behaves as in FR43.9. | INC |
| FR49.3 | A game that is not closed is deleted, with its names, 24 hours after it was last used. | A move, a click of the facilitator or someone joining counts as use. An open page alone does not. | INC, A13 |
| FR49.4 | The game is honest about what "deleted" means. Cloudflare can restore this kind of storage for up to 30 days, for the owner of the account only. The lobby and the README say so in one plain sentence. | The words match what Cloudflare's documentation says when the game is published. | CF, R-07 |

## Non-functional requirements

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| NFR79 | **No surprise costs.** The service runs on Cloudflare's free plan and uses nothing that needs a paid plan. | A whole game with 12 players and 20 watchers is measured, and at least 20 such games fit in each daily limit of the free plan. | INC, CF, R-06 |
| NFR80 | **Clear when a daily limit is reached.** | New and running games say that the service is not available until the next day, and the local game still works. | INC, CF |
| NFR81 | **Moves show quickly.** | With 12 players, 95% of the moves show on all screens within 1 second, on a normal connection. | A5 |
| NFR82 | **Only people with the link get in.** The link cannot be guessed, and there is no list of games. | The secret part of the link has at least 128 random bits. | INC |
| NFR83 | **Nobody can act as someone else.** The controls of the facilitator and each player's place depend on a secret of their own, which is not in the shared link and is never sent to others. | A made-up message for another person, or for the facilitator, is refused by the service. | INC, Q4 |
| NFR84 | **The service trusts nothing it is sent.** Every message is checked for its form, size and sender. | Broken, too large and unknown messages are refused, and the game goes on. | PROJECT |
| NFR85 | **One person cannot spoil it for all by flooding.** One connection can send 10 messages a second. One game has at most 60 connections. One network can start 20 games an hour. | A page that sends 100 messages in a second is cut off, and the other players notice nothing. A class with 12 players and 40 watchers behind one school address is never blocked. | A14, R-06 |
| NFR86 | **Typed names are plain text** on every screen, in every message and in the printed results. | `<b>Al</b>` shows exactly as typed, on other people's screens too. | PROJECT |
| NFR87 | **Little is kept, and not for long.** The service keeps only the game, the names and what is needed to come back. No names in addresses or logs, no tracking, and nothing goes to anyone but the service. | After deletion the service holds nothing of the game, and has no function that brings it back. What Cloudflare itself keeps is in FR49.4. | INC, R-07 |
| NFR88 | **All traffic is encrypted.** | The page only connects with `https` and `wss`. | A14 |
| NFR89 | **Same rules, same results.** The online game uses the same rules file as the local game. | The same cards and moves give the same figures in both, and all saved games still match. | PROJECT |
| NFR90 | **Readable and usable without a mouse.** The new parts meet the same rules for contrast, text size, keyboard and screen reader as the rest. | The checks of Increments 8 and 9 pass for the lobby, the alerts and the controls, from 940 pixels wide. | I8 (NFR65, NFR67), I9 |
| NFR91 | **No packages in the page.** The page stays plain HTML, CSS and JavaScript. Any tool for the service needs the owner's yes first. | Nothing is added without that yes. | PROJECT |
| NFR92 | **A new version does not break a running game.** | A page and a service that do not fit together say "reload the page". They never show a wrong board. | A3 |
| NFR93 | **Does it do the job?** After playing with several computers or browsers, the owner answers: could a class join without help? Did anyone wait too long, or get rushed? Did you always know who was away and why the day had not ended? | The answers are written down. A "no" or "partly" goes into `docs/feedback.md`. | INC, PROJECT |

## Changes to earlier requirements

| Earlier requirement | What changes |
|---|---|
| I8 (NFR64), I9 (NFR75): nothing is stored or sent | Still true for the local game. An online game sends moves and names to the service, and the browser keeps what it needs to come back (FR46.2, FR46.5). |
| PROJECT: "There is no server until real multiplayer is chosen" | It is chosen now, for online games only. |
| I1 (FR3.9): points left by people who were already played are lost | Online, the computer finishes the day for them when the facilitator ends it (FR44.6). |
| I1 (FR6.4): the automatic player sometimes hops between tasks | Not when it plays for someone who is away or was removed (FR45.4). In the local game it stays. |

## Constraints

- The service runs at Cloudflare. The owner creates the account and signs in themself. (INC)
- The page is published by pushing `master` to GitHub Pages. (PROJECT)
- Rules stay in the engine, apart from the page and from the service. (PROJECT)
- Tests come before code. (PROJECT)

## Assumptions

- **A1:** online games start from the public page. A page opened from disk offers only the local game and names the public page.
- **A2:** the theme belongs to the group, so the facilitator picks it. A character is personal.
- **A3:** these are ordinary situations with one sensible answer: broken links, two open pages, restarts and new versions.
- **A4:** the facilitator ends a day because the class has to move on, not to punish slow players. So the computer uses up the points that are left.
- **A5:** with everyone moving at once, it must be clear at all times what is happening and whom the team is waiting for.
- **A6:** both let one person play for others, which is what this increment replaces.
- **A7:** without these three rules, one absent player would cost 30 seconds every day, and an empty room would play the whole game.
- **A8:** a pause is for talking. Stopping the moves as well would be one more thing to explain.
- **A9:** a short dropout or a reload is normal on a school network, so nothing happens at once.
- **A10:** the owner chose the facilitator for the limits. The guess is the same kind of group decision.
- **A11:** by then the game is over, and trying things on your own is the point of "What if?".
- **A12:** the results are about the team and the way of working, not about who did what.
- **A13:** resetting is how latecomers can join, as the owner suggested. A page left open overnight should not keep names alive.
- **A14:** the link can end up with strangers, and one flood of messages could use up the free limit for the day.
- **Known limit, accepted for now:** the facilitator can only come back in the browser they started in. If that computer breaks, nobody can continue the game or print its results. A better backup comes later. (Q1, R-04)
- People can talk to each other, in one room or in a call. The game has no chat.
- Everyone has a computer with a current browser and a window of at least 940 pixels wide.

## Out of scope

Several teams in one game, accounts and passwords, chat, phones and narrow screens, and keeping results online. (INC) A facilitator who also plays: the owner gave this a low priority, so it is not built now. A player who takes over from the facilitator: an idea for later. (Q1) Printing from the local game, sounds, and languages other than English.

## Open questions

- Where does the choice between the local and the online game go on the first page? Functional Design shows it, and the owner is asked.
- How do the "Your move" alert and the "Away" icon look? Functional Design shows them, and the owner is asked.
- How does the service share the rules file with the page, and how is it tested without a new package? Domain Design and Infrastructure Design decide. The owner is asked about any tool.
