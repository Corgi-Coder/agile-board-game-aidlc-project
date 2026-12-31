# Functional specification: join from different computers

How an online game behaves, step by step. It is based on `requirements.md`, `components.md` and `decisions.md`. What people see is in `frontend-components.md`. The rules (**BR**) are in `rules.md`, and what is remembered in `entities.md`.

**In short**

- The facilitator starts a game, shares its link, and leads everyone through the rounds.
- All players work through the same day at once, each for their own person.
- Someone who does nothing gets an alert after 10 seconds. After 30 seconds they are away, and the computer plays for them, but only after everyone who is present.
- The local game stays as it is, and never contacts the service.

## Workflow 1: starting and joining

1. The facilitator opens the public page and clicks "Start an online game". The page asks the service for a new game, and keeps the facilitator's pass. (BR35.1, BR36.1)
2. The lobby opens with the link. The facilitator picks a theme and shares the link. (BR36.7)
3. Someone opens the link. The page connects without a pass, so they are a visitor. They count as watching when they choose "Just watch", or cannot join. They see who is there, and how long a name is kept. (BR36.3, BR36.4)
4. They type a name, pick a character if they like, and click "Join". The service gives them a place and a pass. Everyone sees them appear. (BR36.2, BR36.6)
5. Until the start they can change their name or character, or leave. The facilitator can remove them. (BR36.9)
6. The facilitator clicks "Start the game". The names lock, the roles are shared out in the order of joining, and everyone sees the introduction of Round 1. (BR36.5, BR36.8)

| Special case | What happens |
|---|---|
| The service does not answer or refuses | One message with the reason. The local game still works. (BR35.4) |
| The page is opened from disk | No online button, and the public page is named. (BR35.3) |
| A 13th player, or a 41st visitor when no place is free | Told so. The 13th can watch. (BR36.4) |
| Someone opens the link after the start | They watch. (BR36.10) |
| Someone who was removed opens the link again | They can watch and not join. With another browser they could join in a lobby as a new person, and the facilitator can remove them again. (BR36.9) |
| The last place is taken while someone types their name | They are told so, and their name stays in the box in case a place becomes free. (BR36.4) |
| A player in the lobby loses their connection | The place stays, and says "No connection". (BR36.6) |
| The facilitator is gone in the lobby | People can still join. Starting waits for the facilitator. (BR40.6) |

## Workflow 2: a day

1. A day starts. Everyone sees the news and the losses. The clock starts for each player who can do something. (BR37.8, BR39.1)
2. A player clicks "Work" or drags a card. The page sends the move with the round and the day, and switches off the controls of that card. (BR37.3, BR40.1)
3. The service checks the sender, the moment and the rules, in this order. (BR37.1, BR37.2)
4. If the move is allowed, it is applied and stored. Then everyone gets the change, and the clock of this player starts at zero. If not, only the sender hears why.
5. After every change on the board, the service goes through **the check after a change**:

```text
repeat
  if the facilitator is gone, or nobody is present: stop
  if someone who is present has a possible move: stop, and run their clocks
  if the computer has a move for someone who is away or removed:
      if the clocks are paused: stop
      make that one move
  else:
      end the day
      if that was the last day: go to the review, and stop
      start the next day
```

The check also follows the start of a round. So if only a tester without work is present on a new day, the computer starts moving for the others at once. (BR38.2, BR38.4)

6. Everyone gets the moves that followed, in order and each with its result. (BR42.4)

"End day" by the facilitator goes past this check: the computer finishes everyone who is not finished, and the day ends. (BR38.6)

| Special case | What happens |
|---|---|
| Two players take the same card | The first has it, and the other hears who did. (BR37.4) |
| A player wants a card that has become impossible in the meantime | The refusal of the local game, and nothing is lost. (BR37.2) |
| "Clock out" arrives after the day has ended | Refused. It never counts for the next day. (BR37.3) |
| The facilitator clicks "End day" twice | One day ends. (BR37.3) |
| A present tester waits for a developer who is away | The computer makes one move for the developer at a time, and stops as soon as the tester has something to test. (BR38.2) |
| Someone who is away has only moves that no teammate would make | Those do not hold up the day. (BR38.5) |
| All players have finished, but someone is away with points | The computer plays for them, and then the day ends. (BR38.2, BR38.4) |
| Someone without points could still take a card | Allowed while the day lasts, as in the local game. It does not hold up the day. (BR38.1) |

## Workflow 3: someone does nothing

1. After 10 seconds: "Your move", on their own page. (BR39.2)
2. After 20 seconds: the alert counts down the last 10. (BR39.2)
3. After 30 seconds: away. Everyone sees the label, the facilitator gets a message, and the check after a change follows. (BR39.3)
4. On later days the computer plays for them at once, after everyone who is present. (BR39.4)
5. When they do anything, they are back. (BR39.5)

