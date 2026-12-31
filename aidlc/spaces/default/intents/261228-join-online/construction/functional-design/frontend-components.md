# Screens: join from different computers

What people see and read in an online game. The pictures in `pictures/` are samples over the real page, at 1280 by 720. The owner approved them on 2026-12-28. The board, the reviews and the comparison are those of the local game, except where this page says otherwise.

## The parts of the page

```text
Page
  First page             two choices
  Local game             as it is now, with its own start screen
  Online game
    Lobby                one for the facilitator, one for everyone else
    Facilitator's bar    only for the facilitator, in every phase but the lobby
    Alert                "Your move", only for a player
    Shared screens       introduction, board, review, comparison
    Connection message   over the screen, without hiding it
    Windows              confirmations, removing a player, limits, characters
```

| Part | Gets | Tells |
|---|---|---|
| First page | whether it was opened from disk, and the last message | which way to play |
| Lobby | the shown state, and the link | join, change, leave, theme, remove, start, close |
| Facilitator's bar | the phase, whether the clocks are paused, whether the limits can still change | one of its buttons |
| Alert | when the clock of this player started, and the time of the service | nothing |
| Shared screens | the game, who is looking, which controls there are, and the message | what was clicked |
| Connection message | the state of the connection | "Use this page" |

## First page (`first-page-a.jpg`)

| Part | Text |
|---|---|
| Title | How do you want to play? |
| Left | **Play together online.** Everyone joins from their own computer with a link. You lead the game as the facilitator. For 2 to 12 players. |
| Left button | Start an online game |
| Right | **Play on this computer.** Try the game by yourself, or share one screen. Also a good way to get to know it before you lead a group. |
| Right button | Play here |
| Left, opened from disk, without a button | Online games start from the public page: corgi-coder.github.io/agile-board-game-aidlc-project |

"Play here" opens the start screen of today, "Who is playing?", which also gets a link "Back" to this page. "New game" in the local game goes to that start screen, as it does now.

Messages under the choices:

| When | Text |
|---|---|
| No answer | Online play is not available right now. If today's limit is used up, it is back at 7:00 PM. You can still play on this computer. |
| The service says that the daily limit is reached | Online play is used up for today, and is back at 7:00 PM. You can still play on this computer. (The limit starts again at 00:00 UTC. The page shows that in the time of the visitor.) |
| Too many new games | Too many games were started from your network. Try again in an hour. |
| A dead link | This game does not exist, or it was closed. |

## Lobby

**Facilitator** (`lobby-facilitator.jpg`): the three themes, "Invite the players", the link with "Copy the link", who has joined, "Start the game" and "Close this game". After copying, the button says "Copied" for 2 seconds. A cross on each player removes them, after a confirmation. For a screen reader it says "Remove Priya".

**Everyone else** (`lobby-player.jpg`): "Join the game", a face to click, a box for the name, "Join" and "Just watch", who has joined, and the theme with its picture, such as "Theme: In the Wild". The face is one by chance that nobody has.

| When | Text |
|---|---|
| Above the box | Type a first name or nickname, and click the face to pick another character. |
| Under the box | Your name is only used in this game, and in the results that the facilitator can print or save. The game deletes it when the facilitator closes the game, or 24 hours after the game was last used. The recovery copies of our host can hold it for up to 30 more days. |
| After joining | You have joined. The game starts when the facilitator is ready. (With "Change" and "Leave") |
| After "Just watch" | You are watching. (With "Join after all", while it is possible) |
| Full | All 12 places are taken. You can watch. |
| Too few | At least 2 players are needed. |
| Count | 5 of 12 players have joined, and 1 person is watching |
| Under the players, while someone watches | Watching: Ana, Ben and 2 guests |
| Removed | The facilitator removed you from this game. You can still watch. |

The box takes 14 characters. An empty box shows the ready-made name in grey.

## Board of a player (`board-player-calm.jpg`, `board-player-countdown.jpg`)

- **Own person:** a dark edge, a pale background and the word "You". Only cards that this person can do something with have a button.
- **Alert:** yellow with dark text and a bell, at the left of the top bar, over the name of the game. It covers nothing else and moves nothing. First "Your move, Jo!", and in the last 10 seconds "Your move, Jo! The computer takes over in 9 seconds". It does not flash. The title of the browser tab says "Your move!" as long as the alert is there, for someone who is looking at another tab.
- **Message bar:** the news or the answer to the last click, and under it how many players have finished today.
- **New day:** "Day 3" and "2 cards reached Done", large over the board for 2 seconds. It takes no click. Without the movement for whoever asked their computer for less of it.
- **Who watches:** "2 watching" beside the name of the game. A click opens the names. The facilitator and the watchers have it too.
- **"No points left"** shows large for 2 seconds where a new day does, on the own page only. The columns are grey until the next day, and the own box has the label "Finished" (BR37.10).
- **"Clock out"** is where "Pass" is now. With a possible move left, the first click changes it to "Clock out anyway", and the message says what is lost.
- There is no "End day", no simulation slider and no "New game".

