# Requirements: Increment 7, find the limits yourself

## Intent analysis

This increment answers one question: **can players find out for themselves which limits work?**

Until now the game chose the limits, 2, 3 and 2, and explained why they are good. Players see that limits help, but they have to take our word for which ones. In this increment they choose, guess what will happen, see the result, and try other limits. Badly chosen limits give bad results, so Round 3 can now lose. If it does, the game says so.

Sources used below: **INC** = `docs/increments.md`, Increment 7. **RULES** = `docs/game-rules.md`. **PROJECT** = `project.md`. **Q1** to **Q4** = the answers in `requirements-analysis-questions.md`. **R-01** to **R-05** = the review points. The owner approved with fixes for all but R-03, which stays as it is. **TRIAL** = the trial of 216 sets of limits over 200 automatic games, 2026-12-26. **A1** to **A3** and **A5** to **A8** = assumptions below. **I1** to **I6** = the requirements of Increments 1 to 6.

The numbers carry on from Increment 6 (FR27, NFR47), because the code refers to those. Earlier requirements still apply, except where "Changes to earlier requirements" says otherwise.

**Words used here**

| Word | Meaning |
|---|---|
| Limit | The most cards a column may hold, "Doing" and "Ready" together. (I1) |
| Set of limits | One limit each for Analysis, Dev and Test. Written as 2 / 3 / 2. |
| Suggested range | 1 or 2 cards per specialist: Analysis 1 to 2, Dev 2 to 4, Test 1 to 2. |
| Played by itself | Every person takes the automatic turn that simulated teammates take. |
| Typical | The median over the same 200 games, with seeds 1 to 200. |

## Functional requirements

### FR28: The team chooses the limits for Round 3

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR28.1 | The introduction to Round 3 has a choice for each of Analysis, Dev and Test, from 1 to 6. Nothing is chosen at first. | Three choices, each with 1 to 6, all empty in every new game. | Q1 |
| FR28.2 | A hint stands beside them: "You have 1 analyst, 2 developers and 1 tester. Many teams start with 1 or 2 cards per specialist." The text "Why these limits?" goes. The introduction itself says: "People still choose their own work, but each column has room for only a few cards, and your team decides how many. When a column is full, finish a card, help someone or pass." | Both texts are there, word for word, and the numbers match the team. No text names 2 / 3 / 2, or says which limits are best. | Q1, A1, R-02 |
| FR28.3 | Round 3 starts only when all three are chosen. | Pressing "Start the round" too early names what is missing, such as "Choose a limit for Dev and Test first.", moves the focus to the first empty one, and starts nothing. | Q1 |
| FR28.4 | Round 3 is played with the chosen limits, by players and simulated teammates alike. | The limits on the board, in refusals and in the automatic turns are the chosen ones. | RULES, PROJECT |
| FR28.5 | The review of Round 3 and the results screen show which limits were used, such as "Limits: Analysis 2, Dev 3, Test 2". If they were changed, both sets are shown with the day, such as "From day 5: Analysis 2, Dev 4, Test 2". | The text matches the round. | INC |

### FR29: Changing the limits during the round

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR29.1 | On the board in Round 3, a "Change limits" button opens the same three choices, filled in with today's limits. The player confirms or cancels. | Rounds 1 and 2 have no such button. Cancelling changes nothing. | INC, RULES |
| FR29.2 | The limits can be changed once a round. All three may change at the same time. | After a change the button is off and says "Limits changed". Cancelling, or confirming the same limits, does not use up the change. | RULES |
| FR29.3 | A change counts at once, and costs no points and no turn. | The next move follows the new limits. Everyone's points are the same before and after. | A2 |
| FR29.4 | If a column holds more cards than its new limit, the cards stay. Nothing new comes in until there is room. | No card moves because of a change. The column shows, for example, "4 of 2, full", and refuses new cards until it holds fewer than 2. | A3 |
| FR29.5 | Opening the choices stops the simulation, as any other action by the player does. | It is off, and no card moves while the choices are open. | I1 (FR3.11) |

### FR30: Predictions

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR30.1 | The introductions to Rounds 2 and 3 ask: "How much value will the team deliver, compared with last round?" with "More", "About the same" and "Less". | Round 1 does not ask. Nothing is chosen at first. | Q3 |
| FR30.2 | The round starts only when a guess is made. | Pressing "Start the round" without one says "Make a guess first.", and starts nothing. In Round 3 the limits come first, then the guess. | Q4 |
| FR30.3 | "About the same" means a difference of 2 coins or less, and the screen says so. It compares the values as shown, with one decimal. | A shown difference of exactly 2.0 counts as about the same. 2.1 is more or less. | TRIAL, A5, R-05 |
| FR30.4 | The review of Rounds 2 and 3 shows the guess beside what happened, near the top. For example: "You guessed: more. It was more: 21.8 coins, against 7.8 in Round 1." | All nine combinations of guess and result read correctly. | Q3 |
| FR30.5 | A guess is never scored, and never changes the game. | No text says right, wrong or points. The same moves give the same results whatever the guess. | Q3 |

