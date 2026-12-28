# Rules: a team of any size

The decisions the game makes, from `requirements.md`. The numbers carry on from Increment 7, which ended with group 24. Its rules still apply.

```yaml
rules:
  - id: BR25.1
    statement: A game starts with setting up the team.
    category: policy
    applies_to: The setup screen
    trigger: The page opens, or a new game is asked for
    logic: "Show the number of people and a box for each name, filled in with the last team, or at first with 4 people and ready-made names. Offer 2 to 12 and nothing else."
    violation: A test fails.
    source: [FR33.1, FR33.3, FR33.6]
  - id: BR25.2
    statement: The roles follow from the number.
    category: calculation
    applies_to: Team
    trigger: The number is chosen
    logic: "Take the mix of numbersBySize, analysts first, then developers, then testers. Show each role beside the name. Nobody can change it."
    violation: A test fails.
    source: [FR33.2]
  - id: BR25.3
    statement: A name belongs to a place in the team.
    category: policy
    applies_to: TeamForm
    trigger: The number changes
    logic: "Keep all 12 names, and show as many as there are people."
    violation: A test fails.
    source: [FR33.5]
  - id: BR25.4
    statement: Names are tidied.
    category: calculation
    applies_to: Person
    trigger: The player leaves a box, or starts
    logic: "Drop spaces at both ends, and make several spaces in a row one. IF nothing is left THEN use the ready-made name of this place. A box takes no more than 14 characters."
    violation: None.
    source: [FR33.3, FR33.4]
  - id: BR25.5
    statement: No two people have the same name.
    category: validation
    applies_to: Team
    trigger: The player starts a game, or goes back to one
    logic: "Compare the tidied names of the people in this team without looking at capitals, also ready-made ones. IF two are the same THEN name the first pair, go to the box of the second one, and do nothing else."
    violation: The message says who, and what to do.
    source: [FR33.4, FR33.7]
  - id: BR25.6
    statement: A running game can be gone back to.
    category: policy
    applies_to: The setup screen
    trigger: It is opened while a game exists
    logic: "Stop the simulation, and offer \"Back to the game\" beside \"Start a new game\". Going back uses the corrected names of the people in the game (BR25.5), and changes nothing else. IF another number was picked THEN it is ignored, and the list shows that of the game the next time."
    violation: A test fails.
    source: [FR33.7]
  - id: BR25.7
    statement: The game uses the name of the moment.
    category: policy
    applies_to: All words and screens
    trigger: A person is named
    logic: "Look the name up in the team of this game, and keep no copy anywhere else. IF a name was corrected THEN the message on the board, which is already made, is replaced by 'Names corrected. The game goes on where it was.'"
    violation: A test fails.
    source: [FR33.7, FR33.8]
  - id: BR25.8
    statement: A name is only text.
    category: constraint
    applies_to: Person
    trigger: A name is typed or shown
    logic: "Never read it as page content, code or part of an address or selector. Never store or send it."
    violation: A test fails.
    source: [NFR63, NFR64]
  - id: BR26.1
    statement: The deck grows with the team.
    category: calculation
    applies_to: DeckNumbers
    trigger: A game is set up
    logic: "Cards are 6 for each person. Problems and defects are 5, and needs and unwanted cards 3, for every 24 cards. Halves round up. The cards that stress can spoil are 2 for each defect. There is one urgent request, worth 6 coins."
    violation: A test fails.
    source: [FR34.1, FR34.2]
  - id: BR26.2
    statement: The last batch may be smaller.
    category: policy
    applies_to: Round 1
    trigger: Cards are put in batches
    logic: "Batches of 4 in order. What is left at the end is a batch too. A card that needs another is never in it."
    violation: A test fails.
    source: [FR34.2]
  - id: BR26.3
    statement: Two specialties count in full, both.
    category: policy
    applies_to: Person
    trigger: Any rule or habit asks for a specialty
    logic: "IF the column is one of the person's specialties THEN they are a specialist for it: full speed, first choice of waiting work, and first in line for cards that are handed out. Of several cards that fit, the order of today decides."
    violation: A test fails.
    source: [FR34.3]
  - id: BR26.4
    statement: No other rule looks at the size.
    category: constraint
    applies_to: All rules of play
    trigger: Any
    logic: "Points, switching, batches, helping, testing by someone else and turns stay as they are. So does the habit to help test a card that a tester built, also when there are other testers."
    violation: A test fails.
    source: [FR34.4, NFR58, NFR62]
  - id: BR26.5
    statement: The highest limit follows from the developers.
    category: calculation
    applies_to: The choice of limits
    trigger: Limits are chosen, changed or tried
    logic: "The highest is 3 for each developer, and at least 6. Anything above is refused, as today."
    violation: The choice is refused.
    source: [FR34.5]
  - id: BR26.6
    statement: The hint names the team.
    category: policy
    applies_to: The introduction to Round 3
    trigger: It opens
    logic: "Count the people of each role, with '1 analyst' or '3 analysts'. For 2 people: 'You have 1 person for Analysis and Test, and 1 developer.' The sentence about 1 or 2 cards per specialist stays, but IF the team has 3 people THEN it says 2 cards per specialist."
    violation: A test fails.
    source: [FR34.6]
  - id: BR26.7
    statement: About the same depends on the size.
    category: calculation
    applies_to: Two rounds in a row
    trigger: A guess is asked for, a review opens or the results open
    logic: "IF the team has 2 or 3 people THEN 1 coin or less, ELSE 2 coins or less. The note below the guess says which."
    violation: A test fails.
    source: [FR34.7]
  - id: BR26.8
    statement: A try is played by this team.
    category: calculation
    applies_to: Try
    trigger: A set of limits is tried
    logic: "Play the game's own cards and the 200 typical games with a team of this size. Figures that were kept count only for the same size."
    violation: A test fails.
    source: [FR34.8]
  - id: BR26.9
    statement: Everyone has an animal of their own.
    category: policy
    applies_to: Game
    trigger: A game is set up
    logic: "Draw one for each person from 12, without putting any back, from the random numbers that only animals use."
    violation: A test fails.
    source: [FR34.9]
  - id: BR26.10
    statement: Stressed days are counted out of 10 for each person.
    category: calculation
    applies_to: The tables of a review and of the results
    trigger: Either is shown
    logic: "The number behind 'out of' is 10 times the number of people, so 40 for 4 people."
    violation: A test fails.
    source: [FR34.4]
  - id: BR27.1
    statement: A review opens without results.
    category: policy
    applies_to: ReviewState
    trigger: A review opens
    logic: "Show the title, the question for the group, the guess and the limits as the team chose them, the timer, and 'Show the results'. Leave everything else out, also for screen readers."
    violation: A test fails.
    source: [FR35.1, FR35.2]
  - id: BR27.2
    statement: One click shows everything.
    category: policy
    applies_to: ReviewState
    trigger: The player shows the results
    logic: "Show the whole review as in Increment 7, and the way on. The button goes, and the focus moves to the title of the results. There is no way back to before."
    violation: A test fails.
    source: [FR35.3]
  - id: BR27.3
    statement: The comparison is not held back.
    category: policy
    applies_to: The results screen
    trigger: The review of Round 3 is left
    logic: "Open it as today."
    violation: A test fails.
    source: [FR35.4]
  - id: BR27.4
    statement: The end of a round gives nothing away.
    category: policy
    applies_to: The message on the board
    trigger: The last day ends
    logic: "Say only 'Round 1 is over.', with the number of the round. The sentences about untouched cards are left out on the last day too."
    violation: A test fails.
    source: [FR35.5]
  - id: BR28.1
    statement: The timer counts by the clock.
    category: calculation
    applies_to: Timer
    trigger: It runs
    logic: "What is left is the end time minus the time now, in whole seconds, rounded up."
    violation: A test fails.
    source: [FR36.1]
  - id: BR28.2
    statement: The timer can wait and start over.
    category: policy
    applies_to: Timer
    trigger: Pause, Continue or Reset
    logic: "Pause keeps what is left. Continue sets a new end time from it. Reset goes back to ready with the chosen minutes. The minutes can be chosen only while it is ready."
    violation: A test fails.
    source: [FR36.1, FR36.2]
  - id: BR28.3
    statement: Time is up, and nothing else happens.
    category: policy
    applies_to: Timer
    trigger: Nothing is left
    logic: "Say 'Time is up' in a way that stands out, without sound. Reveal nothing and change no screen."
    violation: A test fails.
    source: [FR36.3]
  - id: BR28.4
    statement: The timer belongs to one review.
    category: policy
    applies_to: Timer
    trigger: The results are shown, or the review is left
    logic: "Showing the results, and a visit to the setup screen, leave it alone. Leaving the review for the next round or the comparison, or starting a new game, stops it. The next review starts ready, with the same minutes. A new page starts with 5."
    violation: A test fails.
    source: [FR36.4, FR33.7]
  - id: BR28.5
    statement: Screen readers hear three things.
    category: policy
    applies_to: Timer
    trigger: It starts, reaches its last minute, or ends
    logic: "Announce each once for each time it is started from ready. Pausing and continuing announce nothing."
    violation: A test fails.
    source: [FR36.5]
  - id: BR29.1
    statement: The simulation keeps its pace.
    category: calculation
    applies_to: The simulation
    trigger: It takes its next step
    logic: "The time for a step is that of the chosen speed. IF the team has more than 5 people THEN it is that time times 5, divided by the number of people. The time to read news stays the same."
    violation: A measurement fails.
    source: [NFR70]
  - id: BR30.1
    statement: Cards that nobody works on are stacked in a big team.
    category: policy
    applies_to: The backlog, Waiting and Done
    trigger: The board is drawn for 5 people or more
    logic: "Backlog in Round 1: by batch. Backlog in Rounds 2 and 3: cards whose needed card is not done go together, and the others by starting worth, 3 first. Waiting in Round 1: by batch. Done: all together. Waiting in Rounds 2 and 3, and Doing: no stacks."
    violation: A test fails.
    source: [FR37.1, FR37.2, FR37.6]
  - id: BR30.2
    statement: Some cards always stand alone.
    category: policy
    applies_to: Stacks
    trigger: A stack would hold them
    logic: "Leave out the urgent card, a card with an open problem or a found defect, a card that someone holds, the card that the simulation shows now, and a card that a message says is needed first. IF one card is left THEN draw it as a card. Cards that stand alone because of this rule come first."
    violation: A test fails.
    source: [FR37.3]
  - id: BR30.3
    statement: A stack tells what is in it.
    category: calculation
    applies_to: Stacks
    trigger: It is drawn
    logic: "Count its cards, add up what they are worth now and what they started with, and name its first card. In Done, only what they earned."
    violation: A test fails.
    source: [FR37.4]
  - id: BR30.4
    statement: A stack opens and closes with a click.
    category: policy
    applies_to: Stacks
    trigger: A click, or its button
    logic: "Open it in its place, or close it. This is no move: it changes no message and does not stop the simulation. Dragging a closed stack in the backlog or in Waiting drags its first card. All stacks are closed when a round starts."
    violation: A test fails.
    source: [FR37.5]
  - id: BR31.1
    statement: Four figures come first.
    category: policy
    applies_to: The review and the comparison
    trigger: The results are shown
    logic: "Show value delivered, average cycle time, percent busy, and started but not finished. Put the other seven under 'More details', closed, with the chart of the review, or with the pile-ups and charts of the comparison."
    violation: A test fails.
    source: [FR38.1, FR38.2, FR38.3]
```

## Summary

| Rule | In short |
|---|---|
| BR25.1 to BR25.8 | Pick 2 to 12 people and give them names. Roles follow, double names are refused, and names can be corrected later |
| BR26.1 to BR26.10 | The deck, its trouble, the highest limit and the animals grow with the team. Everything else stays |
| BR27.1 to BR27.4 | The group first says what it thinks. Then one click shows the results |
| BR28.1 to BR28.5 | A timer for the discussion, which never acts by itself |
| BR29.1 | A step takes less time in a big team, so a round does not drag |
| BR30.1 to BR30.4 | From 5 people on, cards that nobody works on are in stacks, which open with a click |
| BR31.1 | Four figures are in view, and the rest is under "More details" |
