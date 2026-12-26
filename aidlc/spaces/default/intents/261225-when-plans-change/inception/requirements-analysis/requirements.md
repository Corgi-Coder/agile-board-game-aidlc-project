# Requirements: Increment 4, when plans change

## Intent analysis

This increment answers one question: **does limiting work in progress help the team react to change?**

So far every card is worth the same, and the plan never changes. This increment gives cards a worth that fades, sends one urgent request, and has the customer stop wanting some cards. The same things happen on the same days in every round, so the players can compare how each way of working copes. If limits do not help, the game shows that.

Sources used below: **INC** = `docs/increments.md`, Increment 4. **RULES** = `docs/game-rules.md`. **PROJECT** = `project.md`. **Q1-Q8** = answers in `requirements-analysis-questions.md`. **A1-A9** = assumptions below. **R-01 to R-06** = findings from the review of the first draft. **I1** to **I3** = the requirements of Increments 1 to 3.

The numbers carry on from Increment 3 (FR18, NFR24). Earlier requirements still apply, except where "Changes to earlier requirements" says otherwise.

**Words used here**

| Word | Meaning |
|---|---|
| Starting worth | What a card would earn if it were done on the day it became available: day 1, or day 4 for the urgent request. |
| Earned worth | What a card is worth on the day it is done. It never changes after that. |
| Urgent request | One extra card that arrives during the round. |
| Unwanted card | A card the customer stops wanting during the round. |
| Wasted work | Capacity spent on cards that became unwanted before they were done. |

## Functional requirements

### FR19: Worth that fades

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR19.1 | Each of the 24 cards starts worth 1, 2 or 3 coins: 8 cards of each, in a random order. They are the same in all three rounds. | Every deck has exactly 8 of each, and they match across the rounds. The same seed gives the same worth. | INC, A1 |
| FR19.2 | A card loses 5% of its starting worth for each day after day 1, until it is done. | The earned worth matches the examples below. | INC |
| FR19.3 | A round's value delivered is the sum of what its done cards earned. A card that is not done earns nothing. | The sum is exact, and is rounded to one decimal only when it is shown. | INC |
| FR19.4 | In Rounds 2 and 3, automatic players start the most valuable card in the backlog that they are allowed to start. Of equal cards, the first in the backlog goes first. Work already on the board still goes oldest first. | For a given board, the card started is the first allowed one in this order, and it is the same in both rounds. | Q3 |
| FR19.5 | In Round 1 the manager ignores worth and hands out cards in card order, as now. | Changing the worth of the cards changes nothing about who does what in Round 1. | INC |

**Worked example for FR19.2 and FR20.2**

| Card | Starting worth | Done on | Days faded | Earned worth |
|---|---|---|---|---|
| Ordinary | 3 coins | Day 1 | 0 | 3.0 |
| Ordinary | 3 coins | Day 5 | 4 | 2.4 |
| Ordinary | 2 coins | Day 10 | 9 | 1.1 |
| Urgent | 6 coins | Day 4 | 0 | 6.0 |
| Urgent | 6 coins | Day 6 | 2 | 3.6 |
| Urgent | 6 coins | Day 9 or 10 | 5 or 6 | 0.0 |

