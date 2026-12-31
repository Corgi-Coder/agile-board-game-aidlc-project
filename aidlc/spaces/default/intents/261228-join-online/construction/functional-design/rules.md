# Rules: join from different computers

The decisions an online game makes, from `requirements.md`. The numbers carry on from Increment 9, which ended with group 34. The rules of the game itself do not change, and the earlier rules still apply to both kinds of game, except where a rule below says otherwise.

```yaml
rules:
  - id: BR35.1
    statement: The first page offers two ways to play.
    category: policy
    applies_to: The first page
    trigger: The page opens without a game in its address
    logic: "Show \"Play together online\" and \"Play on this computer\". Playing on this computer opens the start screen of today with one click. It sends nothing and asks for nothing."
    violation: A test fails.
    source: [FR42.1, FR42.2]
  - id: BR35.2
    statement: The words present the local game as a try-out and as an introduction for facilitators.
    category: policy
    applies_to: The first page
    trigger: Always
    logic: "Use the texts in frontend-components.md, which the owner has seen."
    violation: The owner says so at the gate.
    source: [FR42.3]
  - id: BR35.3
    statement: A page from disk offers only the local game.
    category: policy
    applies_to: The first page
    trigger: The page was opened from disk
    logic: "Show no button for playing online. Name the public page in its place. IF the address has a game in it THEN say that online games need the public page. Never try to connect."
    violation: A test fails.
    source: [FR42.4]
  - id: BR35.4
    statement: Without the service the local game still works.
    category: policy
    applies_to: The first page
    trigger: Starting an online game fails
    logic: "Try only after a click, so that a visitor who plays alone never contacts the service. IF there is no answer in 10 seconds, or the service refuses THEN say why in one message, and leave both choices as they were. The reasons are: no answer (with the time it is back if the limit of today is used up, because the page cannot tell the difference), the limit of today is reached (only when the service can still say so), too many new games from this network, reload the page."
    violation: A test fails.
    source: [FR42.4]
  - id: BR35.5
    statement: The README tells both ways to play.
    category: policy
    applies_to: README
    trigger: Publishing
    logic: "Describe both ways, and what an online game sends, keeps and deletes. The owner reads it first."
    violation: It is not published.
    source: [FR42.5, FR49.4]
  - id: BR36.1
    statement: Starting an online game gives a link and makes you the facilitator.
    category: policy
    applies_to: OnlineGame
    trigger: "\"Start an online game\""
    logic: "Make a game in the lobby with a new secret and a pass for this browser. Show the link, with a button that copies it. IF copying is not allowed by the browser THEN select the link, and say to copy it with the keyboard."
    violation: A test fails.
    source: [FR43.1]
  - id: BR36.2
    statement: A name is tidied and can be left empty.
    category: validation
    applies_to: Place
    trigger: "Joining, or changing a name in the lobby"
    logic: "Tidy it as in the local game, with at most 14 characters. IF nothing is left THEN use the ready-made name of the character. Two players may have the same name."
    violation: The name is made shorter. It is never refused.
    source: [FR43.2, FR43.5]
  - id: BR36.3
    statement: The lobby says how long a name is kept.
    category: policy
    applies_to: The lobby
    trigger: A visitor can type a name
    logic: "Show the sentence of frontend-components.md next to the box, before they join."
    violation: A test fails.
    source: [FR43.2, FR49.4]
  - id: BR36.4
    statement: "There are at most 12 players, 40 watchers and 60 connections."
    category: constraint
    applies_to: OnlineGame
    trigger: Someone joins or opens the link
    logic: "IF 12 places are taken THEN refuse to join, say so, and let them watch. IF there are 60 connections, or 40 visitors on top of the free places THEN say that the game is full. A visitor is counted as watching only when they chose \"Just watch\", or cannot join. The facilitator and players who come back are always let in. Everyone sees the names of those who watch, tidied like the names of players, and how many gave none. They are kept with the connection only, and not in the game."
    violation: "\"All 12 places are taken. You can watch.\" or \"This game is full.\""
    source: [FR43.3, FR43.8]
  - id: BR36.5
    statement: Two players are needed to start.
    category: validation
    applies_to: OnlineGame
    trigger: "The lobby is shown, or \"Start the game\""
    logic: "IF there are fewer than 2 places THEN the button is off, with the reason beside it."
    violation: "\"At least 2 players are needed.\""
    source: [FR43.3]
  - id: BR36.6
    statement: Everyone sees the lobby change at once.
    category: policy
    applies_to: The lobby
    trigger: "Someone joins, leaves, changes name or character, or loses their connection"
    logic: "Send the change to every page. A player who only lost their connection keeps the place."
    violation: A test fails.
    source: [FR43.4]
  - id: BR36.7
    statement: "The facilitator picks the theme, and each player their own character."
    category: authorization
    applies_to: The lobby
    trigger: A click on a theme or a character
    logic: "Only in the lobby. A visitor starts with a character by chance that nobody has, and joins with the one they see. Everyone else in the lobby sees the name of the theme. A ready-made name goes along with the character and the theme, and a typed name stays."
    violation: The service refuses it.
    source: [FR43.5]
  - id: BR36.8
    statement: The start locks the team and shares out the roles.
    category: policy
    applies_to: OnlineGame
    trigger: "\"Start the game\""
    logic: "Make a team as large as the number of places, in the order of the places, with the roles of the local game. Draw new cards. Go to the introduction of Round 1. From then on refuse every change of name, character, theme and number of players."
    violation: "\"The game has started, so names are locked.\""
    source: [FR43.6]
  - id: BR36.9
    statement: The facilitator can remove a player.
    category: authorization
    applies_to: Place
    trigger: "\"Remove\", after a confirmation that names the player"
    logic: "Refuse the pass from then on, until the game is deleted. In the lobby, free the place. In the game, keep the person, replace the name by the ready-made one of the character, and let the computer play for them as in BR38. Tell the removed person. They may still watch."
    violation: A test fails.
    source: [FR43.7]
  - id: BR36.10
    statement: After the start a newcomer can only watch.
    category: authorization
    applies_to: Connection
    trigger: The link is opened after the lobby
    logic: "Show the game as it is, and say that it has started and that they are watching. Refuse every action of a watcher."
    violation: "\"You are watching, so you cannot make moves.\""
    source: [FR43.8]
  - id: BR36.11
    statement: A dead link says so.
    category: policy
    applies_to: The page
    trigger: The link has no game
    logic: "Say that the game does not exist or was closed, and offer the first page. Say the same for a wrong link and for a deleted game, so that nobody can find out which it was."
    violation: A test fails.
    source: [FR43.9]
  - id: BR37.1
    statement: A player only acts for their own person.
    category: authorization
    applies_to: Action
    trigger: Any move
    logic: "Take the person from the place of the connection, never from the message. Only a player who is not removed can make moves. The facilitator and watchers cannot."
    violation: The service refuses it.
    source: [FR44.1, FR44.9]
  - id: BR37.2
    statement: "The service handles one action at a time, in the order of arrival."
    category: constraint
    applies_to: OnlineGame
    trigger: Any action
    logic: "Check it with the rules of the game. IF they allow it THEN apply it, store the game, and only then tell everyone. IF not THEN change nothing, and tell only the sender, with the words of the local game."
    violation: Nothing changes for anyone.
    source: [FR44.1, FR44.2]
  - id: BR37.3
    statement: A click is only valid for the moment it was made in.
    category: validation
    applies_to: Action
    trigger: "Any move, \"Clock out\", \"End day\", or a step to another screen"
    logic: "IF the round, day or phase of the sender is not the one of the game THEN refuse. So a \"Clock out\" that arrives late never ends the next day, and a double click on \"End day\" ends one day."
    violation: "\"That day had just ended.\" The page then shows the new state."
    source: [FR44.2, FR44.6]
  - id: BR37.4
    statement: The first to take a card has it.
    category: policy
    applies_to: Card
    trigger: Taking a card that someone else has just taken
    logic: "IF the card is already in the column the sender wanted, and someone else holds it THEN say who. No points are lost."
    violation: "\"Priya took card 7 just before you.\""
    source: [FR44.3]
  - id: BR37.5
    statement: "\"Clock out\" is today's \"pass\"."
    category: policy
    applies_to: Place
    trigger: "\"Clock out\""
    logic: "End the day of this person. Points that are left are lost. IF they still have a possible move THEN ask once whether they are sure, on their own page."
    violation: "\"You have already finished today.\""
    source: [FR44.4]
  - id: BR37.6
    statement: Everyone sees what each person is doing.
    category: policy
    applies_to: The board
    trigger: After every change
    logic: "Show for each person, the first that fits: \"Removed\", \"Away\", \"You\", \"Finished\" (no points left, or clocked out), \"Waiting\" (points, but no possible move), or \"Busy\". The own person shows \"Finished\" as a label in place of \"You\", and also finished or waiting in the message bar."
    violation: A test fails.
    source: [FR44.4, FR44.7]
  - id: BR37.7
    statement: The page always says how far the team is.
    category: policy
    applies_to: The board
    trigger: After every change
    logic: "Say how many players have finished today, without those who were removed. No names and no latest move, because with twelve people that changes all the time. The boxes of the people say who is still busy (BR37.6). Waited for are the present people with a possible move."
    violation: A test fails.
    source: [FR44.4, FR44.7]
  - id: BR37.8
    statement: "Losses and changes show on every screen, as now."
    category: policy
    applies_to: The board
    trigger: A new day starts
    logic: "Say the number of the day large over the board for 2 seconds, with how many cards reached Done. It takes no click. Show the news, the falling coins and the coins lost as the local game does. Whoever connects later sees the state, without the animation."
    violation: A test fails.
    source: [FR44.8]
  - id: BR37.9
    statement: "There is no simulation and no \"play as\"."
    category: constraint
    applies_to: The board
    trigger: An online game
    logic: "Leave out the slider, and make the people boxes plain boxes instead of buttons."
    violation: A test fails.
    source: [FR44.9]
  - id: BR37.10
    statement: "Nobody misses that their points are used up."
    category: policy
    applies_to: The board
    trigger: "Someone's last point is used, or they go on after it"
    logic: "On their own page only: say \"No points left\" large over the board for 2 seconds, and take the colour from the columns until the next day. Each further try says it again. It takes no click. Not large after \"Clock out\", which is a choice, nor for someone who is away. The local game does the same for whoever is played, but not during the simulation."
    violation: A test fails.
    source: [FR44.7]
  - id: BR38.1
    statement: A possible move needs points.
    category: calculation
    applies_to: Person
    trigger: After every change
    logic: "Someone has a possible move IF their day is not finished, they have points left, and there is a card they may work on or take by the rules."
    violation: A test fails.
    source: [FR44.5, FR45.1]
  - id: BR38.2
    statement: The computer only moves when nobody who is present can.
    category: policy
    applies_to: OnlineGame
    trigger: After every change on the board
    logic: "Present is everyone who is neither away nor removed. IF someone is present, nobody present has a possible move, and the game is not paused THEN let the computer make one move, and look again. Repeat until someone present has a possible move, or the computer has nothing to do. The start of a day and of a round are changes too, so this is also looked at then."
    violation: A test fails.
    source: [FR45.4, FR45.5, FR43.7]
  - id: BR38.3
    statement: The computer plays like a teammate who does not hop.
    category: policy
    applies_to: A person who is away or removed
    trigger: BR38.2 or BR38.6
    logic: "Go through these people in the order of the team, and start at the first again after each move. Choose as a simulated teammate does, also after own moves of that person. IF that choice is \"nothing\" THEN go to the next person, and do not end their day."
    violation: "A test fails: other moves than a teammate without hopping."
    source: [FR45.4]
  - id: BR38.4
    statement: A day ends when there is nothing left to wait for.
    category: policy
    applies_to: OnlineGame
    trigger: After every change on the board
    logic: "IF nobody present has a possible move, and the computer has nothing to do for the others THEN end the day by the rules and start the next one, or go to the review. Then look at BR38.2 and this rule again for the new day. IF nobody is present THEN do nothing. While the clocks are paused, the computer still has something to do IF BR38.3 would find a move, so the day waits."
    violation: "A test fails: a day that never ends."
    source: [FR44.5, FR45.7, FR45.8]
  - id: BR38.5
    statement: A move that the computer would never make does not hold up a day.
    category: policy
    applies_to: A person who is away or removed
    trigger: BR38.4
    logic: "For people who are away or removed, only count what a simulated teammate would do. They sometimes have a possible move that no teammate makes, such as taking a card outside their specialty."
    violation: A test fails.
    source: [FR44.5]
  - id: BR38.6
    statement: The facilitator can always end the day.
    category: authorization
    applies_to: OnlineGame
    trigger: "\"End day\" on the board"
    logic: "Let the computer make the moves of everyone who is not finished, as in BR38.3, until it has nothing to do. Then end the day by the rules. This also works while the clocks are paused, or when everyone is away or removed. Someone who clocked out stays finished."
    violation: Only the facilitator can do it.
    source: [FR44.6]
  - id: BR39.1
    statement: A clock runs only for someone who can do something.
    category: calculation
    applies_to: Place
    trigger: After every change
    logic: "The clock runs IF the board is open, the game is not paused, and the player is present and has a possible move. It starts at zero when that becomes true, when a day starts, and after each accepted move of their own. A refused move or a move of someone else does not touch it."
    violation: A test fails.
    source: [FR45.1]
  - id: BR39.2
    statement: "After 10 seconds the player gets \"Your move\"."
    category: policy
    applies_to: The page of that player
    trigger: The clock reaches 10 seconds
    logic: "Show the alert on their page only. In the last 10 of the 30 seconds it also counts down. A screen reader says it once when it appears, and once when the countdown starts. It goes when the clock starts again or stops."
    violation: A test fails.
    source: [FR45.2]
  - id: BR39.3
    statement: After 30 seconds the player is away.
    category: policy
    applies_to: Place
    trigger: The clock reaches 30 seconds
    logic: "Mark the place as away, within 2 seconds. Everyone sees the label, and the facilitator gets a message with the name. Then look at BR38.2."
    violation: A test fails.
    source: [FR45.3, FR46.3]
  - id: BR39.4
    statement: Someone who is away stays so until they do something.
    category: policy
    applies_to: Place
    trigger: A new day or round
    logic: "The computer plays their next days too, without a new 30 seconds."
    violation: A test fails.
    source: [FR45.5]
  - id: BR39.5
    statement: Doing anything brings a player back.
    category: policy
    applies_to: Place
    trigger: "A click, a key, a touch or a moved pointer on the page of someone who is away"
    logic: "Take the label away and start their clock at zero. Say \"You are back. Carry on.\" or, IF their day is finished, \"You are back. The computer finished your day, so you play again tomorrow.\" Connecting is not enough, whether the page was reloaded or came back by itself, because the service cannot tell these apart."
    violation: A test fails.
    source: [FR45.6]
  - id: BR39.6
    statement: The facilitator can pause the clocks.
    category: authorization
    applies_to: OnlineGame
    trigger: "\"Pause the clocks\" or \"Start the clocks\" on the board"
    logic: "While they are paused nobody becomes away and the computer makes no move, except in BR38.6. Players can still move. Everyone sees it."
    violation: The service refuses it from others.
    source: [FR45.7]
  - id: BR39.7
    statement: When everyone is away or removed the computer plays on.
    category: policy
    applies_to: OnlineGame
    trigger: "No player is present, because everyone is away or was removed"
    logic: "The computer finishes the day for everyone, as in BR38.6, and tells the facilitator. On the next day the clocks of all of them run, and after 30 seconds it finishes that day too. Everyone keeps the label \"Away\". Whoever does something is present again with a clock at zero, and the clocks of the others stop. In a pause, or without the facilitator, no day ends."
    violation: "A test fails."
    source: [FR45.8]
  - id: BR39.8
    statement: After any pause the clocks start at zero.
    category: policy
    applies_to: Place
    trigger: A pause ends
    logic: "This holds for both reasons to pause. Who was away stays away. IF two reasons hold at once THEN the pause ends when both are gone."
    violation: A test fails.
    source: [FR45.7, FR45.8, FR46.4]
  - id: BR40.1
    statement: A page shows only what the service accepted.
    category: constraint
    applies_to: The page
    trigger: "A move is sent, or the connection is lost"
    logic: "Switch the controls of that card off until the answer comes. IF the connection is lost first THEN show the state as the service has it after coming back, and never send the move again by itself."
    violation: A test fails.
    source: [FR46.1]
  - id: BR40.2
    statement: A lost connection is noticed in time.
    category: calculation
    applies_to: Connection
    trigger: While a page is open
    logic: "The service asks each page for a sign of life, and the page answers at once, also when it is in the background. On the board it asks the facilitator and the players every 5 seconds. In other phases, for watchers, and when nobody did anything for 10 minutes, it asks once a minute. After an hour in which nobody did anything it stops asking until someone does something, so that forgotten pages do not use up the daily limit. A connection is lost when it closes, or when two questions in a row get no answer. On the board that is after 10 seconds. Every question says when the next one comes. The page counts the connection as lost when it closes, when a question that was announced is more than 7 seconds late, or when a move gets no answer in 5 seconds. Then BR40.3 follows."
    violation: A test fails.
    source: [FR46.1, FR46.3, FR46.4]
  - id: BR40.3
    statement: The page keeps trying to come back.
    category: policy
    applies_to: The page
    trigger: The connection is lost
    logic: "Say so, and switch off all moves. Try again after 1, 2, 4 and 8 seconds, and then every 10, each with a small random difference, so that a whole class does not come back in the same instant. Stop only when the game is gone, or the page is replaced or outdated."
    violation: "\"No connection. Trying again...\""
    source: [FR46.1]
  - id: BR40.4
    statement: The pass gives someone their own place back.
    category: authorization
    applies_to: Connection
    trigger: A page connects with a pass
    logic: "IF the pass belongs to the facilitator or a place THEN give that role, with everything as it was. IF it was removed THEN say so, and let them watch. IF it is unknown THEN treat them as a new visitor."
    violation: They get no rights.
    source: [FR46.2, FR46.5]
  - id: BR40.5
    statement: Someone without a connection is like someone who is idle.
    category: policy
    applies_to: Place
    trigger: The connection of a player is lost
    logic: "Change nothing at once. Their clock runs by the same rules, so they are away after 30 seconds with a possible move."
    violation: A test fails.
    source: [FR46.3]
  - id: BR40.6
    statement: Without the facilitator everything waits.
    category: policy
    applies_to: OnlineGame
    trigger: "The facilitator has been gone for 10 seconds, after the lobby"
    logic: "Pause, refuse every move, and tell everyone. Go on by itself when the facilitator is back. In the lobby, people can still join meanwhile. A reload that takes less than 10 seconds pauses nothing."
    violation: "\"Waiting for the facilitator to come back.\""
    source: [FR46.4]
  - id: BR40.7
    statement: The newest page counts.
    category: policy
    applies_to: Connection
    trigger: A pass connects a second time
    logic: "Cut off the older page, which says that the game is open somewhere else, with a button to go on here."
    violation: A test fails.
    source: [FR46.6]
  - id: BR40.8
    statement: A restart changes nothing.
    category: constraint
    applies_to: OnlineGame
    trigger: The service starts again
    logic: "Read the stored game. Everyone who was connected gets 10 seconds to come back before they count as lost. IF a moment to wake up has passed THEN look at the rules at once."
    violation: A test fails.
    source: [FR46.7]
  - id: BR41.1
    statement: Only the facilitator moves everyone on.
    category: authorization
    applies_to: OnlineGame
    trigger: A button that starts a round or leaves a screen
    logic: "All pages go to the next phase together. Others see the same screen, with \"The facilitator starts the round\" in place of the button."
    violation: The service refuses it.
    source: [FR47.1]
  - id: BR41.2
    statement: The facilitator fills in the limits and the guess for the group.
    category: authorization
    applies_to: The introduction of Rounds 2 and 3
    trigger: A number or a guess changes
    logic: "Check it as the local game does, keep it, and show it to everyone at once. IF something is missing at the start of the round THEN refuse with the words of the local game."
    violation: The service refuses it from others.
    source: [FR47.2, FR47.4]
  - id: BR41.3
    statement: The one change of limits is made by the facilitator.
    category: authorization
    applies_to: Round 3
    trigger: "\"Change the limits\""
    logic: "Use the window and the rule of the local game. Send it only when it is saved, and tell everyone the old and the new limits."
    violation: The words of the local game.
    source: [FR47.3]
  - id: BR41.4
    statement: "A review starts with the question, and the figures wait for the facilitator."
    category: policy
    applies_to: The review
    trigger: A round ends
    logic: "Show the question and the timer to all. Only the facilitator has the buttons of the timer and \"Show the results\". When they click that, send the figures to every page. The figures stay shown."
    violation: A test fails.
    source: [FR47.5]
  - id: BR41.5
    statement: What someone opens is their own.
    category: policy
    applies_to: "The review, the board and the comparison"
    trigger: "Opening details, questions, a stack or a try of \"What if?\""
    logic: "Keep it on that page. Never send it."
    violation: A test fails.
    source: [FR47.6, FR47.7]
  - id: BR41.6
    statement: After the last day there is a short pause before the review.
    category: policy
    applies_to: "Everyone who has the board open"
    trigger: "The last day of a round ends"
    logic: "Fade the board away and show \"Round 1 complete\" and \"Tabulating results\" over the whole page. Then fade slowly to the review. It takes 4.5 seconds, and what happens meanwhile shows when the review comes. Whoever opens the page during the review sees no pause."
    violation: A test fails.
    source: [FR47.5]
  - id: BR42.1
    statement: A page gets only what is on the list.
    category: constraint
    applies_to: ShownState
    trigger: Something is sent
    logic: "Send only what the table \"What a page may know\" in functional-spec.md lists. Something new in the rules is not sent until it is on that list."
    violation: "A test fails: a hidden value was found in something that was sent."
    source: [FR47.5]
  - id: BR42.2
    statement: "Figures come with the reveal, and the seed with the comparison."
    category: policy
    applies_to: ShownState
    trigger: "The reveal, or the step to the comparison"
    logic: "Before the reveal, leave out the results, the pile-ups and the days of that round. Send the seed only in the comparison, when the last round is over and \"What if?\" needs it."
    violation: A test fails.
    source: [FR47.5, FR47.7]
  - id: BR42.4
    statement: What came of a move is sent with it.
    category: policy
    applies_to: ShownState
    trigger: "An accepted move, of a player or of the computer, and the end of a day"
    logic: "Every move is a numbered change of its own, with who made it, whether the computer did, and its result: the points spent and lost to switching, a problem or a defect that appeared, a card that was finished or handed out, and what it cost someone else. The end of a day is a change of its own too, with the cards that were left untouched. The page makes the sentences from the state right after that change. Changes that follow from one click are stored once, and sent together in order."
    violation: "A test fails: the page cannot say the same as the local game."
    source: [FR44.2, FR44.8]
  - id: BR42.3
    statement: "Changes are numbered, and give the same as the whole."
    category: constraint
    applies_to: ShownState
    trigger: Every accepted change
    logic: "Send the whole state when a page connects, and after that only what changed, with the next number. Every message of the service has its time, so that the page can correct its own clock for the countdown and the timer. IF a number is missing THEN the page asks for the whole state."
    violation: "A test fails: the result differs from the whole state."
    source: [FR44.1, FR46.1]
  - id: BR43.1
    statement: The facilitator can print or save the results.
    category: authorization
    applies_to: The comparison
    trigger: "\"Print the results\" or \"Save as a file\""
    logic: "Make one sheet in the browser with the figures side by side, the limits, the worst pile-ups, the charts and the date. The file is one page that opens without a network or the game. Players do not have these buttons."
    violation: A test fails.
    source: [FR48.1, FR48.2]
  - id: BR43.2
    statement: The sheet says who played, in the colours of the theme.
    category: constraint
    applies_to: ResultsSheet
    trigger: It is made
    logic: "Show the name, the face and the role of each player beside the figures, but not of those who were removed. Leave out the address of the game. It must be readable on A4 and Letter, and in black and white: done is dark, doing is light, and waiting is striped."
    violation: A test fails.
    source: [FR48.2]
  - id: BR43.3
    statement: The facilitator is reminded in time.
    category: policy
    applies_to: "The comparison, and the confirmations of \"Start over\" and \"Close the game\""
    trigger: At least one round is finished
    logic: "The confirmation says that the results cannot be brought back. In the comparison it also offers to save them first. The comparison says that the game is deleted 24 hours after it was last used."
    violation: A test fails.
    source: [FR48.3]
  - id: BR44.1
    statement: The facilitator can start over.
    category: authorization
    applies_to: OnlineGame
    trigger: "\"Start over\", after a confirmation"
    logic: "Go back to the lobby of the same link. Keep the places with their names, except those that were removed. Nobody is away. Throw away the cards, results, limits and guesses. Watchers can now join. The next start draws new cards."
    violation: The service refuses it from others.
    source: [FR49.1]
  - id: BR44.2
    statement: The facilitator can close the game.
    category: authorization
    applies_to: OnlineGame
    trigger: "\"Close the game\", after a confirmation"
    logic: "Delete the record with all names and passes at once. Take it off the list for the daily check. Tell every page, cut the connections, and let each browser throw away its pass."
    violation: The service refuses it from others.
    source: [FR49.2]
  - id: BR44.3
    statement: An unused game is deleted after 24 hours.
    category: policy
    applies_to: OnlineGame
    trigger: "24 hours after lastUsedAt, and once a day for games that were missed"
    logic: "An accepted move, an accepted click of the facilitator, and joining count as use. An open page, a sign of life, watching and a move of the computer do not."
    violation: A test fails.
    source: [FR49.3]
  - id: BR44.4
    statement: The words about deleting are true.
    category: policy
    applies_to: The lobby and the README
    trigger: Always
    logic: "Say that recovery copies at the host can hold the data for up to 30 more days. Check this against the documentation of the host when publishing."
    violation: It is not published.
    source: [FR49.4]
  - id: BR45.1
    statement: Only known messages get in.
    category: validation
    applies_to: Action
    trigger: Anything arrives
    logic: "Refuse what is longer than 2,000 characters, cannot be read, has an unknown kind or an unexpected value. Check the role before anything else is done with it. The kinds are in functional-spec.md."
    violation: The game goes on as if nothing came. After 10 broken messages the connection is cut.
    source: [NFR83, NFR84]
  - id: BR45.2
    statement: Too many messages cut a connection off.
    category: constraint
    applies_to: "Connection, NewGameCount"
    trigger: "More than 10 messages in a second, more than 120 in a minute from a player or the facilitator, more than 20 in a minute from a watcher, more than 100,000 in a day for one game, or more than 20 new games in an hour from one network"
    logic: "Whoever was a player until a moment ago keeps the limit of a player for a minute, because what they sent as one still counts. Cut that connection, and accept it again after 10 seconds, or after the third time in an hour at the end of that hour. The moments are stored with the game for each pass, so that a sleeping program does not forget them. IF a game has used half of its messages for the day THEN cut off watchers and visitors, and let no new ones in. IF it has used all of them THEN pause it until the daily limit starts again. Refuse the 21st game. Never block a network from joining."
    violation: "\"Too many messages. Wait a moment.\""
    source: [NFR85]
  - id: BR45.3
    statement: A page and a service that do not fit say so.
    category: validation
    applies_to: Connection
    trigger: A page connects
    logic: "Compare the version numbers first. IF they differ THEN send nothing of the game."
    violation: "\"There is a new version. Reload the page.\""
    source: [NFR92]
```

## Summary

| Rules | In short |
|---|---|
| BR35.1 to BR35.5 | A first page with two choices. The local game never needs the service |
| BR36.1 to BR36.11 | One link, 2 to 12 players, 40 watchers. Names lock at the start, and the facilitator can remove someone |
| BR37.1 to BR37.10 | Everyone plays at once, each for themselves. The first to take a card has it, and a late click never counts for the next day |
| BR38.1 to BR38.6 | The computer waits for everyone who is present. A day ends when there is nothing left to wait for |
| BR39.1 to BR39.8 | "Your move" after 10 seconds, away after 30, two reasons to pause, and what happens when everyone is away |
| BR40.1 to BR40.8 | Coming back works by itself. Without the facilitator everything waits |
| BR41.1 to BR41.6 | The facilitator leads the rounds and reviews, with a short pause before each review. What someone opens is their own |
| BR42.1 to BR42.4 | A page never gets a secret, and gets changes in small numbered pieces, with what came of each move |
| BR43.1 to BR43.3 | Results to print or save, without names |
| BR44.1 to BR44.4 | Start over, close, or deleted after 24 hours |
| BR45.1 to BR45.3 | Broken messages, floods and old versions are stopped at the door |
