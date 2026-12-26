# What was built: Increment 5, look and feel

## Result

All 20 steps of the plan are done. The whole suite passes: 391 tests, of which 63 are new. The rules and results of the game did not change.

## Files

| File | What changed |
|---|---|
| `js/faces.js` (new) | The shapes of eight animals in three moods, the same as in the approved drawing |
| `js/engine.js` | Draws four animals for each game, and remembers time to spare and how yesterday ended. No rule reads these |
| `js/view.js` | The mood with its words, and the shorter words on cards with the full ones for screen readers |
| `js/page.js` | Draws the faces beside the people and the names |
| `css/styles.css` | The new colours, all named in one place, and the new layout of a person and of a name |
| `index.html` | Loads the new file, explains the faces, and has the circle that every face is cut to |
| `tests/faces.test.js` (new) | The animals, the drawings and the moods |
| `tests/saved-results-4.json` (new) | 200 games, saved from the unchanged code before anything was built |
| Four existing test files | New tests, and the changes that the plan lists |

## Decisions

- **The animals have random numbers of their own**, so the same game still deals the same cards. (NFR34)
- **One question for everyone:** time to spare asks what the habits of a teammate would still do, also for a player. (FR25.1)
- **The coins are read out before the second line of a card.** Their place in the code moved, their place on the screen did not.
- **"Switching" became the mood and its words** in what the page receives about a person, because that line can now also say "Time to spare".

## Fixed after the review

- **The same face, however the day ends.** People you played but did not pass are now judged when you hand over to the teammates, with "End day" or by starting the simulation. Before, the simulation judged them after the teammates had moved. A move of their own afterwards replaces the answer. (FR25.1)
- **Three mood rules now have a test:** nobody is judged for a day they were not played, yesterday's switching wins over time to spare, and a relaxed person looks relaxed on a card too.
- **NFR36 points to the browser check below,** because the automated test covers only part of it.

## Added after the owner played

- **"Stressed days"** is a tenth row in the tables. It counts how often someone was switching between cards for a day, out of 40. No rule reads it. (FR25.8)
- **A question about stress and results** in the Round 3 review. It only says "less stressed" when the game just played shows it, which was so in 173 of 200 automatic games. Otherwise it asks an open question. (FR25.9)
- **No news break at Fast.** Choosing Fast during a news break ends it at once. The other speeds still wait 4 seconds. (FR22.3, FR22.4)

## Checked in the browser

The new game and Increment 4 played the same 6 games side by side, in windows of 940 by 640 and 1280 by 720 pixels, with several people played by hand.

| Check | Result |
|---|---|
| 17,598 cards at each size, 1,993 of them with names and 19 with three names | None taller than in Increment 4 |
| People at the top | 66 and 70 pixels. In Increment 4: 66.6 and 70.7 |
| Height of the board | The same, except in 1 of 757 moments: 6 pixels taller, because two "Needs card" labels in one column get room of their own |
| Faces and buttons, titles and edges, and tags and coins | None touch |
| Words cut off, or scrolling sideways | None |
| Animal and mood on cards and at the top | Always the same |
| The table with results | The same in all 6 games |
| Lowest contrast of text on the start and board screens | 5.7 to 1 |
| Keyboard | People can be chosen, and the focus can be seen |
| Simulation | The numbers that pop up never cover a face |
| From disk | Three rounds played from start to finish, no errors |

## Not checked

A real screen reader, zooming in to 200%, and other browsers than Chrome and Edge. Whether the game is nicer and tells more (NFR39) is for the owner to say after playing.

## Differences from the plan

- 63 new tests instead of about 35.
- No existing test outside the plan's list was changed, except the worked example in `tests/engine.test.js`, for the row below.
