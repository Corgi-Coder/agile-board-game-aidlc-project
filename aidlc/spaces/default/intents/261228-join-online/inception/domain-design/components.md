# Components: Increment 10, join from different computers

This is the list of building blocks for the online game, with what each one is responsible for. It is based on `requirements.md` and on the code of Increments 1 to 9. The reasons behind the larger choices are in `decisions.md`.

**The idea in short.** The service at Cloudflare holds the one true game and applies the rules. Each browser only shows what it is sent, and asks for moves. All decisions about an online game are in plain logic that can be tested without a network, and only a thin layer knows Cloudflare.

Status of each component: **as it is** (no change), **extended** (existing file, small addition), **taken out** (existing code that gets its own file), **new**.

| Component | Status | File |
|---|---|---|
| GameRules | extended | `js/engine.js` |
| GameWords | extended | `js/view.js`, and a new file for the words of the online game |
| Themes | as it is | `js/themes.js` |
| DiscussionTimer | as it is | `js/timer.js` |
| Artwork | as it is | `js/faces.js`, `js/outlines.js` |
| Screens | taken out | from `js/page.js` |
| LocalGame | what stays | `js/page.js` |
| Entrance, OnlinePage, ServiceLink, ResultsSheet | new | browser only |
| Messages | new | shared by browser and service |
| OnlineRoom, Disclosure | new | plain logic, used by the service |
| GameService | new | the only part that knows Cloudflare |

## Component catalogue

