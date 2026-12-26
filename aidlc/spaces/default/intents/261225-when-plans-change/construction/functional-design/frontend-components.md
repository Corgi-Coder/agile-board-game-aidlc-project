# Screens: when plans change

What changes on the screens, from `requirements.md` (FR22, NFR31, NFR32). No screen, button or box is added.

## Cards on the board

The worth sits on the card's top right edge, where it adds no height (Q1). The tag for "Needs card 5" and "Rework" stays on the left.

| Card | On the right edge | A screen reader hears |
|---|---|---|
| Ordinary | 1, 2 or 3 coins that empty from the top, one after the other | "Worth 1.5 coins today" |
| Urgent | Today's worth and one coin, such as "3.6 ●" | "Worth 3.6 coins today" |
| Done | What it earned and one coin, such as "2.4 ●" | "Earned 2.4 coins" |

The urgent card says "Urgent card" on a dark band. It keeps the edges for problems, rework and waiting, so its state still shows.

```text
  Backlog                              Dev
  +[Needs card 1]----(●)---+           +-----------------(3.6 ●)--+
  | Card 6                 |           |#Urgent card#      [Work] |
  +------------------------+           | 4 points left        Sam |
  +------(●●)+  +-----(●●●)+           +--------------------------+
  | Card 7   |  | Card 8   |
  +----------+  +----------+
```

In the backlog and in Done the urgent card takes the full width. In the backlog it is also first.

A coin is gold with an inner ring and a bar, 13 pixels wide. Cards sit 12 pixels apart, so that it stays clear of the card above. (owner, 2026-12-25)

**Losing value** (FR22.13): each new day a small coin falls off every unfinished card, two big ones off the urgent card, and all coins off a card nobody wants any more. Beside the day, the page says "−2.4 coins today". Nothing falls when the computer is set to show less motion.

**Waiting for news** (FR22.3, FR22.4): while the simulation waits on days 4 and 6, the slider says "News break" and a bar under the message runs out.

The number that pops off a card during the simulation, such as "-3", moves to the left of the coins, so it covers neither them nor the tag.

## Messages

They appear where messages appear now. The urgent card is called "the urgent card" inside a sentence.

| When | Text |
|---|---|
| Day 4, Round 1 | "Day 4 begins. 1 card reached Done yesterday. An urgent request came in, worth 6 coins and fading fast. Amir has to drop everything for it." |
| Day 4, Round 2 | "... An urgent request came in, worth 6 coins and fading fast. Anyone can take it." |
| Day 4, Round 3 | "... Anyone can take it, if there is room." |
| Day 6, some work wasted | "Day 6 begins. 2 cards reached Done yesterday. The customer no longer wants Cards 3, 12 and 20. They left the board, and 14 points of work were wasted." |
| Day 6, no work wasted | "... They left the board. Nobody had worked on them." |
| Day 6, one was already done | "... The customer no longer wants Cards 12 and 20. They left the board, and 6 points of work were wasted. They don't want Card 3 either, but it was done already, so it keeps its coins." |
| Day 6, all were already done | "... The customer no longer wants Cards 3, 12 and 20, but they were done already, so nothing was wasted." |
| Day 6, one card or one point | "... The customer no longer wants Card 20. It left the board, and 1 point of work was wasted." |
| Day 6, two were already done | "... They don't want Cards 3 and 12 either, but they were done already, so they keep their coins." |
| Round 1, it moves on | "Amir spent 3 points on the urgent card. It moved on to Dev, with Sam, who has to drop everything for it." When a point was charged, also "Switching between cards cost Sam 1 point." |
| Round 1, another card is clicked first | "The urgent card comes first. Work on that before Card 7." or "Clear its problem before ..." or "Fix its defect before ..." |

After a refusal, the list of what a person can do in Round 1 has only the urgent card while they hold it, and Pass.

## Introductions

The part about what can go wrong gets shorter, because it is no longer new, and the new part follows.

| Round | Text after the first sentences |
|---|---|
| 1 | "Work can go wrong: problems block a card, some cards need another card first, and testing can find defects. Whoever does the Dev work on a card can't test it. In this round only the person holding a card can clear its problem, and defects go back to whoever did the Dev work." Then: "New: plans can change. Each card is worth coins, and loses some every day until it is done. Something urgent may come in, and the customer may change their mind. In this round the manager makes people drop everything for an urgent request." |
| 2 | As now, then: "Anyone can take an urgent request." |
| 3 | As now, then: "Anyone can take an urgent request, but it needs room like any other card." |

## Figures, on the review and the results screen

Nine rows, in this order. "Average age of unfinished cards" goes. New rows are in **bold**.

| Row | Hint | "?" | Values |
|---|---|---|---|
| **Value delivered** | A card earns more when it is done sooner. More is better | In a coffee shop: what customers pay. A coffee that comes late is worth less to them. | "24.2 coins" |
| Cards delivered | As now | As now | As now |
| **Urgent request cycle time** | From arriving to done. Shorter is better | In a coffee shop: how long someone waits who has a train to catch. | "3 days", or "Not done" |
| Average cycle time | As now | As now | As now, with the number of cards: "2 days (1 card)". "No card finished" stays |
| Percent busy | As now | As now | As now |
| Started but not finished | As now | As now | As now |
| **Work wasted on unwanted cards** | Points spent before the customer changed their mind. Fewer is better | In a coffee shop: half-made drinks for someone who has left. | "14 points (3 cards)", or "No work wasted" |
| Average time blocked | As now | As now | As now |
| Points to fix each defect | As now | As now | As now |

## Headline on the results screen

| Case | Text |
|---|---|
| Round 3 delivered more | "Same team, same cards. Round 3 delivered 24.2 coins of value. Round 1 delivered 3.1." Then the reason, as now |
| Round 1 delivered nothing | "Same team, same cards. Round 3 delivered 24.2 coins of value. Round 1 delivered nothing." Then the reason |
| The same | "In this game, Rounds 1 and 3 delivered the same value: 5 coins." |
| Round 3 delivered less | "In this game, Round 3 delivered less value than Round 1: 3 coins instead of 5." |
| Neither delivered anything | "Nothing was delivered in Round 1 or Round 3, so there is no value to compare." |

The note that only the way of working changed stays under the last three.

## Charts

Every chart is 25 cards high, with a line at every 5. Cards that left are gone from day 6 on.

## Review questions

| Round | 1 | 2 | 3 |
|---|---|---|---|
| 1 | Everyone was busy. So why did so little get finished? | **When the plan changed, how much work was wasted, and why?** | Where have you seen this at work? |
| 2 | **How did the team decide what to do first?** | When a card got stuck, who helped, and how soon? | If you could change one rule for the next round, what would it be? |
| 3 | **What made it easier or harder to react to the urgent request?** | When something went wrong, what did the limits make you do differently? | What limit could your own team try next week, and what might get in the way? |

## To check by eye, before approval

- The coins can be told apart at a glance, and do not cover the card above or the "Needs card 5" tag.
- "Urgent card" and its button fit on one line in Test at 940 by 640 pixels.
- "Urgent card" fits on one line in the backlog and in Done.
- The number that pops off a card covers neither the coins nor the tag.
- The longest message of day 6 fits in the message box.
- Nine rows still read easily.
