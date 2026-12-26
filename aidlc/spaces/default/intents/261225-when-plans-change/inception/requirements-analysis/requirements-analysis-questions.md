# Requirements Analysis Questions

The owner agreed the scope of Increment 4 in conversation on 2026-12-25, one decision at a time. It is written in `docs/increments.md`. These questions cover only what that scope leaves open.

## Q1. [Product owner] Where in the deck are the 3 cards that the customer stops wanting?

This affects the result. By day 6, Round 1 has started most of the deck, and Round 3 only the first part of it. Picking only late cards would make Round 1 look worse, and picking only early ones would hide the difference.

A. Spread evenly: one from the first third of the deck, one from the middle and one from the last
B. Anywhere, drawn at random in each game
C. Only cards from the last third
X. Other (please specify)

[Answer]: A. Spread evenly: one from the first third of the deck, one from the middle and one from the last

## Q2. [Product owner] The same cards become unwanted in every round. Is it all right that a player can remember them?

After Round 1, an attentive player could avoid those cards in Rounds 2 and 3. The simulated teammates never use what happened in an earlier round, so the 200-game check stays honest.

A. Yes. Keep the same cards, so the rounds can be compared
B. No. Pick different cards in each round, one from the same part of the deck
X. Other (please specify)

[Answer]: A. Yes. Keep the same cards, so the rounds can be compared

## Q3. [Product owner] In Rounds 2 and 3, how do the simulated teammates use a card's worth?

Their habits are the same in both rounds.

A. They start the most valuable card in the backlog. Work that is already on the board still goes oldest first
B. They always take the most valuable card, on the board and in the backlog
C. They ignore worth and go in card order. Only the player can choose by worth
X. Other (please specify)

[Answer]: A. They start the most valuable card in the backlog. Work that is already on the board still goes oldest first

## Q4. [Product owner] In Rounds 2 and 3, when do the simulated teammates take the urgent request?

In Round 1 the manager makes the specialist drop everything. In Round 3 the request also has to wait for room in the column.

A. As the next thing they take: they finish what they are doing first, then take it before any other waiting work or new card
B. At once: they leave the card they are working on, as in Round 1
X. Other (please specify)

[Answer]: A. As the next thing they take: they finish what they are doing first, then take it before any other waiting work or new card

## Q5. [Product owner] In Round 1, does the urgent request travel alone?

Cards in Round 1 move on in groups of four.

A. Yes. It moves on as soon as its work in a column is done, and the next specialist drops everything for it too
B. No. After the first specialist finishes, it waits for a group like any other card
X. Other (please specify)

[Answer]: A. Yes. It moves on as soon as its work in a column is done, and the next specialist drops everything for it too

## Q6. [Product owner] What does a card show about its worth?

Cards are small, and in the first increments they were too busy to read.

A. Ordinary cards show their starting worth, as 1, 2 or 3 coins. The urgent request shows what it is worth today. A finished card shows what it earned
B. Every card shows what it is worth today, such as "2.4"
X. Other (please specify)

[Answer]: A. Ordinary cards show their starting worth. The urgent request shows what it is worth today. A finished card shows what it earned

## Q7. [Product owner] Can the urgent request go wrong too?

A. No. It has no problem, no defect and no dependency, so its result shows only how the team reacted
B. Yes. It can have a problem or a defect like any other card, the same in every round
X. Other (please specify)

[Answer]: B. Yes. It can have a problem or a defect like any other card, the same in every round

## Q8. [Product owner] Which review questions should be swapped?

One question per round changes, so there are still three.

- Round 1: "Pick a card that got stuck. What did everyone do while it was stuck?" becomes "When the plan changed, how much work was wasted, and why?"
- Round 2: "What changed when people chose their own work?" becomes "How did the team decide what to do first?"
- Round 3: "What did you do when a column was full?" becomes "What made it easier or harder to react to the urgent request?"

A. Use these three
B. Keep the questions as they are
X. Other (please specify)

[Answer]: A. Use these three