```yaml
components:
  - name: GameRules
    summary: The rules of the game, the same for the local and the online game.
    behaviour: >
      Checks and applies every move, draws the cards from a seed, ends days and rounds, and works out the figures.
      Two additions, which change nothing for the local game: it can say whether a person has a possible move,
      and it can do one computer move for one named person without hopping, also for someone who already played
      a part of the day. If that person has nothing to do now, it says so and does not end their day.
    responsibilities:
      - Refusing or applying a move, with the reason
      - The choices of a simulated teammate
      - The figures, the pile-ups and "What if?"
    depends_on: []
    dependents:
      - component: GameWords
        interaction: asks what is possible, to describe it
      - component: Screens
        interaction: asks which moves are possible, to show them
      - component: LocalGame
        interaction: makes the moves of the local game
      - component: OnlineRoom
        interaction: makes the moves of the online game
      - component: Disclosure
        interaction: asks what has become visible of a card
    entities:
      - name: Game
        identifier: seed
        attributes: [seed, team, roundIndex, round, results, reviews, guesses]
      - name: Round
        identifier: roundIndex
        attributes: [policy, day, cards, personDays, news, droppedCards, days, limitHistory]
      - name: Card
        identifier: cardId
        attributes: [column, part, workLeft, ownerId, worth, problem, defect, neededCardId]
      - name: Person
        identifier: personId
        attributes: [name, role]

  - name: GameWords
    summary: Turns the state of a game into the words and figures to show.
    behaviour: >
      Never changes a game and never touches the page. The refusals and descriptions of moves are the same online
      as in the local game. New are the words of the lobby, the alerts, the waiting messages, the connection
      messages and the facilitator's controls. Names go in as plain text.
    responsibilities:
      - All sentences, labels and texts for screen readers
    depends_on:
      - component: GameRules
        interaction: asks what is possible
        style: sync
    dependents:
      - component: Screens
        interaction: gets the words of the board, the review and the results
      - component: LocalGame
        interaction: gets the messages about moves
      - component: OnlinePage
        interaction: gets the words of the online parts
      - component: ResultsSheet
        interaction: gets the figures and the headline
      - component: Entrance
        interaction: gets the words of the choice
    entities: []

  - name: Themes
    summary: The three themes, their characters, and which name goes with which character.
    behaviour: >
      A character has a ready-made name until someone types one. Two people can have the same character or name.
    responsibilities:
      - Themes, characters and ready-made names
    depends_on: []
    dependents:
      - component: Screens
        interaction: looks up the characters to draw
      - component: LocalGame
        interaction: keeps the cast of the start screen
      - component: OnlineRoom
        interaction: gives a place its character and ready-made name
      - component: OnlinePage
        interaction: shows the characters to pick from
    entities:
      - name: Theme
        identifier: themeId
        attributes: [label, characters]
      - name: Character
        identifier: number within the theme
        attributes: [name, drawing]

  - name: DiscussionTimer
    summary: The timer for the discussion in a review.
    behaviour: >
      Counts by the clock that is passed in, so it gives the same answer in the service and in every browser.
    responsibilities:
      - Starting, pausing and resetting, and the seconds that are left
    depends_on: []
    dependents:
      - component: Screens
        interaction: works out what the timer shows
      - component: LocalGame
        interaction: runs the timer of the local game
      - component: OnlineRoom
        interaction: runs the one timer that everyone sees
    entities:
      - name: TimerState
        identifier: one per game
        attributes: [minutes, state, endsAt, secondsLeft]

  - name: Artwork
    summary: The faces and the outlines, as shapes to draw.
    behaviour: Pure descriptions of drawings. It knows nothing about the game.
    responsibilities:
      - Faces with their moods, and the outlines of each theme
    depends_on: []
    dependents:
      - component: Screens
        interaction: gets the shapes to draw
    entities: []

  - name: Screens
    summary: Draws the introduction, the board, the review and the results, for both kinds of game.
    behaviour: >
      Is told what to show: the game, who is looking (one person, or nobody in particular), which controls there are
      and which are off, the names and characters, the state of the timer, and the current message. It reports what the
      user did, such as "work on card 4". It does not know whether the game is local or online, and never makes a move itself. All text goes in as text, never as HTML. What a
      person opens on their own screen, such as a stack, the details or a try in "What if?", stays in their browser.
    responsibilities:
      - Drawing the shared screens, with the falling coins, sliding cards and charts
      - Keyboard, focus and screen reader support on these screens
      - What is open on this one screen
    depends_on:
      - component: GameRules
        interaction: asks which moves are possible, and plays "What if?"
        style: sync
      - component: GameWords
        interaction: gets the words and figures
        style: sync
      - component: Themes
        interaction: looks up the characters
        style: sync
      - component: Artwork
        interaction: gets the drawings
        style: sync
      - component: DiscussionTimer
        interaction: works out what the timer shows
        style: sync
    dependents:
      - component: LocalGame
        interaction: shows the local game
      - component: OnlinePage
        interaction: shows the online game
      - component: ResultsSheet
        interaction: draws the charts
    entities: []

  - name: LocalGame
    summary: The game on one computer, as it is now.
    behaviour: >
      Sets up the team, makes each move at once with the rules in the browser, and runs the simulation. It needs no
      network, stores nothing, and never loads or calls the online parts.
    responsibilities:
      - The start screen of the local game, "play as" and the simulation slider
    depends_on:
      - component: GameRules
        interaction: makes the moves
        style: sync
      - component: GameWords
        interaction: gets the messages about moves
        style: sync
      - component: Themes
        interaction: keeps the cast
        style: sync
      - component: DiscussionTimer
        interaction: runs the timer
        style: sync
      - component: Screens
        interaction: shows the game
        style: sync
    dependents:
      - component: Entrance
        interaction: starts the local game
    entities: []

  - name: Entrance
    summary: Decides what the page starts with.
    behaviour: >
      Without a game link in the address it offers the local game and starting an online game. With a link it goes
      to the online game. A page opened from disk offers only the local game and names the public page. If the
      service cannot be reached, it says so and the local game still works.
    responsibilities:
      - The choice between the two kinds of game
      - Reading the game link from the address
    depends_on:
      - component: LocalGame
        interaction: starts it
        style: sync
      - component: OnlinePage
        interaction: starts it, for a new game or for a link
        style: sync
      - component: GameWords
        interaction: gets the words of the choice
        style: sync
    dependents: []
    entities: []

  - name: OnlinePage
    summary: The online game in the browser of a facilitator, player or watcher.
    behaviour: >
      Shows the lobby, the shared screens, the controls of the facilitator, the "Your move" alert, who is away and
      whom the team is waiting for. It shows a move only after the service has accepted it. It hides controls that
      someone may not use, but the service is what refuses them.
    responsibilities:
      - The lobby and the choice of name and character
      - The facilitator's controls and their confirmations
      - The alerts, and the messages about waiting, pausing and the connection
    depends_on:
      - component: ServiceLink
        interaction: sends what the user did, and gets the new state
        style: async
      - component: Screens
        interaction: shows the game
        style: sync
      - component: GameWords
        interaction: gets the words
        style: sync
      - component: Themes
        interaction: shows the characters to pick from
        style: sync
      - component: ResultsSheet
        interaction: makes the results to print or save
        style: sync
    dependents:
      - component: Entrance
        interaction: starts the online game
    entities: []

  - name: ServiceLink
    summary: The browser's side of the connection with the service.
    behaviour: >
      Connects only over encrypted connections, sends a sign of life, tries again after a lost connection with a
      growing pause, and puts the changes it receives together into the state to show. If a change is missing, it
      asks for the whole state. It keeps the pass of this browser, so that someone gets their own place back.
      It works out how much the clocks of the browser and the service differ.
    responsibilities:
      - Connecting, coming back, and saying whether there is a connection
      - Keeping and deleting the pass in this browser
    depends_on:
      - component: GameService
        interaction: starts a game, joins it, and sends messages
        style: async
      - component: Messages
        interaction: makes and reads messages
        style: sync
    dependents:
      - component: OnlinePage
        interaction: sends actions and gets the state
    external_dependencies:
      - name: Browser storage
        kind: other
        purpose: keeps the pass, so that a reload or a closed page loses nothing
    entities:
      - name: StoredPass
        identifier: gameId
        attributes: [gameId, pass, kind]
        references:
          - entity: OnlineGame
            owned_by: OnlineRoom
            relationship: each stored pass belongs to one online game

  - name: Messages
    summary: The agreed form of everything that browser and service send each other.
    behaviour: >
      Lists every kind of message with its fields. Refuses a message that is broken, too large, of an unknown kind
      or with unexpected values, before anything else looks at it. Carries a version number, so that a page and
      a service that do not fit together find out at once.
    responsibilities:
      - Making, reading and checking messages
      - The version number
      - Turning two states into a set of changes, and applying it again
    depends_on: []
    dependents:
      - component: ServiceLink
        interaction: makes and reads messages
      - component: GameService
        interaction: makes and reads messages
    entities:
      - name: Message
        identifier: kind and number
        attributes: [version, kind, number, content]

  - name: OnlineRoom
    summary: Everything that is decided about an online game, without knowing about networks.
    behaviour: >
      Gets who acts, what they want and what time it is, and gives back the new state or a refusal. Only the
      facilitator can start, pause, reset, close, remove a player, set limits and the guess, reveal the figures and
      move everyone on. A player can only act for their own place. A watcher can do nothing. Names lock at the
      start. A clock runs only for someone who has a possible move. After 30 seconds without one the player is
      away. Present is everyone who is neither away nor removed. The computer moves for the others, in the order of the
      team, only when nobody present has a possible move, and not at all when nobody is present.
      The day ends when nobody has a possible move left. Without the facilitator for 10 seconds, everything waits.
      It also says when it has to be woken next. Time and randomness are passed in.
    responsibilities:
      - The lobby, the places and who may do what
      - The order of moves, ending a day, and going on to the next screen
      - Clocks, away, pausing and coming back
      - When the game is to be deleted
    depends_on:
      - component: GameRules
        interaction: checks and applies the moves
        style: sync
      - component: Themes
        interaction: gives places a character and a ready-made name
        style: sync
      - component: DiscussionTimer
        interaction: runs the timer that everyone sees
        style: sync
    dependents:
      - component: GameService
        interaction: hands over every action, connection change and wake-up
      - component: Disclosure
        interaction: asks who someone is and what is revealed
    entities:
      - name: OnlineGame
        identifier: gameId
        attributes: [phase, themeId, facilitatorPass, places, game, timer, limitsSoFar, guessSoFar, isRevealed, pausedBecause, lastUsedAt, revision]
        references:
          - entity: Game
            owned_by: GameRules
            relationship: each online game has at most one game of the rules at a time
          - entity: TimerState
            owned_by: DiscussionTimer
            relationship: each online game has one timer for all
          - entity: Theme
            owned_by: Themes
            relationship: each online game shows one theme
      - name: Place
        identifier: placeId
        attributes: [pass, name, characterNumber, personId, isConnected, isAway, isRemoved, clockStartedAt]
        references:
          - entity: Person
            owned_by: GameRules
            relationship: each place plays one person once the game has started
          - entity: Character
            owned_by: Themes
            relationship: each place has one character

  - name: Disclosure
    summary: Decides what each person's browser may know.
    behaviour: >
      Makes the state to send for a facilitator, a player and a watcher. It leaves out all passes, the seed, hidden
      problems and defects, which cards are sensitive to stress, the points of later days, and changes of plans that are still to
      come. The figures of a round are left out until the facilitator reveals them. After the last round the seed is
      included, because "What if?" needs it.
    responsibilities:
      - What is secret, from whom, and until when
    depends_on:
      - component: OnlineRoom
        interaction: asks who someone is and what is revealed
        style: sync
      - component: GameRules
        interaction: asks what has become visible of a card
        style: sync
    dependents:
      - component: GameService
        interaction: gets the state for each receiver
    entities:
      - name: ShownState
        identifier: revision and receiver
        attributes: [revision, role, lobby, game, clocks, notices]
        references:
          - entity: OnlineGame
            owned_by: OnlineRoom
            relationship: each shown state is a part of one online game

  - name: GameService
    summary: The program at Cloudflare that connects everyone and keeps the game.
    behaviour: >
      Makes a new game with a link that cannot be guessed, accepts connections from the public page only, and finds
      out who is behind each connection by their pass. It checks each message, hands it to the room, stores the result,
      and only then sends the changes to everyone. It limits messages, connections and new games. For the last one it keeps
      a count for each network, under a scrambled form of the address, for one hour at most. It sets one
      wake-up, for the earliest thing the room is waiting for. It writes no names or links in logs. It contains no rules of
      the game.
    responsibilities:
      - Links, connections, and one queue of actions for each game
      - Storing, restoring and deleting a game
      - The limits against flooding
    depends_on:
      - component: Messages
        interaction: checks what comes in, and makes what goes out
        style: sync
      - component: OnlineRoom
        interaction: hands over actions, connection changes and wake-ups
        style: sync
      - component: Disclosure
        interaction: gets the state for each receiver
        style: sync
    dependents:
      - component: ServiceLink
        interaction: starts games, joins them and sends messages
    external_dependencies:
      - name: Cloudflare Durable Objects
        kind: other
        purpose: runs one small program for each game, with its own storage, connections and wake-up
    entities:
      - name: Connection
        identifier: connectionId
        attributes: [placeId, role, connectedAt, lastSignOfLife, messagesThisSecond]
        references:
          - entity: Place
            owned_by: OnlineRoom
            relationship: a connection of a player belongs to one place, and the newest one counts
      - name: NewGameCount
        identifier: scrambled network address
        attributes: [scrambledAddress, count, endsAt]

  - name: ResultsSheet
    summary: The results as a page to print or to save as a file.
    behaviour: >
      Makes one page that needs no game and no network, readable on A4 and Letter paper and in black and white. It has
      the figures, limits, pile-ups, charts and the date, and never the name of a player.
    responsibilities:
      - What the results to keep contain, and how they look
    depends_on:
      - component: GameWords
        interaction: gets the figures and the headline
        style: sync
      - component: Screens
        interaction: draws the charts
        style: sync
    dependents:
      - component: OnlinePage
        interaction: makes the results to print or save
    entities: []
```

