# Mockups: look and feel

Open **`mockup.html`** in this folder: it is the design. It is the real game with the new look, so it can be played. The yellow bar jumps between screens and is not part of the game. The three board screens show moments from automatic games, with happy and stressed people side by side. "Round 3, day 7" shows a relaxed one too.

IDs refer to `requirements.md`. M1 to M3 are the owner's answers in `refined-mockups-questions.md`. There are no wireframes, user flows or stories for this increment. The way through the game does not change.

## Screens

| Screen | What changes | Requirement |
|---|---|---|
| All | New colours: purple page, deep purple top bar, purple buttons | FR23.1 |
| Start | One line more in "How to play": "Each face shows how someone is doing: happy, stressed from switching between cards, or relaxed with a coffee when no useful work is left." | FR25.6 |
| Board | Large faces with the people, small faces and shorter words on the cards | FR24, FR25 |
| Review and results | New colours, also in the charts | FR23.5 |

## A person at the top of the board

```
+--------------------------------+
|  ____   Playing as Priya       |
| /face\  Developer  Not played  |
| \____/  6 of 7 points left     |
|         Switching between 2 cards
+--------------------------------+
```

Today a person has three lines of text. Beside a face these do not fit in a window 940 pixels wide, so there are now four shorter lines. The box is no taller: 66 pixels in that window and 70 in a wider one.

| Line | Content |
|---|---|
| 1 | The name, or "Playing as Priya" |
| 2 | Role and turn |
| 3 | Points left |
| 4 | The words that go with the mood, or nothing |

## The moods

| Mood | Face | Words, today | Words, in the morning |
|---|---|---|---|
| Stressed | Eyes squeezed shut, wavy mouth, thick red ring, drop of sweat | Switching between 2 cards | Yesterday: 2 cards at once |
| Relaxed | Eyes closed, mug of coffee with steam | Time to spare | Yesterday: time to spare |
| Happy | Open eyes, smile | None | None |

The owl and the penguin have a beak instead of a mouth, so only their eyes and the marks change.

## A card

| Part | Today | New |
|---|---|---|
| Name | Priya | Face, then Priya |
| Work left | 3 points left | 3 left |
| Problem or defect | Blocked: 3 points | Blocked: 3 |
| Helpers | Sam, helped by Tess | Face, Sam + face, Tess |
| Needs another card, in "Doing" | "Needs card 3" instead of the points left | "Needs card 3" on the top edge, and the points left below |

A small face starts below the button above it and reaches into the bottom edge of the card. That is why it can be taller than the text without making the card taller.

## What was measured

In 720 moments from 12 games, each in a window of 940 by 640 and one of 1280 by 720:

- 2,976 cards with a name: none became taller.
- 16,804 cards: no face touches a button or a title, and no tag touches a coin.
- No text is cut off in the boxes at the top, and nothing scrolls sideways.

How the moods mix on the cards, in the morning, over 200 automatic games:

| Round | Happy and stressed side by side | All stressed | All happy | No names |
|---|---|---|---|---|
| 1 | 73% | 5% | 23% | 0% |
| 2 | 61% | 5% | 24% | 10% |
| 3 | 33% | 5% | 50% | 12% |

A mug hardly ever shows on a card, because someone with no work left holds no card. It shows at the top.
