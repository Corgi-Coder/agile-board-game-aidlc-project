# Requirements: Increment 3, when work goes wrong

## Intent analysis

This increment answers one question: **when work goes wrong, does limiting work in progress help the team recover?**

So far every card goes smoothly, which real work doesn't. This increment adds problems, dependencies and defects, and a rule that a different person tests a card. The same things go wrong in every round, so the players can compare how each way of working copes. If limits do not help, the game shows that.

Sources used below: **INC** = `docs/increments.md`, Increment 3. **RULES** = `docs/game-rules.md`. **PROJECT** = `project.md`. **Q1-Q10** = answers in `requirements-analysis-questions.md`. **A1-A9** = assumptions below. **R-01 to R-08** = findings from the review of the first draft. **I1** and **I2** = the requirements of Increments 1 and 2.

The numbers carry on from Increment 2 (FR12, NFR14), because the code refers to those. Earlier requirements still apply, except where "Changes to earlier requirements" says otherwise.

**Words used here**

| Word | Meaning |
|---|---|
| Problem | Something unexpected that stops all work on a card until it is cleared, such as "Test server is down". |
| Dependency | A card that needs another card to be done first. |
| Stuck | A card with an uncleared problem, or a card that has finished Analysis and needs a card that is not done. |
| Defect | A mistake made in Dev and found when testing finishes. |
| Rework | A card in Test whose defect is not fixed yet. |
| Builder | The person who took the card into Dev. |
| Workable card | A card someone holds that they can work on now: it is not stuck. A card in rework is workable for the person who holds it. |

## Functional requirements

### FR13: Problems

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR13.1 | In each game, 5 of the 24 cards have a problem. The cards, the column each problem appears in and its text are the same in all three rounds. | Every deck has exactly 5, and they match across the rounds. The same seed gives the same problems. | INC, A1 |
| FR13.2 | A problem appears when half the work in its column is done, rounded up. Until then nothing on screen gives it away. | It appears at the same amount of work done in every round, whoever is working. The person keeps the capacity they had left. | INC (surprise, partway), A2 |
| FR13.3 | A card with a problem cannot be worked on until the problem is cleared. The work already done is kept. | Work on it is refused, with nothing changed. After clearing, the remaining work is the same as before. | INC |
| FR13.4 | Clearing a problem costs 3 points of capacity, whatever the person's specialty. It can be spread over several days. | Each point spent takes 1 off, for every person and in every round. | INC |
| FR13.5 | In Rounds 2 and 3 anyone can clear a problem, and several people can share it. In Round 1 only the card's owner can. | Two people can spend 1 and 2 points on it in Rounds 2 and 3. In Round 1 anyone else is refused. | INC |

### FR14: Dependencies

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR14.1 | In each game, 3 of the 24 cards need one other card. They are the same in all three rounds. | Every deck has exactly 3, and they match across the rounds. | INC, A1 |
| FR14.2 | The needed card always comes from an earlier Round 1 batch. | True for every dependency in 200 decks. | Q1 |
| FR14.3 | The dependency is shown on the card from the start of the round until the needed card is done. | The card names the needed card while it is in the backlog. | INC |
| FR14.4 | A card cannot be started while the card it needs is still in the backlog. The refusal costs no turn or capacity. For example: "Card 9 needs card 5, which hasn't been started. Start card 5 first." | Nothing changes after the refusal, and the message names both cards. | Q2 |
| FR14.5 | No Dev work can be done on a card until the card it needs is done. | No Dev work is ever recorded on it before that moment. | INC |
| FR14.6 | In Rounds 2 and 3 such a card waits in Analysis, and taking it into Dev is refused at no cost. For example: "Card 9 needs card 5, which isn't done yet. Choose something else for Priya." | Nothing changes after the refusal, and the message names both cards and the person. | INC, I1 (FR5.2) |
| FR14.7 | In Round 1 the manager hands out such a card like any other. It goes into Dev, stuck, with the person as its owner. | The dependency makes no difference to which card the manager picks. | INC, Q3 |

