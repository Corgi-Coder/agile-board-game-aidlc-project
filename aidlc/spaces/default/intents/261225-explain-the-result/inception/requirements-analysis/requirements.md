# Requirements: Increment 2, explain the result

## Intent analysis

This increment answers one question: **can someone who just played explain why Round 3 won?**

After Increment 1 the owner could explain it, but found the results screen only "partly" obvious. A new player has less to go on. So the game itself should show what happened, when, and why it matters.

Three things are added after play: a short review of each round, a picture of the worst pile-up, and a flow chart. The results screen then opens with the difference in plain words. The rules of the game do not change.

Sources used below: **INC** = `docs/increments.md`, **FEEDBACK** = `docs/feedback.md`, **PROJECT** = `project.md`, **Q1-Q9** = answers in `requirements-analysis-questions.md`, **I1** = Increment 1's `requirements.md`.

The numbers carry on from Increment 1 (FR7, NFR9), because the code refers to those. Increment 1's requirements still apply.

**Words used here**

| Word | Meaning |
|---|---|
| End of a day | After everyone has had their turn, and before the next day begins. |
| Being worked on | In the "Doing" part of a column, even if nobody touched the card that day. |
| Waiting | In the "Waiting" part of Analysis or Dev: finished there, and not yet taken into the next column. |
| Pile-up | The cards waiting in one column at the end of a day. |
| In progress | Being worked on or Waiting: started and not done. |
| Review | The new screen after each round. |

## Functional requirements

### FR8: Remembering each day

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR8.1 | At the end of each day the game records how many cards are Done, Being worked on and Waiting, which cards wait in each column, and why each of them waits (FR10.2). | A finished round has 10 records. In each one, those three counts plus the backlog add up to the whole deck. Every waiting card has one reason. | Q2, Q5, Q6 |
| FR8.2 | The worst pile-up of a round is the most cards waiting in one column at the end of a day. If that number came up more than once, it is the first time. If two columns tie on that day, it is the one further left on the board. | The day, column and cards match the example below. | Q2. Left column first: assumption A1 |
| FR8.3 | A round in which no card waited at the end of any day has no worst pile-up. | It is reported as none, never as a pile of 0 cards. | Q2 |
| FR8.4 | The average number of cards in progress in a round is the number in progress at the end of each day, averaged over the 10 days. | For 8, 10, 12, 14, 15, 16, 16, 17, 17 and 13 cards, the average is 13.8. | Q8 |

### FR9: The review after each round

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR9.1 | A review follows every round. After Rounds 1 and 2 it leads to the next round's introduction. After Round 3 it leads to the results screen. | Each review appears once, in that order, and the player leaves it with a button. | Q4 |
| FR9.2 | The review shows that round's five figures, with the same explanations as the results screen. | Every figure is the same on both screens. | Q4, FEEDBACK |
| FR9.3 | The review shows that round's worst pile-up and flow chart. | Both match the round just played. | Q4, Q5 |
| FR9.4 | A button shows three questions for the group, and hides them again. They are hidden when a review opens. | The questions are the ones for that round in `docs/increments.md`, word for word. A player can go on without opening them. | Q4 |

### FR10: Showing a pile-up

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR10.1 | A pile-up has a summary line with the day, the number of cards, the column, what they waited for, and how many waited for each reason. The number and column stand out in large bold text. For example: "8 cards stuck before Dev", then "Day 7 · 6 nobody free · 2 batch". | All the facts are there and correct, the numbers for each reason add up to the pile, and one card reads as "1 card". | Q2, Q6 |
| FR10.2 | Below the summary, the cards that waited are shown with their numbers, looking like waiting cards on the board. Each says why it waited, in a few words. In Round 1: for cards of its batch, which are named, or for someone to be free. In Rounds 2 and 3: because the next column was full, or to be pulled into it. | The cards shown are exactly the ones that waited in that column at the end of that day, and each reason was true at that moment. | FEEDBACK (snapshot), Q6 |
| FR10.3 | When nothing waited, the screen says so in words. | The text appears instead of an empty picture. | Q2 |
| FR10.4 | The results screen shows each round's own worst pile-up, for all three rounds. The cards are folded away behind "Show the cards". | Three pile-ups are shown, one for each round. A round with none says so. | Q2 |

### FR11: The flow chart

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR11.1 | The chart shows the number of cards at the end of each of the 10 days in three bands. From the bottom: Done, Being worked on, Waiting. | Each band's height on each day equals the recorded count. | Q5 |
| FR11.2 | The day of the worst pile-up is marked on the chart. | The mark is on the day named in FR10.1. With no pile-up there is no mark. | INC |
| FR11.3 | Every chart uses the same scale: 10 days across, and the whole deck upwards. | The same number of cards has the same height in all three charts on the results screen. | Q5 |
| FR11.4 | The results screen shows the three charts side by side. | All three are in one row in a window 940 pixels wide. | Q5 |
| FR11.5 | Each band can be told apart without colour, and the figures behind a chart are also available as text. | Every band has its name in words, and a screen reader can read the counts for each day. | I1 (explained figures); accessibility, assumption A2 |

