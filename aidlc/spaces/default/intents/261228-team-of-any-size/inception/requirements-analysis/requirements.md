# Requirements: Increment 8, a team of any size

## Intent analysis

This increment answers one question: **can a facilitator set up and lead a game for a team of any size?**

Until now the team was always the same four people. In a training class, the facilitator needs a team that matches the group, with people's own names on the board, and a way to lead the discussion: ask first, show the figures after, and keep an eye on the time. Everyone still shares one computer. Joining from different computers is Increment 9, and it needs all of this too.

Sources used below: **INC** = `docs/increments.md`, Increment 8. **RULES** = `docs/game-rules.md`. **PROJECT** = `project.md`. **Q1** to **Q3** = the answers in `requirements-analysis-questions.md`. **TRIAL** = the trial below. **A1** to **A9** = assumptions below. **R-01** to **R-09** = the review points. The owner approved with fixes for all nine. **I1** to **I7** = the requirements of Increments 1 to 7. **PLAY** = what the owner asked for on 2026-12-27, after seeing the build.

The numbers carry on from Increment 7 (FR32, NFR57), because the code refers to those. Earlier requirements still apply, except where "Changes to earlier requirements" says otherwise.

**Words used here**

| Word | Meaning |
|---|---|
| Facilitator | Whoever leads the session. The game does not need to know who that is. |
| Ready-made name | The name the game gives someone when nobody types one. |
| Suggested range | 1 or 2 cards per specialist, for each column. (I7) |
| Typical | The median over the same games, played by the simulation. |

**The trial (2026-12-27).** Each size played 60 to 200 automatic games on a changed copy of the rules, with 6 cards per person. Round 3 was played with every set of limits in the suggested range. The values are typical, in coins.

| People | Analysts, developers, testers | Cards | Round 1 | Round 2 | Round 3, worst to best suggested limits | Round 3, far too high for Analysis and Dev, 1 for Test |
|---|---|---|---|---|---|---|
| 2 | 1 for both Analysis and Test, 1 developer | 12 | 4.8 | 9.3 | 9.9 to 11.1 | 7.7 |
| 3 | 1, 1, 1 | 18 | 6.0 | 14.5 | 15.1 to 18.0 | 13.8 |
| 4 | 1, 2, 1 | 24 | 7.8 | 21.8 | 23.8 to 26.0 | 16.9 |
| 5 | 1, 3, 1 | 30 | 9.1 | 26.8 | 28.9 to 33.2 | 23.3 |
| 6 | 1, 3, 2 | 36 | 10.4 | 32.0 | 38.6 to 39.3 | 30.7 |
| 7 | 2, 3, 2 | 42 | 10.6 | 38.2 | 42.4 to 45.0 | 37.8 |
| 8 | 2, 4, 2 | 48 | 12.3 | 46.0 | 48.8 to 52.1 | 41.5 |
| 9 | 2, 5, 2 | 54 | 12.5 | 50.6 | 52.8 to 58.5 | 45.0 |
| 10 | 2, 5, 3 | 60 | 14.5 | 57.7 | 62.8 to 65.9 | 52.1 |
| 11 | 3, 5, 3 | 66 | 15.2 | 62.3 | 67.0 to 70.5 | 56.1 |
| 12 | 3, 6, 3 | 72 | 15.4 | 71.2 | 72.5 to 77.3 | 58.5 |

At every size, every set in the suggested range beat Round 2. No game of Round 1 ended with nothing delivered. A try of 200 games with 12 people took about 0.7 seconds, with several running side by side.

## Functional requirements

