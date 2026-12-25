# Rules: when work goes wrong

The decisions the game makes, from `requirements.md` and the answer in `functional-design-questions.md` (**D-Q1**). "Round 1" below always means "a round in which cards are handed out", because no rule may look at a round's number (NFR15).

**Finishing a card**, in these rules, means finishing its work in a column, or fixing its defect.

```yaml
rules:
  # ---- What goes wrong, and where ----
  - id: BR1.1
    statement: Five cards have a problem, spread through the deck.
    category: policy
    applies_to: Setup
    trigger: A game is set up
    logic: "IF a game is set up THEN draw one card from each of 1-5, 6-10, 11-15, 16-20 and 21-24. For each, draw a column (Analysis, Dev or Test) and one of three texts."
    violation: None. It cannot fail.
    source: [FR13.1, NFR20]
  - id: BR1.2
    statement: Five cards have a hidden defect, spread the same way.
    category: policy
    applies_to: Setup
    trigger: A game is set up
    logic: "IF a game is set up THEN draw one card from each of the same five groups, separately from the problems."
    violation: None. It cannot fail.
    source: [FR16.1]
  - id: BR1.3
    statement: Three cards need a card from the batch just before theirs.
    category: policy
    applies_to: Setup
    trigger: A game is set up
    logic: "IF a game is set up THEN draw one card from each of 5-8, 9-12 and 13-16, and for each draw the card it needs from the four cards before that group."
    violation: None. It cannot fail.
    source: [FR14.1, FR14.2]
  - id: BR1.4
    statement: What goes wrong does not depend on the round.
    category: constraint
    applies_to: Setup, Problem, Defect
    trigger: A round starts
    logic: "IF a round starts THEN every card begins with the same problem, defect and needed card as in the other rounds, all still hidden or waiting."
    violation: A test fails.
    source: [FR13.1, FR14.1, FR16.1, NFR15]

  # ---- Problems ----
  - id: BR2.1
    statement: A problem appears halfway through the work in its column.
    category: constraint
    applies_to: Problem
    trigger: Work is done on a card whose hidden problem is in this column
    logic: "IF the work done in the column reaches half of it, rounded up, THEN work stops there, the problem opens, and the person keeps the capacity they have not used."
    violation: None. Work beyond that point is not done.
    source: [FR13.2]
  - id: BR2.2
    statement: An open problem stops all other work on the card.
    category: constraint
    applies_to: Card
    trigger: Someone acts on the card
    logic: "IF the card has an open problem THEN acting on it clears the problem and does no other work."
    violation: No work is ever recorded on it.
    source: [FR13.3]
  - id: BR2.3
    statement: Clearing costs 3 points for anyone.
    category: calculation
    applies_to: Problem
    trigger: Someone clears a problem
    logic: "IF a person clears a problem THEN spend the smaller of their capacity and the points left, one for one, whatever their specialty. At 0 the problem is cleared and the card's earlier work is still there."
    violation: None.
    source: [FR13.3, FR13.4]
  - id: BR2.4
    statement: Who may clear a problem follows who may help.
    category: authorization
    applies_to: Problem
    trigger: Someone tries to clear a problem
    logic: "IF helping is allowed THEN anyone may clear it, ELSE only the person who holds the card, and only when BR4.4 allows it."
    violation: Refused at no cost, with the existing message for someone else's card.
    source: [FR13.5]

  # ---- Dependencies ----
  - id: BR3.1
    statement: A card cannot be started before the card it needs.
    category: validation
    applies_to: Card
    trigger: Someone takes a card from the backlog
    logic: "IF the needed card is still in the backlog THEN refuse."
    violation: "Refused at no cost: 'Card 9 needs card 5, which hasn't been started. Start card 5 first.'"
    source: [FR14.4]
  - id: BR3.2
    statement: A card cannot have Dev work until the card it needs is done.
    category: constraint
    applies_to: Card
    trigger: Someone works on the card in Dev
    logic: "IF the needed card is not done THEN refuse the work."
    violation: "Refused at no cost: 'Card 9 needs card 5, which isn't done yet. Choose something else for Priya.'"
    source: [FR14.5]
  - id: BR3.3
    statement: When people choose their work, such a card stays in Analysis.
    category: validation
    applies_to: Card
    trigger: Someone takes the card into Dev in Round 2 or 3
    logic: "IF the needed card is not done THEN refuse the move. This comes before the check for a full column."
    violation: The same message as BR3.2, at no cost.
    source: [FR14.6]
  - id: BR3.4
    statement: The Round 1 manager ignores dependencies.
    category: policy
    applies_to: Handing out cards
    trigger: A card is handed out for Dev
    logic: "IF it is the card's turn THEN hand it out, even when it needs a card that is not done. It is then stuck in Dev with its owner."
    violation: None.
    source: [FR14.7]
  - id: BR3.5
    statement: A dependency stays visible until it no longer matters.
    category: policy
    applies_to: Card
    trigger: The card is shown
    logic: "IF the needed card is not done THEN the card names it."
    violation: None.
    source: [FR14.3]

  # ---- Being stuck in Round 1 ----
  - id: BR4.1
    statement: Who is given a card.
    category: policy
    applies_to: Handing out cards
    trigger: A day starts, a card is finished, or a card gets stuck, in Round 1
    logic: "IF a person holds no workable card, no card with a defect and no due problem THEN they are given a card, if there is one for them."
    violation: None.
    source: [FR15.1, FR15.2]
  - id: BR4.2
    statement: When a problem is due.
    category: policy
    applies_to: Problem
    trigger: A person finishes a card, or begins to clear a problem, in Round 1
    logic: "IF a person finishes a card THEN every open problem they hold becomes due. IF they have begun to clear a problem THEN that one is due. A due problem comes before a new card."
    violation: None.
    source: [FR15.2]
  - id: BR4.3
    statement: The order of work in Round 1.
    category: policy
    applies_to: Person
    trigger: A person acts in Round 1
    logic: "IF they hold a workable card without a defect THEN work on it, ELSE IF they hold an open problem THEN clear it, ELSE IF they hold a defect THEN fix it, ELSE pass. The oldest card first within each."
    violation: See BR4.4.
    source: [FR15.2]
  - id: BR4.4
    statement: The player follows that order too.
    category: validation
    applies_to: Person
    trigger: The player clicks a problem or a defect in Round 1
    logic: "IF BR4.3 puts another kind of work first THEN refuse. Of several problems, or several defects, the player may pick any."
    violation: "Refused at no cost: 'Sam has to finish Card 13 before clearing Card 7.' or 'Sam has to clear Card 7 before fixing Card 6.'"
    source: [FR15.2, D-Q1]
  - id: BR4.5
    statement: Holding a second card costs a point, also when it was not chosen.
    category: calculation
    applies_to: Person
    trigger: A person is given a card, or a defect comes back to them
    logic: "IF they now hold more cards than at any time today THEN charge a point for each extra card, up to the capacity they have left. At the start of the next day it is charged again."
    violation: None.
    source: [FR15.1, FR16.7]

  # ---- Being stuck in Rounds 2 and 3 ----
  - id: BR5.1
    statement: The habits of automatic players when people choose their work.
    category: policy
    applies_to: Person
    trigger: An automatic player acts in Round 2 or 3
    logic: "The first that is allowed: (1) clear a problem on a card they hold that appeared on an earlier day, (2) work on a card they hold, or fix its defect, (3) take waiting work in their specialty, where a defect nobody holds counts as waiting work for a developer, and after that a card waiting for Test that the tester built, (4) start a card from the backlog, (5) clear a problem on a card they hold that appeared today, (6) help, by BR5.2, (7) pass. The oldest card first within each."
    violation: None.
    source: [FR15.3, FR15.5]
  - id: BR5.2
    statement: The order of helping.
    category: policy
    applies_to: Person
    trigger: An automatic player reaches step 6
    logic: "(1) Clear a teammate's problem, (2) fix a defect, (3) work on a teammate's card, in their own specialty first. The oldest card first within each."
    violation: None.
    source: [FR15.4]
  - id: BR5.3
    statement: Hopping still comes first.
    category: policy
    applies_to: Person
    trigger: An automatic player who holds a card begins a day on which they hop
    logic: "IF steps 3 or 4 of BR5.1 give them something THEN do that before anything else."
    violation: None.
    source: [FR15.3]
  - id: BR5.4
    statement: The player may choose freely.
    category: authorization
    applies_to: Person
    trigger: The player clicks a problem or a defect in Round 2 or 3
    logic: "IF they have capacity left THEN one click clears or fixes until it is finished or the capacity runs out."
    violation: Refused when they have no capacity left, as now.
    source: [FR15.6]
  - id: BR5.5
    statement: Cards in trouble take up room.
    category: constraint
    applies_to: Column
    trigger: Someone takes a card into a limited column
    logic: "IF the column's cards, including stuck cards and cards with a defect, reach the limit THEN refuse."
    violation: The existing message for a full column.
    source: [FR15.7]

  # ---- Defects ----
  - id: BR6.1
    statement: A hidden defect is found when testing finishes.
    category: constraint
    applies_to: Defect
    trigger: The last Test work on the card is done
    logic: "IF the card has a hidden defect THEN it stays in Test as rework instead of moving to Done."
    violation: None.
    source: [FR16.2]
  - id: BR6.2
    statement: What a defect costs.
    category: calculation
    applies_to: Defect
    trigger: The defect is found
    logic: "Cost = 2 + the day it is found - the day Dev finished, and at most 6. It does not change after that."
    violation: None.
    source: [FR16.3]
  - id: BR6.3
    statement: Fixing is Dev work.
    category: calculation
    applies_to: Defect
    trigger: Someone fixes a defect
    logic: "IF the person is a developer THEN each point of capacity takes 1 point off, ELSE half a point."
    violation: None.
    source: [FR16.4]
  - id: BR6.4
    statement: Who holds a card with a defect.
    category: policy
    applies_to: Card
    trigger: A defect is found, or someone starts to fix one that nobody holds
    logic: "IF cards are handed out THEN the builder holds it from that moment, ELSE nobody holds it until someone starts to fix it, and then they do. No room in a column is needed."
    violation: None.
    source: [FR16.7]
  - id: BR6.5
    statement: Who may fix it.
    category: authorization
    applies_to: Defect
    trigger: Someone tries to fix a defect
    logic: "IF helping is allowed THEN anyone, also when someone else holds it, ELSE only the builder, and only when BR4.4 allows it."
    violation: Refused at no cost.
    source: [FR16.5]
  - id: BR6.6
    statement: A fixed card is done.
    category: constraint
    applies_to: Card
    trigger: The last point of a defect is fixed
    logic: "IF no points are left THEN the card moves to Done today, without more testing."
    violation: None.
    source: [FR16.6]

  # ---- A different person tests ----
  - id: BR7.1
    statement: The builder is whoever took the card into Dev.
    category: policy
    applies_to: Card
    trigger: A card enters Dev, taken or handed out
    logic: "IF a card enters Dev THEN remember who took it. Helping in Dev or doing its Analysis does not count, except under BR7.5."
    violation: None.
    source: [FR17.1]
  - id: BR7.2
    statement: The builder does no Test work on it.
    category: authorization
    applies_to: Card
    trigger: The builder takes the card into Test, or works on it there
    logic: "IF the person is the builder and the action is Test work THEN refuse. This comes before the check for a full column."
    violation: "Refused at no cost: 'Sam took Card 7 into Dev, so someone else has to test it. Choose something else for Sam.' Someone who was given the card or took it over 'did the Dev work on Card 7'."
    source: [FR17.1, FR17.2]
  - id: BR7.3
    statement: The builder may clear and fix.
    category: authorization
    applies_to: Card
    trigger: The builder acts on a problem or a defect in Test
    logic: "IF the action clears a problem or fixes a defect THEN BR7.2 does not apply."
    violation: None.
    source: [FR17.4]
  - id: BR7.4
    statement: The manager looks further for someone who may not test.
    category: policy
    applies_to: Handing out cards
    trigger: The next card to test was built by the person who is free
    logic: "IF this person may not test the card THEN look for the next card they may have, in the usual order: their specialty first, then the oldest batch. IF there is none THEN they stay free, and the next free person is considered."
    violation: None.
    source: [FR17.3]
  - id: BR7.5
    statement: Taking a card into Dev only counts with work on it that day.
    category: policy
    applies_to: Card
    trigger: The day ends, or a teammate finishes the Dev work, and the taker has done no work on a card they took into Dev that day
    logic: "IF cards are handed out THEN nothing changes. ELSE IF a teammate worked on it THEN the first who did holds it and is its builder. ELSE it goes back to 'ready' in Analysis with no builder, even over the limit. Points already paid for switching are not given back."
    violation: None.
    source: [FR17.5]

  # ---- Figures ----
  - id: BR8.1
    statement: How long a card was blocked.
    category: calculation
    applies_to: Card
    trigger: A day ends
    logic: "IF the card has an open problem, or has finished Analysis and needs a card that is not done, THEN add 1 to its stuck days. Both at once still add 1."
    violation: None.
    source: [FR18.5]
  - id: BR8.2
    statement: Average time blocked.
    category: calculation
    applies_to: RoundResult
    trigger: A round ends
    logic: "Average of the stuck days of every card that got stuck, done or not. IF none got stuck THEN there is no figure, and the row says 'Nothing got stuck'."
    violation: None.
    source: [FR18.5]
  - id: BR8.3
    statement: Points to fix each defect. The average cost of the defects found, fixed or not. The total spent is kept for the balance report.
    category: calculation
    applies_to: RoundResult
    trigger: A round ends
    logic: "Add up all capacity spent on fixing, and count the defects found and fixed. IF none was found THEN the row says 'None found'."
    violation: None.
    source: [FR18.6]
  - id: BR8.4
    statement: Why a card waited.
    category: policy
    applies_to: WaitingReason
    trigger: A day ends in Round 2 or 3
    logic: "IF the card needs a card that is not done THEN the reason is 'needs', even when the next column is full. In Round 1 the reasons stay as they are."
    violation: None.
    source: [FR18.7]
  - id: BR8.5
    statement: Cards in trouble count as being worked on.
    category: policy
    applies_to: The charts
    trigger: A day ends
    logic: "IF a card is in Doing THEN it counts as being worked on, also when it is stuck or in rework."
    violation: None.
    source: [FR18.10]

  - id: BR8.6
    statement: Clearing and fixing count as busy.
    category: calculation
    applies_to: RoundResult
    trigger: A round ends
    logic: "Percent busy counts capacity spent on work, on clearing problems and on fixing defects. Points lost to switching or passing do not count, as now."
    violation: None.
    source: [FR13.3, FR16.4]

  # ---- Words on the screen ----
  - id: BR9.1
    statement: One label says what is wrong.
    category: policy
    applies_to: Card
    trigger: A card is shown
    logic: "IF it has an open problem THEN 'Blocked: 3 points', ELSE IF it has a found defect THEN 'Defect: 5 points' and 'Rework', ELSE IF it needs a card that is not done THEN 'Needs card 5'. The points are those still to spend."
    violation: None.
    source: [FR18.1, FR14.3]
  - id: BR9.2
    statement: Surprises are announced.
    category: policy
    applies_to: Messages
    trigger: A problem appears or a defect is found
    logic: "IF a problem appears THEN 'Test server is down. Card 7 is blocked.' IF a defect is found THEN 'Tess found a defect in Card 7. Sam took it into Dev. Dev was finished 3 days ago.', or 'earlier today' for the same day and '1 day ago' for one."
    violation: None.
    source: [FR18.2]
  - id: BR9.3
    statement: Refusals list what can be done now.
    category: policy
    applies_to: Messages
    trigger: A move is refused
    logic: "IF the person can clear a problem, fix a defect, finish a card or help THEN list each with its cards, and highlight those cards."
    violation: None.
    source: [FR18.3]
  - id: BR9.4
    statement: Seven figures.
    category: policy
    applies_to: The review and the results screen
    trigger: Either screen opens
    logic: "Show the five figures as now, then 'Average time blocked' and 'Points to fix each defect', each with its coffee shop example."
    violation: None.
    source: [FR18.4]
  - id: BR9.5
    statement: Three questions, one of them new.
    category: policy
    applies_to: The review
    trigger: The questions are shown
    logic: "Show the three questions for that round from docs/increments.md, word for word."
    violation: A test fails.
    source: [FR18.8]
  - id: BR9.6
    statement: The rules are told before play.
    category: policy
    applies_to: The introductions
    trigger: A round is introduced
    logic: "Before Round 1, say what can go wrong and that someone else has to test. Before every round, say who clears problems and fixes defects."
    violation: None.
    source: [FR18.9]
```

## Summary

| Group | In short |
|---|---|
| BR1 | 5 problems, 5 defects and 3 dependencies, spread through the deck so that every game meets some early |
| BR2 | A problem appears halfway, stops the card, and costs anyone 3 points |
| BR3 | A card waits for the card it needs, and cannot be started before it |
| BR4 | Round 1: get another card, finish it, clear the problem, then fix the defect. The player follows this too |
| BR5 | Rounds 2 and 3: one list of habits for both, and the player chooses freely |
| BR6 | A defect is found after testing and costs more the later it is found |
| BR7 | Whoever took a card into Dev does not test it |
| BR8 | How the new figures are counted |
| BR9 | What the screens say |
