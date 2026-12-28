# Functional specification: a team of any size

How the rules in `rules.md` play out, step by step. It is built on `requirements.md`. The existing split stays: rules in the engine, words in the view, drawing in the page.

## Workflow 1: setting up a game

1. The setup screen opens, with 4 people and ready-made names, or with the last team (BR25.1).
2. The player picks a number. Boxes appear or go, with their roles (BR25.2, BR25.3).
3. The player types names, or leaves the ready-made ones (BR25.4).
4. "Start the game" tidies the names and looks for doubles. If there are any, a message says so and nothing starts (BR25.5).
5. Otherwise a new game is drawn for this team, and the introduction to Round 1 opens.

## Workflow 2: opening the setup during a game

1. "New game" stops the simulation and opens the setup screen, filled in with this team.
2. **"Back to the game"** checks for doubles, uses the names, and returns to the screen that was open. Limits and a guess that were already filled in are still there, and so are the rows of "What if?" (BR25.6).
3. **"Start a new game"** checks for doubles, gives up the running game, and starts one with the number and names on the screen. One click is enough for the same team.

**Special cases**

- A corrected name replaces the message on the board. Without a correction the message stays, also a waiting "End day" warning (BR25.7).
- After the comparison, "Play a new game" opens the same screen. "Back to the game" then returns to the comparison.
- If another number was picked first, "Back to the game" still returns to the game as it was, with its own number of people. Only the names of those people are checked and used.
- The window to change limits blocks "New game", as today.
- A ready-made name can equal a typed one, for example when someone else is called Leo. That counts as a double name, and the message says what to change.
- Two names that differ only in accents, such as Zoe and Zoë, are different.

## Workflow 3: a review

```mermaid
stateDiagram-v2
    [*] --> Held: the review opens
    Held --> Shown: Show the results
    Shown --> [*]: on to the next round or the comparison
```

In words: a review opens without results. One click shows them, and only then is there a way on.

1. The board says "Round 1 is over." The player presses "Review this round" (BR27.4).
2. The review asks its question. The group talks, with the timer if the facilitator wants it (BR27.1).
3. "Show the results" shows the four key figures and the worst pile-up. Everything else is one click further, under "More details" (BR27.2, BR31.1).
4. The questions for the group can now be opened, as before. The player goes on.

## Workflow 4: the timer

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> Running: Start
    Running --> Paused: Pause
    Paused --> Running: Continue
    Running --> Up: nothing is left
    Running --> Ready: Reset
    Paused --> Ready: Reset
    Up --> Ready: Reset
