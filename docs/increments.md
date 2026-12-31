# Increments

Each increment ends with a game someone can play, answers one question, and is
its own AI-DLC piece of work. Only the increment in progress is a commitment.
The rest is a backlog, reordered after each round of feedback.

## Increment 1: the thinnest whole game

**Question: is the lesson visible, and is it honest?**

In:
- A fixed team of 4: one analyst, two developers, one tester
- Three short rounds of 10 days (a two-week sprint), with a small deck
- The board with drag and drop, "playing as", and automatic play for the others
- The three policies: push in batches, pull, and pull with WIP limits
- WIP enforcement: the card goes back, the message appears, the turn is kept
- Specialties, helping, and the cost of multitasking
- An end screen comparing cards delivered, average cycle time and percent busy

Out: blockers, defects, urgent work, value decay, detailed charts, predictions,
other team sizes, choosing limits, saving, and real multiplayer.

Done when:
1. One person can play all three rounds without help.
2. A move over the limit is always refused, for people and simulated teammates.
3. **Balance check:** over 200 seeded decks played automatically, the typical
   result improves from Round 1 to 2 to 3 on cycle time, and Round 3 delivers at
   least as many cards as Round 2.
4. In the same check, limits that are far too low or far too high do worse than
   sensible ones.

If the balance check fails, change the shared rules, never one round's score.
If it still fails, that is a finding to discuss before building more.

The automatic players' habits affect this result, so they are written down as
requirements. For example: "without a limit, people start new work in their own
specialty before helping someone else".

## Increment 2: explain the result

**Question: can someone who just played explain why Round 3 won?**

Finished on 2026-12-25. The owner could explain it. Nobody new to the game has
played it yet, so the question stays open for newcomers.

Agreed with the owner on 2026-12-24. It was the third row of the backlog, and
moved ahead because the results screen was only "partly" obvious.

In:
- A results screen that opens with the main difference in one plain sentence,
  taken from the game just played, with the figures below it
  - It leads with the average time per card, Round 3 against Round 1, and then
    gives the reason: less started at once, so less sat waiting. It never claims
    a win that the game just played does not show. (owner, 2026-12-24)
- Pile-up snapshots: the worst pile-up in each round, shown again at the end
  - The worst pile-up is the most cards waiting in one column at the end of a
    day. If that happened more than once, show the first time. Show every round,
    even when the pile is small or nothing waited. (owner, 2026-12-24)
- A cumulative flow diagram for each round, with the snapshots marked on it
  - Three bands, from the bottom: Done, Being worked on, Waiting. Each review
    shows its own round. The results screen shows all three side by side, at the
    same scale. Drawn in the page, with no library. (owner, 2026-12-24)
- A short review after each round: that round's figures and worst pile-up, and
  facilitator questions behind a button. After Round 3 it comes before the final
  comparison, so a group can work out the reason first. (owner, 2026-12-24)
  - Round 1:
    - Everyone was busy. So why did so little get finished?
    - Pick a card that waited. What was it waiting for?
    - Where have you seen this at work?
  - Round 2:
    - What changed when people chose their own work?
    - Where did cards still pile up, and why there?
    - If you could change one rule for the next round, what would it be?
  - Round 3:
    - What did you do when a column was full?
    - How did it feel to stop starting new work?
    - What limit could your own team try next week, and what might get in the way?

Out: drawn faces, new colours, a different person for some stages, blockers,
defects, predictions, following one card, sick days, and the RPG theme.

## Increment 3: when work goes wrong

**Question: when work goes wrong, does limiting work in progress help the team
recover?**

Agreed with the owner on 2026-12-25. If the answer is no, the game shows that.
The rules are not tilted to make Round 3 win.

Built and played on 2026-12-25. The owner's answer: "yes, it forced people to
resolve/clear the work". In 200 automatic games, a stuck card typically waits 4.5
days in Round 1, 2 days in Round 2 and 0.75 days in Round 3.

The same cards are affected in every round, and the costs are the same. The
numbers below were checked with 200 automatic games. All of them stayed. Round 1
may deliver nothing in up to 5 of those games. (owner, 2026-12-25)

In:
- **Problems**, such as "Test server is down"
  - About 1 card in 5. It is a surprise partway through the work, and it stops
    all work on that card.
  - Clearing it costs 3 points, the same for everyone whatever their specialty.
    Several people can share it in Rounds 2 and 3.
