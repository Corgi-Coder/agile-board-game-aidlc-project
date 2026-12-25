# Screens: when work goes wrong

What changes on the screens, from `requirements.md` (FR18, NFR22, NFR23). No screen, button or box is added.

## Cards on the board

A card keeps its two short lines. When something is wrong, the second line says so. If that line is needed for something else, a small tag sits on the card's top edge, where it adds no height.

| Card | First line | Second line | Tag |
|---|---|---|---|
| In the backlog, needs card 5 | Card 9 | | Needs card 5 |
| In Analysis, needs card 5 | Card 9, Work | 3 points left, Amir | Needs card 5 |
| Waiting in Round 2 or 3, needs card 5 | Card 9 | Needs card 5 | |
| Waiting in Round 1, needs card 5 | Card 9, Batch 3 | Waits for cards 10 and 11 | Needs card 5 |
| Stuck in Dev in Round 1 | Card 9, Batch 3 | Needs card 5, Priya | |
| Problem | Card 7, Clear | Blocked: 3 points, Sam | |
| Defect | Card 6, Fix | Defect: 5 points, Sam | Rework |

- **Button:** "Clear" or "Fix" replaces "Work" or "Help". It appears only when the person being played can do it now. For screen readers it says "Clear: Card 7".
- **Look:** a card with a problem has a thick solid edge all round, and rework has a double edge. Dashed edges stay for waiting cards. Together with the words, no state depends on colour.
- **Animation:** the number that pops off a card works the same for clearing and fixing.

```text
  +--------------------------+      +--[Rework]----------------+
  | Card 7           [Clear] |      | Card 6             [Fix] |
  | Blocked: 3 points    Sam |      | Defect: 5 points     Sam |
  +--------------------------+      +--------------------------+
```

## Messages

They appear where messages appear now.

| When | Text |
|---|---|
| A problem appears | "Sam spent 3 points on Card 7. Test server is down. Card 7 is blocked." |
| Round 1, and a new card is given | "... Sam was given Card 13." |
| A problem is cleared | "Sam spent 3 points on Card 7. The problem is cleared. It has 2 points left." |
| A problem is partly cleared | "Sam spent 2 points on Card 7. The problem has 1 point left." |
| A defect is partly fixed | "Sam spent 2 points on Card 7. The defect has 3 points left." |
| Someone picks up a defect while holding another card | "Switching between cards cost 1 point." comes before the rest |
| Round 1, and a defect goes back to the builder | "... Card 7 is back with Sam." When a point was charged, also "Switching between cards cost Sam 1 point." |
| A defect is found | "Tess found a defect in Card 7. Sam took it into Dev. Dev was finished 3 days ago. Fixing it takes 5 points." |
| Someone takes a card into Dev with no points left | "... Sam has no points left, so it goes back at the end of the day unless a teammate works on it." |
| A card nobody worked on went back, or a teammate took it over (BR7.5) | In the next day's message, or the message that ends the round: "Nobody worked on Card 7, so it went back to Analysis." or "Sam did no work on Card 7, so Priya took it over." |
| A defect is fixed | "Sam spent 5 points on Card 7. The defect is fixed. It is done." |

Texts for the problems, three for each column:

| Analysis | Dev | Test |
|---|---|---|
| The customer hasn't answered yet | The build is broken | Test server is down |
| Two managers want different things | An outside service is down | The test data is missing |
| Nobody knows who decides | A password has expired | The test accounts are locked |

The list after a refusal gains two lines: "Clear a problem: Card 7 (Sam)" and "Fix a defect: Card 6". Finishing and helping stay as they are.

## Introductions

| Round | Added |
|---|---|
| 1 | "New: work can go wrong. Problems block a card, some cards need another card first, and testing can find defects. Whoever does the Dev work on a card can't test it. In this round only the person holding a card can clear its problem, and defects go back to whoever did the Dev work." |
| 2 | "Anyone can clear a problem or fix a defect. Whoever takes a card into Dev can't test it. If nobody works on it that day, it goes back." |
| 3 | "Anyone can clear a problem or fix a defect. Blocked cards take up room too." |

## Figures, on the review and the results screen

Two rows come after the existing five.

| Row | Hint | "?" | Values |
|---|---|---|---|
| Average time blocked | Days a stuck card waited. Shorter is better | In a coffee shop: how long an order waits because the milk ran out. | "2 days", or "Nothing got stuck" |
| Points to fix each defect | Found sooner costs less. Fewer is better | In a coffee shop: how much work it is to put a wrong drink right. A mistake is only found in a drink that somebody checked. | "4.3 points (1 of 3 fixed)", or "None found", with "yet: few cards tested" when fewer than half were tested |

## Pile-ups

A card that waits for a dependency says "Needs card 5". The summary counts it as "needs a card", for example "Day 6 · 2 needs a card · 1 nobody pulled".

## Review questions

| Round | 1 | 2 | 3 |
|---|---|---|---|
| 1 | Everyone was busy. So why did so little get finished? | **Pick a card that got stuck. What did everyone do while it was stuck?** | Where have you seen this at work? |
| 2 | What changed when people chose their own work? | **When a card got stuck, who helped, and how soon?** | If you could change one rule for the next round, what would it be? |
| 3 | What did you do when a column was full? | **When something went wrong, what did the limits make you do differently?** | What limit could your own team try next week, and what might get in the way? |

## To check by eye, before approval

- At 940 by 640 pixels, "Defect: 5 points" and a name fit on one line in Test, also in Round 1 with a batch number.
- The tag does not cover the card above it in a full column.
- The seven rows still read easily.
