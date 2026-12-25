# Requirements: Increment 1, the thinnest whole game

## Intent analysis

This increment answers one question: is the lesson visible, and is it honest? (`intent-statement`)

- **Visible:** the player sees work pile up on the board, sees the difference on the end screen, and can say why Round 3 went better.
- **Honest:** only the way of working changes between rounds. If Round 3 wins, it wins because of its rules, not because the game favours it.

The game should behave like a real workplace where it can. For example, people start new work and hop between tasks to stay busy. (Q6)

Only the owner plays this version, and already knows the rules. So it does not test whether a newcomer would see the lesson. (`intent-statement`)

Sources used below: **INC** = `docs/increments.md`, **RULES** = `docs/game-rules.md`, **PROJECT** = `project.md`, **Q1-Q8** and **Summary** = answers in `requirements-analysis-questions.md`.

**Words used here**

| Word | Meaning |
|---|---|
| Working column | Analysis, Dev or Test. Analysis and Dev have a "doing" part and a "ready" part. Test has only "doing". |
| Started | The day a card leaves the backlog. |
| Batch | A fixed number of cards that move through Round 1 together. |
| Capacity | How much work a person can do in one day. |
| In progress for a person | A card they have taken whose work in its current column is not finished. A card they only help on is not theirs. |
| Sensible limits | The limits used in Round 3 as played. |
| Oldest card | The one started first. Cards started on the same day, and cards in the backlog, go in backlog order. |

## Functional requirements

### FR1: Game and rounds

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR1.1 | The team is fixed: one analyst, two developers and one tester. | Every round has exactly these 4 people. | INC |
| FR1.2 | A game has three rounds, played in order: push in batches, pull, pull with WIP limits. | Each round ends after 10 days and the next one can be started. | INC |
| FR1.3 | All three rounds of a game use the same cards. | The cards and the work each one needs are identical in all three rounds. | Summary, RULES |
| FR1.4 | A new game can be started, with different cards. | Starting again returns to Round 1, day 1, with an empty board. | INC |
| FR1.5 | Before each round, the screen says in one or two sentences how that round works. | The text for the current round is shown before its first turn. | INC ("without help") |

### FR2: Board and work

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR2.1 | The board shows Backlog, Analysis, Dev, Test and Done. Analysis and Dev show "doing" and "ready" separately. Test shows only "doing", because finished Test work goes straight to Done. | Every card is in exactly one place, and finished work waiting for the next column is in "ready". | RULES, owner at approval |
| FR2.2 | Each card shows how much work is left in its current column and who is working on it. | Both change on screen as work is done. | RULES |
| FR2.3 | Cards move left to right, one column at a time. | A move backwards, or past a column, is refused. | RULES |
| FR2.4 | A card moves by itself to "ready" (or from Test to Done) when its work in that column is finished. | No card with work left is in "ready" or Done. | RULES, Q7 |
| FR2.5 | In Rounds 2 and 3 the player drags a card from the backlog, or from "ready", into the next column. The person being played takes it. This costs no capacity. | An allowed drop moves the card and gives it to that person. Any other drop puts it back. | INC, Q7 |

### FR3: Days, people and capacity

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR3.1 | Each day the player can play as any of the 4 people, one or several. | The screen always shows who is being played and how much capacity they have left. | Q3 |
| FR3.2 | When the player ends the day, everyone not yet played takes their turn automatically. | Each person takes exactly one turn per day. | Q3 |
| FR3.3 | Daily capacity varies a little at random, from a repeatable seed. Each person gets the same capacity on the same day in all three rounds. | The same seed and the same moves give the same game, and the daily figures match across rounds. | RULES, Q8 |
| FR3.4 | People work at full speed in their specialty and half speed elsewhere. | The same capacity does half as much work outside the specialty. | RULES |
| FR3.5 | Each extra card a person has in progress costs them some capacity that day. This is switching time. | Someone with two cards in progress has less capacity than with one, whether they had both that morning or took the second during the day. | RULES |
| FR3.6 | In Rounds 2 and 3, a person can help on a card someone else is working on. In Round 1 they cannot. | Two people can work on one card in Rounds 2 and 3. It is refused in Round 1. | RULES |
| FR3.7 | A person may pass and leave capacity unused. | Passing is always possible and is counted as time not busy. | RULES |
| FR3.8 | Clicking a card in "doing" spends the person's capacity on it until its work in that column is finished or the capacity runs out. Clicking a teammate's card is helping. | One click never leaves both work on the card and usable capacity. | Q7 |
| FR3.9 | A person who was played does not also get an automatic turn. Capacity they did not use is lost. | Ending the day changes nothing for them. | Q7 |
| FR3.10 | An unfinished card stays with the person who took it. | The next day it is still theirs. | Q7 |
| FR3.11 | A "Simulation" slider runs from 0 (off) to 4 (fast). Above 0 it plays the automatic turns, one action at a time and day after day, at that speed. The player can move it at any time, and any move of their own sets it back to off. It also goes off when the round is over. | It follows the same rules as pressing End day, and nothing moves while it is off. | Owner, 2026-12-24 |
| FR3.12 | While the simulation plays, the screen shows whose turn it is, slides each card to its new column, and flashes a card that is worked on with the work taken off it, like damage in a game. | For every action, the person and the card are marked, and the number matches the work done. Nothing slides or pops for someone who has asked their computer for less motion. | Owner, 2026-12-24 |