- **Dependencies**, such as "Card 9 needs card 5"
  - About 3 of the 24 cards. It is printed on the card from the start. The card
    cannot start Dev until the other card is done.
  - The needed card always comes from an earlier batch, and must be started
    first. Otherwise the board could lock up for good. (owner, 2026-12-25)
  - In Round 1 the manager hands out cards without checking dependencies. The
    person holds the stuck card and is given another one at once.
- **Habits when a card has a problem**
  - Round 1: the owner is given a new card at once. Only they can clear the
    problem, after they finish the new card.
  - Round 2: they start something new and return to the stuck card the next day.
  - Round 3: the same habit, but with no room to start something new they clear
    the problem right away.
  - The player can choose to clear it at once in Rounds 2 and 3, and anyone can
    help. Blocked cards count towards the limits.
- **Defects**
  - About 1 card in 5 leaves Dev with a hidden defect, found when testing
    finishes. The card stays in Test, marked "Rework", and keeps its space.
  - Fixing it costs 2 points, plus 1 for each day since Dev finished, up to 6.
    It is Dev work: full speed for developers, half speed for others.
  - Round 1: it goes back to the developer who built it, once they finish their
    current card. Rounds 2 and 3: anyone can fix it, and simulated developers do
    so before they start a new card.
  - After the fix the card is done. It is not tested again.
- **A different person tests the card**
  - In every round, whoever took a card into Dev cannot work on it in Test.
    People who only helped in Dev can test it. Analysis and Dev can be the same
    person, and fixing a defect is always allowed.
  - In Rounds 2 and 3, a card that nobody worked on the day it was taken into
    Dev goes back to Analysis. If only a teammate worked on it, that teammate
    takes it over. (owner, 2026-12-25)
  - A refused try costs no turn: "Sam took Card 7 into Dev, so someone else has
    to test it. Choose something else for Sam." Simulated teammates and the Round 1
    manager follow the same rule.
- **Screens**
  - Two new rows of figures, "Average time blocked" and "Points to fix
    each defect", each with a coffee shop example. That makes seven rows.
  - Short labels on the board: "Blocked: 3 points", "Needs card 5" and "Defect:
    5 points". Pile-ups say "Needs card 5" too.
  - "Average time blocked" counts every card that got stuck, including those
    still stuck at the end. One that is cleared the same day counts as 0 days.
  - The defects row also shows how many were fixed: "4.3 points (1 of 3 fixed)".
  - One review question per round is swapped for one about blockers or defects.
    There are still three each. (owner, 2026-12-25)

    | Round | New question | Replaces |
    |---|---|---|
    | 1 | Pick a card that got stuck. What did everyone do while it was stuck? | Pick a card that waited. What was it waiting for? |
    | 2 | When a card got stuck, who helped, and how soon? | Where did cards still pile up, and why there? |
    | 3 | When something went wrong, what did the limits make you do differently? | How did it feel to stop starting new work? |

  - The headline and the charts stay as they are.

Out: urgent work, value decay, predictions, following one card, drawn faces, new
colours, sick days, a Code Review column, and the RPG theme.

## Increment 4: when plans change

**Question: does limiting work in progress help the team react to change?**

Agreed with the owner on 2026-12-25. If the answer is no, the game shows that.
The same cards and the same days are used in every round. The numbers below are
starting points, to be checked with 200 automatic games.

Finished on 2026-12-25. After playing, the owner said "It all works for me". Over
200 automatic games, limits delivered the most value and wasted the least work.
Round 1 was still the fastest with the urgent request itself.

In:
- **Value that fades**
  - Each card starts worth 1, 2 or 3 coins, shown on the card. They empty as it
    loses worth, and coins fall off each new day. (owner, 2026-12-25)
  - Every card loses the same share of its starting worth each day: 5%. It stops
    fading when it is done.
  - In Rounds 2 and 3 people can choose the most valuable card first. In Round 1
    the manager goes in card order.
- **One urgent request**
  - It arrives on day 4, is worth 6 coins, and loses 20% a day.
  - Round 1: the manager makes the specialist drop everything. They do it first,
    their other cards wait, and switching costs points as usual.
  - Rounds 2 and 3: anyone can take it. In Round 3 it gets no exemption from the
    limits.