### FR15: What people do when a card is stuck

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR15.1 | **Round 1:** when someone's card gets stuck and they hold no workable card, they are given another card at once. They keep the stuck card, and each extra card costs them a point a day, as now. | They have a second card before their next action, if one can be handed out. | INC, Q3 |
| FR15.2 | **Round 1:** people do the first of these they can: (1) work on a workable card that is not rework, (2) clear a problem they hold, if they have finished a card since it appeared or also hold a defect, (3) fix a defect they hold, (4) get a new card, (5) clear a problem they hold, (6) pass. When several cards qualify, the oldest goes first. Finishing a card here means finishing its work in a column, or fixing its defect. The player follows this order too, but may pick any of several problems or defects. | For a given board, the action taken is the first allowed one in this list. Someone with nothing else to do never leaves a problem or defect they hold. | INC, Q10, R-01 |
| FR15.3 | **Rounds 2 and 3:** automatic players do the first of these they can: (1) clear a problem on their own card that appeared on an earlier day, (2) work on a card they have, (3) take waiting work in their specialty, oldest card first, where a defect counts as waiting work for developers, (4) start a card from the backlog, (5) clear a problem on their own card that appeared today, (6) help someone, (7) pass. | For a given board, the action taken is the first allowed one in this list. | INC, Q4, I1 (FR6.2) |
| FR15.4 | Helping (step 6) goes in this order: clear a teammate's problem, fix a defect, then work on a teammate's card, in their specialty first. Within each, the oldest card goes first. | For a given board, the help given is the first allowed one in this order. | INC, I1 (FR6.5), R-07 |
| FR15.5 | The list is the same in Rounds 2 and 3. Only a full column changes what they do. | With limits that can never be reached, Round 3 gives exactly the same result as Round 2 for all 200 seeds. | PROJECT (fairness), I1 (FR6.3) |
| FR15.6 | In Rounds 2 and 3 the player can clear a problem or fix a defect at any time, for anyone's card, by clicking the card. | One click spends the person's capacity until it is cleared or fixed, or the capacity runs out. | INC, I1 (FR3.8) |
| FR15.7 | Stuck cards and rework count towards the column's limit. | A column that is full because of them refuses another card. | INC, RULES |

### FR16: Defects

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR16.1 | In each game, 5 of the 24 cards leave Dev with a hidden defect. They are the same in all three rounds. Nothing on screen gives it away before it is found. | Every deck has exactly 5, and they match across the rounds. | INC, A1 |
| FR16.2 | The defect is found when the card's Test work is finished. The card stays in Test, marked as rework. | The card is not Done, and Test still counts it. | INC |
| FR16.3 | Fixing costs 2 points, plus 1 for each day between finishing Dev and finding the defect, and never more than 6. The cost is set when the defect is found and does not grow after that. | The cost matches the examples below. | INC, A4 |
| FR16.4 | Fixing is Dev work: full speed for developers, half speed for everyone else. | 5 points of fixing take a developer 5 points of capacity, and anyone else 10. | INC |
| FR16.5 | In Round 1 only the builder can fix it, in the order of FR15.2. In Rounds 2 and 3 anyone can, including the builder. | Anyone else is refused in Round 1. | INC |
| FR16.6 | When the defect is fixed the card is Done that day. It is not tested again. | The card moves to Done as soon as the last point is spent. | INC |
| FR16.7 | Whoever has to fix a defect holds the card. In Round 1 that is the builder, from the moment it is found. In Rounds 2 and 3 nobody holds it until someone starts fixing it, and then it is theirs. Picking it up needs no room in a column. | Holding it with another card costs the usual point a day. Nobody pays for a defect that nobody holds. | Q7 |

**Worked example for FR16.3**

| Dev finished | Defect found | Days between | Cost |
|---|---|---|---|
| Day 4 | Day 4 | 0 | 2 |
| Day 4 | Day 7 | 3 | 5 |
| Day 2 | Day 9 | 7 | 6 (not 9) |

### FR17: A different person tests the card

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR17.1 | In every round, the builder cannot take the card into Test or do its Test work. | Both are refused for the builder, and allowed for someone who only helped in Dev or who did its Analysis. | INC |
| FR17.2 | The refusal costs no turn or capacity. For example: "Sam took Card 7 into Dev, so someone else has to test it. Choose something else for Sam." | Nothing changes after the refusal, and the message names the person and the card. | INC |
| FR17.3 | The Round 1 manager and the automatic players follow the same rule. When the next card to test was built by the only person free, the manager gives them the next card they are allowed to do. If there is none, they stay free. | In 200 automatic games, no builder does Test work on their own card, in any round. | INC, R-07 |
| FR17.4 | The builder may still clear a problem on the card in Test, and fix its defect. | Both are allowed wherever FR13.5 and FR16.5 allow them. | INC (defects), A5 (problems) |
| FR17.5 | In Rounds 2 and 3, taking a card into Dev only counts when that person works on it the same day. If nobody worked on it by the end of the day, it goes back to "ready" in Analysis with no builder, even when that puts Analysis over its limit. If only teammates did, the first of them takes it over and counts as its builder. The next day's message, or the one that ends the round, says so, also when that teammate already finished the Dev work. In Round 1 nothing changes. | Each case ends with the right column, owner and builder, and no work is lost. Someone who takes a card into Dev with no points left is told that it will go back. | Owner, 2026-12-25 |

