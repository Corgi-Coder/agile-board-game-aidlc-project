# Functional specification: stress causes mistakes

How the rules in `rules.md` play out, step by step. It is built on `requirements.md`. The existing split stays: rules in the engine, words in the view, drawing in the page.

## A defect's life

```mermaid
stateDiagram-v2
    [*] --> Hidden: planned, from the start
    [*] --> Hidden: from stress, when Dev is finished
    Hidden --> Found: Test is finished
    Found --> Fixed: the last point is spent
    Hidden --> [*]: the round ends, or the card leaves the board
    Found --> [*]: the round ends, or the card leaves the board
    Fixed --> [*]
```

In words: only the start is new. A defect from stress begins when Dev is finished. After that both kinds are the same.

## Workflow 1: setting up a game

1. Draw everything as before.
2. With random numbers of their own, draw the 10 sensitive cards (BR18.1), and then whether the urgent card is sensitive (BR18.2).

## Workflow 2: a day starts

1. Give everyone their capacity, and change the plans on days 4 and 6, as before.
2. Charge everyone for the extra cards they hold, as before.
3. Round 1: hand out cards, as before. Each extra card costs a point.
4. Anyone who has no points left now gets 1 back (BR18.6).

## Workflow 3: working in Dev

1. Someone spends points on the Dev work of a card. If they are stressed at that moment, the card remembers them (BR18.4).
2. If the work is not finished, stop here. Someone can go on tomorrow, and the card still remembers.
3. If it is finished, a sensitive card with a stressed builder and no defect gets a hidden one (BR18.5).
4. Go on as before.

**The examples of the requirements**

| What happened on a sensitive card | Remembered | Result |
|---|---|---|
| Sam has held only this card all day, and does all the work | Nobody | No defect |
| Sam finishes one of two cards, and then works on this one the same day | Sam | Stress defect |
| Sam shows yesterday's stressed face in the morning, and then works on this one card only | Nobody | No defect |
| Sam does half with one card, and the rest tomorrow while switching | Sam | Stress defect |
| Sam finishes this card and then takes two others the same day | Nobody | No defect |
| Sam works calmly, and Priya helps while switching | Priya | Stress defect |
| Someone stressed only clears a problem on it | Nobody | No defect |

**Special cases**

- A card that goes back to "ready" in Analysis overnight had no work done on it, so nobody is remembered.
- A card that a helper takes over keeps everyone it remembers.
- A card that leaves the board before Dev is finished has no stress defect. One that leaves later keeps it and is counted.
- An urgent request makes its holder in Round 1 stressed when they already had a card. So it can cause mistakes in itself and in their other cards.

## Workflow 4: the end of a round

Count the defects from stress, on the board and among the cards that left (BR19.1). Show them in the new row (BR19.3).

## Entities (derived from entities.md)

```mermaid
erDiagram
    SETUP ||--|{ CARD : describes
    CARD ||--o| DEFECT : has
    CARD }o--o{ PERSON : "remembers as stressed"
    ROUND ||--o{ CARD : holds
    ROUND ||--o| ROUNDRESULT : "ends with"
```

In words: a setup describes 25 cards. A card has at most one defect and remembers any number of stressed builders. A round ends with one result.

## Rules (derived from rules.md)

| Situation | Every round |
|---|---|
| Which cards are sensitive | The same 10 cards, and perhaps the urgent card |
| Someone stressed does Dev work on one | A hidden defect when Dev is finished |
| Someone stressed does anything else | Nothing |
| All points would go to switching | 1 point stays |

## What it does to the game

From a trial of these exact rules in a copy of the game, over 200 automatic games. The first four rows show the typical game.

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Value without the rule | 8.7 coins | 22.7 coins | 26.4 coins |
| Value with the rule | 7.8 coins | 21.8 coins | 26.0 coins |
| Mistakes made under stress | 3 | 2 | 1 |
| Of those, found by testing | 1 | 2 | 1 |
| Games without any such mistake | 4 of 200 | 33 of 200 | 71 of 200 |
| Games where testing found none, so no message named anyone | 68 of 200 | 39 of 200 | 73 of 200 |

- Every balance check passes with 10 sensitive cards, so "3 in 5" stays (NFR41).
- Round 3 earned more than Round 1 in all 200 games, and more than Round 2 in 171.
- Round 1 made more of these mistakes than Round 3 in 161 games, and fewer in 21.
- **The effect is real but small:** about 1 coin in Rounds 1 and 2, and less than half a coin in Round 3.

## Checking it (Standard test strategy)

| What | How |
|---|---|
| Each rule | At least one test, written first. Each example above is a test |
| Old behaviour (NFR43) | The results of 200 games are saved from Increment 5 before any code changes. They must match with stress off. The older saved games must match too |
| Tests that expect Increment 5's figures | They run with stress off, so their expected values stay |
| Balance (NFR41, NFR42) | The 200 automatic games with stress on, and a report per round |
| No lock-ups (NFR44) | The random-moves test with stress on, and a test of someone who holds 8 cards and is handed a ninth in the morning |
| Fairness (NFR40) | The sensitive cards match across the rounds. Rounds 2 and 3 give the same result with limits that are never reached |

The switch that turns stress off is set on a new game and holds for all three rounds. It is for tests only. No button or address in the page reaches it.

## Decisions

| Decision | Instead of | Why |
|---|---|---|
| Draw the sensitive cards before play | Roll the dice when Dev is finished | The same card reacts the same way in every round, so only the way of working differs |
| Two from each fifth of the deck | Ten from anywhere | Players meet some early, and each fifth has 3 cards at risk |
| Random numbers of their own | More draws after the older ones | The older draws, and tests that add extra days, stay exactly the same |
| Remember stressed people on every card | Only on sensitive cards | The rule reads the same for every card, and only one place decides about the defect |
| Always leave 1 point in the morning | Fewer sensitive cards | Fewer cards only make a lock-up rarer |
| Tie the kept point to the stress switch | Apply it always | Without the stress rule, one saved game from Increment 1's rules would come out differently |
