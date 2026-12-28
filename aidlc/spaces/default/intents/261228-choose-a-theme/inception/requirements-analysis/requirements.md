# Requirements: Increment 9, choose a theme

## Intent analysis

This increment answers one question: **can the look of the game be chosen to suit the group, without changing the lesson?**

Purple with animals is fun, but it does not suit every class. A facilitator should be able to open the game in front of any group without explaining the look first, and pick something more playful when it fits. So the game gets three themes. It opens in Professional, "the safest best for a facilitator/instructor", as the owner put it.

Sources used below: **INC** = `docs/increments.md`, Increment 9, agreed with the owner on 2026-12-28. **Q1** = the answer in `requirements-analysis-questions.md`. **PROJECT** = `project.md`. **A1** to **A8** = assumptions below. **R-01** to **R-09** = the review points. The owner approved with fixes for all nine. **O-28** = what the owner changed when they saw the code plan, on 2026-12-28: characters and names may be double, a lighter blue, and other hair for Kofi. **I1** to **I8** = the requirements of Increments 1 to 8.

The numbers carry on from Increment 8 (FR38, NFR70), because the code refers to those. Earlier requirements still apply, except where "Changes to earlier requirements" says otherwise.

**Words used here**

| Word | Meaning |
|---|---|
| Theme | A set of colours and 12 characters that belong together. |
| Character | A drawn face with a ready-made name, such as Bob, who is a barbarian. |
| Full form | The ready-made name with what the character is: "Bob the Barbarian". |
| Ready-made name | The name of the character that a person has. |
| Typed name | Any other name in the box. |

## Functional requirements

### FR39: Choosing a theme

On the screen the themes are called **At the Office** (Professional), **In the Wild** (Nature) and **On a Quest** (Adventure). The documents keep the short names. (owner, after playing, 2026-12-28)

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR39.1 | There are three themes: Professional, Nature and Adventure. The start screen shows them in this order, each as a button with its name and one of its faces. The chosen one is marked, not only by colour. | One is chosen at all times, and a screen reader says which. | INC |
| FR39.2 | The game opens in Professional. | Every time the page is opened. | INC |
| FR39.3 | A click changes the whole page at once: the colours, the faces and the ready-made names. Nothing has to be confirmed. | The start screen shows the new theme, with the same number of people. | INC |
| FR39.4 | The theme can also be changed during a game: "New game", pick a theme, "Back to the game". | The board, the day, the figures, an open review and its timer are as they were. Everything shows the new theme, also pile-ups and charts of earlier rounds. | INC |
| FR39.5 | The theme stays for the next game, until the page is closed or loaded again. | "Play a new game" opens in the theme that was used last. Everyone keeps their character too, like their name. | A1, R-09 |

### FR40: Characters and names

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR40.1 | Each theme has 12 characters, as in the table below. No two in a theme have the same name or drawing. | All 36 can be drawn, each with the three moods. | INC |
| FR40.2 | The start screen shows a face beside every name. At first each place has the character with its number in the table. | Someone who changes nothing gets these, and a team of 4 in Professional is Amir, Priya, Sam and Tess. | INC, Q1, A2 |
| FR40.3 | A click on a face opens the 12 characters of the theme, and a click on one of them gives it to that person. It can be closed without choosing. | All 12 are there for every size of team, and the person's own one is marked. | Q1, O-28 |
| FR40.4 | Several people can have the same character. Choosing one changes nobody else. | Two people both pick the barbarian: both have him, and nobody else's face or name changes. | O-28 |
| FR40.5 | A ready-made name goes with its character: when the face changes, so does the name. A typed name stays, whatever happens to the face or the theme. | "Mike" with the mage becomes "Bob" with the barbarian. "Jack" stays "Jack". | INC |
| FR40.6 | When the theme changes, everyone gets the character with the same number in the new theme. | Going to another theme and back gives the same faces and names. | INC, A2 |
| FR40.7 | In Nature and Adventure, the start screen and the people at the top of the board show the full form of a ready-made name. Cards, messages, reviews and the box itself use only the name. | "Bob the Barbarian" at the top, "Bob" on his card. Typed names never get a full form, and Professional has none. | INC, A4 |
| FR40.8 | An empty box gives back the ready-made name of the character the person has. | Emptying the box of the barbarian gives "Bob". | I8 (FR33.3) |
| FR40.9 | Several people can have the same name, ready-made or typed. | A team with two people called "Bob" starts, plays and can go back to its game, without a message. | O-28 |
| FR40.10 | People keep their character for all three rounds, unless someone changes it on the start screen. | The same in each round, and in the "What if?" tries nothing changes. | I5 (FR24.3) |
| FR40.11 | Characters are only for looks. No role, rule, speed or mood depends on them, and no role gets a certain kind of person or creature. | The rules do not know which character someone has. | INC, PROJECT |

