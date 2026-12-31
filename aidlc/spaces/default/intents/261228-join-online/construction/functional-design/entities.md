# Entities: join from different computers

What an online game has to remember. Only new parts are listed: the game, its rounds, cards and people stay as they are. It comes from `requirements.md` and from the entities in `components.md`.

```yaml
entities:
  - name: OnlineGame
    description: One game that people join from their own computers. The service keeps it as one record.
    attributes:
      - { name: gameId, type: secret text, required: true, unique: true, constraint: "At least 128 random bits. It is the part of the link after #" }
      - { name: phase, type: "lobby, introduction, board, review or comparison", required: true, default: lobby }
      - { name: themeId, type: "professional, nature or adventure", required: true, default: professional, constraint: "Changes only in the lobby" }
      - { name: facilitatorPass, type: secret text, required: true, unique: true, constraint: "At least 128 random bits, never sent to anyone else" }
      - { name: isFacilitatorConnected, type: yes or no, required: true }
      - { name: facilitatorLostAt, type: moment, required: "while the facilitator is not connected" }
      - { name: places, type: list of Place, required: true, default: empty, min: 0, max: 12 }
      - { name: removedPasses, type: list of secret texts, required: true, default: empty, max: 50, constraint: "The oldest goes when it is full" }
      - { name: game, type: Game, required: "in every phase but the lobby" }
      - { name: limitsSoFar, type: "three limits, each empty or a whole number", required: true, default: all empty, constraint: "What the facilitator has filled in before Round 3" }
      - { name: guessSoFar, type: "one of the guesses of today, or empty", required: true, default: empty }
      - { name: isRevealed, type: yes or no, required: true, default: no, constraint: "Whether the figures of the round that just ended may be seen" }
      - { name: timer, type: TimerState, required: true, constraint: "The one discussion timer that everyone sees" }
      - { name: isPausedByFacilitator, type: yes or no, required: true, default: no }
      - { name: latest, type: "the last accepted move, who made it, whether the computer did, and its result, or empty", required: true, default: empty, constraint: "Holds ids and numbers, not text. Each page makes the sentence (BR42.4)" }
      - { name: lastDayEnd, type: "the cards that were left untouched when the last day ended, and who took them over", required: true, default: empty, constraint: "The rules hand this over once, so it is stored here" }
      - { name: lastUsedAt, type: moment, required: true }
      - { name: revision, type: whole number, required: true, default: 0, min: 0, constraint: "One higher after every accepted change" }
      - { name: formVersion, type: whole number, required: true, constraint: "The version of this form, so that a newer service can still read the game" }
      - { name: logNumber, type: random text, required: true, constraint: "Only used in logs. It says nothing about the link" }
      - { name: messagesToday, type: "whole number, with its date", required: true, default: 0, max: 100000, constraint: "Stored along with the next change, and never by itself" }
    constraints:
      - "At least 2 places when it leaves the lobby."
      - "It has no trace of watchers, network addresses or devices."
    relationships:
      - { to: Place, cardinality: "1 to 0..12", direction: "An OnlineGame has Places" }
      - { to: Game, cardinality: "1 to 0..1", direction: "An OnlineGame plays a Game" }

  - name: Place
    description: One player in an online game.
    attributes:
      - { name: placeId, type: whole number, required: true, unique: in the game, constraint: "Never used again in the same game. Others may see it" }
      - { name: pass, type: secret text, required: true, unique: true, constraint: "At least 128 random bits, only ever sent to this player" }
      - { name: name, type: text, required: true, min: 1, max: 14, default: the ready-made name of the character, constraint: "Tidied as in the local game. Locked after the lobby" }
      - { name: isTyped, type: yes or no, required: true, default: no, constraint: "A ready-made name goes along with the character, a typed one stays" }
      - { name: characterNumber, type: whole number, required: true, min: 1, max: 12, default: "the first one that nobody has" }
      - { name: personId, type: Person, required: "in every phase but the lobby", unique: in the game }
      - { name: isConnected, type: yes or no, required: true }
      - { name: isAway, type: yes or no, required: true, default: no }
      - { name: isRemoved, type: yes or no, required: true, default: no, constraint: "Only after the lobby. In the lobby a removed place is gone" }
      - { name: clockStartedAt, type: moment, required: "while the clock runs, and otherwise empty" }
    constraints:
      - "The order of the places is the order of the team, which decides the roles."

  - name: Connection
    description: One open page. It is never stored with the game.
    attributes:
      - { name: role, type: "facilitator, player or watcher", required: true, constraint: "Decided by the service, from the pass" }
      - { name: placeId, type: Place, required: for a player }
      - { name: lastSignOfLife, type: moment, required: true }
      - { name: messagesThisSecond, type: whole number, required: true, default: 0, max: 10 }
    constraints:
      - "At most 60 for each game, of which at most 40 visitors on top of the free places."
      - "At most one for each pass. The newest one counts."

  - name: Action
    description: What someone asks for. The service answers with a change for everyone or a refusal for the sender.
    attributes:
      - { name: kind, type: one of the kinds in the table of BR45.1, required: true }
      - { name: moment, type: "round and day, or the phase", required: "for everything in a round, and for every step to another screen", constraint: "What the sender saw when they clicked" }
      - { name: details, type: "such as a card, a column, a name or limits", required: depends on the kind }
    constraints:
      - "It never says who the sender is. The service knows that from the connection."
      - "At most 2,000 characters."

  - name: ShownState
    description: What one page may know. Made for the facilitator, for each player and for watchers.
    attributes:
      - { name: revision, type: whole number, required: true }
      - { name: serviceTime, type: moment, required: true, constraint: "In every message of the service" }
      - { name: you, type: "role, the place and person of a player, and whether they only watch", required: true }
      - { name: phase, type: as in OnlineGame, required: true }
      - { name: people, type: "name, character, person, and whether they are connected, away or removed", required: true }
      - { name: watchers, type: "the name of each person who watches, or empty without one", required: true, max: 40 }
      - { name: game, type: the visible part of the Game, required: "in every phase but the lobby", constraint: "See BR42.1" }
      - { name: figures, type: the results and pile-ups of the rounds that were revealed, required: true, default: empty }
      - { name: waitingFor, type: list of places, required: on the board }
      - { name: yourClock, type: moment it started, required: "for a player whose clock runs" }
      - { name: pausedBecause, type: "facilitator, facilitator-gone, or empty", required: true }
      - { name: timer, type: TimerState, required: in a review }
      - { name: roundNumber, type: "1, 2 or 3", required: "in every phase but the lobby" }
      - { name: guesses, type: the guess of the group for each round that has one, required: true, default: empty }
      - { name: latest, type: as in OnlineGame, required: true }
      - { name: lastDayEnd, type: as in OnlineGame, required: true }
      - { name: limitsAndGuess, type: what is filled in so far, required: in an introduction that asks for them }

  - name: StoredPass
    description: What the browser keeps, so that someone gets their own place back.
    attributes:
      - { name: gameId, type: secret text, required: true, unique: in the browser }
      - { name: pass, type: secret text, required: true }
      - { name: lastUsedAt, type: moment, required: true, constraint: "Set each time the page connects with it, and once an hour while it is open. Thrown away 2 days after that, or when the service says that the game is gone" }
    constraints:
      - "Nothing else is stored in the browser, and never a name."

  - name: NewGameCount
    description: How many games one network started in the last hour.
    attributes:
      - { name: scrambledAddress, type: text, required: true, unique: true, constraint: "Cannot be turned back into the address" }
      - { name: count, type: whole number, required: true, min: 1, max: 20 }
      - { name: endsAt, type: moment, required: true, constraint: "One hour after the first game. Then it is deleted" }

  - name: GameToCheck
    description: One line of the list that the daily check goes through, to delete games that were missed.
    attributes:
      - { name: scrambledGameId, type: text, required: true, unique: true, constraint: "Cannot be turned back into the link" }
      - { name: checkAfter, type: moment, required: true, constraint: "When the check looks at the game again. The game itself knows when it was last used" }

  - name: ResultsSheet
    description: The results to print or save. It is made in the browser and never sent.
    attributes:
      - { name: madeOn, type: date, required: true }
      - { name: figures, type: the figures of the three rounds, required: true }
      - { name: limits, type: the limits of Round 3 with the day they began, required: true }
      - { name: pileUps, type: the worst pile-up of each round, required: true }
      - { name: charts, type: the charts of the comparison, required: true }
    constraints:
      - "It has no name of any player, and no link to the game."
```

## Summary

| Entity | Where it lives | How long |
|---|---|---|
| OnlineGame, with its Places | The service, as one record | Until the game is closed, or 24 hours after it was last used |
| Connection | The service, while a page is open | Until the page closes |
| Action, ShownState | Only on their way between page and service | Never stored |
| StoredPass | The browser of a facilitator or player | Until the game is gone, or 2 days after the pass was last used |
| NewGameCount | The service | 1 hour |
| GameToCheck | The service | Until the game is gone |
| ResultsSheet | The page of the facilitator, and the paper or file they make | As long as the facilitator keeps it |
