# Entities: choose a theme

What the game has to remember for Increment 9. Only new or changed parts are listed. It comes from `requirements.md` and the code as it is today, because this plan has no separate list of units or components.

```yaml
entities:
  - name: Theme
    description: A look for the whole game. There are three, and they never change.
    attributes:
      - { name: id, type: "professional, nature or adventure", required: true, unique: true }
      - { name: label, type: "At the Office, In the Wild or On a Quest", required: true }
      - { name: face, type: number of a character, required: true, constraint: "Shown on its button: 2 for Professional, 1 for Nature and Adventure" }
      - { name: colours, type: ThemeColours, required: true }
    relationships:
      - { to: Character, cardinality: "1 to 12", direction: "A Theme has Characters" }

  - name: Character
    description: One face with its ready-made name.
    attributes:
      - { name: number, type: whole number, required: true, unique: in the theme, min: 1, max: 12 }
      - { name: name, type: text, required: true, unique: in the theme, constraint: "The ready-made name, such as Bob" }
      - { name: kind, type: text, required: "in Nature and Adventure, and absent in Professional", constraint: "Such as Barbarian. The full form is the name, 'the' and the kind" }
      - { name: look, type: text, required: "in Professional, and absent in the others", constraint: "A few neutral words for screen readers, such as 'short black hair, beard'" }
      - { name: drawing, type: shapes, required: true, constraint: "With its own colours, which do not follow the theme" }

  - name: ThemeColours
    description: The colours that change with the theme. All other colours are the same in every theme.
    attributes:
      - { name: values, type: 14 colours, required: true, constraint: "See themeColours below" }

  - name: TeamForm
    description: What the start screen holds. It lasts while the page is open. New parts only.
    attributes:
      - { name: theme, type: Theme, required: true, default: professional }
      - { name: characters, type: list of 12 numbers, required: true, default: "1 to 12, in this order", constraint: "One for each place, also for places that this size does not use. A number can be there more than once." }
      - { name: names, type: list of 12 texts, required: true, default: the ready-made names of the characters }
      - { name: typed, type: list of 12 yes or no, required: true, default: no, constraint: "Whether the name of a place was typed. Decided anew only when the text in its box changes (BR33.2)" }
    constraints:
      - "It is never stored or sent."

  - name: Game
    description: The three rounds. Changed parts only.
    attributes:
      - { name: animals, type: "", required: false, constraint: "Goes away. The game itself no longer knows any face." }

  - name: Person
    description: One member of a team. Changed parts only.
    attributes:
      - { name: id, type: text, required: true, unique: true, constraint: "Follows from the place, as before, and keeps the ids of today (amir, priya, sam and so on). It no longer has anything to do with a name or a theme." }

themeColours: # name: Professional, Nature, Adventure (the values of today)
  ink: "#12283f, #25301a, #261c4d"          # text
  ink-soft: "#45596e, #505d40, #574d7d"     # quieter text
  page: "#f7fbff, #f6f8ec, #f4f1ff"         # background
  line: "#c3def3, #ccd9ac, #cfc4f3"         # thin lines
  main: "#1a6fb5, #36501a, #5a3cc4"         # buttons
  main-dark: "#135a96, #263b10, #43299f"
  main-pale: "#e6f3fd, #e8f0d0, #e9e2ff"
  dark: "#1f74ba, #2f4716, #3f2b8c"         # the top bar
  label: "#12283f, #25301a, #261c4d"        # tags, and the urgent card
  column: "#e1f0fb, #e4ebc6, #e2daf9"
  card-line: "#5f8db3, #75883f, #8573bd"    # edges of cards, dividing lines
  coin-lost: "#d3dbe2, #d9dccf, #d8d4e4"
  band-done: "#123f73, #2f4716, #4226a4"    # the chart
  band-doing: "#5b96cc, #7f9b38, #9b7fe6"
sameInEveryTheme: "Red for trouble, amber for waiting, gold for coins, teal #0b6e68 for rework, green #1b7a3d on #d9f2e0 for where a card can go, and white"
looks: # Professional, for screen readers
  Amir: "short black hair, beard"
  Priya: "long black hair, earrings"
  Sam: "short red curls, freckles"
  Tess: "brown wavy hair, earrings"
  Noor: "purple headscarf"
  Leo: "short brown hair, glasses"
  Mei: "black bob, fringe"
  Ravi: "grey hair, moustache"
  Zoe: "blonde hair in a bun"
  Omar: "very short hair, small beard"
  Ines: "white wavy hair, red glasses"
  Kofi: "short black hair, faded sides"
```

## Summary

- **A theme** has a name, 14 colours and 12 characters.
- **A character** has a number, a ready-made name and a drawing. In Nature and Adventure it also has a kind, such as Barbarian.
- **The start screen** remembers the theme, and for each of the 12 places a character, a name and whether that name was typed.
- **The words about the faces** are the ones the owner approved, but for Kofi, whose hair they asked to change. This list is the only one that counts.
- **The game itself** knows nothing about themes or faces.
