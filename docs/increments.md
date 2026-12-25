# Increments

Each increment ends with a game someone can play, answers one question, and is
its own AI-DLC piece of work. Only the increment in progress is a commitment.
The rest is a backlog, reordered after each round of feedback.

## Increment 1: the thinnest whole game

**Question: is the lesson visible, and is it honest?**

In:
- A fixed team of 4: one analyst, two developers, one tester
- Three short rounds of 10 days (a two-week sprint), with a small deck
- The board with drag and drop, "playing as", and automatic play for the others
- The three policies: push in batches, pull, and pull with WIP limits
- WIP enforcement: the card goes back, the message appears, the turn is kept
- Specialties, helping, and the cost of multitasking
- An end screen comparing cards delivered, average cycle time and percent busy

Out: blockers, defects, urgent work, value decay, detailed charts, predictions,
other team sizes, choosing limits, saving, and real multiplayer.

Done when:
1. One person can play all three rounds without help.
2. A move over the limit is always refused, for people and simulated teammates.
3. **Balance check:** over 200 seeded decks played automatically, the typical
   result improves from Round 1 to 2 to 3 on cycle time, and Round 3 delivers at
   least as many cards as Round 2.
4. In the same check, limits that are far too low or far too high do worse than
   sensible ones.

If the balance check fails, change the shared rules, never one round's score.
If it still fails, that is a finding to discuss before building more.

The automatic players' habits affect this result, so they are written down as
requirements. For example: "without a limit, people start new work in their own
specialty before helping someone else".

## Increment 2: explain the result

**Question: can someone who just played explain why Round 3 won?**

Finished on 2026-12-25. The owner could explain it. Nobody new to the game has
played it yet, so the question stays open for newcomers.

Agreed with the owner on 2026-12-24. It was the third row of the backlog, and
moved ahead because the results screen was only "partly" obvious.

In:
- A results screen that opens with the main difference in one plain sentence,
  taken from the game just played, with the figures below it
  - It leads with the average time per card, Round 3 against Round 1, and then
    gives the reason: less started at once, so less sat waiting. It never claims
    a win that the game just played does not show. (owner, 2026-12-24)
- Pile-up snapshots: the worst pile-up in each round, shown again at the end
  - The worst pile-up is the most cards waiting in one column at the end of a
    day. If that happened more than once, show the first time. Show every round,
    even when the pile is small or nothing waited. (owner, 2026-12-24)
- A cumulative flow diagram for each round, with the snapshots marked on it
  - Three bands, from the bottom: Done, Being worked on, Waiting. Each review
    shows its own round. The results screen shows all three side by side, at the
    same scale. Drawn in the page, with no library. (owner, 2026-12-24)
- A short review after each round: that round's figures and worst pile-up, and
  facilitator questions behind a button. After Round 3 it comes before the final
  comparison, so a group can work out the reason first. (owner, 2026-12-24)
  - Round 1:
    - Everyone was busy. So why did so little get finished?
    - Pick a card that waited. What was it waiting for?
    - Where have you seen this at work?
  - Round 2:
    - What changed when people chose their own work?
    - Where did cards still pile up, and why there?
    - If you could change one rule for the next round, what would it be?
  - Round 3:
    - What did you do when a column was full?
    - How did it feel to stop starting new work?
    - What limit could your own team try next week, and what might get in the way?

Out: drawn faces, new colours, a different person for some stages, blockers,
defects, predictions, following one card, sick days, and the RPG theme.

## Likely next

| # | Increment | Question it answers |
|---|---|---|
| 3 | Blockers, defects, urgent work, value decay, a different person for some stages | Does it feel like real work, and does low WIP help the team react? |
| 4 | Predictions, follow one card, 2 to 12 people, team-chosen limits, "What if?", practice round, facilitator controls | Can a facilitator run it for a real class size? |
| 5 | Trial with a real group on one shared screen | Does it teach, and is multiplayer worth building? |

## How AI-DLC is used

- **Increment 1** uses `poc`: intent capture, requirements, code generation, build
  and test. Secret Santa's `mvp` run had 17 working stages, which is too heavy here.
- **Later increments** start with `/aidlc compose`, to pick only the stages that
  increment needs. Add mockups for screens (2 and 4) and functional design for
  rule changes (3).
- **Before multiplayer**, switch to `mvp` or `feature`, because it brings a server,
  shared data and security.
- The `poc` scope treats its code as throwaway. Keep the game engine separate and
  tested so it can survive, and expect to rewrite the page.

## Feedback loop

1. **Play:** the owner plays the increment, ideally with one other person watching.
2. **Capture:** add notes to `docs/feedback.md` as they happen: what confused
   someone, what they said, and what they expected.
3. **Sort:** each note becomes *fix now*, *next increment*, *later* or *no*.
4. **Choose:** pick the next increment by its biggest open question, which may not
   be the next row in the table.
5. **Learn:** if a note is about how we work, it becomes a rule in `project.md`.

Limit: one increment in progress at a time.
