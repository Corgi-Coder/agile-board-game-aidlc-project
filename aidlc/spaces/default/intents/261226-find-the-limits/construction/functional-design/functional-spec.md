# Functional specification: find the limits yourself

How the rules in `rules.md` play out, step by step. It is built on `requirements.md`. The existing split stays: rules in the engine, words in the view, drawing in the page.

## The limits of Round 3

```mermaid
stateDiagram-v2
    [*] --> Empty: the introduction opens
    Empty --> Chosen: all three limits and a guess, then Start
    Chosen --> Changed: other limits confirmed
    Chosen --> [*]: the round ends
    Changed --> [*]: the round ends
```

In words: the limits are empty until the team fills them in. They can change once. After that they stay until the round ends.

## Workflow 1: before a round

1. Show the introduction, with an empty guess. The limits are empty too, in every new game. Round 2 also shows the guess. Round 3 shows the limits, and then the guess (BR20.1, BR22.1).
2. The player presses "Start the round".
3. A missing limit stops it first, then a missing guess. A message says what is missing (BR20.2, BR22.1).
4. Otherwise the round gets its own copy of the limits, the game remembers the guess, and day 1 begins as before.

## Workflow 2: changing the limits

1. The player presses "Change limits". The simulation stops (BR21.4).
2. A window opens with the three choices, filled in with today's limits. It blocks the whole page, "New game" too, and the focus is on the first list.
3. **Cancel**, or Escape, closes it. Nothing has changed: the message is what it was, also a waiting "End day" warning, and the change can still be used.
4. **Confirm** with the same limits does the same as Cancel.
5. **Confirm** with other limits changes them at once (BR21.1, BR21.2). The button is off for the rest of the round.
6. The message says "Limits changed: Analysis 2, Dev 2 and Test 2." For a column that holds too many cards it adds, for example, "Dev holds 4 cards, so nothing new fits until it holds fewer than 2." With a limit of 1 it ends with "until it is empty." When more than one column holds too many, one sentence names them all: "Too many cards now: Analysis 4 and Test 2. Nothing new fits there until they are below the limit." (BR21.3)

**Special cases**

- A card that nobody worked on in Dev goes back to Analysis overnight, also when that puts Analysis over its limit. That is an older rule and stays.
- The urgent request needs room like any other card, also after a change.
- On the last day a change still counts for that day. When the round is over, the button is gone.
- After a change, a waiting "End day" warning about unused points goes away, as with any other action.

## Workflow 3: the review of a round

1. Round 2 and 3: show the guess and what happened (BR22.2).
2. Round 3: show the limits used (BR20.4).
3. Go on as before.

## Workflow 4: "What if?"

1. The results screen opens. The team's limits and "No limits" are played, and fill the first two rows (BR23.2).
2. The player picks three limits and presses "Try these limits".
3. The round is played by itself: with the team's cards, and with 200 other games (BR23.1). Limits that were tried before get new cards.
4. The row appears at the bottom and is marked (BR23.3).
5. The choices keep what was picked, so that changing just one limit is easy.

## Entities (derived from entities.md)

```mermaid
erDiagram
    GAME ||--|{ ROUND : has
    ROUND |o--o{ LIMITSET : "used, with the day"
    GAME ||--o{ GUESS : remembers
    GAME ||--o{ TRY : "is compared with"
    TRY |o--o| LIMITSET : plays
    TRY ||--|{ FIGURES : shows
```

In words: a game has three rounds and two guesses. Round 3 used one or two sets of limits. Each try plays one set, or none, and shows figures twice: for the team's cards and for the typical game.

## Rules (derived from rules.md)

| Situation | What happens |
|---|---|
| Start pressed with something missing | A message names it, and nothing starts |
| A column at or over its limit | New cards are refused |
| A limit drops below what is there | The cards stay |
| Round 3 within 2 coins of Round 2 | "About the same", and no extra sentence |
| Round 3 over 2 coins behind Round 2 | "Less", and the sentence on the results screen |

## What the trials show

All with 200 games. The page was measured in the built-in browser.

| Question | Answer |
|---|---|
| Can the game lock up? | No. Random moves were tried with random limits, with a change at a random moment, and with a drop from 6 to 1 everywhere. Every card could always be finished |
| How often is a column too full after a change? | In 180 of 200 games after the drop from 6 to 1, so the case was really tested |
| Is the hint true? (NFR50) | Yes. The 12 sets in the range deliver 23.8 to 26.0 coins, against 21.8 in Round 2 |
| Does the choice matter? (NFR51) | Yes. 6 / 6 / 1 delivers 16.9 coins |
| How long does a try take? (NFR52) | About 0.1 seconds. The first two rows take about 0.2 seconds together |
| Does the button fit? | Yes, in the top bar at 940 pixels wide, beside "New game" |

## Checking it (Standard test strategy)

| What | How |
|---|---|
| Each rule | At least one test, written first. All nine combinations of guess and result are tested, and differences of 2.0 and 2.1 coins, such as 2.4 against 4.4 |
| Nothing left over | A choice in one game does not reach the next. The guess is empty at every introduction |
| Old behaviour (NFR48, NFR53) | The saved games still match, with 2 / 3 / 2 given as the team's choice |
| Balance (NFR49 to NFR51) | The 200 automatic games, for 2 / 3 / 2, all 12 sets of the hint, and 6 / 6 / 1 |
| No lock-ups (NFR54) | The random-moves test with random limits, and with a change at a random moment |
| "What if?" | Its figures match games played one by one in the test. A try leaves the game as it was |
| The page (NFR52, NFR55, NFR56) | By hand in the browser, from disk, at 940 by 640 and 1280 by 720, and with the keyboard only |

## Decisions

| Decision | Instead of | Why |
|---|---|---|
| Lists with 1 to 6 | A box to type a number in | Nothing wrong can be entered, so nothing needs checking |
| A window over the board for changing limits | Choices in the column headings | It needs no room on the board, and nobody can move a card halfway through |
| The button in the top bar | Next to "Pass" | There it takes 126 pixels from the message, which needs them |
| "What if?" right below the table of the rounds | At the bottom of the page | At the bottom few people would find it |
| The limits and the guess just above "Start the round" | At the top of the introduction | The player reads how the round works first, and sees what is missing next to the button |
| Play the 200 games in the page at every try | A ready-made table with all 216 sets | It takes 0.1 seconds, and can never disagree with the rules of the game |
| Keep 2 / 3 / 2 as the limits of the balance check | Remove them from the engine | All older checks and saved games use them. The page never does |