- **One change of plan**
  - On day 6 the customer no longer wants 3 of the cards. They become worth nothing.
  - They leave the board at once in every round. Work already done on them is
    wasted. A card that is already done keeps its worth.
- **Screens**
  - Three new rows: "Value delivered", "Urgent request cycle time" and
    "Work wasted on unwanted cards". "Average age of unfinished cards" goes. That makes nine rows.
  - The headline leads with value: "Same team, same cards. Round 3 delivered 24
    coins of value. Round 1 delivered 3." The numbers there are only an example.
  - One review question per round is swapped for one about change. There are still
    three each. (owner, 2026-12-25)

    | Round | New question | Replaces |
    |---|---|---|
    | 1 | When the plan changed, how much work was wasted, and why? | Pick a card that got stuck. What did everyone do while it was stuck? |
    | 2 | How did the team decide what to do first? | What changed when people chose their own work? |
    | 3 | What made it easier or harder to react to the urgent request? | What did you do when a column was full? |

Out: due dates, new cards joining the backlog, predictions, following one card,
drawn faces, new colours, sick days, a Code Review column, and the RPG theme.

## Increment 5: look and feel

**Question: is the game nicer to play, and can you see how the team is doing at a glance?**

Agreed with the owner on 2026-12-26. No game rule changes, so every result stays
exactly the same.

Finished on 2026-12-26. The owner found it "a lot" nicer to look at, and could see
who was overloaded from the faces.

In:
- **New colours on every screen: "Bright and playful"**
  - Lively purples, with the gold coins kept. Charts and reviews match.
  - Problems, rework, waiting and urgent cards keep their own edge and words, so
    nothing depends on colour alone. All text stays easy to read.
- **A drawn animal for each person**
  - Eight animals. Each game draws four at random, never two the same. People keep
    theirs for all three rounds.
  - Large beside each person at the top, and small beside the name on every card
    they hold.
- **Three moods**
  - Happy when focused, stressed when switching between several cards, and
    relaxed with a coffee when there is nothing left to do. Not bored, because
    spare time is fine. (owner, 2026-12-26)
  - The moods follow the same rule in every round. The words on screen say the
    same, for anyone who can't see the faces.
- **Is a happy team a productive team?** Added after playing. (owner, 2026-12-26)
  - A tenth row, "Stressed days": how often someone was switching between several
    cards. In 200 automatic games it is typically 17 of 40 in Round 1, 13 in Round
    2 and 6 in Round 3.
  - One question in the Round 3 review is swapped, so there are still three.

    | Round | New question | Replaces |
    |---|---|---|
    | 3 | The team was less stressed in this round. Did that help them deliver more, or did both have the same cause? | When something went wrong, what did the limits make you do differently? |

  - If Round 3 did not have both the fewest stressed days and the most value in the
    game just played, it asks instead: "In which round was the team most stressed, and what did that do to the work?"
- **No news break at Fast.** The other speeds of the simulation still wait 4 seconds.
  (owner, 2026-12-26)

Out: sick days, choosing your own animal, sounds, the RPG theme, and any change to
the rules or the older figures.

## Increment 6: stress causes mistakes

**Question: does stress cost the team anything, and can players see it?**

Agreed with the owner on 2026-12-26. The rule is the same in every round, and the
same cards are at risk. If the answer is no, the game shows that.

In:
- **Mistakes made under stress**
  - About 1 card in 5 leaves Dev with a hidden defect today. When someone who is
    stressed that day does Dev work on a card, that becomes about 3 in 5. Stressed
    still means switching between two or more cards. (owner, 2026-12-26)
  - Such a defect works like any other: hidden until testing finishes, more
    expensive the later it is found, and fixed in the same way.
- **Screens**
  - When testing finds one, the message says who was stressed while building the card.
  - An eleventh row, "Mistakes made under stress", such as "3 cards (1 found)". It
    also counts the ones nobody found, because Round 1 tests so little that its
    mistakes would stay out of sight. (owner, 2026-12-26)

Out: other effects of stress, such as slower work or sick days, new moods, stress in
Analysis or Test, and a warning before a mistake is made.

## Increment 7: find the limits yourself

**Question: can players find out for themselves which limits work?**

Agreed with the owner on 2026-12-26. Badly chosen limits give bad results, so
Round 3 can lose. If it does, the game shows that. The numbers come from a trial of
216 sets of limits, each on the same 200 automatic games.