### FR4: The policy for each round

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR4.1 | In Round 1 the system assigns every card, and the player only works on cards they were given. | Taking or helping on any other card in Round 1 is refused. | Q2, Q7 |
| FR4.2 | In Round 1 anyone with no card in progress is given one at once. Work in their specialty comes first, even from a newer batch. If there is none for anyone idle, they get other work. Either way the oldest batch with a suitable card goes first, which may mean starting the next batch. | Nobody is without a card while any card can be handed out, and nobody gets work outside their specialty while there is work in it to hand out. | Q5, RULES |
| FR4.3 | In Round 1 a batch enters the next phase only when all its work in the current phase is finished. Other batches do not hold it up. | No card enters Dev while a card in its batch still has Analysis work left. The same holds for Dev to Test. | RULES, Q8 |
| FR4.4 | In Rounds 2 and 3 people choose their own work, cards move one at a time, and anyone can start a card from the backlog. | A single "ready" card can be pulled without waiting for others, and any person can take a backlog card. | RULES, Q6 |
| FR4.5 | Round 3 has a WIP limit on Analysis, Dev and Test, shown on the board. Rounds 1 and 2 have none. Round 3's introduction says why the limits were chosen. | Each limit and its current count are visible in Round 3, and the reason is shown before its first turn. | RULES |
| FR4.6 | In Round 1 each card shows its batch number. | Cards from two batches on the board can be told apart. | Q5 |

### FR5: Enforcing WIP limits in Round 3

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR5.1 | A move that would put a column over its limit is refused, and the card goes back where it was. | Nothing in the game changes after a refused move. | INC, RULES 1 |
| FR5.2 | A refused move does not use up the person's turn or capacity. | Both are the same before and after. | INC, RULES 2 |
| FR5.3 | A message names the full column, its limit and the person. For example: "Dev is full (3 of 3). Choose something else for Priya." | The message appears after every refused move and holds all three facts. | RULES 3 |
| FR5.4 | The message lists what the person can do now (finish a card, help someone, or pass), and highlights the matching cards. | Every action listed is allowed, and only cards that can be worked on are highlighted. | RULES 4, 7 |
| FR5.5 | A limit counts both the "doing" and "ready" cards in its column. | A column whose "doing" and "ready" cards add up to the limit is full. | RULES 5 |
| FR5.6 | Automatic players follow the same limits. | In 200 automatic games, no column is ever over its limit. | INC, RULES 8 |

### FR6: Habits of the automatic players

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR6.1 | In Round 1 they work on the cards they are assigned. | They never choose a card. | Summary |
| FR6.2 | In Rounds 2 and 3 they do the first of these they can: (1) keep working on a card they have, (2) pull a waiting card in their specialty, (3) start a card from the backlog, (4) help someone, (5) pass. They repeat this until their capacity runs out. | For a given board, the action taken is the first allowed one in this list. | Q6, INC |
| FR6.3 | Their habits are the same in Rounds 2 and 3. | With limits that can never be reached, Round 3 gives exactly the same result as Round 2 for the same seed. | PROJECT (fairness rule), Q6 |
| FR6.4 | In Rounds 2 and 3, someone who begins the day with an unfinished card has a set chance (1 in 4 to begin with) of hopping: they first take one more card, by steps 2 and 3 of FR6.2, and work on it that day before their other cards. If no card can be taken, they carry on as usual. | The chance comes from the seed and is the same in both rounds. A limit can stop a hop. | Q6 |
| FR6.5 | They act in a fixed order each day: analyst, developer 1, developer 2, tester. When several cards qualify, they choose the oldest. When helping, they choose a card in their specialty first. | The same board and seed always give the same choices. | Review of the first draft |

