# Mockups: explain the result

Open **`mockup.html`** in this folder: it is the design. It shows one real automatic game (seed 2), in the game's own style. The yellow bar switches between screens and is not part of the game. This file says what each screen holds and where its words come from.

IDs refer to `requirements.md`. Q1-Q3 are the owner's answers in `refined-mockups-questions.md`.

## The way through the game

Round introduction → board → **review** → next round's introduction. After Round 3: board → **review** → results. (FR9.1)

The button at the end of a round on the board now leads to the review, so it reads "Review this round".

## Review screen (new, after every round)

```
+------------------------------------------------------------------+
| Round 2 review: Pull                                             |
|                              Round 1        | Round 2 (shaded) | |
| Cards delivered (?)          11             | 14               | |
| ... the other four figures ...                                   |
|                                                                  |
| The worst pile-up            | Where the cards were, day by day  |
| 5 cards stuck before Dev     | [Waiting][Being worked on][Done]  |
| [Card 14      Nobody pulled] |  chart, worst day marked          |
| [Card 15      Nobody pulled] |  > Show the numbers               |
|                                                                  |
| [Show questions for the group]  [Go to Round 3]                  |
+------------------------------------------------------------------+
```

| Part | Content | Requirement |
|---|---|---|
| Top bar | The round's name and "Round over". Both are empty on the results screen, as today. | FR9.1 |
| Title | "Round N review: " and the round's name | FR9.1 |
| Figures | The same five rows, hints and "?" explanations as the results screen. Earlier rounds stand beside the round just played, which is shaded and bold. | FR9.2, Q1 |
| Worst pile-up | A bold summary with the details below it, then one row per waiting card with its reason | FR9.3, FR10.1, FR10.2, Q2 |
| Flow chart | This round's chart, with names for the bands above it | FR9.3, FR11 |
| Group questions | Hidden until the button is pressed. Shown below the buttons, so nothing the player was reading moves. | FR9.4 |
| Way on | "Go to Round 2", "Go to Round 3", or after Round 3 "See how the rounds compare" | FR9.1 |

## Results screen (changed)

From top to bottom (FR12.4):

1. Title: "How the three rounds compare".
2. The headline, in large bold text (FR12.1, FR12.3).
3. The reason, in a pale blue box. No box when there is no reason to give (FR12.2).
4. The table of five figures, unchanged.
5. The worst pile-up of each round, in three columns, with the cards folded away behind "Show the cards" (FR10.4).
6. The three flow charts in the same three columns, with one set of band names above them (FR11.3, FR11.4).
7. "Play a new game".

When Round 3 won, the headline says "Same team, same cards". In every other case the sentence from Increment 1 follows the headline: "The cards, the people and their daily capacity were the same in every round. Only the way of working changed."

## Wording of the headline and reason

`3` and `1` stand for the figures of those rounds, as shown on screen. This settles review point R-08.

| When | Headline | Reason |
|---|---|---|
| Round 3 won, both halves true | Same team, same cards. In Round 3, a card took `3` days instead of `1`. | The team had about `3` cards in progress at once instead of `1`, so less sat waiting. The worst pile-up was `3` cards, down from `1`. |
| Won, only less in progress | As above | The team had about `3` cards in progress at once instead of `1`. |
| Won, only a smaller pile-up | As above | Less sat waiting: the worst pile-up was `3` cards, down from `1`. |
| Won, neither half true | As above | This time, no fewer cards were in progress and the worst pile-up was no smaller. |
| Same time as shown | In this game, a card took as long in Round 3 as in Round 1: `1` days. | None |
| Round 3 faster, but fewer cards delivered | In Round 3, a card took `1` day instead of `7.9`, but only `1` card was delivered instead of `11`. | None |
| Round 3 slower | In this game, a card took longer in Round 3 than in Round 1: `3` days instead of `1`. | None |
| None finished in Round 1 | No card was finished in Round 1, so there is no time per card to compare. In Round 3, a card took `3` days. | None |
| None finished in Round 3 | No card was finished in Round 3, so there is no time per card to compare. In Round 1, a card took `1` days. | None |
| None finished in either | No card was finished in Round 1 or Round 3, so there is no time per card to compare. | None |

- When nothing waited in Round 3, the sentence about the pile-up becomes "The worst pile-up in Round 1 was `1` cards. In Round 3, nothing piled up." When that is the only half, it starts with "Less sat waiting: the worst pile-up in Round 1 was...".
- 1 is written as "1 card" and "1 day".
- **NFR14 and a hidden half:** if the owner's game shows only one half, or neither, the explanation has to cover only what the screen showed. The answer is written down with that noted. All 1,000 automatic games tried showed both halves, but a game played by hand may not.

## Wording of a pile-up

| Part | Text |
|---|---|
| Summary, large and bold | 8 cards stuck before Test |
| Details below it | Day 8 · 6 nobody free · 2 batch |
| Card, batch | Batch: 15, 16 |
| Card, nobody free | Nobody free |
| Card, column full | Dev full |
| Card, not yet pulled | Nobody pulled |
| No pile-up | No card was waiting at the end of any day. |

Shortened after the owner's play-through on 2026-12-25, because the longer sentences read as busy.

In Round 2 every card has the same reason, because that round has no limits and no batches. The owner accepted this when approving the requirements (R-07).

## Sizes

Designed for the owner's window of 940 by 640 pixels (NFR12). At that width nothing scrolls sideways and no text is cut off. Phones are not part of this increment.