Finished on 2026-12-27. The owner found good limits with "What if?" at the end, and
asked to run the same limits again, which was added.

In:
- **The team chooses the limits for Round 3**
  - Before the round, players fill in a limit from 1 to 6 for Analysis, Dev and Test.
    The boxes start empty, with a hint: many teams start with 1 or 2 cards per
    specialist. (owner, 2026-12-26)
  - They may change the limits once during the round, as the game rules say.
- **Predictions**
  - Before Rounds 2 and 3, one click: will the team deliver more value than last
    round, about the same, or less? The review shows the guess beside what happened.
    (owner, 2026-12-26)
- **"What if?" on the results screen**
  - Players try other limits, and the game plays the round by itself in an instant.
  - It shows the result with the cards they just played, and beside it the typical
    result over 200 other games, because one game can be lucky. (owner, 2026-12-26)
  - Trying the same limits again plays them with new cards. (owner, 2026-12-27)

Out: predicting a number, typing a reason, replaying a round by hand, limits in
Rounds 1 and 2, other team sizes, and saving results.

## Increment 8: a team of any size

**Question: can a facilitator set up and lead a game for a team of any size?**

Agreed with the owner on 2026-12-27. Everyone still shares one computer. The
numbers come from a trial of teams of 2 to 12, with 60 to 200 automatic games for
each size. Good limits delivered the most value at every size.

In:
- **Setting up the team**
  - The facilitator picks how many people play, from 2 to 12. The game shares out the
    roles in a sensible mix, such as 3 analysts, 6 developers and 3 testers for 12.
  - Everyone's name can be typed in, or left as a ready-made one. A facilitator who
    plays along is one of the names. (owner, 2026-12-27)
  - The deck grows with the team: 6 cards per person, as a team of 4 has now.
- **Holding back the results**
  - After each round, the screen first asks the group what they think happened. The
    facilitator reveals the figures with a click. (owner, 2026-12-27)
- **A discussion timer**
  - A countdown that the facilitator starts during a review, for example 5 minutes.
    (owner, 2026-12-27)

- **Stacks of cards**, from 5 people on. Added after seeing the build. (owner, 2026-12-27)
  - The backlog is stacked by coins, and by batch in Round 1. Waiting cards are stacked
    by batch in Round 1, and Done is one stack. A click opens a stack.
- **Only the key figures at first.** Added after seeing the build. (owner, 2026-12-27)
  - Value delivered, average cycle time, percent busy, and started but not finished.
    Everything else is under "More details", so that nobody is overwhelmed.

Out: joining from different computers, a new way of taking turns, choosing each
person's role, a game of two rounds, and playing the manager in Round 1.

## Increment 9: choose a theme

**Question: can the look of the game be chosen to suit the group, without changing the lesson?**

Agreed with the owner on 2026-12-28.

In:
- **Three themes**, chosen on the start screen. Changing it during a game is welcome if it is easy.
  - Professional: light blue, and people with different skin tones and genders. The game opens in it,
    as the safest choice for a facilitator.
  - Nature: green, and the twelve animals.
  - Adventure: purple, and characters from role playing games, such as a mage, a knight, an elf and a pirate.
  - On the screen they are called "At the Office", "In the Wild" and "On a Quest".
- **Ready-made names that fit the theme.** Penny the Pig, Oscar the Owl, Mike the Mage, Bob the Barbarian.
  The name is "Bob" and the drawing is a barbarian. The full form is at the top of the board, and cards
  and messages say "Bob". Professional has ordinary names.
- **A ready-made name keeps its own character.** Typed names stay when the theme changes.
- **Choosing a face.** A click on a face on the start screen shows all 12. Several people can have the
  same face and the same name. (owner, 2026-12-28)
- **Outlines behind the start screen** that fit the theme, such as briefcases, leaves and dragons.
  (owner, after playing, 2026-12-28)

The same in every theme: the rules, the words, the coffee mug, and the colours that carry meaning.
The owner sees the drawings and colours before they go into the game.

Out: remembering the theme between visits, other words for each theme,
and sounds.

## Increment 10: join from different computers

**Question: can a whole class play at the same time, each on their own computer?**

