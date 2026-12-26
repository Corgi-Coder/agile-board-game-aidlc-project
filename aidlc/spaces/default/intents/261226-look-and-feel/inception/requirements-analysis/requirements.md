# Requirements: Increment 5, look and feel

## Intent analysis

This increment answers one question: **is the game nicer to play, and can you see how the team is doing at a glance?**

The owner did not like the colours in Increment 1, and asked for drawn faces so that each person is easy to recognise. This increment gives every screen a new set of colours and gives each person an animal with three moods. The rules, results and figures stay exactly the same.

Sources used below: **INC** = `docs/increments.md`, Increment 5. **RULES** = `docs/game-rules.md`. **PROJECT** = `project.md`. **FEEDBACK** = `docs/feedback.md`. **Q1** = the answer in `requirements-analysis-questions.md`. **M1** to **M3** = the answers to Q1 to Q3 in `refined-mockups-questions.md`. **R-01** to **R-04** = the review points that the owner approved with fixes. **A1-A8** = assumptions below. **I1** to **I4** = the requirements of Increments 1 to 4.

The numbers carry on from Increment 4 (FR22, NFR33). Earlier requirements still apply, except where "Changes to earlier requirements" says otherwise.

## Functional requirements

### FR23: New colours

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR23.1 | Every screen uses the "Bright and playful" colours the owner chose: purples for the page, the board and the buttons, with a deep purple top bar. | The start, board, review and results screens, and the messages on them, match the approved drawings. | INC, FEEDBACK |
| FR23.2 | Each colour is set in one place and used by name. | Apart from white, and the colours inside the drawn animals, their mug and their sweat, no colour value is written outside that place. None of the replaced colours is left. | A1 |
| FR23.3 | Problems, rework, waiting, urgent and tagged cards keep the edge, pattern, band and words they have now. | Each kind of card has the same edge style and the same words as in Increment 4. | INC, I3 (NFR23), I4 (NFR32) |
| FR23.4 | The coins stay gold, with their ring, bar and dark edge. Falling coins and "News break" work as they do now. | The coins are unchanged. | INC, I4 (FR22.1, FR22.13) |
| FR23.5 | The charts use the new colours. The three bands keep their order and names, and "Waiting" keeps its stripes. | The bands can still be told apart in a picture without colour. | INC, I2 (FR11.5) |

### FR24: An animal for each person

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR24.1 | There are eight drawn animals. They are part of the game's own files, and none is loaded from the internet. | Eight can be drawn, and the game shows them from disk without a network. | INC, PROJECT |
| FR24.2 | Each new game draws four different animals at random, one for each person. | Over 200 games, no two people share an animal, and all eight are used for every person. The same seed gives the same animals. | INC, A2 |
| FR24.3 | People keep their animal for all three rounds. | The four are the same in each round of a game. | INC |
| FR24.4 | The animal is shown large beside the person's name at the top of the board. | All four are shown, in every round. | INC |
| FR24.5 | The animal is shown small beside the name on every card that shows a person's name. | Each name on a card has its own animal. A card without a name has none. | INC |
| FR24.6 | The eight animals can be told apart by shape, not only by colour. | The owner can name each animal in the approved drawings at the small size, also in grey. | INC, I3 (NFR23) |
| FR24.7 | The words on a card are shorter, to make room for the animal: "3 left", "Blocked: 3", "Defect: 4" and "Sam + Tess". A card in "Doing" that needs another card says so on its top edge, and shows its points left below. Screen readers still hear "points" and "helped by". | The words are as in the approved drawings, and screen readers get the full ones. | M3 |

### FR25: Three moods

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR25.1 | A person's mood follows from their day, as in the table below. The first line that fits counts. | Each example below gives the mood in the table. | INC, Q1, M1, R-02, A3, A4 |
| FR25.2 | The mood changes as soon as the reason does, for played and simulated people alike. | Someone who takes a second card looks stressed at once, and stays so for that day. | A3 |
| FR25.3 | The same rule holds in every round. | No rule about moods refers to a round or its policy. | PROJECT |
| FR25.4 | The words beside the person say the same as the mood. "Switching between 2 cards" stays, and a relaxed person gets "Time to spare" on that line. When it was yesterday, the words are "Yesterday: 2 cards at once" and "Yesterday: time to spare". A happy person gets no extra words. | The words are there for each stressed or relaxed face. Screen readers skip the drawings. | INC |
| FR25.5 | The small animal on a card has the same mood as the large one. | They match for every name on the board. | A5 |
| FR25.6 | "How to play" explains the three moods in one line. | The line is there before Round 1. | A6 |
| FR25.7 | In the morning, a person shows how yesterday ended until they do something themselves. If they are already switching today, that shows instead. On day 1 of a round everyone starts happy. | After "End day", a teammate who switched between 2 cards looks stressed, and the words are "Yesterday: 2 cards at once". The face is happy again after their first piece of work on one card. | R-01, A8 |
| FR25.8 | The tables have a tenth row, "Stressed days": how often someone was switching between two or more cards on a day, out of 40 (4 people for 10 days). It has a coffee shop example, like the other rows. | It equals the number of stressed faces, counted at the end of each day. | Owner, 2026-12-26 |
| FR25.9 | One question in the Round 3 review is about stress and results. It only says "less stressed" when Round 3 had both the fewest stressed days and the most value in the game just played. Otherwise an open question is asked. There are still three questions. | Both questions are in INC, word for word. | Owner, 2026-12-26 |

