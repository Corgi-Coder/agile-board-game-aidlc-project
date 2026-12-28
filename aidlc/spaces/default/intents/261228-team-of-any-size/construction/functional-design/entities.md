# Entities: a team of any size

What the game has to remember for Increment 8. Only new or changed parts are listed. It comes from `requirements.md` and the code as it is today, because this plan has no separate list of units or components.

```yaml
entities:
  - name: Team
    description: The people who play this game. It belongs to the game, and all three rounds use it.
    attributes:
      - { name: people, type: list of Person, required: true, min: 2, max: 12, constraint: "Analysts first, then developers, then testers. This is also the order in which they act." }
    constraints:
      - "The number and the roles never change during a game. Names can."

  - name: Person
    description: One member of a team.
    attributes:
      - { name: id, type: text, required: true, unique: true, constraint: "Follows from the place in the team, never from the name. The first four keep the ids of today, so that saved games still match." }
      - { name: name, type: text, required: true, unique: "in the team, whatever the capitals", max: 14 characters }
      - { name: specialties, type: "list of analysis, dev, test", required: true, min: 1, max: 2, constraint: "Two only in a team of 2: analysis and test" }

  - name: TeamForm
    description: What the setup screen holds. It lasts while the page is open.
    attributes:
      - { name: size, type: whole number, required: true, min: 2, max: 12, default: 4 }
      - { name: names, type: list of 12 texts, required: true, default: the ready-made names, constraint: "One for each place, also for places that this size does not use. They are never stored or sent." }

  - name: DeckNumbers
    description: How many cards of each kind a game has. They follow from the size of the team only.
    attributes:
      - { name: cards, type: whole number, constraint: "6 for each person. The urgent request is one more, and has the next number." }
      - { name: problems, type: whole number }
      - { name: defects, type: whole number, constraint: "The deck is split into as many equal parts, with one defect and 2 cards that stress can spoil in each" }
      - { name: needs, type: whole number, constraint: "Cards that need another card" }
      - { name: unwanted, type: whole number }
      - { name: highestLimit, type: whole number }
      - { name: aboutTheSame, type: whole number of coins }

  - name: Game
    description: The three rounds. New parts only.
    attributes:
      - { name: team, type: Team, required: true }
      - { name: animals, type: one animal for each person, required: true, constraint: "All different, from 12" }
    relationships:
      - { to: Team, cardinality: "1 to 1", direction: "A Game has a Team" }

  - name: Round
    description: One round being played, also in a try. New parts only.
    attributes:
      - { name: team, type: Team, required: true, constraint: "The team of its game itself, not a copy, so a corrected name counts at once" }
      - { name: numbers, type: DeckNumbers, required: true }
    constraints:
      - "Everything that needs the team, the numbers or a name takes them from the round or the game. Nothing takes them from one shared team."
      - "Without a team, a setup, a round, a game or a try gets the 4 people of today."
      - "A card itself says whether it is urgent. Nobody works that out from a fixed number."

  - name: ReviewState
    description: How far the open review is. Exists only on the screen.
    attributes:
      - { name: resultsShown, type: yes or no, required: true, default: "no, at every review" }

  - name: Timer
    description: The discussion timer of the open review. Exists only on the screen.
    attributes:
      - { name: minutes, type: "2, 3, 5 or 10", required: true, default: 5, constraint: "Kept for the next review" }
      - { name: state, type: "ready, running, paused or up", required: true, default: ready }
      - { name: endsAt, type: time of the clock, required: false, constraint: "Known only while it runs. What is left is always worked out from this, so a page in the background stays right." }
      - { name: timeLeft, type: seconds, required: false, constraint: "Known only while it is paused" }

numbersBySize: # people: analysts/developers/testers, cards, problems and defects, needs and unwanted, highest limit, about the same
  2: "1 person for Analysis and Test, 1 developer; 12; 3; 2; 6; 1"
  3: "1/1/1; 18; 4; 2; 6; 1"
  4: "1/2/1; 24; 5; 3; 6; 2"
  5: "1/3/1; 30; 6; 4; 9; 2"
  6: "1/3/2; 36; 8; 5; 9; 2"
  7: "2/3/2; 42; 9; 5; 9; 2"
  8: "2/4/2; 48; 10; 6; 12; 2"
  9: "2/5/2; 54; 11; 7; 15; 2"
  10: "2/5/3; 60; 13; 8; 15; 2"
  11: "3/5/3; 66; 14; 8; 15; 2"
  12: "3/6/3; 72; 15; 9; 18; 2"
readyMadeNames: [Amir, Priya, Sam, Tess, Noor, Leo, Mei, Ravi, Zoe, Omar, Ines, Kofi]
```

## Summary

- **A game** has a team of 2 to 12 people. Each has an id that never changes, a name that can be corrected, and one or two specialties.
- **The numbers of the deck** follow from the size of the team. For 4 people they are those of today.
- **The setup screen** remembers 12 names, so a smaller team loses none.
- **A review** knows whether its results are shown, and has a timer.
