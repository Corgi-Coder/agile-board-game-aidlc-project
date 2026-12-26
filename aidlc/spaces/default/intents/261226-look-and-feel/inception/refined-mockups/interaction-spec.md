# Interaction specification

Nothing new can be clicked. `mockup.html` shows how everything looks.

## Face

| Field | Value |
|---|---|
| Purpose | Shows who someone is and how they are doing |
| Large | 46 pixels in a window up to 1100 pixels wide, 56 in a wider one |
| Small, on a card | 17 pixels, or 18 in a wider window |
| Movement | None. The face is drawn anew when the board is. (NFR38) |

| State | When | Requirement |
|---|---|---|
| Stressed | Switching between two or more cards today | FR25.1 |
| Relaxed | Stopped with at least one point left and nothing useful to do | FR25.1, M1 |
| Yesterday's mood | A new day, and this person has done nothing yet | FR25.7 |
| Happy | Anything else | FR25.1 |

"Done nothing yet" means: no work, no card taken and no pass today. Someone who holds two cards overnight pays for switching in the morning, and so is stressed today, not yesterday.

## When the player does something

| Action | What happens to the face |
|---|---|
| Takes a second card | Stressed at once, large and small |
| Anything else, after switching today | Stays stressed for the rest of the day |
| Works on their only card, not having switched today | Happy, and yesterday's words disappear |
| Passes with useful work to do, not having switched today | Happy |
| Passes with at least one point left and nothing useful to do, not having switched today | Relaxed |
| Passes with no points left, not having switched today | Happy |
| Ends the day | Counts as stopping, also for a player who did not pass. In the morning all faces show how yesterday ended |
| Starts a new game | Four animals are drawn again |
| Starts the next round | The same four animals, all happy |

During the simulation the faces change with each step.

## Window width

| Width | Layout |
|---|---|
| 940 to 1100 pixels | Smaller faces, 13 pixel text at the top |
| Wider | Larger faces, 14 pixel text at the top |
| Narrower than 940 | Not designed, as before |
