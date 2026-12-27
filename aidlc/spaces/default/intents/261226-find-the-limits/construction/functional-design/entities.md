# Entities: find the limits yourself

What the game has to remember for Increment 7. Only new or changed parts are listed. It comes from `requirements.md` and the code as it is today, because this plan has no separate list of units or components.

```yaml
entities:
  - name: LimitSet
    description: One limit for each working column.
    attributes:
      - { name: analysis, type: whole number, required: true, min: 1, max: 6 }
      - { name: dev, type: whole number, required: true, min: 1, max: 6 }
      - { name: test, type: whole number, required: true, min: 1, max: 6 }
    constraints:
      - "All three are known, or there is no set at all. A half-filled choice exists only on the screen."

  - name: Round
    description: One round being played. New parts only.
    attributes:
      - { name: limits, type: LimitSet, required: false, constraint: "The limits that count now. None in Rounds 1 and 2. In Round 3 the team's choice. Each round keeps a copy of its own, so a choice never reaches the shared policy or a later game." }
      - { name: limitHistory, type: list of day and LimitSet, required: true, default: empty, constraint: "At most 2 entries: the first choice, and the change if there was one, with the day of the change." }
    constraints:
      - "A round asks for limits when its policy has limits. No rule looks at the number of the round."
      - "Rounds that tests or tries set up themselves may hold any limits, also 0 or 99. The range of 1 to 6 is for the team's choice."

  - name: Game
    description: The three rounds. New parts only.
    attributes:
      - { name: guesses, type: "more, same or less, for each of Rounds 2 and 3", required: true, constraint: "Known before that round starts. No rule of play reads it." }

  - name: Try
    description: One set of limits, played by itself. Exists only on the results screen.
    attributes:
      - { name: limits, type: LimitSet, required: false, constraint: "None means no limits. No two tries of a game have the same limits and the same cards." }
      - { name: newCards, type: integer, required: true, constraint: "0 for the cards of this game. Otherwise the number of the new set, counted from 1 for each set of limits." }
      - { name: oneGame, type: Figures, required: true, constraint: "From one round, with the setup of this game or with a new set of cards" }
      - { name: typical, type: Figures, required: true, constraint: "Each figure is the median over the same 200 setups, seeds 1 to 200" }
    relationships:
      - { to: Game, cardinality: "2 or more to 1", direction: "A Game that is over has Tries" }

  - name: Figures
    description: The three figures of a try.
    attributes:
      - { name: value, type: hundredths of a coin, required: true, min: 0 }
      - { name: cardsDelivered, type: number, required: true, min: 0 }
      - { name: averageCycleTime, type: days, required: false, constraint: "Missing when no card was finished. The median leaves such rounds out." }

numbers:
  - { name: limitRange, value: "1 to 6" }
  - { name: aboutTheSame, value: "2 coins or less" }
  - { name: typicalGames, value: "200 games, seeds 1 to 200" }
```

## Summary

- **A round** knows the limits the team chose, and the day they changed.
- **The game** remembers two guesses.
- **A try** is one row of the "What if?" table. A new game starts with none.