## Component diagram

```mermaid
graph TD
  subgraph Browser
    Entrance -->|starts| LocalGame
    Entrance -->|starts| OnlinePage
    Entrance -->|words| GameWords
    LocalGame -->|shows| Screens
    LocalGame -->|makes moves| GameRules
    LocalGame -->|messages| GameWords
    LocalGame -->|cast| Themes
    LocalGame -->|timer| DiscussionTimer
    OnlinePage -->|shows| Screens
    OnlinePage -->|words| GameWords
    OnlinePage -->|characters| Themes
    OnlinePage -->|prints or saves| ResultsSheet
    OnlinePage -->|actions and state| ServiceLink
    ResultsSheet -->|figures| GameWords
    ResultsSheet -->|charts| Screens
    Screens -->|words| GameWords
    Screens -->|drawings| Artwork
  end
  subgraph Service
    GameService -->|actions and wake-ups| OnlineRoom
    GameService -->|what to send| Disclosure
    Disclosure -->|who and what| OnlineRoom
  end
  subgraph Shared by both
    GameRules
    Themes
    DiscussionTimer
    Messages
  end
  ServiceLink -->|encrypted connection| GameService
  ServiceLink -->|makes and reads| Messages
  GameService -->|checks and makes| Messages
  OnlineRoom -->|moves| GameRules
  OnlineRoom -->|names and characters| Themes
  OnlineRoom -->|one timer| DiscussionTimer
  Disclosure -->|what is visible| GameRules
  Screens -->|possible moves| GameRules
  Screens -->|characters| Themes
  Screens -->|time left| DiscussionTimer
  GameWords -->|what is possible| GameRules
```

