## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-29T00:10:33Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261228-join-online/construction/functional-design/functional-spec.md > Workflow 2: a day, the check after a change (also rules.md BR38.2, BR38.4) | A new day can sit still. The check ends the day and then says "stop". Nothing says it runs again for the day that has just started. Example: the developers are away, and the only person present is a tester with nothing to test. Day 5 starts, the computer does not move for the developers, no clock runs for the tester, and everyone waits until someone happens to click something. The same question applies at the start of a round. | Say that the start of a day (and of a round) is itself followed by the check, and that it repeats until someone present can move, nobody is present, the clocks are paused, or the round is over. Add this case to the tests. | New |
| R-02 | Major | aidlc/spaces/default/intents/261228-join-online/construction/functional-design/functional-spec.md > What a page may know (also entities.md ShownState, rules.md BR42.1) | The list is too short for the screens of today, and only what is on the list is sent. Missing: (1) the group's guess after the introduction, so the review cannot say "You guessed: more" or compare it with the result; (2) which round it is, used in every round title; (3) the day on which the limits were changed, shown in the review and comparison; (4) which untouched cards went back or were taken over at the end of a day, so the new-day message cannot say "Sam did no work on card 7, so Priya took it over". The game's rules hand that last one over once and then forget it. | Add these four to the list and to ShownState, including the untouched cards of the last day end, stored so that they survive a restart. | New |
| R-03 | Major | aidlc/spaces/default/intents/261228-join-online/construction/functional-design/entities.md > OnlineGame attribute latest, and entity ShownState (also frontend-components.md > Board of a player, "Message bar") | The screens promise "the answer to the last click", but only the move and who made it are sent. The local game's answer also needs what happened: points spent, a problem appeared, testing found a defect and what it costs, points lost to switching, a new card was handed out. Example: Jo clicks Work, loses a point to switching and hits a problem. Jo's page has nothing to say so from, although losses are meant to be visible. | Say that the result of a move is part of what is sent (to the person who moved, and whatever others should be told, including costs to another person), add it to the list of what a page may know, and say what the message bar shows after several computer moves in a row. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261228-join-online/construction/functional-design/rules.md > BR39.5 (also functional-spec.md > What people can ask for, "hello") | The service cannot tell a reload from an automatic reconnect, because both send the same first message (version and pass). A reload should bring an away player back; a reconnect should not. Example: everyone has left, one laptop's Wi-Fi drops and returns, and if that counts as coming back the empty room starts playing again. | Say how the page marks a fresh opening as opposed to its own retry, or drop "opening the page again" and rely on the first click or pointer move. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261228-join-online/construction/functional-design/entities.md > entity StoredPass, keptAt | The browser throws its pass away 2 days after keeping it, but a game that is used every day lives on indefinitely. Example: on day 3 of a course the facilitator reloads and has lost the controls; a removed player whose browser dropped the pass can join a new lobby again. | Count the 2 days from the last time the pass was used, or keep it until the service says the game is gone. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261228-join-online/construction/functional-design/entities.md > entity ShownState (also frontend-components.md > Alert) | The alert and the review timer need the service's time, but no message or field carries it. A computer whose clock is 20 seconds off would show a wrong countdown or a wrong timer. | Name the message and field that carry the service's time. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261228-join-online/construction/functional-design/rules.md > BR40.2 | A page is said to notice a lost connection when "no question comes", but the service asks every 5 seconds or every minute and no waiting time is given. A move sent over a silently dead connection leaves the card's buttons switched off with no message. | Give the page a waiting time for each case, and one for a move that gets no answer. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage functional-design | `{"pass":true,"gaps":[],"orphans":[],...,"findings_count":0}` | Every requirement points to a rule that exists. It does not check that the rules are enough. |
| node trial against js/engine.js: one workOn, then endDay | workOn returned `{"ok":true,"kind":"work",...,"switchingCost":0,"spent":2,"workDone":2,"finished":true,...,"givenCardIds":[5]}`; endDay returned `{"ok":true,"untouched":[]}` and `round.untouched` was empty afterwards | The result of a move and the untouched cards exist only as return values. They are not in the game state, so they must be sent on purpose. Confirms the second and third findings. |

The trial figures in functional-spec.md ("What the trials show") were not re-run.

### Summary

The clocks, permissions and reconnecting are well thought out, but a new day can stall, and the list of what is sent would leave parts of today's board and review empty. These three Major points are worth fixing in the design before code is written; the Minor ones can be settled during building.
