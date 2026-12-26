# Functional specification: when plans change

How the rules in `rules.md` play out, step by step. It is built on `requirements.md`. There is no list of units or components in this plan, so the existing split stays: rules in the engine, words in the view, drawing in the page.

## A card's life

```mermaid
stateDiagram-v2
    [*] --> Backlog: day 1, or day 4 for the urgent card
    Backlog --> InProgress: taken or handed out
    InProgress --> Done: tested, and any defect fixed
    Backlog --> Dropped: unwanted on day 6
    InProgress --> Dropped: unwanted on day 6
    Done --> [*]: keeps what it earned
    Dropped --> [*]: earns nothing
```

In words: "In progress" stands for everything between the backlog and Done, as built in Increment 3. New are the late start of the urgent card, and one more way to end: a card that is not done can be dropped on day 6.

## Workflow 1: a day starts

1. Give everyone their capacity for the day.
2. **Day 4:** the urgent card goes to the top of the backlog. In Round 1 the analyst gets it at once (BR13.1).
3. **Day 6:** each unwanted card that is not done leaves the board (BR15.1). Add up the wasted work.
4. Charge everyone for the extra cards they hold.
5. Round 1: hand out cards (Workflow 2).
6. Keep what happened in steps 2 and 3 for the message of the day.

## Workflow 2: handing out cards in Round 1

This comes before the steps of Increment 3, each time cards are handed out and each time the urgent card finishes a column:

1. If the urgent card has finished Analysis or Dev, give it to the specialist for its next column (BR13.1), and charge them for an extra card (BR13.2).
2. Leave out everyone who holds the urgent card (BR13.4).
3. Hand out the other cards as before, without the urgent card and the dropped cards in the groups (BR13.5, BR15.5).

If the specialist's day has ended, they still get it. They work on it tomorrow.

**Example: the urgent card in Round 1**

| When | What happens |
|---|---|
| Day 4 starts | Amir holds Card 17. They get the urgent card too, and pay a point |
| Day 4, Amir | Finishes its Analysis. Priya holds two cards and Sam one, so Sam gets it and pays a point |
| Day 4, Sam | Works on it and leaves Card 10 where it is |
| Day 5, Sam | It gets a problem halfway. Sam clears that at once, and gets no new card |
| Day 6, Sam | Finishes it. Tess gets it, and drops Card 5 |

## Workflow 3: acting on a card

In Round 1 the urgent card is first in its holder's order of work, before the order of Increment 3 (BR13.3). One order serves both uses, so they can never disagree:

- Automatic players act on the first card in it.
- The player is refused any other card while they hold the urgent one, whatever kind of work it needs. Nothing changes when it is refused.

All capacity spent in step 8 is also added to the card, for the wasted work.

## Workflow 4: an automatic turn in Rounds 2 and 3

The habits of Increment 3 with three additions, in **bold**:

1. Clear an older problem on a card they hold.
2. Work on a card they hold, or fix its defect.
3. **Take the urgent card, from the backlog or wherever it waits. A developer also takes its defect (BR14.1).**
4. Take waiting work in their specialty, and then a card that the tester may not test.
5. Start a card from the backlog, **the most valuable first (BR11.4)**.
6. Clear a problem of today on a card they hold.
7. Help: **the urgent card first (BR14.2)**, then as before.
8. Pass.

Someone who hops today starts with steps 3 to 5.

**Example: the urgent card in Rounds 2 and 3**

| | Round 2 | Round 3 |
|---|---|---|
| Day 4 | It is in the backlog. Everyone finishes what they hold first | The same, but people hold fewer cards, so somebody is free sooner |
| Analysis is full | Never | It waits. A free person helps to make room |
| After Analysis | The next free person takes it | The same, if Dev has room |

Whether Round 3 is really quicker is for the balance check to say (NFR27).

## Workflow 5: a round ends

1. Work out the value from the done cards (BR11.3).
2. Work out the days for the urgent card, or none (BR16.1).
3. Work out the wasted work from the dropped cards (BR15.4).
4. Work out the older figures (BR16.2).

**Example: what a round earned**

| Card | Starting worth | Done on | Earned |
|---|---|---|---|
| 2 | 3 | Day 5 | 2.40 |
| 7 | 1 | Day 6 | 0.75 |
| Urgent card | 6 | Day 7 | 2.40 |
| 12, unwanted | 2 | Day 4 | 1.70 |
| **Total** | | | **7.25, shown as 7.3** |

## Why the game still cannot lock up

| Danger | Why it cannot happen |
|---|---|
| A card waits for one that has left | A card that others need is never unwanted (BR10.3) |
| A group in Round 1 waits for one that has left | The group goes on without it (BR15.5) |
| In Round 1 the holder of the urgent card can do nothing with it | It needs no other card, so there is always work, a problem or a defect to act on (BR12.2) |
| In Round 1 the tester built it | Developers get it for Dev, and the tester for Test (BR13.1) |
| In Round 3 it can never get in | Every other card can still be finished, so room comes free |

The random-play test checks this (NFR29).

## Entities (derived from entities.md)

```mermaid
erDiagram
    SETUP ||--|{ CARD : describes
    ROUND ||--o{ CARD : "has on the board"
    ROUND ||--o{ CARD : "has dropped"
    ROUND ||--o| DAYNEWS : announces
    ROUND ||--o| ROUNDRESULT : "ends with"
    PERSON |o--o{ CARD : holds
```

In words: a setup describes 25 cards. A round has cards on the board and up to 3 dropped cards, may have news today, and ends with one result. A person holds any number of cards on the board.

## Rules (derived from rules.md)

| Situation | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Which card is started first | Card order | The most valuable | The most valuable |
| Urgent request arrives | The specialist drops everything | The next free person takes it | The same, if there is room |
| Between columns | The next specialist drops everything | The next free person takes it | The same, if there is room |
| Cards become unwanted | They leave, and the work is wasted | The same | The same |

## Checking it (Standard test strategy)

| What | How |
|---|---|
| Each rule | At least one test, written first. Refusals also check that nothing changed |
| Old behaviour (NFR28) | The results and daily records of 200 games are saved from Increment 3 before any code changes. They must match with the new rules off. The older 200 saved games must match too |
| Balance (NFR26, NFR27) | The 200 automatic games with the new rules on, and a report per round |
| No lock-ups (NFR29) | The random-play test of Increment 3, with the new rules on |
| Fairness (NFR25) | Rounds 2 and 3 give the same result with limits that are never reached |

The switch that turns the new rules off is for tests only. No button or address in the page reaches it.

## Decisions

| Decision | Instead of | Why |
|---|---|---|
| Dropped cards move to a list of their own | A sixth place on the board called "dropped" | Everything that counts cards on the board stays as it is |
| Value is counted in whole hundredths of a coin | Decimal fractions | Adding them never gives 7.249999 |
| The urgent card is number 25 inside, and never shows it | A name instead of a number | Every rule that finds a card by number keeps working |
| Unwanted cards are drawn before play and kept out of what the screens receive | Drawn on day 6 | All rounds share one draw, and nothing can give them away |
| The simulation waits 4 seconds for this news | The usual speed | At "Fast" a message is gone in 0.2 seconds, and this is the lesson of the round |
