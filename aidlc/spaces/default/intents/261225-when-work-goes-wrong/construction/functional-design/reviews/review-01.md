## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-25T20:55:34Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261225-when-work-goes-wrong/construction/functional-design/functional-spec.md > Workflow 1: acting on a card, step 4 | Step 4 refuses all work on a card whose needed card is not done, in any column. BR3.2, FR14.5 and FR14.6 block only Dev work, and the screen table shows such a card being worked on in Analysis (with a "Work" button). Built from the workflow, a card that needs another could not even be analysed: it would never wait in Analysis, and in Round 3 would never take up room there. | Change step 4 to refuse only when the card is in Dev and the needed card is not done. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261225-when-work-goes-wrong/construction/functional-design/rules.md > BR4.3 | BR4.3 always clears a problem before fixing a defect, as the answer to requirements question Q10 says. FR15.2 still says otherwise in one case: if no card has been finished since the problem appeared, fixing the defect (item 3) comes before clearing the problem (item 5). A test written from FR15.2 would expect the opposite of a test written from BR4.3. | Reword FR15.2 to match Q10 and BR4.3, so the requirement and the rule agree. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261225-when-work-goes-wrong/construction/functional-design/rules.md > BR4.4 | It is not said whether "another card first" includes another card of the same kind. If Sam holds two problems or two defects, the design does not say whether the player is refused for picking the newer one. There is also no refusal text for that case. | State whether "oldest first" binds the player, and if it does, give the message. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261225-when-work-goes-wrong/construction/functional-design/rules.md > BR8 figures | The design does not say whether points spent clearing problems and fixing defects count in "Percent busy". The existing figure reads "Share of the team's capacity spent on cards", and BR8.3 only covers the new defects row. This changes a number the players compare between rounds. | Add one line to the rules saying whether clearing and fixing count as busy. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261225-when-work-goes-wrong/construction/functional-design/frontend-components.md > Messages | There is no message for a problem or defect that is only partly cleared or fixed, which happens whenever someone runs out of points. There is also none saying that a point was charged for switching when a defect comes back or is picked up. | Add these texts, for example "The problem has 1 point left." | New |
| R-06 | Minor | aidlc/spaces/default/intents/261225-when-work-goes-wrong/construction/functional-design/functional-spec.md > Checking it (Standard test strategy), No lock-ups | The lock-up test gives a round "extra days", but the game only draws daily capacity and hops for 10 days and ends the round after day 10 (js/engine.js, ROUND_DAYS). The design does not say how a test gets extra days. | Say how the test gets more days, for example a test-only option for the number of days, leaving the first 10 days of each seed unchanged. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability (functional-design) | pass true, 0 findings | Every FR13 to FR18 sub-requirement points to a rule that exists. It does not check that the rule and the requirement say the same thing. |
| node --test | 140 tests, 140 pass, 0 fail | The existing code is green before Increment 3. Nothing of this design is built or tested yet. |

### Summary

The design can be built from: the rules cover the requirements, the Round 1 handing-out always stops, and no realistic lock-up was found by reading through the rules (not proven; the planned random-play test is still needed). Fix step 4 of Workflow 1 before or during code, because it contradicts BR3.2; the other points are small clarifications.
