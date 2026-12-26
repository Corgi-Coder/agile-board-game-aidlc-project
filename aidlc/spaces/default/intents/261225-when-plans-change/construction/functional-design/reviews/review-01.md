## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-26T00:28:09Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261225-when-plans-change/construction/functional-design/functional-spec.md > Workflow 3: acting on a card | The design only adds a refusal in Round 1. It does not say that automatic players pick the urgent card first. Today `firstOfOwnCards` in `js/engine.js` picks the oldest card, so the urgent card comes last. An automatic player would pick an older card, be refused, and try again for ever. The page would freeze. | Say that the Round 1 order itself puts the urgent card first, for automatic players as well as for the refusal. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261225-when-plans-change/construction/functional-design/frontend-components.md > Cards on the board | The coins go on the card's top right edge. The simulation's pop-up number (such as "-3") appears in the same spot (`.hit` in `css/styles.css`). It will cover the coins, and the two may be hard to read together. | Say where the pop-up number goes now, or that covering the coins for a moment is fine. Add it to the check by eye. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261225-when-plans-change/construction/functional-design/frontend-components.md > Cards on the board, and To check by eye | Cards in Done sit two in a row. A done urgent card has half the width, so "Urgent card" may break onto two lines and make the card taller. Only the backlog and Test cases are covered. | Say how the urgent card looks in Done, for example full width as in the backlog. Add it to the check by eye. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261225-when-plans-change/construction/functional-design/frontend-components.md > Introductions, Round 1 | This sentence would appear on screen and is hard to read: "Someone else has to test a card than whoever did its Dev work." | Reword it, for example: "Whoever does the Dev work on a card can't test it." | New |
| R-05 | Minor | aidlc/spaces/default/intents/261225-when-plans-change/construction/functional-design/frontend-components.md > Messages, day 6 | The texts assume several cards. There is no wording for one card that left ("It left the board"), 1 point, or two cards already done with one that left. These cases will happen. | Add the one-card wording, and the wording for two kept cards. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261225-when-plans-change/construction/functional-design/entities.md > Summary, "The eight numbers" | It says all eight numbers may change if the balance check fails. The eight include the urgent card's 1 in 5 chance of trouble. NFR26 only allows worth, fading, the days and how many cards are unwanted. | Say that the trouble chance is not one of the numbers that may change. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261225-when-plans-change/construction/functional-design/entities.md > entity Round | The urgent card and the 3 unwanted cards are listed only on Setup. A round does not keep Setup today, and the Round entity does not say where these wait until day 4 and day 6. | Add them to the Round entity, and say that the screens are never given the unwanted list. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability (functional-design) | PASS, 0 findings | All 32 requirements FR19.1 to FR22.12 point to a rule. |
| node --test tests/*.test.js | 242 pass, 0 fail | This is the current code, before any Increment 4 change. It says nothing about the design. |

### Summary

The design covers the requirements, agrees with the Increment 3 rules I checked, and can be built on the current code. I found no way for it to lock up if the first finding is handled, and no rule that uses a round's number. Worth knowing: Round 1 may finish the urgent card soonest, because the manager makes people drop everything. That is the behaviour you chose, and the balance check will report it.