| Special case | What happens |
|---|---|
| Someone is reading or thinking for a long time | They get the alert, as agreed: only moves restart the clock. For a discussion the facilitator pauses the clocks. (BR39.1, BR39.6) |
| Someone waits for a teammate | No clock and no alert. It starts when they can do something. (BR39.1) |
| They come back at the moment the computer plays | The service handles one thing at a time, so either they are back first, or the computer moves first. The message says which. (BR39.5) |
| Everyone is away | The computer finishes the day, and each next one after 30 seconds, until someone does something. (BR39.7) |
| Everyone was removed | Nothing happens by itself. The facilitator can end days, start over or close. (BR38.4, BR38.6) |
| The clocks are paused, and a player moves | The move counts. If all days are then finished, and the computer has nothing to do, the day ends. (BR38.4) |

## Workflow 4: a lost connection

1. The page notices, says so, and switches off all moves. It tries again by itself. (BR40.2, BR40.3)
2. When it is connected again it shows its pass, and gets its role and the whole state. (BR40.4, BR42.3)
3. The page shows that state. A move that was on its way is either in it or not, and is never sent again by itself. (BR40.1)

For a player, the clock simply goes on. (BR40.5) When the facilitator is gone for 10 seconds, everything waits until they are back. (BR40.6)

| Special case | What happens |
|---|---|
| The page is in the background, for example behind slides | Nothing. It still answers the service, although browsers slow down the timers of such pages. (BR40.2) |
| The page is reloaded | The same as a short lost connection. A player who was away is back with the first click, key or movement. (BR39.5) |
| The game is open in two pages | The newest counts, and the other can take over again with one click. (BR40.7) |
| The service was restarted | Everyone reconnects, and the board is as it was. (BR40.8) |
| The game was closed or deleted meanwhile | "This game does not exist, or it was closed." The pass is thrown away. (BR36.11, BR44.2) |
| A new version was published during a game | "Reload the page." After that the game goes on, if the new version can read it. If not, the page says that the game cannot be continued. It never shows a wrong board. (BR45.3) |

## Workflow 5: rounds, reviews and results

1. **Introduction.** Everyone sees it. Before Round 2 the facilitator fills in the guess of the group, and before Round 3 the guess and the limits. Everyone sees the numbers change. (BR41.1, BR41.2)
2. **Board.** In Round 3 the facilitator can change the limits once. (BR41.3)
3. **Review.** Everyone sees the question and the timer. When the facilitator clicks "Show the results", everyone gets the figures. Then each person can open the details on their own page. (BR41.4, BR41.5, BR42.2)
4. The facilitator goes on to the next introduction or, after Round 3, to the comparison.
5. **Comparison.** Everyone can try "What if?" on their own. The facilitator can print or save the results. (BR41.5, BR43.1)
6. The facilitator starts over or closes the game, or does nothing, and it is deleted after 24 hours. (BR44.1 to BR44.3)

## States

**The game**

```mermaid
stateDiagram-v2
  [*] --> Lobby: start an online game
  Lobby --> Introduction: start the game, 2 to 12 players
  Introduction --> Board: start the round
  Board --> Review: the last day ends
  Review --> Introduction: go to the next round
  Review --> Comparison: after Round 3
  Introduction --> Lobby: start over
  Board --> Lobby: start over
  Review --> Lobby: start over
  Comparison --> Lobby: start over
  Lobby --> [*]: closed, or 24 hours unused
  Introduction --> [*]: closed, or 24 hours unused
  Board --> [*]: closed, or 24 hours unused
  Review --> [*]: closed, or 24 hours unused
  Comparison --> [*]: closed, or 24 hours unused
```

In words: the game goes from the lobby through three times introduction, board and review to the comparison. Starting over leads back to the lobby from everywhere, and closing ends it from everywhere. A review has two parts, before and after the figures are shown, and only goes one way.

**A player, while the board is open**

```mermaid
stateDiagram-v2
  [*] --> CanMove
  CanMove --> CanMove: own move, clock at zero
  CanMove --> Waiting: no possible move
  Waiting --> CanMove: a move becomes possible
  CanMove --> Finished: no points left, or clocked out
  Waiting --> Finished: clocked out
  CanMove --> Away: 30 seconds
  Away --> CanMove: does something
  Away --> Waiting: does something
  Away --> Finished: does something, day already finished
  Finished --> CanMove: next day
  CanMove --> Removed: removed
  Waiting --> Removed: removed
  Finished --> Removed: removed
  Away --> Removed: removed
```

In words: a clock only runs in "can move". Someone who is away stays so on later days, until they do something. Someone who was removed stays removed.

**Pausing**

