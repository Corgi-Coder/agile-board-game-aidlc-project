# Game rules

Status: accepted by the owner on 2026-12-24, including the WIP limit details.
`increments.md` says when each rule gets built.

## Fairness rule

All rounds use the same costs and an equivalent deck of work. Only the policy
changes between rounds. No code may give a round a bonus or penalty because of
its number. Badly chosen WIP limits must produce bad results.

## Shared by every round

- Play is turn-based, in "days", about 15 per round.
- Columns: Backlog → Analysis → Dev → Test → Done. Each working column has
  "doing" and "ready" parts, so waiting work is visible.
- Each person has daily capacity to spend on cards, with some seeded randomness.
- Each person has a specialty: full speed there, half speed elsewhere.
- Each extra card a person has in progress costs them some daily capacity.
- Blockers come from the deck. A problem is cleared by spending capacity. A
  dependency clears when the other card is done. (owner, 2026-12-25)
- A defect keeps the card in place, marked as rework. The later it is found, the
  more it costs.
- Whoever took a card into Dev cannot work on it in Test. Fixing a defect in it
  is allowed. (owner, 2026-12-25)
- In Rounds 2 and 3, a card that nobody worked on the day it was taken into Dev
  goes back to Analysis. If only a teammate worked on it, that teammate takes it
  over. (owner, 2026-12-25)
- Each round has one urgent request and one priority change, at the same point.
  The priority change makes some cards worthless. They leave the board at once,
  and the work done on them is wasted. (owner, 2026-12-25)
- The team's goal is customer value delivered. Value decays over time.
  Every card loses the same share of its starting worth each day, and the urgent
  request loses more. (owner, 2026-12-25)

## What changes per round

| | Round 1: push | Round 2: pull | Round 3: pull with WIP limits |
|---|---|---|---|
| Who chooses the work | The system assigns it, and the facilitator plays the manager | Each person | Each person |
| Urgent request | The specialist drops everything for it | Anyone can take it | Anyone can take it, within the limits |
| When idle | A new card is assigned at once, in their specialty if there is one | Pull any card | Pull if there is room, otherwise help |
| Moving between phases | A whole batch finishes a phase before the next one starts | One card at a time | One card at a time |
| Two people on one card | Not allowed | Allowed | Allowed |
| Who clears a problem | The card's owner, after their new card | Anyone | Anyone |
| Who fixes a defect | The developer who built it | Anyone | Anyone |
| WIP limits | None | None | Enforced |

The two-round version drops Round 2.

## WIP limit enforcement (Round 3)

1. If a move would put a column over its limit, the card returns to where it
   was. Nothing about the game state changes.
2. The refused move does not use up the person's turn or capacity.
3. A message names the full column and its limit, and says to choose another
   option. For example: "Dev is full (3 of 3). Choose something else for Priya."
4. The message lists what the person can do now: finish a card, help
   someone, or clear a blocker. The matching cards are highlighted.
5. A limit covers both "doing" and "ready" in its column, and
   blocked cards count. Otherwise work can pile up out of sight.
6. The urgent request gets no exemption.
7. If nothing useful is left, the person may pass. Slack is a
   legitimate choice, and the debrief can discuss it.
8. Simulated teammates follow the same rule.
9. Refused moves are counted, so the debrief can ask what people
   did instead.

The team sets the limits, with a suggested range for its size, and may change
them once mid-round.

## People

- One facilitator, who can also play, and 2 to 12 participants.
- In the prototype, one user switches between people with "playing as", and the
  rest can be played automatically.
- Teams of 2 or 3 cover several specialties each.

## Measuring and learning

- Charts: throughput, cycle time, cumulative flow, WIP, blocked time, and waiting
  versus working time. "Percent busy" is shown beside value delivered.
- Participants predict the result before each reveal, then discuss 2 or 3 prompts.
- An unscored practice round, and a replay of one deck under every policy, answer
  "we just got better at the game".
- "What if?" replays a deck with different WIP limits.
- "Follow one card" shows its days worked against its days waiting.
- A full session takes 60 to 75 minutes.
