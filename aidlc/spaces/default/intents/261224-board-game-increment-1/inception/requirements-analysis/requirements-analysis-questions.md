# Requirements Analysis Questions

## Q1. [Product owner] How should cards that are not finished when a round ends count in average cycle time?

Cycle time is the number of days from when a card is started to when it is done. A round lasts about 8 days, so some cards will still be in progress. If the average uses finished cards only, a round that leaves many old cards stuck can look better than it was. Your documents do not say which to use.

A. Average the finished cards only, and show "started but not finished" beside it with the average age of those cards (recommended: standard meaning of cycle time, and nothing is hidden)
B. Include unfinished cards in the average, using their age so far
C. Keep each round going until every card is done, then compare
D. Average the finished cards only, and show nothing about the rest
X. Other (please specify)

[Answer]: A. Average the finished cards only, and show "started but not finished" beside it with the average age of those cards

## Q2. [Product owner] What do you do in Round 1, when the system assigns the work?

`docs/game-rules.md` says "The system assigns it, and the facilitator plays the manager". Facilitator controls are planned for Increment 4, so this version needs a simpler answer.

A. The system assigns every card; you play a team member who works on what they are given and cannot choose another card (recommended: you feel being pushed)
B. You play the manager and drag cards onto people
C. You only watch Round 1 play itself
X. Other (please specify)

[Answer]: A. The system assigns every card; you play a team member who works on what they are given and cannot choose another card

## Q3. [Product owner] How should a day work when you are "playing as" people?

Each of the 4 people takes one turn a day. This decides how many turns you take in a round of about 8 days.

A. Play as anyone you like each day, one or several; when you end the day, everyone you did not play takes their turn automatically (recommended)
B. Pick one person for the whole round; the other three are always automatic
C. You play all four people every day; automatic play is only for the 200-game check
X. Other (please specify)

[Answer]: A. Play as anyone you like each day, one or several; when you end the day, everyone you did not play takes their turn automatically

## Q4. [Product owner] What exactly must the 200-game check show?

`docs/increments.md` says "typical result", "far too low", "far too high" and "do worse" without defining them. They need a clear pass or fail line before any tuning starts.

A. "Typical" is the middle value (median) of the 200 games. Far too low means a limit of 1 in every column, and it must deliver fewer cards than the sensible limits. Far too high means limits that can never be reached, and they must give a longer cycle time than the sensible limits (recommended)
B. The same, but both bad settings must be worse on cards delivered and on cycle time
C. The same as A, but using the average instead of the middle value
X. Other (please specify)

[Answer]: A. "Typical" is the middle value (median) of the 200 games. Far too low means a limit of 1 in every column, and it must deliver fewer cards than the sensible limits. Far too high means limits that can never be reached, and they must give a longer cycle time than the sensible limits

## Consolidated Summary Confirmation

- **Cycle time (Q1):** the average covers finished cards only. "Started but not finished" is shown beside it, with the average age of those cards.
- **Round 1 (Q2, Q5):** the system assigns every card. You play a team member who cannot choose another one. Anyone idle is given a card at once, from the next batch if the current phase has none left. Cards show their batch number.
- **A day (Q3, Q7):** play as one or several people. Drag to pull (free), click to work or help, pass, or end the day. Everyone you did not play then takes their turn automatically. Leftover capacity of a person you played is lost.
- **200-game check (Q4):** it compares middle values. A limit of 1 everywhere must deliver fewer cards than sensible limits. Limits that can never be reached must give a longer cycle time.
- **Automatic players, Rounds 2 and 3, in this order (Q6):** keep working on a card they have; pull a waiting card in their own specialty; start new work from the backlog; help someone; pass. Anyone can start new work. With an unfinished card, each day they have a set chance (about 1 in 4 to begin with) of picking up another one too. This is the same in both rounds. The 200 games are also run with this turned off, and both results are shown.
- **Same work and same luck (Q8):** all three rounds of a game use the same cards and the same daily capacity for each person.
- **Measuring (Q8):** same-day work counts as 1 day; switching time counts as not busy; every game must deliver at least one card in every round at the sensible limits; you answer three "is it visible?" questions after playing.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct

## Q5. [Product owner] In Round 1, what happens when a phase has no cards left to hand out?

A. Idle people start the next batch
B. Idle people wait until the current batch is done
X. Other (please specify)

[Answer]: A. Idle people start the next batch, and cards show their batch number

## Q6. [Product owner] Who can start new work, and do automatic players juggle cards?

A. Anyone can start new work, and automatic players stay on one card until its work in that column is finished
B. Anyone can start new work, and in Rounds 2 and 3 people sometimes hop to another card to stay busy, by a set daily chance; the balance check is also run with this turned off
C. Only the analyst can start new work
X. Other (please specify)

[Answer]: B. In the owner's words: "I want this to realistically simulate a work environment where possible. In my mind anyone can start new work (and will when they "feel" idle), and people will also generally hop around different tasks in order to "stay busy"."

## Q7. [Product owner] How does your turn work?

A. Pick a person; drag to pull for free; click a card to work on it as much as possible, or to help; switch person, pass, or end the day. Unfinished cards stay with the person. Leftover capacity of a person you played is lost. In Round 1 you only click.
B. Something else (say what)
X. Other (please specify)

[Answer]: A. "That works for POC"

## Q8. [Product owner] Are these measuring rules right?

- A batch enters the next phase only when all its work in the current phase is finished. Other batches do not hold it up.
- A card started and finished on the same day took 1 day. An unfinished card's age is counted the same way, up to the last day.
- "Busy" counts capacity spent on cards, even at half speed. Capacity lost to switching counts as not busy.
- Limits that can never be reached make Round 3 the same as Round 2, so that check overlaps the Round 2 comparison. It is kept, knowingly.
- At the sensible limits, each of the 200 games must deliver at least one card in every round.
- Each person gets the same daily capacity in all three rounds.
- After playing, the owner answers three questions: can you say why Round 3 went better, does the end screen make it obvious, and were the pile-ups obvious on the board?

A. All right
B. Some need changing (say which)
X. Other (please specify)

[Answer]: A. "They're good enough to start"