| Reason | Begins | Ends | Moves by players | Moves by the computer |
|---|---|---|---|---|
| Facilitator | "Pause the clocks" | "Start the clocks" | Yes | Only with "End day" |
| Everyone away | Nobody is present, and someone is away | A player does something, or "Start the clocks" | The first thing they do ends the pause | Only with "End day" |
| Facilitator gone | 10 seconds without the facilitator, after the lobby | The facilitator is back | No | No |

If more than one holds, the page shows the lowest one in this table that holds. The pause of the facilitator only lasts for the board it began on.

## When the service has to wake up

It sets one moment: the earliest of these. When it wakes, it looks at all rules again, so a moment that comes too early or twice does no harm.

| Waiting for | Moment |
|---|---|
| A player becoming away | 30 seconds after their clock started |
| Asking for a sign of life | 5 seconds after the last time on the board, and otherwise a minute, while any page is open and the game was used in the last hour |
| The facilitator being gone | 10 seconds after they were lost by closing, or at once when they were lost by silence |
| Deleting the game | 24 hours after it was last used |

The alert after 10 seconds needs no wake-up: the page of the player works it out by itself, with the difference between its own clock and that of the service.

## What people can ask for

This is the full list of message kinds. Anything else is refused. (BR45.1)

| Kind | Who | When | Details |
|---|---|---|---|
| hello | everyone | first | version, pass if there is one |
| sign of life | everyone | when the service asks | none |
| join | visitor | lobby | name, character |
| change me | player | lobby | name, character |
| leave | player | lobby | none |
| watch | visitor | any | whether they only want to watch |
| I am here | player | while away | none |
| take, work | player | board | card, column, round and day |
| clock out | player | board | round and day |
| theme | facilitator | lobby | theme |
| start the game | facilitator | lobby | none |
| remove | facilitator | always | place |
| limits so far, guess so far | facilitator | introduction | limits, guess |
| start the round, go on | facilitator | introduction, review | phase and round |
| end the day | facilitator | board | round and day |
| pause, start the clocks | facilitator | board | none |
| change the limits | facilitator | board of Round 3, once | limits, round and day |
| timer | facilitator | review | start, pause, reset or minutes |
| show the results | facilitator | review | round |
| start over, close | facilitator | always | none |
| whole state | everyone | when a number is missing | none |

## What a page may know

Only this is sent. Everything else stays in the service. (BR42.1)

| About | Sent | Never sent, or only later |
|---|---|---|
| Card | number, batch, worth, urgent, column, part, work left, who holds it, who worked on it today, who built it, the days it started, left Dev and was done, the card it needs, whether it is untouched or was taken over | How much work the later columns take, the points spent on it, and whether stress can spoil it |
| Problem in a card | everything, once it has appeared | Before that, nothing. Not even that there is one |
| Defect in a card | everything, with who was stressed, once testing has found it | Before that, nothing |
| Person | name, role, character, points of today, what they did today, stress and time to spare of today and yesterday | The points of later days, and the draws for hopping |
| Round | which round it is, policy, limits with the day they began, day, news, cards that were dropped, cards that were left untouched at the end of the last day and who took them over | Urgent requests and changes of plans that are still to come. The points used in total |
| Moves | the last one, who made it, whether the computer did, and its result: points spent and lost, a problem or defect that appeared, cards that were finished or handed out, and what it cost someone else | Nothing about what is still hidden |
| Guesses | the guess of the group for each round, from the moment it is filled in | |
| Figures | results, pile-ups and days of a round, once they are revealed | Before the reveal, nothing |
| Seed | in the comparison | Before that, nothing |
| Others | name, character, connected, away, removed | Passes, network addresses, and the clocks of others |

## Entities (derived from entities.md)

```mermaid
erDiagram
  ONLINE_GAME ||--o{ PLACE : has
  ONLINE_GAME ||--o| GAME : plays
  ONLINE_GAME ||--|| TIMER_STATE : shows
  ONLINE_GAME ||--o{ CONNECTION : "is open in"
  PLACE |o--o| PERSON : plays
  PLACE ||--o| CONNECTION : "is reached by"
  CONNECTION ||--o{ ACTION : asks
  CONNECTION ||--o{ SHOWN_STATE : gets
  STORED_PASS }o--|| ONLINE_GAME : "opens"
```

In words: an online game has up to 12 places, plays one game of the rules, and has one timer. A place plays one person and has at most one connection. A connection asks for actions and gets the state it may know.

## Rules (derived from rules.md)

| Rules | About |
|---|---|
| BR35 | The first page, and the local game without the service |
| BR36 | The lobby: joining, names, limits, removing |
| BR37 | Acting at the same time |
| BR38 | The computer, and the end of a day |
| BR39 | Clocks, away and pausing |
| BR40 | Lost connections |
| BR41 | Rounds, limits and reviews |
| BR42 | What a page may know |
| BR43 | Results to keep |
| BR44 | Starting over, closing and deleting |
| BR45 | Broken messages, floods and versions |