### FR7: Results

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR7.1 | The end screen compares the three rounds side by side: cards delivered, average cycle time and percent busy. Each figure has an explanation in everyday words. | All three measures are shown for all three rounds, and every figure on the screen has its explanation. | INC |
| FR7.2 | Average cycle time covers finished cards only. A card's cycle time is the day it was done, minus the day it was started, plus 1. If no card was finished, the screen says so instead of showing a number. | The figure matches the example below, and zero finished cards never shows as 0 days. | Q1, Q8 |
| FR7.3 | Beside it, the end screen shows how many cards were started but not finished, and their average age. A card's age is the last day of the round, minus the day it was started, plus 1. | Both are shown for all three rounds and match the example below. | Q1, Q8 |
| FR7.4 | Percent busy is the capacity spent on cards, divided by the team's full daily capacity over the round. Work at half speed counts in full. Switching time and unused capacity count as not busy. | The figure matches the example below. | RULES, Q8 |

**Worked example.** A round lasts 10 days.

- Card A is started and done on day 2: 2 - 2 + 1 = 1 day. Card B is started on day 2 and done on day 6: 5 days. **Average cycle time: 3 days.**
- Card C is started on day 7 and never finished: 10 - 7 + 1 = 4 days. **Started but not finished: 1 card, average age 4 days.**
- The team had 100 capacity in total. It spent 70 on cards (some of it at half speed), lost 10 to switching and left 20 unused. **Percent busy: 70%.**

## Non-functional requirements

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| NFR1 | **Fairness.** Only the policy differs between rounds. No rule refers to a round's number. | Costs, cards and capacity come from one shared set of values, and a test checks that a policy gives the same result in any round position. | PROJECT |
| NFR2 | **Cycle time in the balance check.** Over 200 seeded games played automatically, the median of each game's average cycle time falls from Round 1 to 2 and from Round 2 to 3. | Round 3 < Round 2 < Round 1. | INC, Q4 |
| NFR3 | **Delivery in the balance check.** Over the same games, Round 3's median cards delivered is at least Round 2's. | Round 3 ≥ Round 2. | INC, Q4 |
| NFR4 | **Limits that are too low.** A limit of 1 in every column delivers fewer cards than the sensible limits. | The median is lower over the same 200 games. | INC, Q4 |
| NFR5 | **Limits that are too high.** Limits that can never be reached give a longer cycle time than the sensible limits. This overlaps NFR2, because such limits make Round 3 the same as Round 2 (FR6.3). It is kept knowingly. | The median is higher over the same 200 games. | INC, Q4, Q8 |
| NFR6 | **Runs from disk.** The game opens by double-clicking `index.html`, with no network, server, build step or install. | It plays from start to finish that way. | PROJECT |
| NFR7 | **No hidden games.** At the sensible limits, every one of the 200 games delivers at least one card in every round. | No game is left out of NFR2. | Q8 |
| NFR8 | **Does hopping decide the result?** The 200 games are also run with hopping turned off. | Both sets of medians are shown to the owner. This informs the owner, and is not a pass or fail line. | Q6 |
| NFR9 | **Is the lesson visible?** After playing all three rounds, the owner answers: can you say why Round 3 went better, does the end screen make it obvious, and were the pile-ups obvious on the board? | All three answers are written down. A "no" goes into `docs/feedback.md`. | Q8, `intent-statement` |

A game with a limit of 1 everywhere may deliver nothing. It counts as 0 cards in NFR4.

## Constraints

- Plain HTML, CSS and JavaScript, with no packages. The game engine is kept apart from the page, and randomness is passed in. (PROJECT)
- Tests come before code, and engine tests run with `node --test`. The balance check is part of the suite. (PROJECT)
- If the balance check fails, change the shared rules, never one round's score. If it still fails, stop and discuss it with the owner. (INC)
- Any text a user types is treated as plain text. This version has no text entry. (PROJECT)

## Assumptions

- **The size of the numbers is settled while building:** work per card, capacity, switching time, hopping chance, cards in the deck, batch size and the sensible limits. The code plan proposes them, and the balance check may change them. Changing the hopping chance changes it in Rounds 2 and 3 alike.
- **Order and tie-breaks (FR6.5)** were not discussed in detail. They are there so that the same seed always gives the same game.

## Out of scope

Blockers, defects, urgent work, value decay, detailed charts, predictions, other team sizes, choosing limits, saving, and real multiplayer. (INC)

These parts of `docs/game-rules.md` also wait: counting refused moves, changing limits during a round, facilitator controls, and the two-round version.

## Open questions

- Would a newcomer see the lesson? This version cannot answer that. (`intent-statement`)