| Order | Mood | When | Example |
|---|---|---|---|
| 1 | Stressed | The person is switching between two or more cards today | Priya works on Card 4 and takes Card 7 |
| 2 | Relaxed, with a coffee | They stopped with at least one point left, by passing or because the player ended the day, and nothing useful was left for them at that moment: no card they could work on, none waiting for their specialty, and no room to start a new one | Tess has nothing to test and the columns are full, and stops with 6 points left. A finished analysis card is waiting for a developer, but Tess leaves it to them |
| 3 | Happy | Anything else | Sam spends every point on one card. Or: Sam passes with 4 points left while a card could still be worked on |

Over 200 automatic games people are stressed on 44% of their days in Round 1, 34% in Round 2 and 14% in Round 3. They are relaxed on about 5% of their days in Round 3, on about 0.1% in Round 1, and never in Round 2. "Useful" is what the simulated teammates' own habits would still do, so the same test holds for them and for the player. Someone who is handed a card after they stopped stays relaxed for that day.

## Non-functional requirements

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| NFR34 | **Nothing else changed.** The same seed gives the same cards, moves and results as in Increment 4. | All saved-results tests and the 200-game check pass, and those files are not edited. | INC, I4 (NFR28) |
| NFR35 | **Runs from disk.** The game still opens by double-clicking `index.html`, with no network, server, build step, install or added library. | It plays from start to finish that way. | PROJECT |
| NFR36 | **Fits the owner's window.** | At 940 by 640 pixels nothing scrolls sideways, no label is cut off or covered, and neither the cards nor the people at the top are taller than in Increment 4. This includes a card with three names, such as "Priya, helped by Sam and Tess". | I4 (NFR31), R-04 |
| NFR37 | **Readable.** | Text has a contrast of at least 4.5 to 1 in every state. Edges and marks that carry meaning have at least 3 to 1. Each state can be told apart without colour. The keyboard works wherever it does now, and the focus can be seen. | I4 (NFR32) |
| NFR38 | **Calm.** The animals do not move by themselves. | Nothing on the board moves without something happening in the game. | A7 |
| NFR39 | **Is it nicer, and does it tell you more?** After playing, the owner answers three questions. Is the game nicer to look at? Could you see who was overloaded without reading the numbers? Were the animals easy to tell apart? | All three answers are written down. A "no" or "partly" goes into `docs/feedback.md`. | INC |

## Changes to earlier requirements

| Earlier requirement | What changes |
|---|---|
| I1 FR3.1: what is shown for each person | An animal and, when relaxed, "Time to spare" are added (FR24.4, FR25.4) |
| I1 FR2.2, I3 FR14.3 and FR18.1: the words on a card, and where "Needs card 3" stands | Shorter words, and always on the top edge for a card in "Doing" (FR24.7) |
| I4 FR22.5 and FR22.10: nine rows, and the questions in the reviews | A tenth row, and one other question in Round 3 (FR25.8, FR25.9) |
| I4 FR22.3 and FR22.4: the simulation waits for the news on days 4 and 6 | Not at Fast. Choosing Fast during a wait ends it at once. The news is still shown (owner, 2026-12-26) |
| I2 FR11.5: the colours of the chart's bands | New colours, same order, names and stripes (FR23.5) |

## Constraints

- Plain HTML, CSS and JavaScript, with no packages. (PROJECT)
- The engine keeps the rules. Moods are words and pictures about the game, so they belong to the view, and the drawing to the page. (PROJECT)
- Tests come before code, and all randomness comes from the seed. (PROJECT)
- No text is typed by the player, so none needs checking. (I1)

## Assumptions

- **A1:** one place for colours makes a later theme, such as the RPG one, much easier.
- **A2:** a new game may draw some of the same animals again. That is what random means.
- **A3:** the game already charges for switching and says so on screen. The mood shows the same fact, so there is no second measure of stress.
- **A4:** the coffee rewards having no useful work left, not stopping early. Passing while there is work stays allowed and costs nothing extra.
- **A5:** if the drawings show that a mood can't be seen at the small size, the owner decides what to do then.
- **A6:** without a line of explanation, a new player may think the faces are only decoration.
- **A7:** the owner wants losses to be felt without a busy screen. Animals that keep moving would compete with the falling coins.
- **A8:** "End day" plays the teammates and starts the next day in one step. Without yesterday's mood, a player who does not use the simulation would hardly ever see theirs.

## Out of scope

Sick days, choosing your own animal, sounds, a dark version, the RPG theme, more defects from stressed developers, and any change to the rules or the older figures. (INC)

## Open questions

None. The owner found the shorter words on the cards clear enough after playing. (M3)

The drawings settled the others: the eight animals and their small size (M2), the shades, and the fit on the narrowest card.