| Number | Professional | Nature | Adventure |
|---|---|---|---|
| 1 | Amir | Freya the Fox | Mike the Mage |
| 2 | Priya | Cleo the Cat | Ellie the Elf |
| 3 | Sam | Bruno the Bear | Bob the Barbarian |
| 4 | Tess | Oscar the Owl | Vera the Valkyrie |
| 5 | Noor | Ruby the Rabbit | Kit the Knight |
| 6 | Leo | Pablo the Panda | Rosa the Rogue |
| 7 | Mei | Finn the Frog | Remy the Ranger |
| 8 | Ravi | Percy the Penguin | Bella the Bard |
| 9 | Zoe | Daisy the Dog | Otto the Orc |
| 10 | Omar | Penny the Pig | Pippa the Pirate |
| 11 | Ines | Kiki the Koala | Drew the Druid |
| 12 | Kofi | Tara the Tiger | Ada the Alchemist |

After playing, the owner had the dwarf and the gnome replaced, and Tess, Noor and Leo drawn again. (2026-12-28)

### FR41: The drawings and the colours

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR41.1 | The 12 people of Professional differ in skin tone, gender, age and hair. There are at least 5 skin tones, and as many women as men, give or take two. Some have glasses, a beard or grey hair. The first four, who are a whole team, already differ in skin tone and gender. | Counted in the drawings. The owner is asked directly about a headscarf and a turban, and about which name goes with which face. | INC, A5, R-08 |
| FR41.2 | The characters of a theme can be told apart by shape, not only by colour, also at the small size on a card. | The owner can tell them apart in the drawings, also in grey. | I5 (FR24.6) |
| FR41.3 | The moods look alike in every theme: happy, stressed with a red ring and sweat, and relaxed with the same mug of coffee. | The ring, the sweat and the mug are the same drawing in all three. | INC |
| FR41.4 | Professional is light blue, with a darker blue for buttons and headings. Nature is green. Adventure is purple, as the game is now. | The background, text, bars, buttons, columns, the edges of cards, dividing lines, labels, the band of the urgent card, and the bands for "Doing" and "Done" in the chart all change with the theme. No purple is left in Professional and Nature, except in a drawing. | INC, R-05 |
| FR41.5 | Colours that carry meaning are the same in every theme: red for trouble, amber for waiting, gold for coins, teal for rework, and green for where a card can go. | They have the same values in all three. | INC |
| FR41.6 | In every theme it is clear where a card can go. | While a card is dragged, those columns have an outline of their own as well as the green. In Nature the owner compares the green of the theme with this green and with the teal of rework, side by side, and can tell all three apart. | INC, R-06 |
| FR41.7 | The words, the rules and the layout are the same in every theme. | No text but names, their full forms and the names of the themes depends on the theme. | INC |
| FR41.8 | The owner sees all drawings and colours before they go into the game. | They are approved in Functional Design. | INC |
| FR41.9 | The background of the start screen has outlines scattered over it that fit the theme, slightly darker than the background, such as briefcases, leaves or dragons. | Each theme has 9 of its own. They are only on the start screen, never over or in the white panel, and screen readers skip them. | Owner, after playing, 2026-12-28 |