```

In words: the timer starts ready. It runs, can be paused and continued, and ends at "Time is up". Reset always goes back to ready. A computer that slept past the end shows "Time is up" when it wakes.

## Workflow 5: a round with a big team

1. Everything works as with 4 people. Anyone can be played each day, and the simulation plays the rest.
2. The board has a scroll bar of its own. The people, the message and the column titles stay in view.
3. The simulation takes shorter steps (BR29.1). The board does not scroll by itself.
4. Coins fall only from cards and stacks that are in view. The total for the day in the top bar still counts them all.
5. Cards that nobody works on are in stacks (BR30.1). The player drags the first card off, or opens a stack to pick another one (BR30.4).

## Entities (derived from entities.md)

```mermaid
erDiagram
    TEAMFORM ||--o{ GAME : "starts"
    GAME ||--|| TEAM : has
    TEAM ||--|{ PERSON : "2 to 12"
    GAME ||--|| DECKNUMBERS : "follow from the size"
    GAME ||--|{ ROUND : has
    ROUND ||--o| REVIEWSTATE : "is reviewed"
    REVIEWSTATE ||--|| TIMER : has
```

In words: the setup form starts a game. A game has one team, and its deck follows from the size. Each round is reviewed, and the review has a timer.

## Rules (derived from rules.md)

| Situation | What happens |
|---|---|
| Two people called Sam | A message says so, and nothing starts |
| An empty box | The ready-made name comes back |
| 18 cards in batches of 4 | Four batches of 4 and one of 2 |
| Round 3 ahead by 1.5 coins | "More" for 2 or 3 people, "about the same" for more |
| The timer runs out before the results are shown | Only "Time is up". The results stay hidden |

## What the trials show

All on a changed copy of the game. The page was measured in the built-in browser with names of 14 characters.

| Question | Answer |
|---|---|
| Do 12 people fit at 1280 by 720? | Yes. All 12, the message and every column title are in view, with 461 pixels of board below. No text was cut off in three whole rounds |
| And at 940 by 640? | Yes. Nothing scrolls sideways. A few long names take two lines on a card |
| Does the whole board fit? | No. With 12 people at 1280 by 720 it is up to 3.7 times as high as the room for it. About 1 in 3 actions of Round 1 happen below the visible part, 1 in 20 of Round 2, and fewer in Round 3. With 7 people it is 1 in 10 in Round 1 and almost none later |
| How many steps does a round take? (NFR70) | Typically 142 in Round 2 with 4 people, and 423 with 12, so 3 times as many. With BR29.1 the round takes 1.24 times as long with 12. The most is 1.25 times, with 11. The time to read news does not grow |
| Can the page keep up at "Fast"? | Yes. A step takes 83 milliseconds with 12 people, and drawing it at most 19 |
| Can a team lock up? (NFR62) | No. 591 games of random moves with 2, 3, 5, 7 and 12 people and random limits could all be finished |

These were measured before the stacks (BR30.1), which the owner asked for after seeing the build. `code-summary.md` has the figures with stacks.

## Checking it (Standard test strategy)

| What | How |
|---|---|
| Each rule | At least one test, written first. The roles, the deck and the highest limit are tested for all 11 sizes |
| Old behaviour (NFR58) | The saved games still match for a team of 4, and their files are not edited |
| Fairness (NFR59) | The setup is equal in all three rounds, for every size |
| Balance (NFR60, NFR61) | At least 60 automatic games for each size, with the lowest, middle and highest suggested limits, and with the bad ones |
| No lock-ups (NFR62) | The random-moves test for 2, 3, 4, 7 and 12 people |
| Names (NFR63, NFR64) | Tests with `<b>Al</b>` and `"]`. A search of the code finds no storage and no network call |
| The timer | Tests with a clock that is passed in. By hand: a page in the background |
| The page (NFR65 to NFR68, NFR70) | By hand in the browser, from disk, at both sizes, with the keyboard only. A round is timed at all four speeds with 4 and with 12 people |

## Decisions

| Decision | Instead of | Why |
|---|---|---|
| The team belongs to the game, each round refers to it, and whatever needs it takes it from there | One team shared by the whole engine, which is changed for each game | "What if?", tests and later several computers can hold more than one team |
| A person's id follows from their place | An id made from the name | Names can be corrected, and may hold any characters |
| Shorter steps in a big team | Several people acting at once | Each action still has its own message, and can be followed with the eye |
| A board that scrolls below fixed people and messages | Scrolling the whole page | Otherwise a click on a low card gives an answer that nobody sees |
| The board stays still during the simulation | Scrolling to each action | In Round 1 it would jump at almost every second action |
| The compact look for 5 people and more | From 7 or 8 | One border to test, and 4 people keep the look they know |
| Small waiting cards in a big team | The same cards as now | A pile of 18 takes less than half the height |
| Two clearly named buttons during a game | A question whether you are sure | "New game" alone no longer ends a game, and one click still starts the same team again |
| Stacks by coins, or by batch in Round 1 | Urgent or not urgent | There is only one urgent card, and coins are what people choose by |
| Waiting cards in Rounds 2 and 3 stay single | Stacks there too | They can be taken, and with limits there are few |
| The timer sticks to the top of the review | A timer in the top bar | It is part of the review, and stays in view when the results are long |