### FR31: "What if?"

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR31.1 | The results screen has a part called "What if you had chosen other limits?", with the three choices and a "Try these limits" button. | It is below the comparison of the rounds. Trying too early names what is missing, as in FR28.3. | INC |
| FR31.2 | Each try plays Round 3 by itself with those limits, once with the cards of this game, and once for each of the 200 other games. The same limits again are played with a new set of cards instead. | The figures match the engine's automatic play. | Q2 |
| FR31.3 | Each try adds a row to a table: the limits, then the value, the cards finished and the time per card, for "One game" and for "Typical of 200 games". The names of the figures and their explanations are those of the comparison table above. | Every figure matches FR31.2. Typical figures are medians. The three names are the same in both tables, and each explanation can be opened here too. | Q2, A6, R-04 |
| FR31.4 | Two rows are there from the start: the limits the team used, and "No limits". | Both are played by themselves, like every try. After a change during the round, the row uses the last limits and is called "Your limits after the change", because it plays them for all 10 days. Otherwise it is "Your limits". | A6, A7, R-04 |
| FR31.5 | A line above the table says that all rows are played by the simulation, so the team's own result above can differ, and that the same limits again are played with new cards. | It is there. | A7 |
| FR31.6 | A new try goes at the bottom, and is marked as the latest. Trying the same limits again adds a row with new cards, such as "2 / 3 / 2, new cards 1". | The typical figures of both rows are the same. The first new set of cards is the same for all limits, and so is each one after it. A new game clears the table. | A6, the owner after playing (2026-12-27) |
| FR31.7 | Screen readers hear the result of a try. | The result is announced in one sentence with the limits and both values. | I5 |

### FR32: An honest result

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR32.1 | When Round 3 delivered over 2 coins less than Round 2, the text under the headline says so: "Round 3 delivered less than Round 2 this time: 16.9 coins instead of 21.8. Would other limits do better? Try some below." | It shows exactly when the review of Round 3 says "less" (FR30.3), also when Round 3 beat Round 1. It does not claim that the limits were the cause. | INC, R-01 |

## Non-functional requirements

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| NFR48 | **Fairness.** Limits work the same whoever chose them. No rule rewards the suggested range or refers to a round's number. | A game with 2 / 3 / 2 chosen gives the same results as Increment 6 gave with those limits built in. | PROJECT |
| NFR49 | **The balance check still holds.** All earlier balance checks pass, with 2 / 3 / 2 as the limits of Round 3. | They pass unchanged. | PROJECT |
| NFR50 | **The hint is true.** Over 200 games, every set in the suggested range typically delivers more value than Round 2. | All 12 sets do. In the trial they delivered 23.8 to 26.0 coins, against 21.8. | TRIAL, Q1 |
| NFR51 | **The choice matters.** Over 200 games, 6 / 6 / 1 typically delivers less value than Round 2. | It does. In the trial it delivered 16.9 coins. | TRIAL, RULES |
| NFR52 | **A try is quick.** | On the owner's computer, a try shows its row within 1 second. | INC |
| NFR53 | **Nothing else changed.** | All 200 saved games of Increments 1 to 6 match, and no file with saved results is edited. | PROJECT |
| NFR54 | **The game never locks up,** whatever the limits, also after a change during the round. | The random-moves test passes with limits from 1 to 6 and with a change at a random moment. | I3 (NFR19) |
| NFR55 | **Runs from disk.** No network, server, build step, install or added library. | It plays from start to finish by double-clicking `index.html`. | PROJECT |
| NFR56 | **Fits and can be read.** | At 940 by 640 pixels nothing scrolls sideways and no text is cut off. Text has a contrast of at least 4.5 to 1. Every choice works with the keyboard and has a label. | I5 (NFR36, NFR37) |
| NFR57 | **Does it make the point?** After playing, the owner answers: could you find out for yourself which limits work? Was anything wrong or hard to read? | Both answers are written down. A "no" or "partly" goes into `docs/feedback.md`. | INC, PROJECT |

## Changes to earlier requirements

| Earlier requirement | What changes |
|---|---|
| I1 FR4.5: Round 3 has limits of 2, 3 and 2, with the reason for them | The team chooses, a hint replaces the reason, and the introduction names no numbers (FR28.1, FR28.2) |
| I1 FR5.6: no column ever holds more than its limit | It may after the limits are lowered, until enough cards leave (FR29.4) |
| I4 FR22.8 and FR22.9: the headline compares Rounds 1 and 3 | It stays, and a sentence is added when Round 3 did worse than Round 2 (FR32.1) |

## Constraints

- Plain HTML, CSS and JavaScript, with no packages. (PROJECT)
- Rules stay in the engine, words and figures in the view, and drawing in the page. (PROJECT)
- Tests come before code, and all randomness comes from the seed. (PROJECT)
- Players choose from lists and buttons. They type nothing, so no text needs checking. (PROJECT)

## Assumptions

- **A1:** explaining why 2, 3 and 2 are good would give the answer away. The owner asked for that text when the game dictated the limits (2026-12-24), and now it no longer does.
- **A2:** agreeing on another limit takes a team a moment, not a day of work.
- **A3:** a real team that lowers a limit finishes what it has first.
- A4 is no longer an assumption. The owner answered it (Q4).
- **A5:** with 2 coins, automatic games with 2 / 3 / 2 come out as "more" than Round 2 in 147 of 200 games, "about the same" in 49 and "less" in 4. With 6 / 6 / 6 most are "about the same" (150).
- **A6:** value, cards finished and time per card are the three figures that show both sides: very low limits are quick but finish little. Eleven rows a try would hide that.
- **A7:** comparing a hand-played round with an automatic one would mix the limits with the players' skill. So every row is played the same way.
- **A8:** the limits chosen are not kept for the next game. Saving comes later, if at all.

## Out of scope

Predicting a number, typing a reason, replaying a round by hand, limits in Rounds 1 and 2, other team sizes, saving results, new review questions, and telling players which limits are best. (INC)

## Open questions

- Where do the choices go on the board and the introduction, so that nothing scrolls sideways? Functional Design decides.
- How does the table stay readable after many tries? Functional Design decides.
