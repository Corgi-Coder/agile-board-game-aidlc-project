## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-28T00:24:56Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261228-team-of-any-size/construction/functional-design/entities.md > entities Game and DeckNumbers | The design does not say how the team and the deck numbers reach the code that needs them. Only Game gets a team, but most rules in js/engine.js receive a round (`workOn(round, ...)`, `changeLimits(round, limits)`), and `findPerson(personId)` takes no team. `URGENT_CARD_ID` is fixed at 25 and `titleOf(cardId)` uses it, but with 12 people card 25 is ordinary and the urgent card is 73. `playTypicalGames(limits)` and many existing tests call without a team. BR25.7 also forbids keeping a second copy of names. | Say whether a round refers to the game's team and numbers. Say how the view knows which card is urgent. Say what team is used when none is passed, so that the saved games and existing tests still run for 4 people. | New |
| R-02 | Major | aidlc/spaces/default/intents/261228-team-of-any-size/construction/functional-design/rules.md > BR26.1; entities.md > DeckNumbers, defects | FR34.2 says cards that stress can spoil grow at the same share as now, with halves rounded up. That is 10 for every 24 cards. entities.md instead gives 2 for each defect, which differs at most sizes: 6 instead of 5 for 2 people, 12 instead of 13 for 5, 26 instead of 25 for 10. BR26.1 does not mention these cards at all. | Choose one formula, ask the owner if it departs from FR34.2, and write it into BR26.1. Check that the balance trial used the same one. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261228-team-of-any-size/construction/functional-design/rules.md > BR27.4 | "Say only 'Round 1 is over.'" would also drop the sentences about cards left untouched in Dev on the last day. The game adds them to that message today (js/view.js `describeDay`, tests/view.test.js line 941). FR35.5 only asks for no figures. | State whether the untouched-card sentences stay after "Round 1 is over." | New |
| R-04 | Minor | aidlc/spaces/default/intents/261228-team-of-any-size/construction/functional-design/rules.md > group 26 | The requirements change "Stressed days, out of 40" to 10 for each person. No rule or screen note covers it. `describeResults(results)` in js/view.js works it out from the fixed team and is given no team. | Add the change to a rule, for example BR26.4 or a new one. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261228-team-of-any-size/construction/functional-design/frontend-components.md > The setup screen | The design does not say what the top bar shows on the setup screen, or what "New game" does there. Before the first game there is no round or day to show. A second press during a game could make "Back to the game" return to the setup screen. | Say what the top bar shows there, and that "New game" is hidden or does nothing while the setup screen is open. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261228-team-of-any-size/construction/functional-design/frontend-components.md > The board | The board now scrolls by itself. Falling coins are drawn above the whole page at the card's position (js/page.js `dropCoins`). For a card scrolled out of view, coins would fall over the people or the message, or off the screen. | Say that coins fall only from cards that are in view. The total in the top bar still shows the loss. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261228-team-of-any-size/construction/functional-design/rules.md > BR26.4 | One habit assumes there is only one tester (js/engine.js `isLeftByTester`). With 2 or 3 testers, a card built by one tester is still put ahead of the backlog, so others may test it at half speed although another tester could. BR26.4 keeps the habit without saying so. | Confirm that the habit stays as it is for big teams, or make it apply only when no other tester is in the team. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| sensor-traceability (functional-design) | PASS, 0 findings | Every FR33 to FR36 ID maps to a rule. It does not check the rows under "Changes to earlier requirements" or whether a rule's content matches its requirement. |

### Summary

The rules and screens cover FR33 to FR36 and the deck table adds up for all 11 sizes. Before approving, weigh two points: how the team is passed through the existing round-based code is not designed, and the number of cards stress can spoil does not match FR34.2.