In words: the page starts with Entrance, which opens the local game or the online page. Both show the game with the same Screens. The online page talks to the service through ServiceLink. In the service, GameService receives everything, OnlineRoom decides, and Disclosure picks what each browser gets. The rules, themes, timer and message forms are the same files on both sides.

## Component summary

| Component | Purpose | Depends on | Dependents | Entities owned |
|---|---|---|---|---|
| GameRules | The rules | none | GameWords, Screens, LocalGame, OnlineRoom, Disclosure | Game, Round, Card, Person |
| GameWords | Words and figures | GameRules | Screens, LocalGame, OnlinePage, ResultsSheet, Entrance | none |
| Themes | Themes and characters | none | Screens, LocalGame, OnlineRoom, OnlinePage | Theme, Character |
| DiscussionTimer | Timer for a review | none | Screens, LocalGame, OnlineRoom | TimerState |
| Artwork | Drawings | none | Screens | none |
| Screens | Draws the shared screens | GameRules, GameWords, Themes, Artwork, DiscussionTimer | LocalGame, OnlinePage, ResultsSheet | none |
| LocalGame | The game on one computer | GameRules, GameWords, Themes, DiscussionTimer, Screens | Entrance | none |
| Entrance | The first choice | LocalGame, OnlinePage, GameWords | none | none |
| OnlinePage | The online game in a browser | ServiceLink, Screens, GameWords, Themes, ResultsSheet | Entrance | none |
| ServiceLink | The browser's connection | GameService, Messages | OnlinePage | StoredPass |
| Messages | The form of all messages | none | ServiceLink, GameService | Message |
| OnlineRoom | Decides everything about an online game | GameRules, Themes, DiscussionTimer | GameService, Disclosure | OnlineGame, Place |
| Disclosure | What each browser may know | OnlineRoom, GameRules | GameService | ShownState |
| GameService | Connects, stores and limits | Messages, OnlineRoom, Disclosure | ServiceLink | Connection, NewGameCount |
| ResultsSheet | Results to keep | GameWords, Screens | OnlinePage | none |

