# Rules: stress causes mistakes

The decisions the game makes, from `requirements.md`. The numbers carry on from Increment 4, which ended with group 17. Its rules still apply. "Stressed" always means having held two or more cards at any time today.

```yaml
rules:
  - id: BR18.1
    statement: Ten sensitive cards, spread through the deck.
    category: policy
    applies_to: Setup
    trigger: A game is set up
    logic: "IF a game is set up THEN from each of 1-5, 6-10, 11-15, 16-20 and 21-24, leave out the card with a planned defect, and draw 2 different cards of the rest."
    violation: None.
    source: [FR26.1]
  - id: BR18.2
    statement: The urgent card is sensitive in half of the games.
    category: policy
    applies_to: Setup
    trigger: A game is set up
    logic: "IF a game is set up THEN draw with a chance of 1 in 2 whether the urgent card is sensitive."
    violation: None.
    source: [FR26.1]
  - id: BR18.3
    statement: The sensitive cards do not depend on the round.
    category: constraint
    applies_to: Setup
    trigger: A round starts
    logic: "IF a round starts THEN its sensitive cards are those of the setup."
    violation: A test fails.
    source: [FR26.1, FR26.5, NFR40]
  - id: BR18.4
    statement: The game remembers who was stressed while building.
    category: policy
    applies_to: Card
    trigger: Someone spends points on the Dev work of a card
    logic: "IF they have held two or more cards at any time today, up to this moment, THEN add them to the stressed builders of the card, once. Clearing a problem, fixing a defect, Analysis and Test do not count."
    violation: None.
    source: [FR26.2]
  - id: BR18.5
    statement: Stress turns into a defect when Dev is finished.
    category: policy
    applies_to: Card
    trigger: The Dev work of a card is finished
    logic: "IF the card is sensitive, has no defect, and has at least one stressed builder THEN it gets a hidden defect that is from stress. ELSE nothing changes."
    violation: None.
    source: [FR26.2, FR26.3, FR26.4]
  - id: BR18.6
    statement: Everyone starts the day with at least 1 point.
    category: calculation
    applies_to: Person
    trigger: A day starts
    logic: "IF stress is on, and someone has no points left once the morning's cards are handed out, THEN they get 1 point back. During the day, switching can still take what is left."
    violation: None.
    source: [NFR44]
  - id: BR19.1
    statement: The counts of a round.
    category: calculation
    applies_to: RoundResult
    trigger: A round ends
    logic: "Count the defects from stress on all cards, also those that left the board. Made = all of them. Found = those that testing found, fixed or not."
    violation: None.
    source: [FR27.2, FR27.3]
  - id: BR19.2
    statement: The message names who was stressed.
    category: policy
    applies_to: The message on the board
    trigger: Testing finds a defect
    logic: "IF the defect is from stress THEN after the sentence about the builder, add \"Sam was stressed while working on it.\" with all stressed builders. ELSE leave the message as it is."
    violation: None.
    source: [FR27.1]
  - id: BR19.3
    statement: The new row.
    category: policy
    applies_to: The review and the results screen
    trigger: Either screen opens
    logic: "Below \"Stressed days\", show \"Mistakes made under stress\". IF none were made THEN \"None\", ELSE the cards and how many were found."
    violation: None.
    source: [FR27.2]
  - id: BR19.4
    statement: Nothing gives it away.
    category: constraint
    applies_to: The board
    trigger: A card is shown
    logic: "IF a card has a hidden defect from stress, or is sensitive, THEN everything shown about it is the same as for a card without."
    violation: A test fails.
    source: [FR27.4]
  - id: BR19.5
    statement: Players are told before play.
    category: policy
    applies_to: How to play
    trigger: The start screen is shown
    logic: "Show \"Stressed people make more mistakes.\" after the line about the faces."
    violation: A test fails.
    source: [FR27.5]
```

## Summary

| Rule | In short |
|---|---|
| BR18.1 to BR18.3 | Ten sensitive cards, and perhaps the urgent card, are drawn once and are the same in every round |
| BR18.4, BR18.5 | Someone stressed builds a sensitive card, and it gets a hidden defect when Dev is finished |
| BR18.6 | However many cards someone holds, they start each day with at least 1 point, also after a card handed out in the morning |
| BR19.1 to BR19.3 | The message, the count and the new row |
| BR19.4, BR19.5 | Nothing gives it away on the board, but "How to play" says that stress causes mistakes |

## Why BR18.6 is needed

In Round 1 a defect goes back to its builder, and each extra card costs a point a day. With more defects than before, one person can hold 8 cards. That takes all their points every day, so nothing they hold can ever be finished. The random-moves test found this in 1 of 200 games. With BR18.6 it no longer happens.

In 200 automatic games nobody ever lost a whole day this way, so BR18.6 changes nothing in ordinary play.