### FR33: Setting up the team

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR33.1 | A new game starts with a screen to set up the team: how many people play, from 2 to 12, and a name and role for each. It starts at 4 people. | The screen comes before the introduction to Round 1. Every number from 2 to 12 can be chosen, and nothing else. | Q1 |
| FR33.2 | The roles follow from the number, as in the trial table. They are shown and cannot be changed. The boxes list the analysts first, then the developers, then the testers, and that is also the order in which people act. | All 11 mixes match the table, in this order. | Q1, TRIAL, R-07 |
| FR33.3 | Every person has a box for a name, filled in with a ready-made one. An empty box, or one with only spaces, gives the ready-made name back. | The 12 ready-made names all differ. The first 4 people of a team of 4 are Amir, Priya, Sam and Tess, as now. | Q1, A1 |
| FR33.4 | A name has at most 14 characters, and spaces at either end are dropped. Two people cannot have the same name, whatever the capitals. | Starting with a double name says so, such as "Two people are called Sam. Change one of them.", moves to the second one, and starts nothing. | A2 |
| FR33.5 | Changing the number keeps the names already typed. | Going from 6 to 4 and back to 6 shows the same six names. | A3 |
| FR33.6 | "New game" and "Play a new game" open this screen, filled in with the last team. | The same team can start again with one click. | A3 |
| FR33.7 | When the screen is opened during a game, "Back to the game" returns to it with any corrected names. Everything else is as it was, also a review that is open and its timer. The number of people stays as it was, because changing it takes a new game. | A corrected name shows everywhere, also in what already happened. The board, the day and the figures are the same as before. Double names are refused as in FR33.4. | A4, R-06 |
| FR33.8 | Names are used wherever the game names a person: on the board, in messages, in reviews and for screen readers. | No ready-made name appears once another was typed. | Q1 |

### FR34: A game for that team

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR34.1 | The deck has 6 cards per person. | 12 cards for 2 people, 24 for 4 and 72 for 12. | INC, TRIAL |
| FR34.2 | What can go wrong or change grows with the deck, at the same shares as now: problems, hidden defects, cards that stress can spoil, cards that need another card, and unwanted cards. There is still one urgent request, worth 6 coins. | The numbers are those for 24 cards times the size of the deck. Halves round up. Of the cards that stress can spoil there are 2 for each hidden defect, which is at most 1 card away from the exact share. The last batch of Round 1 is smaller when the deck does not divide by 4, as with 18 cards. | TRIAL, A5, R-03 |
| FR34.3 | Someone with two specialties works at full speed in both, and all rules and habits for a specialist hold for them in both. Only teams of 2 have such a person. | In a team of 2, that person is offered Analysis and Test work first and does both at full speed. | RULES, TRIAL |
| FR34.4 | The rest of the rules stay as they are for every size: points a day, switching, batches of 4, helping, testing by someone else, and turns. Anyone can be played each day, and the simulation plays the rest. | No rule but those of FR34 refers to the size of the team. | Q3, PROJECT |
| FR34.5 | The highest limit that can be chosen is 3 cards per developer, and at least 6. | 1 to 6 for teams up to 4, 1 to 9 for teams of 5 to 7, 1 to 12 for 8, 1 to 15 for 9 to 11, and 1 to 18 for 12. At every size it is above the suggested range. | TRIAL, R-02 |
| FR34.6 | The hint before Round 3 names the team that plays, such as "You have 3 analysts, 6 developers and 3 testers." For a team of 2 it says "You have 1 person for Analysis and Test, and 1 developer." It goes on with "Many teams start with 1 or 2 cards per specialist.", but for a team of 3 with "Many teams start with 2 cards per specialist." | It matches all 11 mixes. | I7 (FR28.2), PLAY |
| FR34.7 | "About the same" means a difference of 1 coin or less for teams of 2 and 3, and 2 coins or less for larger ones. The screen says which. | The question, the review and the sentence under the headline use the same number (FR30.3, FR32.1). | TRIAL, A6 |
| FR34.8 | "What if?" plays with this team, both for one game and for the typical games. | The figures match the simulation for this size of team. | I7 (FR31) |
| FR34.9 | There are 12 drawn animals, so that everyone in a team of 12 has their own. | No two people in a game share an animal, and the 4 new ones have the same three moods. | I5 (FR24), RULES |

### FR35: Holding back the results

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR35.1 | Every review opens with a question for the group and no figures: "What do you think happened in this round, and why?" | Neither the table, the pile-up, the chart, the button with questions for the group, nor what became of the guess can be seen or is read out by a screen reader. | Q2, R-01 |
| FR35.2 | The group's own guess and limits are already shown, without the result, such as "You guessed: more." | After Round 1 there is no guess, and only Round 3 has limits. | Q2, I7 |
| FR35.3 | "Show the results" reveals everything at once. It cannot be undone, and the way on to the next round appears with it. | One click shows the whole review as it was in Increment 7, and the focus moves to it. | Q2, A7 |
| FR35.4 | The comparison after Round 3 is not held back. | It opens as it does now. | Q2, A7 |
| FR35.5 | When a round ends, the board only says that it is over, not how many cards were done. | The message has no figures. The cards themselves stay in view. | Q2, R-05 |