## Entity ownership

| Entity | Owning component | Identifier | Attributes | References |
|---|---|---|---|---|
| Game | GameRules | seed | team, roundIndex, round, results, reviews, guesses | none |
| Round | GameRules | roundIndex | policy, day, cards, personDays, news, droppedCards, days, limitHistory | none |
| Card | GameRules | cardId | column, part, workLeft, ownerId, worth, problem, defect, neededCardId | none |
| Person | GameRules | personId | name, role | none |
| Theme | Themes | themeId | label, characters | none |
| Character | Themes | number within the theme | name, drawing | none |
| TimerState | DiscussionTimer | one per game | minutes, state, endsAt, secondsLeft | none |
| StoredPass | ServiceLink | gameId | pass, kind | OnlineGame |
| Message | Messages | kind and number | version, content | none |
| OnlineGame | OnlineRoom | gameId | phase, themeId, facilitatorPass, places, game, timer, limitsSoFar, guessSoFar, isRevealed, pausedBecause, lastUsedAt, revision | Game, TimerState, Theme |
| Place | OnlineRoom | placeId | pass, name, characterNumber, personId, isConnected, isAway, isRemoved, clockStartedAt | Person, Character |
| ShownState | Disclosure | revision and receiver | role, lobby, game, clocks, notices | OnlineGame |
| Connection | GameService | connectionId | placeId, role, connectedAt, lastSignOfLife, messagesThisSecond | Place |
| NewGameCount | GameService | scrambled network address | count, endsAt | none |

