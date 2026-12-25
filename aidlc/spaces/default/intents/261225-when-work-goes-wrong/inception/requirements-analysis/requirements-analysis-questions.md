# Requirements Analysis Questions

The owner agreed the scope of Increment 3 in conversation on 2026-12-25, one decision at a time. It is written in `docs/increments.md`. These questions cover only what that scope leaves open.

## Q1. [Product owner] Can a card depend on another card in its own batch?

In Round 1 a batch only moves to Test when all four of its cards have finished Dev. If card 7 needed card 5 from the same batch, card 7 would wait for card 5 to be done, and card 5 would wait for card 7 to finish Dev. Both would wait forever. The cards are the same in every round, so this is decided once.

A. No. The needed card always comes from an earlier batch, such as "Card 9 needs card 5"
B. Yes, and the manager lets a batch split up when this happens
X. Other (please specify)

[Answer]: A. No. The needed card always comes from an earlier batch

## Q2. [Product owner] Can someone start a card when the card it needs has not been started?

In Round 3 only two cards fit in Analysis. A player could fill it with two cards that both need cards still in the backlog. Nothing could move again. The simulated teammates never do this, because they take cards in order.

A. No. The game refuses, it costs no turn, and the message names the card to start first
B. Yes, and people can put a card back in the backlog to undo it
X. Other (please specify)

[Answer]: A. No. The game refuses, it costs no turn, and the message names the card to start first

## Q3. [Product owner] In Round 1, what happens when the manager gives someone a card that has to wait for another card?

It is agreed that the manager does not check dependencies. This decides what the person does with the card.

A. They hold it, stuck, and are given another card at once. Holding two cards costs them a point a day, as it does now
B. They hold it and wait, with nothing else to do
X. Other (please specify)

[Answer]: A. They hold it, stuck, and are given another card at once. Holding two cards costs them a point a day

## Q4. [Product owner] In Rounds 2 and 3, when do the simulated teammates fix a defect?

Anyone may fix it, and the player can choose to at any time. This decides the habit of the teammates who play automatically. It is the same in both rounds.

A. Developers fix it before they start a new card, as they already do with cards waiting for Dev
B. The developer who built it goes back to it the next day, as with a problem
C. Somebody fixes it only when they have no new card to start
X. Other (please specify)

[Answer]: A. Developers fix it before they start a new card

## Q5. [Product owner] What does "Average time blocked" count?

Round 1 may finish with cards that are still stuck. If those were left out, Round 1 would look better than it was.

A. Every card that got stuck, on a problem or a dependency, including those still stuck at the end. Defects have their own row
B. Only the cards that were finished
X. Other (please specify)

[Answer]: A. Every card that got stuck, on a problem or a dependency, including those still stuck at the end

## Q6. [Product owner] Which review questions should be swapped?

One question per round changes, so there are still three.

- Round 1: "Pick a card that waited. What was it waiting for?" becomes "Pick a card that got stuck. What did everyone do while it was stuck?"
- Round 2: "Where did cards still pile up, and why there?" becomes "When a card got stuck, who helped, and how soon?"
- Round 3: "How did it feel to stop starting new work?" becomes "When something went wrong, what did the limits make you do differently?"

A. Use these three
B. Change one or more of them
X. Other (please specify)

[Answer]: A. Use these three

## Q7. [Product owner] Who holds a card with a defect, and does it cost them a point a day?

From the review of the first draft (R-02). Holding a second card costs a point a day. In Round 1 a defect goes back to the developer who built it.

A. Round 1: the builder holds it from the moment it is found. Rounds 2 and 3: nobody holds it until someone starts fixing it. Whoever holds it pays the point a day if they hold another card too
B. A defect never costs the point a day, in any round
X. Other (please specify)

[Answer]: A. Whoever has to fix it holds it. Round 1: the builder, from the moment it is found. Rounds 2 and 3: whoever starts fixing it. It costs the usual point a day

## Q8. [Product owner] What should the row about defects show?

From the review of the first draft (R-03). Points spent looks low for a round that never finds or fixes its defects.

A. The points spent, with the number of defects fixed and found beside it, such as "12 points (3 of 4 fixed)"
B. The points spent only
C. The points spent, plus the points still needed for defects that were found and not fixed
X. Other (please specify)

[Answer]: A. The points spent, with the number of defects fixed and found beside it

## Q9. [Product owner] How does a card count when its problem is cleared on the same day?

From the review of the first draft (R-05). It affects "Average time blocked".

A. As 0 days, so a quick recovery lowers the average
B. As 1 day, so any problem counts for at least a day
X. Other (please specify)

[Answer]: A. As 0 days, so a quick recovery lowers the average

## Q10. [Product owner] In Round 1, what does someone do first when they hold both a problem and a defect?

From the review of the first draft (R-05).

A. Clear the problem, because it holds up the whole batch
B. Fix the defect, because that card is closest to done
X. Other (please specify)

[Answer]: A. Clear the problem, because it can hold up the whole batch
