# Rules: choose a theme

The decisions the game makes, from `requirements.md`. The numbers carry on from Increment 8, which ended with group 31. Its rules still apply, except where a rule below says otherwise.

```yaml
rules:
  - id: BR32.1
    statement: One of three themes is always chosen.
    category: policy
    applies_to: The start screen
    trigger: The page opens
    logic: "Offer Professional, Nature and Adventure, in this order. Start in Professional, with the characters 1 to 12 in the places 1 to 12."
    violation: A test fails.
    source: [FR39.1, FR39.2, FR40.2]
  - id: BR32.2
    statement: Another theme changes the whole page at once.
    category: policy
    applies_to: Theme
    trigger: The button of a theme is clicked
    logic: "Change the 14 colours, the faces and the ready-made names. Ask nothing. Every place keeps the number of its character. A click on the chosen theme changes nothing."
    violation: A test fails.
    source: [FR39.3, FR40.6]
  - id: BR32.3
    statement: The theme can change during a game.
    category: policy
    applies_to: Theme
    trigger: '"Back to the game"'
    logic: "Change nothing in the game but the names. IF the board was open THEN draw it again, with the new faces and names. Never draw the review or the comparison again: they have no faces or names, and their colours change by themselves. So the tries of 'What if?', everything that was opened, the results that were shown and the timer stay as they were."
    violation: "A test fails: a try, an opened part or a shown result is gone after a change of theme."
    source: [FR39.4, NFR71]
  - id: BR32.4
    statement: The theme and the characters stay while the page is open.
    category: policy
    applies_to: TeamForm
    trigger: A new game is asked for
    logic: "Open with the theme, characters, names and number of people of the last time. Loading the page starts again with BR32.1. Store nothing."
    violation: A test fails.
    source: [FR39.5, NFR75]
  - id: BR33.1
    statement: A character is given, and nobody else changes.
    category: constraint
    applies_to: TeamForm
    trigger: A character is picked for a place
    logic: "Give this place the character. Change no other place. Several places can have the same one. Picking the one the person has changes nothing."
    violation: "A test fails: another place changed."
    source: [FR40.3, FR40.4]
  - id: BR33.2
    statement: A ready-made name goes with its character.
    category: calculation
    applies_to: Names of all 12 places
    trigger: The character of a place, or the theme, changes
    logic: "Every place remembers whether its name was typed. IF it was not THEN the name becomes that of the new character. Otherwise it stays. This is decided anew only when the text in a box changes: IF the tidied text is empty, or exactly the ready-made name of the character the person has at that moment, THEN the name is ready-made. Otherwise it is typed, also when a later character happens to have the same name."
    violation: A test fails.
    source: [FR40.5, FR40.6]
  - id: BR33.3
    statement: An empty box gets the name of the character.
    category: validation
    applies_to: Names
    trigger: The box is left, or the names are used
    logic: "IF nothing is left after tidying THEN take the ready-made name of the character of this place. Until now it was the ready-made name of the place."
    violation: A test fails.
    source: [FR40.8]
  - id: BR33.4
    statement: Several people can have the same name.
    category: policy
    applies_to: Team
    trigger: '"Start the game" or "Back to the game"'
    logic: "Use the names after BR33.2 and BR33.3 as they are. The check of Increment 8 (FR33.4) and its message go away. The game tells people apart by their place, never by their name."
    violation: "A test fails: a double name keeps a game from starting or going on."
    source: [FR40.9]
  - id: BR33.5
    statement: The full form is for ready-made names only.
    category: calculation
    applies_to: The start screen, the window with characters and the people at the top of the board
    trigger: A name is shown there
    logic: "IF the theme has kinds AND the name was not typed THEN show name, 'the' and kind. Otherwise show the name. In the window every character has its own full form, whoever has it. In all other places show the name only."
    violation: A test fails.
    source: [FR40.7]
  - id: BR33.7
    statement: A small team still reads who is played or acts.
    category: policy
    applies_to: The people at the top of the board, in a team of 2, 3 or 4
    trigger: They are drawn
    logic: "The name stands alone, so that a full form keeps to one line. IF someone acts THEN 'Their turn' stands where 'Not played yet' stands. IF someone is played by hand THEN 'Playing' stands there, in place of 'Not played yet' and 'Can still work'. 'Turn used' and 'Day ended' stay, because they say more. This is the same in every theme. A team of 5 or more stays as it is."
    violation: A test fails.
    source: [FR40.7, FR41.7]
  - id: BR33.6
    statement: Characters are only for looks.
    category: constraint
    applies_to: Game
    trigger: Always
    logic: "The rules of the game get names, and no character or theme. The game no longer draws animals. Those had random numbers of their own, so all other numbers stay the same."
    violation: "A test fails: a saved game gives another result."
    source: [FR40.10, FR40.11, NFR71]
  - id: BR34.1
    statement: Every character is drawn like the animals are.
    category: constraint
    applies_to: Character
    trigger: A face is drawn
    logic: "Shapes in a square of 64 by 64, cut to a circle. The eyes, the mouth, the red ring, the sweat and the mug are the same drawings for all 36. No two characters of a theme have the same shapes."
    violation: A test fails.
    source: [FR40.1, FR41.2, FR41.3]
  - id: BR34.2
    statement: The people of Professional are mixed.
    category: constraint
    applies_to: The 12 characters of Professional
    trigger: Always
    logic: "Seven skin tones. Six women and six men. Two with glasses, three with a beard, one with a moustache, two with grey or white hair, one without hair, one with a headscarf. The first four have four skin tones, and are two women and two men."
    violation: The owner says so at the gate.
    source: [FR41.1]
  - id: BR34.3
    statement: Fourteen colours follow the theme, and the others never do.
    category: policy
    applies_to: ThemeColours
    trigger: The page is drawn
    logic: "Take the values from themeColours in entities.md. Every other colour of the page has one value for all themes. The colours in a drawing belong to the drawing."
    violation: "A test fails: a theme lacks one of the 14, or changes another one."
    source: [FR41.4, FR41.5]
  - id: BR34.4
    statement: A column where a card can go has an outline of its own.
    category: policy
    applies_to: The board
    trigger: A card is dragged
    logic: "Those columns turn pale green, as now, and get a solid green edge of 3 pixels instead of the dashed one of 2, in every theme. The edge is drawn inside the column and takes no room, so nothing moves. It stays green below the pointer. A column where the card cannot go still gets the dark edge below the pointer, as now."
    violation: The owner says so when playing.
    source: [FR41.6]
  - id: BR34.5
    statement: Everything else is the same in every theme.
    category: constraint
    applies_to: The page
    trigger: Always
    logic: "Only names, full forms and names of themes differ. The words, the sizes and the order do not."
    violation: A test fails.
    source: [FR41.7]
  - id: BR34.6
    statement: The owner approves the drawings and colours first.
    category: policy
    applies_to: The 24 new characters and the two new sets of colours
    trigger: The end of this design
    logic: "Show them all, and ask directly about what could look wrong. Build only what was approved."
    violation: They are not built.
    source: [FR41.8]
```

## Summary

| Rule | In short |
|---|---|
| BR32.1 to BR32.4 | Three themes, Professional first. A click changes everything, also during a game, and it stays until the page is closed |
| BR33.1 to BR33.7 | Pick a character, also one that someone else has. Names can be double. Ready-made names go along, typed names stay, and the rules of the game know nothing about it. "Playing" and "Their turn" move beside the role in a small team |
| BR34.1 to BR34.6 | 36 drawings in one style. 14 colours change, and those that carry meaning never do |