A watcher has no entity of their own: they are a connection without a place, and nothing about them is stored.

## External dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| GameService | Cloudflare Durable Objects | other | One small program for each game, with its own storage, connections and wake-up |
| ServiceLink | Browser storage | other | Keeps the pass, so that a reload loses nothing |

## Rationale

| Component | Why it is separate |
|---|---|
| GameRules, GameWords, Themes, DiscussionTimer, Artwork | They exist, and each has its own reason to change. The rules must be the same file on both sides (NFR89). |
| Screens | Both kinds of game show the same board and results. Two copies would soon differ. |
| LocalGame | It must keep working without the online parts, so it knows nothing about them (FR42.1). |
| Entrance | The only place that knows both kinds of game. |
| OnlinePage | Changes with what people see online. It has a lobby, controls and alerts that the local game does not have. |
| ServiceLink | A lost connection is a problem of its own, and can be tested with a pretend service. |
| Messages | Both sides must agree on it, and it is the first line of defence (NFR84). |
| OnlineRoom | Almost all new behaviour. Without network or real time, a test can play hours in a moment. |
| Disclosure | One place for secrets. A mistake here leaks something, so it is small and tested by itself (NFR83, FR47.5). |
| GameService | The only part tied to Cloudflare. Another provider would replace only this one. |
| ResultsSheet | It is read outside the game, on paper, and has its own rule about names (FR48.2). |

### Choices with more than one workable answer

**Where the decisions about an online game are made**

- Option A, separate logic with a thin service around it: can be tested with the tools we have, and is not tied to Cloudflare. It needs one more boundary. Easy to reverse.
- Option B, everything inside the Cloudflare program: fewer files at first. Every test then needs a simulated Cloudflare, and so a package. Hard to reverse.
- **Recommendation: A**, because almost all requirements of this increment are in that logic, and it must be tested thoroughly without packages.

**How the board is shared by the two kinds of game**

- Option A, take the drawing out of `js/page.js` into Screens: one board for both. The page file of a working game has to be changed. Reversible, and the existing tests guard it.
- Option B, a second page with its own copy of the board: the local game is not touched. Every later change has to be made twice.
- Option C, one page file with "if online" throughout: little to move, but every line then has two cases to get wrong.
- **Recommendation: A**. The move comes first, on its own, with no change in behaviour. The existing tests keep checking the same things, in the new files as well, and all must pass before anything online is added.

**Chosen by the owner on 2026-12-28:** A in both cases.

**Alternatives rejected:** B and C above, for the reasons given. The longer version is in `decisions.md`, ADR-002 and ADR-004.