## What the trials show

Tried on 2026-12-28 with the rules file as it is, in 240 games of three rounds, with teams of 2, 4, 7 and 12.

| Question | Result |
|---|---|
| Does the rule for the computer and the end of a day always finish? With random moves, and 40% of the people away each day | Yes, in all 7,200 days |
| Does the existing end of a day then still add a move or a hop? | No, never |
| Would the literal words of ADR-005, "when nobody has a possible move left", do? | No. When the computer plays everyone, a move was left that it never makes in 246 of 7,200 days. Such a day would never end. BR38.5 solves this |
| How often does someone still have points when a day ends, if everyone plays sensibly? In 160 games | 69 times in 4,800 days. So waiting without a move is rare, and mostly happens in Round 3 |

## Checking it (Standard test strategy)

Tests come first, with Node's own test runner. Time, randomness and secrets are passed in.

| What | How |
|---|---|
| Rights | Every message kind, for a facilitator, a player, another player, a removed player, a watcher and a stranger |
| The day | Whole games with random moves, dropouts and pauses. Every day ends, nobody present is overtaken, and the figures are those of the same moves in the local game |
| A new day | It starts with only a waiting tester present, with nobody present, and with everyone finished. The same for a new round |
| What came of a move | For every kind of move in whole games, the page says the same as the local game, also when the computer moved after it |
| Clocks | 9.9 and 10 seconds, 29.9 and 30 seconds, after a move, a refused move, a move of someone else, and a pause |
| Late and double clicks | The same message twice, and one from the day before |
| Secrets | Everything that is sent in whole games is searched for passes, the seed and hidden values |
| Changes | After every move, the changes put together equal the whole state |
| Coming back | Reload, two pages, a restart in the middle of a day, a facilitator who is gone for 9 and for 11 seconds, and a page that is in the background for several minutes |
| Broken messages | Empty, too long, unknown, wrong types, and names with `<b>` |
| The screens | The checks of Increments 8 and 9 for contrast, text size, keyboard and screen reader, also at 940 pixels |
| The local game | All existing tests, and a game with the network off |

How the real connections are tested is decided in Infrastructure Design.

## Decisions

| Decision | Reason | Rejected |
|---|---|---|
| For people who are away, only what a simulated teammate would do holds up a day (BR38.5) | Otherwise some days never end. This makes ADR-005 and FR44.5 more exact, and changes nothing in what they are for | Letting the computer make moves that no teammate makes: more work outside their specialty, and other results than the local game |
| Every move carries its round and day (BR37.3) | A late "Clock out" would otherwise end the next day | Trusting the order of arrival |
| After any pause the clocks start at zero (BR39.8) | One rule for three cases, and nobody is away a moment after a discussion | Going on with the seconds that were left |
| The service asks for signs of life, instead of pages giving them by themselves (BR40.2) | Browsers can slow down the timers of a page in the background to once a minute. A facilitator who shows slides would seem to be gone. Answering a message does not depend on a timer. A test in a real browser has to confirm this | A timer in the page |
| Only moves restart the clock, not moving the pointer (BR39.1) | As agreed in FR45.1. Someone who only looks around does not help the team on | Counting everything as activity |
| The computer makes its moves right after each other (BR38.2) | People who are present are not kept waiting, and it saves wake-ups | One move each second, which is easier to follow and slower |
| The theme can only change in the lobby (BR36.7) | Names lock at the start, and ready-made names go along with the theme | Changing it during the game, as in the local game |
| Only who chose to watch, or cannot join, counts as watching (BR36.4) | The owner chose this on 2026-12-29. Someone who is typing their name is not watching yet | Counting every visitor, as first designed |
| When everyone is away the computer plays on (BR39.7) | The owner chose this on 2026-12-30, after playing. The alert says that the computer takes over, so it has to | Waiting until someone comes back, as first designed |
| A calm message bar, and the new day large over the board (BR37.7, BR37.8) | The owner chose this on 2026-12-30. With twelve people the names and the latest move changed all the time, and a new day was easy to miss | Naming whom the team waits for and the latest move, as first designed |
| "No points left" large over a grey board (BR37.10) | The owner asked for this on 2026-12-30. Whoever drags and clicks in a flow did not notice it | Only the message bar and the person's box, as first designed |
| The names of those who watch are shown (BR36.4) | The owner chose this on 2026-12-30 | Only their number |
| The results say who played (BR43.2) | The owner asked for this on 2026-12-30. The page says so before someone types a name | A sheet without names, as first designed |

**Chosen by the owner on 2026-12-28:** a first page with two choices, the countdown only in the last 10 seconds, and the looks of "Away", the lobby and the facilitator's bar. See `functional-design-questions.md`.