### FR18: What the screens show

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR18.1 | A card on the board says what is wrong in a few words, with the points still to spend: "Blocked: 3 points", "Needs card 5" or "Defect: 5 points". Rework also shows the word "Rework". | The label appears with the event, the points go down as they are spent, and it disappears when the card is unstuck or fixed. A card with a problem that also needs another card shows the problem until it is cleared, and then "Needs card 5". Only one label shows at a time. | INC, R-06 |
| FR18.2 | When a problem appears or a defect is found, a message says what happened. For example: "Test server is down. Card 7 is blocked." and "Tess found a defect in Card 7. Sam built it 3 days ago." | The message names the card, and the days match FR16.3. | INC, A6 |
| FR18.3 | The list of what a person can do now also covers clearing a problem and fixing a defect, and highlights those cards. | Every action listed is allowed, and every highlighted card can be clicked. | RULES, I1 (FR5.4) |
| FR18.4 | The figures gain two rows, on the review and on the results screen: "Average time blocked" and "Points to fix each defect". Each has a coffee shop example behind its "?". That makes seven rows. | Both screens show the same seven rows with the same explanations. | INC |
| FR18.5 | Average time blocked covers every card that got stuck, including those still stuck at the end. A card's time is the number of days that ended with it stuck. | It matches the example below. If no card got stuck, the row says so and does not show 0 days. | Q5, Q9 |
| FR18.6 | "Points to fix each defect" shows what a found defect takes to fix on average, fixed or not, and how many of those found were fixed. For example: "4.3 points (1 of 3 fixed)". The total spent on fixing stays in the balance report, where work at half speed counts in full. Its explanation says that a round only finds defects in cards it has tested. | Both parts match what happened in the round. If no defect was found, the row says so, and adds "yet: few cards tested" when fewer than half of the cards were tested. | INC, Q8, I1 (FR7.4), owner 2026-12-25 |
| FR18.7 | In Rounds 2 and 3 a card that waits for a dependency shows "Needs card 5" in a pile-up, and the pile-up's summary counts it. This is the reason given even when the next column is also full. | The reasons in the summary still add up to the pile. | INC, R-06 |
| FR18.8 | Each review has three questions, of which one is new: | The questions match `docs/increments.md`, word for word. | Q6 |
| | Round 1: "Pick a card that got stuck. What did everyone do while it was stuck?" replaces "Pick a card that waited. What was it waiting for?" | | |
| | Round 2: "When a card got stuck, who helped, and how soon?" replaces "Where did cards still pile up, and why there?" | | |
| | Round 3: "When something went wrong, what did the limits make you do differently?" replaces "How did it feel to stop starting new work?" | | |
| FR18.9 | Before Round 1 the game says that cards can get stuck, can need another card and can have defects, and that a different person has to test. Before each round it says who clears problems and fixes defects in that round. | Each fact is on screen before the round's first turn. | I1 (FR1.5) |
| FR18.10 | The headline and the charts keep their rules. A stuck card in "Doing" and a card in rework count as "Being worked on". | The bands still add up to the whole deck. | INC, A8 |

**Worked example for FR18.5**

| Card | Stuck from | Unstuck | Days that ended with it stuck |
|---|---|---|---|
| 9 | Day 3 | Day 7 | 4 |
| 12 | Day 5 | Day 5 | 0 |
| 14 | Day 9 | Still stuck after day 10 | 2 |

The average is (4 + 0 + 2) / 3 = **2.0 days**.

