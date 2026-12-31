# WIPlash: The Team Flow Simulator

A small browser game that shows why limiting work in progress (WIP) helps a team deliver. The name is WIP plus whiplash: what a team feels when it is pulled from task to task.

**[Play it in your browser](https://corgi-coder.github.io/wiplash/)**

![The board on day 8 of Round 1. Two of the four people are stressed, twelve cards are waiting, and only the urgent card is done.](images/board.png)

**Same team, same cards.** In a typical game with four people, pushing work in batches delivers 4 cards. When people pull their own work, it is 10, and with WIP limits it is 12. [See all the numbers](#is-it-rigged).

Built with Claude using AWS's [AI-DLC](https://awslabs.github.io/aidlc-workflows/) workflow, in ten increments. The decision records are [in this repository](aidlc/spaces/default/intents).

## How it works

You run a team of 2 to 12 analysts, developers and testers. You play three rounds with the same people and the same cards. Only the way of working changes:

1. **Push in batches:** work is handed out, and cards move on in groups of four.
2. **Pull:** people choose their own work and can start as much as they like.
3. **Pull with WIP limits:** each column only has room for a few cards, and you decide how many.

There are two ways to play:

- **On one computer**, alone or with a group around one screen. This is the quickest way to try the game.
- **Together online**, with up to 12 players, each on their own computer. Nobody needs an account.

Want to lead it for a group? The **[facilitator guide](https://corgi-coder.github.io/wiplash/guide.html)** explains why you would play it, how to lead it, how long it takes and what everything on the screen means. It gives away the surprises, so do not share it with your players.

## Play on one computer

Use the link above, or play it from your own computer:

1. On GitHub, choose **Code**, then **Download ZIP**, and unzip it.
2. Double-click `index.html`.

There is nothing to install, and the downloaded game works offline. You need a mouse, because cards are dragged between columns, and a window at least 940 pixels wide.

Each round lasts 10 days. Play as many people as you like each day, and the game plays the rest. From 5 people on, cards that nobody is working on are in stacks. Click a stack to open it. If you would rather watch, move the **Simulation** slider. "Fast" plays a round without pausing for news.

## Play together online

1. One person, the facilitator, opens the link above and clicks "Start an online game".
2. They share the link of their game. Everyone who opens it can join with a first name or nickname, until the game starts. After that, people can only watch.
3. The facilitator starts the game and leads it: they can end a day, pause, and show the results of each round to everyone.

Everyone plays the same day at the same time, each for their own person. When someone is away for 30 seconds, the computer plays for them until they are back. If you lose your connection, open the link again in the same browser and you have your place back.

At the end, the facilitator can print or save the results. Do that before you close the game, because closing deletes it.

### What an online game sends and keeps

- The names, the moves and the state of the game go to a small service at [Cloudflare](https://www.cloudflare.com), because all screens have to show the same game. Like any host, Cloudflare sees the network addresses of the people who connect.
- The game and its names are deleted when the facilitator closes the game, or 24 hours after it was last used. Cloudflare's recovery copies can hold them for up to 30 more days.
- The service keeps a technical log for 7 days at most. It has no names, no links to games and no network addresses.
- Anyone who has the link of a game can open it, so share it only with your group.

The service runs on a free plan with daily limits. If they are reached, online games stop until the next day, and the page says so. A game on one computer sends nothing and always works.

## What happens in a game

Type in everyone's name, or use the ready-made ones. Pick a theme that suits your group: **At the Office**, **In the Wild** with animals, or **On a Quest** with fantasy characters.

Work also goes wrong, in the same way in every round. Problems block cards, some cards need another card first, and testing finds defects.

Plans change too. Cards are worth coins that fade every day, an urgent request comes in halfway, and the customer stops wanting some of the cards.

Each person has a drawn character, which you can change with a click on the start screen. The face shows how the day is going: happy with one card, stressed when juggling several, and relaxed with a coffee when nothing useful is left to do. Stressed people make more mistakes, and the results show how many.

Before the second and third rounds, you guess whether the team will deliver more or less than last time. After each round, a short review first asks the group what they think happened. One click then shows four key figures and the worst pile-up. The other figures and a chart of where the cards were each day are under "More details". The review also has a discussion timer and questions for the group.

At the end, you compare the rounds. A headline says how much value each way of working delivered, followed by the key figures of all three rounds. The rest is under "More details". Then you can ask "What if?": pick other limits, and see at once how the last round would have gone with your cards, and in 200 other games. Try the same limits again, and they are played with new cards, which shows how much is luck.

## Is it rigged?

No round gets a bonus or a penalty. The rules are the same in all three, apart from the way of working. The tests play 200 games automatically for each size of team to check this. These are the typical results for a team of four, with limits of 2 for analysis, 3 for development and 2 for testing:

| | Push in batches | Pull | Pull with WIP limits |
|---|---|---|---|
| Value delivered | 7.8 coins | 21.8 coins | 26.0 coins |
| Cards delivered | 4 | 10 | 12 |
| Urgent request, from arriving to done | 2 days | 4 days | 3 days |
| Average time per card | 6.3 days | 4.8 days | 3.4 days |
| Started but not finished | 18 | 10 | 4 |
| Work wasted on unwanted cards | 12 points | 5 points | 0 points |
| Time a stuck card waits | 4.2 days | 1.6 days | 0.8 days |
| Team busy | 91% | 94% | 96% |
| Stressed days, out of 40 | 18 | 13 | 6 |
| Mistakes made under stress | 3 | 2 | 1 |

The first round handles the urgent request fastest, because a manager makes someone drop everything for it. The other cards pay for that. Without limits, the urgent request was not finished in 22 of the 200 games.

Limits only help when they are sensible. With a limit of 1 in every column, the team delivers just 9 cards. With 6, 6 and 1, it delivers less value than with no limits at all: 16.9 coins instead of 21.8. Any single game can turn out differently.

It works the same way for other sizes. This is the typical value delivered, in coins, with sensible limits in the third round:

| People | Push in batches | Pull | Pull with WIP limits |
|---|---|---|---|
| 2 | 4.8 | 9.3 | 10.7 |
| 3 | 6.0 | 14.5 | 18.0 |
| 8 | 12.2 | 45.6 | 51.0 |
| 12 | 16.4 | 70.1 | 76.3 |

## Run the tests

This needs [Node.js](https://nodejs.org) (tested with version 26). There are no packages to install.

```
node --test "tests/*.test.js"
```

## Find your way around

| Where | What |
|---|---|
| `index.html`, `css/`, `js/` | The game. The rules are in `js/engine.js`. |
| `service/` | The service for online games, and how to publish it |
| `tests/` | The tests, including the 200-game check |
| `docs/game-rules.md` | The rules for the full game, including parts not built yet |
| `docs/increments.md` | What is built, and what may come next |
| `docs/feedback.md` | Feedback from playing, and what was decided |
| `aidlc/`, `.claude/` | Records and tools from [AI-DLC](https://awslabs.github.io/aidlc-workflows/), the process used to build it with Claude |

## Status

Ten increments are finished:

1. A whole game for one person.
2. Reviews, pile-ups and charts that explain the result.
3. Problems, dependencies and defects, to see how each way of working recovers.
4. Value that fades, an urgent request and a change of plan, to see how each way of working reacts.
5. A brighter look, and characters whose moods show who is overloaded.
6. Mistakes that people make under stress, to see what overload costs.
7. Limits that the players choose, a guess before each round and "What if?", to find out which limits work.
8. Teams of 2 to 12 people with their own names, reviews that ask before they tell, and a discussion timer, so that someone can lead a game for a group.
9. Three themes with their own colours, characters and names, so that the look suits the group. The rules and results are the same in each.
10. Playing together online, so that a whole class can play at the same time.

Online play was measured with 33 connections in one game, but no whole class has played it yet. It has not been tried with a screen reader.

## Who made it

Ramage Marzden, on [LinkedIn](https://www.linkedin.com/in/marzden/).

## License

[MIT](LICENSE). The AI-DLC files in `.claude/` come from [their own project](https://github.com/awslabs/aidlc-workflows), under MIT-0.