### FR20: The urgent request

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR20.1 | At the start of day 4, one urgent request joins the board as a 25th card, before anyone acts. It needs the same kind of work as other cards, drawn from the same ranges. It is the same in all three rounds. | It is absent on day 3 and present on day 4 in every round, with the same work. While it is in the backlog it is the first card there. | INC, A2, R-05 |
| FR20.2 | It starts worth 6 coins and loses 20% of that for each day after day 4, until it is done. It is never worth less than 0. At 0 coins it still comes first, because the team promised it. | The earned worth matches the examples above. Nothing in FR20.4 to FR20.8 depends on what it is worth. | INC, R-04 |
| FR20.3 | It has a 1 in 5 chance of a problem and, separately, a 1 in 5 chance of a defect. These follow the rules of FR13 and FR16. It never needs another card, and no card needs it. | The same seed gives the same result in every round. Over 200 games, both happen in some games and not in others. | Q7, A3 |
| FR20.4 | **Round 1:** the manager gives it at once to the specialist for its next column, even when they hold other cards. Of the two developers, the one holding fewer cards gets it, and then the first in team order. The extra card costs the usual point a day. | On day 4 the analyst holds it before their first action. | INC, Q5 |
| FR20.5 | **Round 1:** it never waits for a group. When its work in a column is done, the next specialist gets it at once. | It is never "ready" in Analysis or Dev in Round 1. | Q5 |
| FR20.6 | **Round 1:** whoever holds it deals with it before anything else in FR15.2: they work on it, clear its problem or fix its defect. A defect still goes to the builder. The player follows this too. They are not given another card while they hold it, also when it has a problem. Working on another card first is refused at no cost, for example: "The urgent card comes first. Work on that before Card 7." | While someone holds it, no other card gets any of their capacity. After a refusal, nothing changes. When its problem appears, its holder gets no new card. | INC, A4, R-03 |
| FR20.7 | **Rounds 2 and 3:** it waits in the backlog until someone takes it. Automatic players finish what they are doing (steps 1 and 2 of FR15.3), then take it before any other waiting work or new card. This holds for each column it waits for, whatever their specialty. A developer also takes its defect at this point. Someone who hops (I1, FR6.4) also takes it first, if they are allowed to. | For a given board, someone free or hopping takes it first whenever they are allowed to. | Q4, A5, R-01 |
| FR20.8 | **Rounds 2 and 3:** when automatic players help, they help the urgent request first. | For a given board, it is the first choice of FR15.4. | A5 |
| FR20.9 | It gets no exemption: a full column refuses it, it counts towards the limits, and its builder cannot test it. | With Analysis full in Round 3, taking it is refused, and nothing changes. | INC, RULES |

### FR21: The change of plan

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR21.1 | At the start of day 6 the customer stops wanting 3 of the 24 cards: one from cards 1 to 8, one from 9 to 16 and one from 17 to 24. They are the same in all three rounds. The urgent request is never one of them, and neither is a card that another card needs. | True for all 200 decks, and they match across the rounds. | INC, Q1, Q2, A6 |
| FR21.2 | Nothing on screen gives them away before day 6, in any round. | Before day 6, no word, colour or order differs for these cards. | INC, A7 |
| FR21.3 | Those that are not done leave the board at once, from any column, before anyone acts and before the day's cost of holding extra cards is taken. | They no longer count towards a limit, cost nobody a point, and cannot be clicked. | INC |
| FR21.4 | One that is already done stays done, and keeps what it earned. | Its worth and place do not change. | INC |
| FR21.5 | **Round 1:** someone left without a workable card is given another one at once. A group carries on without the cards that left. | Nobody waits for a card that left the board. | INC, A8 |
| FR21.6 | Wasted work is all the capacity spent on the cards that left, including clearing their problems and fixing their defects. Work at half speed counts in full. | It matches the capacity recorded on those cards. | INC, I1 (FR7.4) |