### FR36: A discussion timer

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR36.1 | Every review has a timer, before and after the results are shown. The facilitator picks 2, 3, 5 or 10 minutes and starts it. It is set to 5 at first. | It counts down in minutes and seconds, and stays right within 1 second, also when the page was in the background. | Q2 |
| FR36.2 | It can be paused, continued and set back. | Paused time does not count. | A8 |
| FR36.3 | When it runs out, it says "Time is up" in a way that stands out. It makes no sound, and changes nothing else. | Nothing is revealed and no screen changes by itself. | A8 |
| FR36.4 | Showing the results leaves the timer running. Leaving the review stops it, and the next review starts with the same number of minutes. | Both do. | A8 |
| FR36.5 | Screen readers hear the start, the last minute and the end, not every second. | Three announcements, no more. | I5 |

### FR37: Stacks of cards on the board

Only for teams of 5 or more. A smaller team keeps the board it has.

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR37.1 | In the backlog of Rounds 2 and 3 there is a stack for each starting value of 3, 2 and 1 coins, and one for cards that need another card first. In Round 1 there is a stack for each batch. | Every card in the backlog is in the stack where it belongs, or stands alone as FR37.3 says. | PLAY |
| FR37.2 | Waiting cards form a stack for each batch in Round 1. Done is one stack in every round. | The same. Waiting cards in Rounds 2 and 3 are not stacked. | PLAY |
| FR37.3 | The urgent card, a blocked card, a card with a defect and a card that someone holds are never in a stack. A stack has at least 2 cards. While the simulation shows a card, or a message says that another card needs it first, that card stands beside its stack. | A single card looks as it always did. | PLAY |
| FR37.4 | A stack says how many cards it has, what they have in common, and the coins that are left of those they started with. Done says the coins earned. | The figures are those of its cards. Coins fall from a stack too, at most 3 small ones for each stack. | PLAY, PROJECT |
| FR37.5 | The top card can be dragged straight off a stack in the backlog. A click opens a stack in its place, and another click closes it. It stays open until then, or until the round ends. | The card named on the stack is the one that moves. In an open stack every card works as it does without stacks. | PLAY |
| FR37.6 | Stacks change no rule and no result. | The rules do not know about them. | PROJECT |

### FR38: Only the key figures at first

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR38.1 | The review and the comparison show four figures: value delivered, average cycle time, percent busy, and started but not finished. | These four, in this order, and no others outside "More details". | PLAY |
| FR38.2 | The other seven figures are under "More details", which is closed every time the results are shown. So is the chart in the review, and the pile-ups and charts in the comparison. | One click shows them, and nothing was dropped. A note below the questions for the group names the closed figures that help to answer them. | PLAY |
| FR38.3 | The review still shows the worst pile-up. The comparison still shows the headline, its reason and "What if?". | They are outside "More details". | PLAY |

## Non-functional requirements

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| NFR58 | **A team of 4 plays exactly as before.** | All 200 saved games of Increments 1 to 7 match, and no file with saved results is edited. | PROJECT |
| NFR59 | **Fairness.** All rounds of a game use the same team, the same cards and the same costs. | The setup is equal in all three rounds, for every size. | PROJECT |
| NFR60 | **The lesson holds at every size.** For each size from 2 to 12, Round 2 typically delivers more value than Round 1, and Round 3 with the hint's limits more than Round 2. | Over at least 60 games for each size, the lowest, the middle and the highest suggested limits all give a higher typical value than Round 2. A single game may still say "about the same". | TRIAL, INC, R-02 |
| NFR61 | **Bad limits still lose at every size.** | The highest limits for Analysis and Dev with 1 for Test give a lower typical value than Round 2. | TRIAL, RULES, R-02 |
| NFR62 | **The game never locks up,** for any size and any limits. | The random-moves test passes for teams of 2, 3, 4, 7 and 12. | I7 (NFR54) |
| NFR63 | **Typed names are plain text.** | A name such as `<b>Al</b>` or `"]` shows exactly as typed and breaks nothing. | PROJECT |
| NFR64 | **Names stay in the page.** They are not stored or sent, and are gone when the page is closed. | No storage, cookie, address or network call is used. | PROJECT, A3 |
| NFR65 | **Fits and can be read with 12 people.** | At 1280 by 720 pixels, all 12 people, the messages and the top of every column are visible at once. At 940 by 640 pixels nothing scrolls sideways and no text is cut off, with names of 14 characters. Text is at least 12 pixels high and has a contrast of at least 4.5 to 1. | I5 (NFR36), A9 |
| NFR66 | **A try stays quick.** | On the owner's computer, a "What if?" try shows its row within 1 second, also for a team of 12. | I7 (NFR52), TRIAL |
| NFR67 | **Works with the keyboard and a screen reader.** | Every new choice, box and button has a label and works without a mouse. | I7 (NFR56) |
| NFR68 | **Runs from disk.** No network, server, build step, install or added library. | It plays from start to finish by double-clicking `index.html`. | PROJECT |
| NFR69 | **Does it do the job?** After playing, the owner answers: could you set up and lead a game for a class with this? Did a big team feel right to play and watch? Were 12 people, long names, the new animals and "Time is up" easy to see and read? | The answers are written down. A "no" or "partly" goes into `docs/feedback.md`. | INC, PROJECT, R-08 |
| NFR70 | **A big round does not drag.** Watching a round takes no more than 1.5 times as long with 12 people as with 4, at every speed of the simulation. | Measured for all four speeds. | R-08, RULES |