## Non-functional requirements

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| NFR71 | **The theme changes no result.** | The same cards and moves give the same figures in every theme, and all saved games match without editing a file of saved results. | INC, PROJECT |
| NFR72 | **Readable in every theme.** | Text has a contrast of at least 4.5 to 1, and edges and marks that carry meaning at least 3 to 1. Text is at least 12 pixels high. | I8 (NFR65) |
| NFR73 | **Fits in every theme.** | With 2 to 12 people, at 940 and 1280 pixels wide, no card leaves its column, nothing scrolls sideways and no text is cut off, with names of 14 characters and the longest full forms. | I8 (NFR65) |
| NFR74 | **Works with the keyboard and a screen reader.** | Themes and faces can be chosen without a mouse. A face says whose it is and what it shows, such as "Bob, barbarian. Change character". A Professional face has a few neutral words about its look, such as "glasses, grey hair", which the owner approves with the drawings. | I8 (NFR67), R-07 |
| NFR75 | **Nothing is stored or sent.** | No storage, cookie, address or network call is used. | I8 (NFR64), PROJECT |
| NFR76 | **Typed names are plain text** in every theme. | `<b>Al</b>` shows exactly as typed. | PROJECT |
| NFR77 | **Runs from disk,** with drawings and colours in the game's own files, and no added library. | It plays from start to finish by double-clicking `index.html`, in each theme. | PROJECT |
| NFR78 | **Does it do the job?** After playing, the owner answers: would you open this in front of any class? Are all characters easy to tell apart, and do they feel respectful? Does each theme feel like itself, and is everything easy to read in all three? | The answers are written down. A "no" or "partly" goes into `docs/feedback.md`. | INC, PROJECT |

## Changes to earlier requirements

| Earlier requirement | What changes |
|---|---|
| I5 FR24.2, I8 FR34.9: every new game draws different animals at random | The faces are on the start screen, and people can choose them (FR40.2, FR40.3) |
| I5 FR24.1, I8 FR34.9: 12 drawn animals | 12 characters in each of three themes (FR40.1). The animals stay as they are. |
| I8 FR33.3: one list of 12 ready-made names | One for each theme. The present names go to Professional (FR40.1). |
| I8 FR33.4: two people cannot have the same name | They can (FR40.9). The check and its message go away. |
| I8 FR33.7: going back to a game changes only names | It can also change faces and the theme (FR39.4) |
| I5: the colours of the game are purple | That is now Adventure (FR41.4) |

## Constraints

- Plain HTML, CSS and JavaScript, with no packages. (PROJECT)
- Rules stay in the engine, words and figures in the view, drawings apart, and the page only shows them. (PROJECT)
- Tests come before code. (PROJECT)

## Assumptions

- **A1:** the game stores nothing, so a facilitator who prefers another theme picks it again after opening the page. That is one click.
- **A2:** a fixed order lets a facilitator prepare a class and know who will be there. Until now the animals came up at random.
- **A3:** two people with the same face and name look the same on cards and in messages. At the top of the board only their place and role tell them apart. Whoever minds that types another name or picks another face. The game itself never mixes them up.
- **A4:** "Jack the Pig" is funny only if Jack picked it, so typed names never get a full form.
- **A5:** 12 faces cannot show everyone. They should show enough variety that no single look seems to be the normal one.
- **A6:** someone who really is called Amir and leaves that name in the first box counts as having a ready-made name. It changes with the theme, and they can type it again.
- **A7:** the names of adventurers are common words from fantasy stories, and the drawings are our own. Nothing is taken from an existing game.
- **A8:** drawing pale skin, dark skin and grey hair needs its own colours. Like those of the animals, they belong to the drawings and not to the theme.

## Out of scope

Other words for each theme, such as "quests", other rules for each character, remembering the theme between visits, making your own theme or face, more than 12 characters in a theme, following the light or dark setting of the computer, sounds, and playing from different computers, which is now Increment 10. (INC)

## Open questions

- What do the 24 new drawings and the two new sets of colours look like? Functional Design shows them.
- How do the theme buttons, 12 names with faces and the choice of a face fit on the start screen? Functional Design decides.
