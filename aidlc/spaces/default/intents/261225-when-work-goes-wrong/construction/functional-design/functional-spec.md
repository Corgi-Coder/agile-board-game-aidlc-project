# Functional specification: when work goes wrong

How the rules in `rules.md` play out, step by step. It is built on `requirements.md`. There is no list of units or components in this plan, so the existing split stays: rules in the engine, words in the view, drawing in the page.

## A card's life

```mermaid
stateDiagram-v2
    [*] --> Backlog
    Backlog --> Doing: taken or handed out, and the needed card is started
    Doing --> Stuck: problem appears halfway
    Stuck --> Doing: 3 points spent
    Doing --> Waiting: work in Analysis or Dev finished
    Waiting --> Doing: taken or handed out
    Waiting --> StuckInDev: Round 1 hands out a card that needs another
    StuckInDev --> Doing: needed card is done
    Doing --> Done: Test finished, no defect
    Doing --> Rework: Test finished, defect found
    Rework --> Done: defect fixed
    Done --> [*]
```

In words: a card goes from the backlog through Doing and Waiting in each column, as now. Three detours are new:

- **A problem** stops it in Doing until 3 points are spent.
- **A dependency** keeps it waiting after Analysis in Rounds 2 and 3, or stuck in Dev in Round 1.
- **A defect** keeps it in Test as rework until it is fixed. Then it is Done.

A card that waits after Analysis for another card is in Waiting and counts as stuck (BR8.1).

## Workflow 1: acting on a card

One click, or one automatic action. It decides what the action is.

1. Refuse if the round is over, the person's day has ended, or the card is not in Doing.
2. Refuse if the card is someone else's and helping is not allowed.
3. Decide the kind of action:
   - an open problem: **clear**
   - a found defect: **fix**
   - otherwise: **work**
4. For **work**: refuse if the card is in Dev and needs a card that is not done (BR3.2), or if it is in Test and the person built it (BR7.2).
5. For **clear** and **fix** in Round 1: refuse if the person has something else first (BR4.4).
6. Refuse if the person has no capacity left.
7. For **fix**, when nobody holds the card: the person now holds it, and pays for an extra card if they hold another (BR4.5).
8. Spend capacity:
   - **clear**: one for one, until the 3 points are gone
   - **fix**: at Dev speed, until the defect is gone
   - **work**: at the person's speed, until the problem's point or the end of the work in this column
9. Deal with what happened:
   - The problem's point was reached: open the problem, and mark the card as having been stuck.
   - The work in Analysis was finished and the needed card is not done: mark the card as having been stuck.
   - The work in Dev was finished: remember the day.
   - The work in Test was finished: go to Workflow 2.
   - The defect was fixed: the card is Done.
10. In Round 1, update which problems are due (BR4.2), then hand out cards (Workflow 3).

Nothing changes when a step refuses.

If step 7 uses up the person's last point, they hold the card and spend nothing on it today.

## Workflow 2: testing finishes

1. No hidden defect: the card is Done.
2. A hidden defect: it is found. Set its cost (BR6.2). The card stays in Test.
3. Round 1: the builder now holds it, and pays for an extra card if they hold another.
4. Rounds 2 and 3: nobody holds it.

## Workflow 3: handing out cards in Round 1

Repeat until nobody can be given a card:

1. List the people who may be given one (BR4.1), in team order.
2. The first of them with a card waiting in their own specialty gets it. Skip cards they built when the next column is Test.
3. If there is none, the first of them with any card waiting gets it, with the same exception.
4. If there is none, stop.
5. Charge for an extra card if they still hold a stuck one (BR4.5).

The order of cards is as now: the oldest batch first, and a batch moves on together. Dependencies are not looked at.

**Example: Sam's day in Round 1**

| Step | What happens | Sam holds |
|---|---|---|
| 1 | Card 7 gets a problem halfway | 7 (stuck) |
| 2 | The manager gives Sam card 13 at once. A point for switching | 7 (stuck), 13 |
| 3 | Tess finds a defect in card 2, which Sam built. Another point | 7 (stuck), 13, 2 (rework) |
| 4 | Sam finishes card 13. The problem is now due, so there is no new card | 7 (stuck), 2 (rework) |
| 5 | Sam clears the problem, 3 points, and finishes card 7 | 2 (rework) |
| 6 | Sam fixes card 2, and it is Done. Now Sam gets a new card | a new card |

If card 7 had got its problem while Sam already held card 2, Sam would get no new card. They would clear card 7, finish it, and then fix card 2.