## Changes to earlier requirements

| Earlier requirement | What changes |
|---|---|
| I1 FR1.1: the team is always one analyst, two developers and one tester | It has 2 to 12 people (FR33.1, FR33.2). With 4 it is still this team. |
| I1 to I6: 24 cards, 5 problems, 5 defects, 3 cards that need another, 3 unwanted cards | They grow with the team (FR34.1, FR34.2). With 4 people nothing changes. |
| I2 FR9.2 and FR9.3, I7 FR30.4: a review shows its figures when it opens | It shows them after a click (FR35) |
| I5 FR24.1 and FR24.2: eight animals, four drawn for each game | Twelve animals, one for each person (FR34.9). A game with an old seed may show other animals than before, but its results stay the same. |
| I5 FR25.8: stressed days "out of 40" | Out of 10 for each person |
| I1 to I4: the message at the end of a round counts the cards | It only says that the round is over (FR35.5) |
| I2 FR9.2, FR10.4 and FR11.4, I4 FR22.5: all figures, pile-ups and charts in view | Four figures stay in view, and the rest is under "More details" (FR38) |
| I1 FR2.1: every card on the board | From 5 people on, cards that nobody works on can be in a stack, which shows them after a click (FR37) |
| I7 FR28.1: limits from 1 to 6 | Up to 3 cards per developer when that is more than 6 (FR34.5) |
| I7 FR30.3: "about the same" is 2 coins or less | 1 coin for teams of 2 and 3 (FR34.7) |

## Constraints

- Plain HTML, CSS and JavaScript, with no packages. (PROJECT)
- Rules stay in the engine, words and figures in the view, and drawing in the page. (PROJECT)
- Tests come before code, and all randomness comes from the seed. (PROJECT)
- The rules must not depend on there being one screen, so that Increment 9 can use them. (INC)

## Assumptions

- **A1:** ready-made names let someone try a big team quickly without typing 12 names.
- **A2:** 14 characters fit almost every first name, and keep the board readable. Two people called Sam can be "Sam K" and "Sam R". Messages name people, so equal names would confuse.
- **A3:** a class often plays twice with the same people. Keeping names only while the page is open avoids storing anything about them.
- **A4:** "New game" now leads to a screen instead of starting at once, so a wrong click should not cost a class its game.
- **A5:** one urgent request is easy to talk about at any size. In the trial, one was enough for the lesson to hold.
- **A6:** Round 3 gains about 1 to 2 coins in a team of 2, so with 2 coins nearly every result would be "about the same".
- **A7:** by the end of the Round 3 review the group has seen every figure, so a second reveal would add a click and no surprise.
- **A8:** a timer that acts by itself would take the lead away from the facilitator. Sounds were left out in Increment 5.
- **A9:** 1280 by 720 pixels is a common size for a projector in a classroom.

## Out of scope

Joining from different computers, time limits for moves, noticing who is inactive, a new way of taking turns, choosing each person's role, a game of two rounds, playing the manager in Round 1, changing the number of people during a game, choosing your own animal, saving teams or results, sounds, and stacks that get messier as they grow, which the owner keeps as an idea for later. (INC, Q2, Q3, PLAY)

## Open questions

- How do 12 people and 72 cards fit on the board? Functional Design decides.
- How does the simulation keep its pace with 12 people (NFR70)? Functional Design decides.