### FR12: The results screen

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR12.1 | The screen opens with the average time per card in Round 3 against Round 1. For example: "Same team, same cards. In Round 3, a card took 2.3 days instead of 7.3." | Both numbers match the figures below it. | Q3 |
| FR12.2 | The reason comes next, in two halves, each with its numbers for Rounds 3 and 1. **Less was started at once:** the average number of cards in progress (FR8.4), as a whole number, or "less than 1 card" when it rounds to 0. **Less sat waiting:** the size of the worst pile-up. For example: "The team had about 2 cards in progress at once instead of 14, so less sat waiting. The worst pile-up was 2 cards, down from 8." | No half appears unless FR12.1 shows a win. Each half appears only when Round 3's number is lower than Round 1's as shown on screen. Tested with both halves true, only the first, only the second, and neither. | Q3, Q8 |
| FR12.3 | The headline never claims a win that this game does not show. If Round 3 took as long or longer, it says so. If Round 3 was faster but delivered fewer cards than Round 1, it says both and gives no reason. If no card was finished in Round 1 or Round 3, it says that instead. | Tested for a win, a tie, a loss, a faster round that delivered fewer cards, and each round with no finished card. Two averages that look the same on screen count as a tie. | Q3, and the owner at the approval of the code |
| FR12.4 | The headline comes first, then the five figures, then the pile-ups and charts. | The screen is in that order, and every figure from Increment 1 is still there. | INC, I1 |

**Worked example for FR8.2**

| End of day | Waiting after Analysis | Waiting after Dev |
|---|---|---|
| 3 | 2 | 0 |
| 4 | 5 | 1 |
| 5 | 3 | 5 |
| 6 | 5 | 0 |

The most cards in one column is 5. It first happened on day 4, in Analysis. **Worst pile-up: day 4, 5 cards finished in Analysis, waiting for Dev.** Six cards waited on day 4 in total, but a pile-up counts one column.

## Non-functional requirements

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| NFR10 | **The rules do not change.** | The results of all 200 games in the balance check, for every round, are saved before any code changes. A test compares each one with its saved result, and they are identical. Increment 1's tests of the rules pass without being edited. | Q1, Q9, INC |
| NFR11 | **Runs from disk.** The game still opens by double-clicking `index.html`, with no network, server, build step, install or added library. | It plays from start to finish that way, and the page loads only its own files. | PROJECT |
| NFR12 | **Fits the owner's window.** | At 940 by 640 pixels, neither the review nor the results screen scrolls sideways, and no text is cut off. Scrolling down is fine. | FEEDBACK (text wrapped in the owner's window), Q9 |
| NFR13 | **Readable.** | Text has a contrast of at least 4.5 to 1. The new buttons work from the keyboard. | Accessibility, assumption A2 |
| NFR14 | **Does it explain the result?** After playing, the owner says in their own words why Round 3 went better, pointing at what on the screen shows it. They also say whether the difference is now obvious, and whether the charts are easy to read. If someone new can play, they are asked why too, without help. | The owner's explanation covers three points: less was started at once, less sat waiting, and each card finished sooner. All answers are written down, and a "no" or "partly" goes into `docs/feedback.md`. If nobody new plays, the increment can finish, but the newcomer question stays marked as open. | INC, Q7 |

## Constraints

- Plain HTML, CSS and JavaScript, with no packages. Charts are drawn in the page. (PROJECT, Q5)
- Rules stay in the engine, words and figures in the view, and drawing in the page. (PROJECT)
- Tests come before code. (PROJECT)
- No text is typed by the player, so none needs checking. (I1)

## Assumptions

- **A1:** when two columns tie on the same day, the one further left is shown. Some rule is needed so that the same game always shows the same picture.
- **A2:** the accessibility points (FR11.5, NFR13) were not discussed. They follow common practice, and a chart that relies on colour alone would be hard for some people to read.
- **A3:** no history is kept after the page closes or a new game starts, because saving is not part of this increment.

## Out of scope

Drawn faces, new colours for the game, a different person for some stages, blockers, defects, predictions, following one card, sick days, the RPG theme, and counting refused moves. (INC, FEEDBACK)

## Open questions

- Should the reviews after Rounds 2 and 3 also show the earlier rounds' figures beside the new ones? This is easier to judge by eye, so the mockups will show it. Either choice meets FR9.2.
- Would a newcomer see the lesson? Only a newcomer can answer that. (NFR14)