## Workflow 4: an automatic turn in Rounds 2 and 3

1. If this person hops today and holds a card, do step 3 or 4 of BR5.1 first, and work on that card.
2. Do the first allowed habit in BR5.1.
3. Repeat step 2 until the capacity runs out or they pass.

**Example: the same surprise in Rounds 2 and 3**

Card 7 gets a problem while Sam works on it, with 4 points left today.

| | Round 2 | Round 3, Dev full | Round 3, room in Analysis |
|---|---|---|---|
| Today | Takes a new card from the backlog. A point for switching, and works on it | Cannot take anything into Dev. If Analysis is full too, clears the problem at once | Takes a new card, as in Round 2 |
| Tomorrow | Clears card 7 first, then finishes it | Card 7 is already moving again | Clears card 7 first |

The list is the same. Only the lack of room makes the difference (FR15.5).

## Workflow 5: the end of a day

1. Everyone left takes their automatic turn.
2. In Rounds 2 and 3, each card taken into Dev today that its taker did no work on goes back, or goes to the first teammate who worked on it (BR7.5).
3. Add a stuck day to each stuck card (BR8.1).
4. Record the day, with the new reason "needs" (BR8.4).
5. Start the next day: charge for extra cards, then hand out cards in Round 1.

A card whose needed card was finished today is not stuck at the end of today.

## Why the game cannot lock up

| Danger | Why it cannot happen |
|---|---|
| Two cards of one batch wait for each other | A needed card is always from an earlier batch (BR1.3) |
| Analysis fills with cards that wait for the backlog | A card cannot be started before the one it needs (BR3.1). Of the unfinished cards, the one with the lowest number never waits for another unfinished card, so it can always move |
| Only the builder is free to test | They get other work or stay free (BR7.4). The other three people may test it |
| In Round 1 nobody else may help | The holder always reaches a problem or defect: with nothing before it, it is next (BR4.3) |
| Test is full of rework | Fixing needs no room, and anyone may do it in Rounds 2 and 3 (BR6.4, BR6.5) |

This is an argument, not proof. The random-play test checks it (NFR19).

## Entities (derived from entities.md)

```mermaid
erDiagram
    SETUP ||--|{ CARD : describes
    CARD ||--o| PROBLEM : has
    CARD ||--o| DEFECT : has
    CARD }o--o| CARD : needs
    PERSON |o--o{ CARD : holds
    PERSON |o--o{ CARD : built
```

In words: a setup describes 24 cards. A card has at most one problem and one defect, and may need one other card. A person holds any number of cards and has built any number.

## Rules (derived from rules.md)

| Situation | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Card gets a problem | Another card at once, then clear it | Start something new, clear it tomorrow | The same, or clear it now if there is no room |
| Who clears | The holder | Anyone | Anyone |
| Card needs another | Stuck in Dev with its owner | Waits in Analysis | Waits in Analysis, and takes up room |
| Defect found | Back to the builder at once | The next free developer | The next free developer |
| Who tests | Not the builder | Not the builder | Not the builder |

## Checking it (Standard test strategy)

| What | How |
|---|---|
| Each rule | At least one test, written first. Refusals also check that nothing changed |
| Old behaviour (NFR18) | The 200 saved games with the new rules off |
| Balance (NFR16, NFR17) | The 200 automatic games with the new rules on, and a report per round |
| No lock-ups (NFR19) | 200 games of random allowed moves in every round. From where each one ends, automatic play finishes every card when given extra days. The first 10 days of a seed stay the same |
| Fairness (NFR15) | A policy gives the same result in any position |

Two options when a game is set up are there only for tests, as hopping already has one: a switch that turns the new rules off, and the number of days. No button or address in the page reaches them.

## Decisions

| Decision | Instead of | Why |
|---|---|---|
| One click does whatever the card needs | Separate buttons for work, clear and fix | A card never needs two of them at once, and the board stays as simple as it is |
| The Round 1 order is checked by the rules themselves | Only by the automatic players | The player has to follow it too (D-Q1), and one check serves both |
| The affected cards are spread through the deck | Drawn anywhere | Otherwise a game could have all its problems in cards that nobody reaches |
| A needed card comes from the batch just before | Any earlier batch | A card from long ago is usually done already, so nothing would get stuck |

## Points settled from the last review

- **R-09:** a problem comes before a defect, also when the defect was there first (BR4.3).
- **R-10:** the player follows the Round 1 order (BR4.4).
- **R-11:** an older problem that is due comes before a new card (BR4.1, BR4.2).