## Non-functional requirements

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| NFR15 | **Fairness.** What goes wrong, and what it costs, is the same in every round. Only the policy differs. | No rule refers to a round's number, and one shared set of numbers holds every cost. | PROJECT, INC |
| NFR16 | **The balance check still holds.** The checks from Increment 1 (NFR2 to NFR5, and NFR7) pass over 200 games with everything in this increment switched on. | All five pass. NFR7 now allows up to 5 of the 200 games in which Round 1 delivers nothing (owner, 2026-12-25). Rounds 2 and 3 always deliver at least one card. If one fails, only the numbers this increment adds may change: how many cards are affected, and what a problem or a defect costs. The owner is told. If it still fails, that is a finding to discuss before going on. | INC, PROJECT, R-04 |
| NFR17 | **The question is answered honestly.** For each round, the balance check reports the typical time blocked, points spent on defects, defects found and fixed, and cards held up by a dependency. | The figures for all three rounds are shown to the owner. This informs, and is not a pass or fail line. | INC, R-03, R-08 |
| NFR18 | **Nothing else changed.** With problems, dependencies, defects and the different-person rule all switched off, the game gives the results saved before Increment 2. | All 200 saved games match. `saved-results.json` is not edited. | PROJECT, A9 |
| NFR19 | **The game never locks up.** While a card is unfinished, some allowed moves can still finish it. | From any position reached in 200 games of random allowed moves, in every round, every unfinished card can be finished when the round is given enough extra days. | Q1, Q2 |
| NFR20 | **The players meet it.** At least one card gets stuck in every round of every game, on a problem or a dependency. | True in all 200 automatic games. | INC (the question needs it), owner 2026-12-25 |
| NFR21 | **Runs from disk.** The game still opens by double-clicking `index.html`, with no network, server, build step, install or added library. | It plays from start to finish that way. | PROJECT |
| NFR22 | **Fits the owner's window.** | At 940 by 640 pixels nothing scrolls sideways and no label is cut off. A card on the board is no taller than it is now. | I2 (NFR12), FEEDBACK |
| NFR23 | **Readable.** | Text has a contrast of at least 4.5 to 1, each state can be told apart without colour, and everything new that can be clicked works from the keyboard wherever the board does now. | I2 (NFR13) |
| NFR24 | **Does it feel like real work?** After playing, the owner answers three questions. Did the problems and defects feel real? Did limits help the team recover, and what on the screen shows it? Were the new labels easy to read? | All three answers are written down. A "no" or "partly" goes into `docs/feedback.md`. | INC, PROJECT |

## Changes to earlier requirements

| Earlier requirement | What changes |
|---|---|
| I1 FR4.2: anyone with no card in progress is given one at once | Now anyone with no **workable** card, after the steps in FR15.2 (FR15.1) |
| I1 FR6.2: the automatic players' list of habits | Replaced by FR15.3. The chance of hopping (I1 FR6.4) still comes first |
| I1 FR7.1 and I2 FR9.2, FR12.4: five figures | Seven figures (FR18.4) |
| I2 FR9.4: the questions for the group | One changes in each round (FR18.8) |
| I2 NFR10: the rules do not change | Replaced by NFR18 |

## Constraints

- Plain HTML, CSS and JavaScript, with no packages. (PROJECT)
- Rules stay in the engine, words and figures in the view, and drawing in the page. (PROJECT)
- Tests come before code, and all randomness comes from the seed. (PROJECT)
- No text is typed by the player, so none needs checking. (I1)

## Assumptions

- **A1:** "about 1 in 5" and "about 3" become exact numbers, 5 and 3. An exact number means no game is unusually lucky or unlucky. A card can have more than one of them.
- **A2:** "partway" is halfway, so there is always some work done before the surprise and some left after it.
- **A4:** the cost stops growing once the defect is found, because the scope says it depends on how late it is *found*.
- **A5:** the builder may clear a problem in Test, because that is not testing their own work.
- **A6:** messages use the place where the game already shows them. No new window opens.
- **A8:** in Increment 2, "Being worked on" already means "in Doing, even if nobody touched it".
- A3 and A7 are no longer assumptions. The owner answered them (Q10, Q9).
- **A9:** a switch that turns the new rules off exists for tests only. Players do not see it.

## Out of scope

Urgent work, value decay, predictions, following one card, drawn faces, new colours, sick days, a Code Review column, the RPG theme, testing a card again after a fix, and defects found anywhere but in Test. (INC)

## Open questions

- Do 5 problems at 3 points and 5 defects at 2 to 6 points keep the balance? The balance check answers this during the build (NFR16).
- How are the affected cards spread through the deck, so that players meet them in the first days? Functional design decides (NFR20).
