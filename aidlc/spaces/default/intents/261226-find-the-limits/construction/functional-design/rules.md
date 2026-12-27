# Rules: find the limits yourself

The decisions the game makes, from `requirements.md`. The numbers carry on from Increment 6, which ended with group 19. Its rules still apply.

```yaml
rules:
  - id: BR20.1
    statement: The team chooses each limit, from 1 to 6.
    category: validation
    applies_to: Round 3
    trigger: The introduction to a round whose policy has limits is shown
    logic: "Show a choice from 1 to 6 for Analysis, Dev and Test, all empty in every new game, with the hint and the new text. Name no set of limits."
    violation: A test fails.
    source: [FR28.1, FR28.2]
  - id: BR20.2
    statement: No round with limits starts without all three.
    category: validation
    applies_to: Round 3
    trigger: The player starts the round
    logic: "IF a limit is missing THEN say which, in column order, go to the first empty choice, and start nothing. ELSE go on to the guess (BR22.1). The engine itself also refuses to start a game's round without them."
    violation: The message names what is missing.
    source: [FR28.3]
  - id: BR20.3
    statement: The limits are the team's, for everyone.
    category: policy
    applies_to: Round
    trigger: Anyone takes a card into a column
    logic: "IF the column holds as many cards as its present limit, or more, THEN refuse, for players and simulated teammates. As the team's choice, anything but three whole numbers from 1 to 6 is refused."
    violation: The move is refused, as today.
    source: [FR28.4, NFR48]
  - id: BR20.4
    statement: The limits used are shown afterwards.
    category: policy
    applies_to: The review of Round 3 and the results screen
    trigger: Either screen opens
    logic: "Show the first set. IF there was a change THEN show the second set too, with its day."
    violation: None.
    source: [FR28.5]
  - id: BR21.1
    statement: Limits can change once a round.
    category: constraint
    applies_to: Round 3
    trigger: The player confirms new limits
    logic: "IF the round is being played, has limits, and has not changed them yet, and the new set differs from the present one, THEN change them and note the day. IF the set is the same THEN close and change nothing. ELSE refuse."
    violation: The button is off once the change is used.
    source: [FR29.1, FR29.2]
  - id: BR21.2
    statement: A change is free and counts at once.
    category: policy
    applies_to: Round 3
    trigger: The limits change
    logic: "Change nothing but the limits: no points, turns, cards or moods."
    violation: A test fails.
    source: [FR29.3]
  - id: BR21.3
    statement: Cards stay when a limit drops below them.
    category: policy
    applies_to: Column
    trigger: The limits change
    logic: "IF a column holds more cards than its new limit THEN they stay, the column shows as full, and BR20.3 refuses new ones until it holds fewer than the limit."
    violation: None.
    source: [FR29.4]
  - id: BR21.4
    statement: Choosing stops the simulation.
    category: policy
    applies_to: The board
    trigger: The choices open
    logic: "Stop the simulation, and allow nothing else on the board until the player confirms or cancels. The simulation stays off afterwards."
    violation: None.
    source: [FR29.5]
  - id: BR22.1
    statement: A guess comes before Rounds 2 and 3.
    category: validation
    applies_to: Rounds 2 and 3
    trigger: The player starts the round
    logic: "IF no guess is made THEN say \"Make a guess first.\", go to the guess, and start nothing. ELSE remember the guess and start. The choice is empty at every introduction, so an old guess never counts twice."
    violation: The message asks for a guess.
    source: [FR30.1, FR30.2]
  - id: BR22.2
    statement: More, about the same or less.
    category: calculation
    applies_to: Two rounds in a row
    trigger: The review of Round 2 or 3 opens
    logic: "Round both values to whole tenths of a coin, as shown. IF the round delivered over 20 tenths more than the last one THEN more, IF over 20 tenths less THEN less, ELSE about the same."
    violation: None.
    source: [FR30.3, FR30.4]
  - id: BR22.3
    statement: A guess has no effect.
    category: constraint
    applies_to: Game
    trigger: A guess is made or shown
    logic: "Never score it, and never use it in a rule of play."
    violation: A test fails.
    source: [FR30.5]
  - id: BR23.1
    statement: A try plays the round by itself.
    category: calculation
    applies_to: Try
    trigger: The player tries a set of limits
    logic: "Play Round 3 with these limits, everyone automatic: once with the setup of this game, and once with each of the 200 setups. Take the figures of the first, and the medians of the 200. IF these limits were tried before THEN use the next new set of cards instead of those of this game. New set 1 is the same for all limits, and so on."
    violation: None.
    source: [FR31.2, FR31.3]
  - id: BR23.2
    statement: Two rows are there from the start.
    category: policy
    applies_to: The What if? table
    trigger: The results screen opens
    logic: "Add a try with the last limits the team used, called \"Your limits\" or, after a change, \"Your limits after the change\". They are played for all 10 days. Then add one with no limits."
    violation: None.
    source: [FR31.4, FR31.5]
  - id: BR23.3
    statement: One row for each try.
    category: constraint
    applies_to: The What if? table
    trigger: The player tries a set of limits
    logic: "IF a limit is missing THEN say which, as in BR20.2, and play nothing. ELSE add a row at the bottom and mark it as the latest. IF it has new cards THEN its name says so, with their number. Announce the limits and both values."
    violation: None.
    source: [FR31.1, FR31.3, FR31.6, FR31.7]
  - id: BR23.4
    statement: Tries change nothing else.
    category: constraint
    applies_to: Game
    trigger: The player tries a set of limits
    logic: "The rounds, their figures and the headline stay as they are. A new game clears the tries and empties the lists."
    violation: A test fails.
    source: [FR31.6]
  - id: BR24.1
    statement: The results screen admits a loss to Round 2.
    category: policy
    applies_to: The results screen
    trigger: The results screen opens
    logic: "IF BR22.2 gives less for Round 3 against Round 2 THEN add the sentence of FR32.1 on a line of its own, after the headline and its reason or note, whatever those say. It names no cause."
    violation: A test fails.
    source: [FR32.1]
```

## Summary

| Rule | In short |
|---|---|
| BR20.1 to BR20.4 | The team picks three limits from 1 to 6 before Round 3, everyone plays by them, and the review shows them |
| BR21.1 to BR21.4 | They can change once, for free. Cards already there stay |
| BR22.1 to BR22.3 | A guess before Rounds 2 and 3, shown later beside the result. 2 coins or less is about the same |
| BR23.1 to BR23.4 | Each try plays the round by itself, with the team's cards and with 200 other games, and adds one row |
| BR24.1 | If Round 3 lost to Round 2, the results screen says so |