| When | Text in the message bar |
|---|---|
| A new day | Day 4. Work on your cards, or clock out when you are done. |
| How far the team is | 8 of 12 players have finished today. |
| Points, but no possible move | There is nothing you can do right now, but you can clock out. 8 of 12 players have finished today. |
| Finished | You are finished for today. 8 of 12 players have finished today. |
| The answer to an own move | The words of the local game, also about points that were lost, a problem or a defect |
| A move of someone else costs this person something | The words of the local game about it, such as a card that came back with a defect |
| Moves by others or the computer | Nothing. The board shows them, and the answer to an own move stays |
| An own move ended the day | First the answer to that move, and then the news of the new day |
| No answer in 5 seconds | The message "No connection", and the move is not shown as done |
| Someone else took the card first | Priya took card 7 just before you. |
| Too late | That day had just ended. |
| Clocks paused | The clocks are paused. Take your time. |
| Back | You are back. Carry on. |
| Back, day finished | You are back. The computer finished your day, so you play again tomorrow. |

**"Away"** (in all board pictures): the face fades, the edge is dashed, and a dark label with a moon says "Away". The word is always there, so it does not depend on colour. The name and the points stay fully readable. Someone who was removed has the label "Removed" in the same style, with their ready-made name.

**A watcher** sees the same board without buttons, and "You are watching." in the message bar. On day 1 the facilitator and the watchers do not read how to work on a card, because they cannot.

## Facilitator's bar (`board-facilitator.jpg`)

| Button | When | Asks first |
|---|---|---|
| End day | On the board | No |
| Pause the clocks / Start the clocks | On the board | No |
| Change the limits | On the board in Round 3, once | Its own window, as now |
| Copy the link | Always | No |
| Remove a player | Always, while there are players | Yes, after a list of names |
| Start over | Always | Yes |
| Close the game | Always | Yes |

In a narrow window the bar wraps to a second line. On the introduction and the review, the buttons to go on are where they are now, in the panel itself. The facilitator's board has no buttons on the cards.

| Message for the facilitator only | Text |
|---|---|
| Someone is away | Sam has been away for a while. The computer will finish their day. |
| More than one | Sam and Kim have been away for a while. The computer will finish their day. |
| Everyone is away | Everyone is away, so the game is waiting. Start the clocks to go on. |

| Confirmation | Text | Buttons |
|---|---|---|
| Remove a player | Remove Sam from the game? The computer will play for them. They cannot come back as a player. (In the lobby: Remove Sam from the game? They cannot join again.) | Remove Sam, Cancel |
| Start over | Start over with the same link? Everyone goes back to the lobby, and the cards are new. (After a finished round: The results so far cannot be brought back.) | Start over, Cancel |
| Close the game | Close the game for everyone? The game and all names are deleted. (After a finished round: The results so far cannot be brought back.) | Close the game, Cancel |

In the comparison, both of the last two also have a button "Save the results first".

## Introduction, review and comparison

| Screen | The facilitator | Everyone else |
|---|---|---|
| Introduction | As now | The same, with the limits and the guess as text that changes along. Instead of the button: "The facilitator starts the round." |
| Review, before the figures | As now | The question and the timer, without its buttons. "The facilitator shows the results." |
| Review, after | As now | The same, and everyone opens the details on their own. "The facilitator moves on." |
| Comparison | As now, with "Print the results" and "Save as a file" | As now. "The facilitator can share these results with you." |

The comparison also says to the facilitator: "Print or save the results if you want to keep them. This game is deleted 24 hours after it was last used."

## Connection messages

They appear in a strip under the top bar, and the screen below stays visible. A screen reader says each once.

| When | Text |
|---|---|
| No connection | No connection. Trying again... Your place is kept. |
| No connection for 30 seconds | No connection. Trying again... Your place is kept. If today's limit is used up, online play is back at 7:00 PM. |
| Back again | You are connected again. (For 3 seconds) |
| The facilitator is gone | Waiting for the facilitator to come back. The game goes on by itself. |
| Opened somewhere else | This game is open in another window. (With the button "Use this window") |
| A new version | There is a new version of the game. Reload the page to go on. (With the button "Reload") |
| Closed | The facilitator closed the game, and it was deleted. (With the button "To the first page") |
| Full | This game is full. |
| Too many messages | Too many messages. Wait a moment. |
| The game used its messages for today | This game has reached its limit for today. It can go on at 7:00 PM. |
| Watchers are cut off for that reason | Watching is not possible right now, so that the players can go on. |

## Results to keep

One sheet in the colours of the theme with, from top to bottom: "Agile board game: the results" and the date, the headline of the comparison, the figures of the three rounds side by side with "Who played" in a column beside them, the limits of Round 3, the worst pile-up of each round, and the charts. Lines and bars differ by pattern or label as well as colour. No figure or chart is split over two pages. The file is called `agile-board-game-results-2026-12-28.html`, with the date of that day.

## Checks on the page

- Everything works with the keyboard. The alert never takes the focus.
- When the screen changes for everyone, the focus goes to its title. When only the board changes, the focus stays where it is. If the card with the focus is gone, it goes to the message bar.
- A screen reader hears answers to own clicks, the alert, and connection messages. Moves of others are not read out, because there would be hundreds.
- Contrast is at least 4.5 to 1 for text, also in the alert, the "Away" label and a box of someone who is away.
- With "reduce motion" on, cards and coins do not move, as now.
- Everything fits from 940 pixels wide, also the alert with a name of 14 characters.
- Typed names are always plain text.
