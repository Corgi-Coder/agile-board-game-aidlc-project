# Requirements Analysis Questions

The owner answered these in conversation on 2026-12-24, before this step began. Their words are quoted. Nothing was left to ask here.

## Q1. [Product owner] What belongs in Increment 2?

Proposed: a results screen that opens with the main difference, snapshots of the worst pile-ups, a flow chart for each round, and a short review after each round. Left for later: faces, colours, a different person for some stages, predictions, following one card, sick days and the RPG theme.

A. This list
B. Add, drop or swap something
X. Other (please specify)

[Answer]: A. This list ("Looks right")

## Q2. [Product owner] What counts as the worst pile-up?

Proposed with it: when the same number comes up more than once, show the first time. Show every round, even when the pile is small or nothing waited.

A. The most cards waiting in one column at the end of a day
B. The longest that any one card waited
X. Other (please specify)

[Answer]: A. The most cards waiting in one column at the end of a day ("Yes, most cards")

## Q3. [Product owner] What should the results screen say first?

Proposed with it: the reason follows the result, and the headline never claims a win that the game just played does not show.

A. The average time per card, Round 3 against Round 1, and then the reason
B. The number of cards delivered
X. Other (please specify)

[Answer]: A. The average time per card, Round 3 against Round 1, and then the reason ("Yes, time per card")

## Q4. [Product owner] How should the review after each round work, and which questions does the facilitator get?

Proposed: the review shows that round's figures and worst pile-up. Three questions for that round open with a button. After Round 3 the review comes before the final comparison. The nine questions are in `docs/increments.md`.

A. As proposed, with those questions
B. Change something
X. Other (please specify)

[Answer]: A. As proposed, with those questions ("They work for me")

## Q5. [Product owner] What should the flow chart show?

Proposed with it: each review shows its own round's chart. The results screen shows all three side by side at the same scale.

A. Three bands: Done, Being worked on, Waiting
B. One band for every stage, as in the textbook version
X. Other (please specify)

[Answer]: A. Three bands: Done, Being worked on, Waiting ("Three bands")

## Q6. [Product owner] Should the pile-up picture say why each card waited?

From the review of the first draft (R-01, R-04). In Round 1 a card often waits for the rest of its batch, but the sentence only says "waiting for Dev". Each round shows its own worst pile-up.

A. Yes, each card says why it waited
B. No, only the column it waited for
X. Other (please specify)

[Answer]: A. Yes, each card says why it waited, on the card and in a summary line ("Yes, both places")

## Q7. [Product owner] How do we check that the screen really explains the result?

From the review of the first draft (R-02). The first draft asked whether the screen looks clear, but not whether a player can explain why Round 3 won.

A. The owner explains it in their own words from the screen, and it passes when three points are covered: less started at once, less waiting, each card finished sooner. A newcomer is asked too if one plays; if not, that part stays marked as open.
B. The same, but the increment is not finished until a newcomer has played
C. Only ask whether the screen is clear
X. Other (please specify)

[Answer]: A. The owner explains it in their own words, covering the three points. A newcomer is asked too if one plays; if not, that part stays marked as open ("Recommended check")

## Q8. [Product owner] When may the headline say "less was started at once"?

From the review of the first draft (R-05). The first draft showed that reason without checking it. In automatic games it is always true, but someone playing by hand could make it false.

A. Check each half of the reason against the game just played, and show only the halves that are true
B. Show the reason whenever Round 3 was faster
X. Other (please specify)

[Answer]: A. Check each half of the reason against the game just played, and show only the halves that are true. Show the average number of cards in progress ("Yes, check both")

## Q9. [Product owner] Shall the two closing checks be made stricter?

From the review of the first draft (R-03, R-06). The window check left out the results screen, and "the same results as before" had nothing to compare with.

A. Yes: include the results screen in the window check, and save the results of the 200 games before any code changes, to compare against
B. Leave them as they were
X. Other (please specify)

[Answer]: A. Yes: include the results screen in the window check, and save the results of the 200 games before any code changes, to compare against ("Yes, both stricter")