### FR22: What the screens show

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR22.1 | An ordinary card shows a coin for each coin it started with, from the backlog on, and they empty as it loses worth (owner, 2026-12-25). A done card shows what it earned, to one decimal. | Both match FR19. A screen reader hears the number and the word "coins". | Q6 |
| FR22.2 | The urgent request is called the "Urgent card" everywhere, and stands out from other cards without relying on colour. It shows what it is worth today. | The number drops each day until it is done, and matches FR20.2. | Q6, I2 (NFR13) |
| FR22.3 | The message on day 4 says that an urgent request arrived and what happens to it. In Round 1 it names who dropped their work for it. | The message is on screen before the first action of day 4. While the simulation waits for the news on day 4 or 6, the page shows that it waits on purpose (owner, 2026-12-25). | INC |
| FR22.4 | The message on day 6 names the cards the customer no longer wants, says that they left the board and how many points of work were wasted. A card that was already done is named as kept. | The names and the points match FR21. | INC |
| FR22.5 | The figures gain three rows on the review and the results screen, each with a coffee shop example behind its "?": "Value delivered", "Urgent request cycle time" and "Work wasted on unwanted cards". "Average age of unfinished cards" goes. That makes nine rows, with "Value delivered" first. | Both screens show the same nine rows with the same explanations. | INC |
| FR22.6 | "Urgent request cycle time" shows how many days it took, counting the day it arrived and the day it was done. If it was not done, the row says so. | Done on day 6 shows "3 days". Not done never shows as a number. | INC, A9 |
| FR22.7 | "Work wasted on unwanted cards" shows the points and how many of the cards had been worked on, for example "14 points (3 cards)". | It matches FR21.6. When no work was wasted, it says so in words. | INC |
| FR22.8 | The results headline compares the value delivered in Round 3 and Round 1, for example: "Same team, same cards. Round 3 delivered 24.2 coins of value. Round 1 delivered 3.1." The reason below it keeps its rules (FR12.2). | Both numbers match the "Value delivered" row. | INC |
| FR22.9 | The headline never claims a win that this game does not show. If Round 3 delivered the same value or less, it says so and gives no reason. Two values that look the same when rounded count as the same. | Tested for a win, a tie, a loss, and a round that delivered nothing. | I2 (FR12.3) |
| FR22.10 | Each review has three questions, of which one is new: | The questions match these, word for word. | Q8 |
| | Round 1: "When the plan changed, how much work was wasted, and why?" replaces "Pick a card that got stuck. What did everyone do while it was stuck?" | | |
| | Round 2: "How did the team decide what to do first?" replaces "What changed when people chose their own work?" | | |
| | Round 3: "What made it easier or harder to react to the urgent request?" replaces "What did you do when a column was full?" | | |
| FR22.11 | Before Round 1 the game says that cards are worth coins that fade, that something urgent may come in, and that the customer may change their mind. It gives no days or cards. Before each round it says who deals with an urgent request in that round. | Each fact is on screen before the round's first turn. | I1 (FR1.5), FR21.2 |
| FR22.12 | "Cards delivered", "Average cycle time" and "Percent busy" include the urgent request. "Average cycle time" also says how many cards it covers, for example "2 days (1 card)" (owner, 2026-12-25). Cards that left the board do not count as "Started but not finished". On the chart they are gone from day 6 on, and the scale covers 25 cards. They still count in "Average time blocked", up to the day they left, and in "Points to fix each defect" if their defect was found. | The figures and the chart match the board at the end of each day. A card dropped after 2 days blocked adds 2 days to that average. A card dropped with a found defect counts as found and not fixed. | A9, I2 (FR11), R-02, R-06 |
| FR22.13 | Losing value can be seen. Each new day a small coin falls off every unfinished card that lost worth, two big coins off the urgent card, and all its coins off a card that nobody wants any more. The page shows what the team lost since yesterday. | The amount matches FR19 to FR21 and is shown from day 2 until the round is over. No coin falls when the computer is set to show less motion. | Owner, 2026-12-25 |

