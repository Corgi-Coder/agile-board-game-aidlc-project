# Rules: when plans change

The decisions the game makes, from `requirements.md` and `functional-design-questions.md`. The numbers carry on from Increment 3, which ended with group 9. Its rules still apply. **FR15.3** and **FR15.4** below are its lists of habits and of helping. "Round 1" always means "a round in which cards are handed out", because no rule may look at a round's number (NFR25).

```yaml
rules:
  # ---- What is drawn before play ----
  - id: BR10.1
    statement: Eight cards each of 1, 2 and 3 coins.
    category: policy
    applies_to: Setup
    trigger: A game is set up
    logic: "IF a game is set up THEN shuffle eight 1s, eight 2s and eight 3s, and give them to cards 1 to 24 in that order."
    violation: None.
    source: [FR19.1]
  - id: BR10.2
    statement: The urgent card is drawn like any other.
    category: policy
    applies_to: Setup
    trigger: A game is set up
    logic: "IF a game is set up THEN draw its work from the same ranges as other cards. Then draw whether it has a problem (1 in 5), the column and text of that problem, and whether it has a defect (1 in 5)."
    violation: None.
    source: [FR20.1, FR20.3]
  - id: BR10.3
    statement: Three cards become unwanted, spread through the deck.
    category: policy
    applies_to: Setup
    trigger: A game is set up
    logic: "IF a game is set up THEN from each of 1-8, 9-16 and 17-24, leave out the cards that another card needs, and draw one of the rest."
    violation: None.
    source: [FR21.1]
  - id: BR10.4
    statement: What changes does not depend on the round.
    category: constraint
    applies_to: Setup
    trigger: A round starts
    logic: "IF a round starts THEN it begins with the same worths, urgent card and unwanted cards as the other rounds, on the same days."
    violation: A test fails.
    source: [FR19.1, FR20.1, FR21.1, NFR25]
  # ---- Worth ----
  - id: BR11.1
    statement: What a card is worth on a day.
    category: calculation
    applies_to: Card
    trigger: A card is shown, or is done
    logic: "IF the card is urgent THEN worth = 6 less 20% of 6 for each day after day 4, ELSE worth = starting worth less 5% of it for each day after day 1. Never below 0."
    violation: None.
    source: [FR19.2, FR20.2]
  - id: BR11.2
    statement: A done card keeps what it earned.
    category: constraint
    applies_to: Card
    trigger: A card moves to Done
    logic: "IF a card is done THEN its earned worth is its worth on that day, whatever happens later."
    violation: None.
    source: [FR19.2, FR21.4]
  - id: BR11.3
    statement: The value of a round.
    category: calculation
    applies_to: RoundResult
    trigger: A round ends
    logic: "Add up the earned worth of every done card, in whole hundredths of a coin. Round to one decimal only on the screen."
    violation: None.
    source: [FR19.3]
  - id: BR11.4
    statement: People start the most valuable card.
    category: policy
    applies_to: Person
    trigger: An automatic player starts a card from the backlog in Round 2 or 3
    logic: "IF several cards may be started THEN start the one with the highest starting worth, and of equal ones the lowest card number. Work already on the board still goes oldest first."
    violation: None.
    source: [FR19.4]
  - id: BR11.5
    statement: The manager ignores worth.
    category: policy
    applies_to: Handing out cards
    trigger: A card is handed out in Round 1
    logic: "IF a card is handed out THEN choose it as before, by batch and card order."
    violation: None.
    source: [FR19.5]
  # ---- The urgent request in every round ----
  - id: BR12.1
    statement: It joins on day 4.
    category: policy
    applies_to: Round
    trigger: Day 4 starts
    logic: "IF day 4 starts THEN put the urgent card first in the backlog, before anyone acts and before the day's cost of extra cards is taken."
    violation: None.
    source: [FR20.1]
  - id: BR12.2
    statement: It follows the usual rules for trouble, limits and testing.
    category: constraint
    applies_to: Card
    trigger: Anyone acts on the urgent card
    logic: "IF a rule about problems, defects, limits, testing or untouched cards applies to other cards THEN it applies to this one too."
    violation: The usual refusal, at no cost.
    source: [FR20.3, FR20.9]
  - id: BR12.3
    statement: Its worth does not change its priority.
    category: policy
    applies_to: Card
    trigger: The urgent card is worth 0
    logic: "IF it is worth 0 THEN it still comes first wherever BR13 and BR14 say so."
    violation: None.
    source: [FR20.2]
  # ---- The urgent request in Round 1 ----
  - id: BR13.1
    statement: Who gets it.
    category: policy
    applies_to: Handing out cards
    trigger: The urgent card arrives, or its work in Analysis or Dev is finished, in Round 1
    logic: "IF it needs its next column THEN give it at once to the specialist for that column, whatever they hold. Of the two developers, the one who holds fewer cards gets it, and of equals the first in team order."
    violation: None.
    source: [FR20.4, FR20.5]
  - id: BR13.2
    statement: Being given it costs a point.
    category: calculation
    applies_to: Person
    trigger: Someone who holds other cards gets the urgent card
    logic: "IF they now hold more cards than at any time today THEN charge a point for each extra card, up to the capacity they have left."
    violation: None.
    source: [FR20.4]
  - id: BR13.3
    statement: It comes before everything else.
    category: policy
    applies_to: Person
    trigger: The holder acts in Round 1
    logic: "IF someone holds the urgent card THEN it is first in their order of work: clear its problem, fix its defect or do its work. Automatic players act on the first card in that order, and the player is refused any other card."
    violation: "Refused at no cost: 'The urgent card comes first. Work on that before Card 7.' It says 'Clear its problem' or 'Fix its defect' when that is what it needs."
    source: [FR20.6]
  - id: BR13.4
    statement: Its holder gets no other card.
    category: policy
    applies_to: Handing out cards
    trigger: Cards are handed out in Round 1
    logic: "IF someone holds the urgent card THEN they are given no card, also when it has a problem."
    violation: None.
    source: [FR20.6]
  - id: BR13.5
    statement: It has no group.
    category: policy
    applies_to: Handing out cards
    trigger: A group of four is checked in Round 1
    logic: "IF cards are grouped THEN leave the urgent card out: it waits for no card and no card waits for it."
    violation: None.
    source: [FR20.5]
  # ---- The urgent request in Rounds 2 and 3 ----
  - id: BR14.1
    statement: It is the next thing people take.
    category: policy
    applies_to: Person
    trigger: An automatic player looks for work to take, also when they hop
    logic: "IF the urgent card is in the backlog or waiting, and this person may take it THEN take it before anything else. IF it has a defect that nobody holds and this person is a developer THEN fix that. This comes after steps 1 and 2 of FR15.3, and after nothing when they hop."
    violation: None.
    source: [FR20.7]
  - id: BR14.2
    statement: It is the first card to help on.
    category: policy
    applies_to: Person
    trigger: An automatic player reaches the step for helping
    logic: "IF this person may act on the urgent card THEN do that before the order in FR15.4."
    violation: None.
    source: [FR20.8]
  - id: BR14.3
    statement: A full column stops it.
    category: constraint
    applies_to: Column
    trigger: Someone takes the urgent card into a limited column
    logic: "IF the column is full THEN refuse. Automatic players then go on to the next thing in their list."
    violation: The usual message for a full column.
    source: [FR20.9]
  # ---- The change of plan ----
  - id: BR15.1
    statement: Unwanted cards leave on day 6.
    category: policy
    applies_to: Round
    trigger: Day 6 starts
    logic: "IF an unwanted card is not done THEN take it off the board from wherever it is. Nobody holds it any more. This comes before the day's cost of extra cards is taken and before cards are handed out."
    violation: None.
    source: [FR21.3, FR21.5]
  - id: BR15.2
    statement: A done card stays.
    category: constraint
    applies_to: Card
    trigger: Day 6 starts
    logic: "IF an unwanted card is done THEN change nothing about it."
    violation: None.
    source: [FR21.4]
  - id: BR15.3
    statement: They stay secret until then.
    category: constraint
    applies_to: Card
    trigger: A card is shown before day 6
    logic: "IF it is before day 6 THEN nothing the screens receive says which cards will leave."
    violation: A test fails.
    source: [FR21.2]
  - id: BR15.4
    statement: Wasted work.
    category: calculation
    applies_to: RoundResult
    trigger: Cards leave the board
    logic: "Add up all capacity spent on the cards that left. Work at half speed counts in full. The point for switching between cards does not count, because it is not spent on a card."
    violation: None.
    source: [FR21.6]
  - id: BR15.5
    statement: A group goes on without them.
    category: policy
    applies_to: Handing out cards
    trigger: A group is checked after day 6
    logic: "IF a card of the group has left THEN the group is the cards that are still on the board."
    violation: None.
    source: [FR21.5]
  # ---- Figures ----
  - id: BR16.1
    statement: Days for the urgent request.
    category: calculation
    applies_to: RoundResult
    trigger: A round ends
    logic: "IF the urgent card is done THEN days = the day it was done - 4 + 1, ELSE there is no figure and the row says \"Not done\"."
    violation: None.
    source: [FR22.6]
  - id: BR16.2
    statement: What the older figures count.
    category: calculation
    applies_to: RoundResult
    trigger: A round ends
    logic: "Cards delivered, cycle time and percent busy include the urgent card. Dropped cards are not \"started but not finished\". They still count in \"Average time blocked\", with the days up to when they left, and in \"Points to fix each defect\" when their defect was found. The capacity spent on them still counts as busy."
    violation: None.
    source: [FR22.12]
  - id: BR16.3
    statement: What the chart counts.
    category: policy
    applies_to: The charts
    trigger: A day ends
    logic: "Count the cards on the board at the end of that day. Every chart is 25 cards high, with a line at every 5."
    violation: None.
    source: [FR22.12]
  # ---- Words on the screen ----
  - id: BR17.1
    statement: Every card shows its worth.
    category: policy
    applies_to: Card
    trigger: A card is shown
    logic: "IF the card is done THEN show what it earned, ELSE IF it is urgent THEN show its worth today, ELSE show a coin for each coin it started with, emptied by what it lost. Each new day coins fall off the cards that lost worth, and the page shows the total. A screen reader hears the worth in words."
    violation: None.
    source: [FR22.1, FR22.2, FR22.13]
  - id: BR17.2
    statement: The urgent card has its own name and look.
    category: policy
    applies_to: Card
    trigger: The urgent card is shown or named
    logic: "IF a card is urgent THEN call it \"Urgent card\" and give its title a dark band that no other card has. It never shows a card number."
    violation: None.
    source: [FR22.2]
  - id: BR17.3
    statement: Changes are announced.
    category: policy
    applies_to: Messages
    trigger: Day 4 or day 6 starts
    logic: "IF something changed THEN the day's message says what, as in frontend-components.md. While the simulation runs, it stays for at least 4 seconds before anyone acts, and the page shows that it waits."
    violation: None.
    source: [FR22.3, FR22.4]
  - id: BR17.4
    statement: Nine figures.
    category: policy
    applies_to: The review and the results screen
    trigger: Either screen opens
    logic: "Show value delivered, cards delivered, urgent request done, cycle time, percent busy, started but not finished, wasted work, time blocked and points per defect, in that order."
    violation: None.
    source: [FR22.5, FR22.7]
  - id: BR17.5
    statement: The headline compares value.
    category: policy
    applies_to: The results screen
    trigger: The screen opens
    logic: "Compare the value of Rounds 3 and 1, both rounded to one decimal. IF Round 3 is higher THEN say both and give the reason as now, ELSE say that it was the same or less, or that neither delivered anything, and give no reason."
    violation: None.
    source: [FR22.8, FR22.9]
  - id: BR17.6
    statement: Three questions, one of them new.
    category: policy
    applies_to: The review
    trigger: The questions are shown
    logic: "Show the three questions for that round from requirements FR22.10, word for word."
    violation: A test fails.
    source: [FR22.10]
  - id: BR17.7
    statement: The rules are told before play.
    category: policy
    applies_to: The introductions
    trigger: A round is introduced
    logic: "Before Round 1, say that worth fades and that plans can change, with no days or cards. Before every round, say who deals with an urgent request."
    violation: None.
    source: [FR22.11]
```

## Summary

| Group | In short |
|---|---|
| BR10 | The worths, the urgent card and the 3 unwanted cards are drawn once and are the same in every round |
| BR11 | Every card fades until it is done. In Rounds 2 and 3 the most valuable card is started first |
| BR12 | The urgent card arrives on day 4 and gets no exemption from any rule |
| BR13 | Round 1: the specialist drops everything for it, in every column |
| BR14 | Rounds 2 and 3: it is the next thing people take, and the first they help on |
| BR15 | On day 6 the unwanted cards leave the board, and the work on them is wasted |
| BR16 | How the figures and charts count these cards |
| BR17 | What the screens say |
