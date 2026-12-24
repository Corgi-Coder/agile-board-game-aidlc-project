# Initial request (verbatim, 2026-12-24)

I want to build a web app to help teach people about agile from the perspective of running a board.

Things like WIP limits, working the board from left to right, eliminating blockers, pull instead of push tasks etc.

I want to run this through AI-DLC.  We'll start with a local only prototype with 1 user acting as multiple people.

There should be one facilitator who can optionally join as a participant as well.
Then there should be 2-12 participants.

There should be 2-3 rounds.

Round 1 is waterfall, managers push work into the board for people to work on.  Work is also automatically assigned, with an emphasis on staying busy and never duplicating effort.

Round 2 is switched to pull method, but with a sizeable backlog and no WIP limits.

Round 3 is with wip limits enforced.

Each round should track various metrics like throughput and cycle time so at the end of each round and the entire game participants can see a visualized representation of why each round is progressively better (assuming optimal wip limits are chosen per total participants).

Imagine this being used as part of a training class to show people how Agile software development is an improvement over waterfall.

## Follow-up from the owner

- The suggested defaults were accepted (see `game-rules.md`).
- "In the round with WIP limits they should be enforced (e.g. if someone tries to drag a card forward and doing so would break wip limits, force it back and tell the user to choose another option for their turn)"
- "I want to start this project with a light prototype with a heavy focus on iterative and incremental improvement" (see `increments.md`).
- Use the owner's two earlier AI-DLC projects as the reference for settings (see `carried-over-decisions.md`).
