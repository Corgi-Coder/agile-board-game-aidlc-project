# Agile board game

A small browser game that shows why limiting work in progress helps a team deliver.

**[Play it in your browser](https://corgi-coder.github.io/agile-board-game-aidlc-project/)**

You run a team of four: an analyst, two developers and a tester. You play three rounds with the same people and the same cards. Only the way of working changes:

1. **Push in batches:** work is handed out, and cards move on in groups of four.
2. **Pull:** people choose their own work and can start as much as they like.
3. **Pull with WIP limits:** each column only has room for a few cards.

Work also goes wrong, in the same way in every round. Problems block cards, some cards need another card first, and testing finds defects.

After each round, a short review shows its figures, its worst pile-up and a chart of where the cards were each day. It also has questions for a group to discuss.

At the end, you compare the rounds. A headline says how much faster or slower the cards moved, followed by the figures, the pile-ups and the charts of all three rounds.

## Play

Use the link above, or play it from your own computer:

1. On GitHub, choose **Code**, then **Download ZIP**, and unzip it.
2. Double-click `index.html`.

There is nothing to install, and the downloaded game works offline. You need a mouse, because cards are dragged between columns.

Each round lasts 10 days. Play as many of the four people as you like each day, and the game plays the rest. If you would rather watch, move the **Simulation** slider.

## Is it rigged?

No round gets a bonus or a penalty. The rules are the same in all three, apart from the way of working. The tests play 200 games automatically to check this. These are the typical results:

| | Push in batches | Pull | Pull with WIP limits |
|---|---|---|---|
| Cards delivered | 3 | 12 | 13 |
| Average time per card | 7.7 days | 5.0 days | 3.2 days |
| Started but not finished | 21 | 11 | 4 |
| Time a stuck card waits | 4.5 days | 2.0 days | 0.8 days |
| Team busy | 92% | 93% | 95% |

Limits only help when they are sensible. With a limit of 1 in every column, the team delivers just 9 cards. Any single game can turn out differently.

## Run the tests

This needs [Node.js](https://nodejs.org) (tested with version 26). There are no packages to install.

```
node --test "tests/*.test.js"
```

## Find your way around

| Where | What |
|---|---|
| `index.html`, `css/`, `js/` | The game. The rules are in `js/engine.js`. |
| `tests/` | The tests, including the 200-game check |
| `docs/game-rules.md` | The rules for the full game, including parts not built yet |
| `docs/increments.md` | What is built, and what may come next |
| `docs/feedback.md` | Feedback from playing, and what was decided |
| `aidlc/`, `.claude/` | Records and tools from [AI-DLC](https://awslabs.github.io/aidlc-workflows/), the process used to build it with Claude |

## Status

Three increments are finished:

1. A whole game for one person.
2. Reviews, pile-ups and charts that explain the result.
3. Problems, dependencies and defects, to see how each way of working recovers.

Playing together on several computers is not built yet.

## Licence

[MIT](LICENSE). The AI-DLC files in `.claude/` come from [their own project](https://github.com/awslabs/aidlc-workflows), under MIT-0.