## Non-functional requirements

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| NFR25 | **Fairness.** Worth, the urgent request and the change of plan are the same in every round, on the same days. Only the policy differs. | No rule refers to a round's number. With limits that can never be reached, Round 3 gives exactly the same result as Round 2 for all 200 seeds. | PROJECT, INC, I3 (FR15.5) |
| NFR26 | **The balance check still holds.** The five checks of NFR16 pass over 200 games with everything in this increment switched on. | All five pass, with up to 5 games in which Round 1 delivers nothing. If one fails, only the numbers this increment adds may change: worth, fading, the days, and how many cards are unwanted. The owner is told. If it still fails, that is a finding to discuss before going on. NFR20 of Increment 3, a card gets stuck in every round of every game, may be missed in up to 5 of the 200 games (owner, 2026-12-25). | INC, PROJECT, I3 (NFR16) |
| NFR27 | **The question is answered honestly.** For each round, the balance check reports the typical value delivered, the days the urgent request took, how many games finished it, and the typical wasted work. | The figures for all three rounds are shown to the owner. This informs, and is not a pass or fail line. | INC |
| NFR28 | **Nothing else changed.** With the rules of this increment switched off, the game gives the results of Increment 3. The older check (NFR18) still passes too. | All 200 games match results saved from Increment 3 before any code changes. `saved-results.json` is not edited. | PROJECT, I3 (NFR18) |
| NFR29 | **The game never locks up.** | From any position reached in 200 games of random allowed moves, in every round, every unfinished card still on the board can be finished when the round is given enough extra days. | I3 (NFR19) |
| NFR30 | **Runs from disk.** The game still opens by double-clicking `index.html`, with no network, server, build step, install or added library. | It plays from start to finish that way. | PROJECT |
| NFR31 | **Fits the owner's window.** | At 940 by 640 pixels nothing scrolls sideways and no label is cut off. A card is no taller than it is now. | I3 (NFR22) |
| NFR32 | **Readable.** | Text has a contrast of at least 4.5 to 1, each state can be told apart without colour, and everything that can be clicked works from the keyboard wherever the board does now. | I3 (NFR23) |
| NFR33 | **Does it feel like real work?** After playing, the owner answers three questions. Did the urgent request and the change of plan feel real? Did limits help the team react, and what on the screen shows it? Were the coins and the nine rows easy to read? | All three answers are written down. A "no" or "partly" goes into `docs/feedback.md`. | INC, PROJECT |

## Changes to earlier requirements

| Earlier requirement | What changes |
|---|---|
| I1 FR7.3: average age of unfinished cards | The row goes. "Started but not finished" stays (FR22.5) |
| I2 FR12.1, FR12.3: the headline compares time per card | It compares value (FR22.8, FR22.9) |
| I2 FR8.1, I3 FR18.10: the chart's bands and the backlog add up to the whole deck | They add up to the cards on the board that day: 24, then 25 from day 4, then fewer from day 6 (FR22.12) |
| I3 FR15.2: the Round 1 order | The urgent request comes before step 1 (FR20.6) |
| I3 FR15.3: the habits in Rounds 2 and 3 | The urgent request comes before step 3 (FR20.7), and step 4 goes by worth (FR19.4) |
| I3 FR15.4: the order for helping | The urgent request comes first (FR20.8) |
| I3 FR18.4: seven figures | Nine figures (FR22.5) |
| I3 FR18.8: the questions for the group | One changes in each round (FR22.10) |

## Constraints

- Plain HTML, CSS and JavaScript, with no packages. (PROJECT)
- Rules stay in the engine, words and figures in the view, and drawing in the page. (PROJECT)
- Tests come before code, and all randomness comes from the seed. A seed keeps the cards, problems and daily capacity it has now. (PROJECT)
- No text is typed by the player, so none needs checking. (I1)

## Assumptions

- **A1:** 8 cards of each worth, so no game is unusually rich or poor.
- **A2:** the urgent request is ordinary work in size. Only its worth and its timing are special.
- **A3:** 1 in 5 is about the chance other cards have. It has no dependency, because the owner's answer names a problem or a defect.
- **A4:** in Round 1, "drop everything" includes clearing its problem at once. Other problems wait, as before.
- **A5:** "before any other waiting work" holds for everyone, also outside their specialty. Only developers go straight to its defect, because fixing takes others twice as long. Helping it first follows from the same habit.
- **A6:** a card that others need stays wanted. Otherwise a card could wait for one that will never be done.
- **A7:** after Round 1 a player can remember which cards were dropped. The owner accepts that (Q2).
- **A8:** the manager keeps to the plan for everything that is left.
- **A9:** the urgent request is real work for the team, so it counts in the ordinary figures. Its days are counted like cycle time.

## Out of scope

Due dates, new cards joining the backlog (other than the urgent request), a second urgent request, putting an unwanted card back, predictions, following one card, drawn faces, new colours, sick days, a Code Review column, and the RPG theme. (INC)

## Open questions

- Do 6 coins with 20% fading, and 3 unwanted cards on day 6, show a clear difference between the rounds? The balance check reports it during the build (NFR27).
- How does the worth fit on a small backlog card? Functional design decides (NFR31).