Finished on 2026-12-30. The owner played it from two devices. It was measured with 33
connections in one game, but no whole class has played it yet. Agreed with the owner on
2026-12-28.

In:
- **Joining with a link**
  - The facilitator starts a game and shares its link. Anyone with the link can join
    in the lobby, up to 12 players. Everyone sees who watches.
  - Names lock when the game starts.
  - Someone who loses their connection can come back to their own place.
  - Someone who arrives late can only watch. The same link lets them in.
- **The facilitator**
  - Watches by default, and runs the game: starts it, ends a day, reveals the results,
    and can reset it and start a new one.
  - Can pause the clock for a discussion.
- **Playing at the same time**
  - Everyone acts on the same day, each for their own person.
  - If two people take the same card, the first one gets it. The other is told, and
    loses nothing.
  - A day ends when everyone has used up their day or clicked "Clock out", or when
    the facilitator clicks "End day".
  - After the last day everyone sees "Round 1 complete" for a moment, and then the review
    comes slowly. (owner, 2026-12-30)
- **When someone is idle**
  - After 10 seconds they get a clear "Your move" alert on their own screen.
  - After 30 seconds everyone sees an "Away" icon, the facilitator is told, and the
    computer finishes their day. The icon clears when they do something.
  - If everyone is away, the computer plays on, one day every 30 seconds. (owner, 2026-12-30)
  - The clock starts again after each move, because a day can hold several.
  - The computer makes the most useful move the round's rules allow, and does not hop
    between tasks as the simulated teammates sometimes do.
- **Names and results**
  - The lobby asks for a first name or nickname only.
  - The facilitator can print or save the results to share, with who played, and is reminded to do so
    before the game is deleted.
  - The game and its names are deleted when the facilitator closes it, or 24 hours
    after it was last used.
- **Where it runs**
  - Cloudflare's free plan. Over its daily limits it stops until the next day, and
    does not charge. The owner creates the account.
- **The game on one computer stays**, and still opens from disk without a network.
  - It stays available at the public link on GitHub, so that anyone who finds the project
    can try it. It can also be presented as an introduction for facilitators. (owner, 2026-12-28)

Low priority: a facilitator who also plays. Watching is the default.

Out: several teams in one game, accounts and passwords, chat, phones and narrow
screens, and keeping results online.

## Between increments: a facilitator guide

A page, `guide.html`, that the first page links to. For people who know agile and for
people who are new to it: why, how, how long, what the screen means, and what to do
when someone is away. Its times are estimates until a real group has played.
(owner, 2026-12-31)

## Between increments: a name and a credit

The game is called **WIPlash: The Team Flow Simulator**, and says who made it.
Older documents call it "the agile board game". (owner, 2026-12-31)

## Likely next

| # | Increment | Question it answers |
|---|---|---|
| 10 | Join from different computers (see above) | Can a whole class play at the same time? |
| 11 | Practice round, follow one card | Can someone new understand it without help? |
| 12 | Trial with a real group | Does it teach? |

Without a place yet: stacks that turn into messy stacks as they grow (owner, 2026-12-27; it might get too chaotic), showing the results or playing a small chime when the discussion timer is up (owner, 2026-12-28), screens narrower than 940 pixels, a game of two rounds, playing the manager in Round 1, sick days, a Code Review column and due dates.

## How AI-DLC is used

- **Increment 1** uses `poc`: intent capture, requirements, code generation, build
  and test. Secret Santa's `mvp` run had 17 working stages, which is too heavy here.
- **Later increments** start with `/aidlc compose`, to pick only the stages that
  increment needs. Add mockups for screens (2 and 5) and functional design for
  rule changes (3).
- **Before multiplayer**, switch to `mvp` or `feature`, because it brings a server,
  shared data and security.
- The `poc` scope treats its code as throwaway. Keep the game engine separate and
  tested so it can survive, and expect to rewrite the page.

## Feedback loop

1. **Play:** the owner plays the increment, ideally with one other person watching.
2. **Capture:** add notes to `docs/feedback.md` as they happen: what confused
   someone, what they said, and what they expected.
3. **Sort:** each note becomes *fix now*, *next increment*, *later* or *no*.
4. **Choose:** pick the next increment by its biggest open question, which may not
   be the next row in the table.
5. **Learn:** if a note is about how we work, it becomes a rule in `project.md`.

Limit: one increment in progress at a time.
