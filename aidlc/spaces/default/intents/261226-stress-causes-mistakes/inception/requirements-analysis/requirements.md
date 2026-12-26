# Requirements: Increment 6, stress causes mistakes

## Intent analysis

This increment answers one question: **does stress cost the team anything, and can players see it?**

The game now shows who is stressed, and that a less stressed team delivers more. But stress itself has no effect yet: juggling cards causes both. At work, stressed people make more mistakes. This increment adds that, so the players can see a cause and not only a coincidence. If it makes little difference, the game shows that.

Sources used below: **INC** = `docs/increments.md`, Increment 6. **PROJECT** = `project.md`. **Q1** to **Q3** = the answers in `requirements-analysis-questions.md`. **R-01** to **R-06** = the review points that the owner approved with fixes. **A1-A5** and **A7** = assumptions below. **I1** to **I5** = the requirements of Increments 1 to 5.

The numbers carry on from Increment 5 (FR25, NFR39), because the code refers to those. Earlier requirements still apply, except where "Changes to earlier requirements" says otherwise.

**Words used here**

| Word | Meaning |
|---|---|
| Stressed | Having held two or more cards at any time today, as in I5 (FR25.1), also when only one is left. Yesterday's stressed face in the morning does not count. (R-01) |
| Defect | A mistake made in Dev and found when testing finishes. (I3) |
| Planned defect | One of the 5 defects that every game already has, whoever does the work. |
| Sensitive card | A card that gets a defect if someone stressed works on it in Dev. Nothing on screen gives it away. |
| Stress defect | A defect that a sensitive card got because of stress. |

## Functional requirements

### FR26: Mistakes made under stress

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR26.1 | In each game, 10 of the 19 cards without a planned defect are sensitive. They are the same in all three rounds. An urgent card without a planned defect is sensitive in half of the games on average. | Every deck has exactly 10, and they match across the rounds. The same seed gives the same cards. With the 5 planned defects that makes 15 of 24, about 3 in 5. Over 200 seeds, 40% to 60% of the urgent cards without a planned defect are sensitive. | Q1, A1, R-04 |
| FR26.2 | A sensitive card gets a stress defect when its Dev work is finished, if anyone spent points on that work while they were stressed. | Each example below gives the result in the table. | INC, A2, A3 |
| FR26.3 | A card has at most one defect. A planned defect stays a planned defect, also when someone stressed worked on the card. | No card ever has two, and a planned defect never counts as one made under stress. | A4 |
| FR26.4 | A stress defect works like any other: hidden until testing finishes, with the same cost, and fixed by the same people in the same way. | The rules of FR16 give the same result for both kinds. | INC |
| FR26.5 | The rule is the same for players and simulated teammates, and in every round. | No rule about stress refers to a round or its policy. | PROJECT |

| Card | What happened in Dev | Result |
|---|---|---|
| Sensitive | Sam has held only this card all day, and does all the work | No defect |
| Sensitive | Sam finishes one of two cards, and then works on this one the same day | Stress defect |
| Sensitive | Sam shows yesterday's stressed face in the morning, and then works on this one card only | No defect |
| Sensitive | Sam does half today with one card, and the rest tomorrow while switching between 2 cards | Stress defect |
| Sensitive | Sam finishes this card and then takes two others the same day | No defect. The work came before the stress |
| Sensitive | Sam works calmly, and Priya helps while switching between 2 cards | Stress defect |
| Sensitive | Someone stressed only clears a problem on it, or does its Analysis or Test | No defect |
| Not sensitive | Sam does all the work while stressed | No defect |

### FR27: What the screens show

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| FR27.1 | When testing finds a stress defect, the message says who was stressed, in one sentence after the one about the builder. The rest stays as it is. For example: "Tess found a defect in Card 7. Sam took it into Dev. Sam and Priya were stressed while working on it. Dev was finished 3 days ago. Fixing it takes 5 points." With one name: "Priya was stressed while working on it." | The names are those who spent points on the Dev work while stressed. The message for a planned defect does not mention stress. | INC, R-03 |
| FR27.2 | The tables have an eleventh row, "Mistakes made under stress", just below "Stressed days". Its hint is: "Found means that testing saw it. Fewer is better". Its coffee shop example is: "wrong drinks made in a rush. The ones nobody tasted are still on their way to a customer." It shows how many stress defects were made and how many of those testing found, such as "3 cards (1 found)". | Both numbers match the round. Fixed ones count as found. A round without any says "None". | Q2, R-05 |
| FR27.3 | The row also counts cards that left the board because the customer no longer wanted them, if they already had a stress defect. | Such a card adds 1 to the number made, and 1 to the number found only if testing had found it before the card left. | A5, R-04 |
| FR27.4 | Nothing gives a stress defect away before testing finds it or the round ends. | Until then no text on the board differs from that of a card without one. | INC |
| FR27.5 | "How to play" says "Stressed people make more mistakes." after the line about the moods. | It is there, word for word, before Round 1. | Q3 |

## Non-functional requirements

| ID | Requirement | Pass when | Source |
|---|---|---|---|
| NFR40 | **Fairness.** The sensitive cards and the effect of stress are the same in every round. Only the policy differs. | No rule refers to a round's number. | PROJECT |
| NFR41 | **The balance check still holds.** All balance checks pass over 200 games with this increment switched on (I4, NFR26). | They pass with the limits they have now. If one fails, the owner is asked before the number of sensitive cards changes, because it is their "3 in 5". If no number passes, that is a finding to discuss before going on. | PROJECT, R-02 |
| NFR42 | **The question is answered honestly.** The balance check reports, for each round, the typical number of stress defects made and found, and the value with and without the rule. | The figures are shown to the owner. This informs, and is not a pass or fail line. | INC |
| NFR43 | **Nothing else changed.** With this rule switched off, every game gives the results of Increment 5: the same cards, moves and figures. | All 200 saved games match, and no file with saved results is edited. | PROJECT, A7 |
| NFR44 | **The game never locks up.** Every unfinished card can still be finished. | The random-moves test passes with the rule switched on. | I3 (NFR19) |
| NFR45 | **Runs from disk.** The game still opens by double-clicking `index.html`, with no network, server, build step, install or added library. | It plays from start to finish that way. | PROJECT |
| NFR46 | **Fits and can be read.** | At 940 by 640 pixels nothing scrolls sideways and no text is cut off, in the tables or in the longest message. Text has a contrast of at least 4.5 to 1. | I5 (NFR36, NFR37) |
| NFR47 | **Does it make the point?** After playing, the owner answers two questions. Could you see that stress caused mistakes? Did it feel like real work? | Both answers are written down. A "no" or "partly" goes into `docs/feedback.md`. | INC, PROJECT |

## Changes to earlier requirements

| Earlier requirement | What changes |
|---|---|
| I3 FR16.1: exactly 5 cards have a defect, the same in every round | The 5 stay. Stress can add more, so the total differs between rounds (FR26.1, FR26.2) |
| I4 FR20.3: the urgent card has a 1 in 5 chance of a defect | That stays. Stress can cause one in it too (FR26.1, FR26.2) |
| I3 FR18.2: the message when a defect is found | It names who was stressed, for a stress defect (FR27.1) |
| I1, the cost of switching: 1 point a day for each extra card | However many cards someone holds, they start each day with at least 1 point. Otherwise someone with 8 cards could never finish anything (NFR44; owner, 2026-12-26) |
| I5 FR25.6: the line about the moods | It adds that stressed people make more mistakes (FR27.5) |
| I5 FR25.8: ten rows | Eleven rows (FR27.2) |
| I5 NFR34: the results of Increment 4 come back with every rule on | They come back with this rule switched off (NFR43) |

## Constraints

- Plain HTML, CSS and JavaScript, with no packages. (PROJECT)
- Rules stay in the engine, words and figures in the view, and drawing in the page. (PROJECT)
- Tests come before code, and all randomness comes from the seed. (PROJECT)
- No text is typed by the player, so none needs checking. (I1)

## Assumptions

- **A1:** an exact number of sensitive cards means that no game is unusually lucky or unlucky, as with the planned defects. Drawing them before play keeps the three rounds comparable: the same card reacts the same way to stress in each.
- **A2:** what counts is whether they were stressed at the moment of the work. Someone who becomes stressed later that day did the earlier work calmly.
- **A3:** helpers count too. A mistake can come from anyone who touches the work.
- **A4:** one defect a card keeps rework, its label and its cost as they are.
- **A5:** a mistake in a card nobody wants any more was still made. Leaving it out would make Round 1 look better than it was.
- A6 is no longer an assumption. The owner answered it (Q3).
- **A7:** the switch that turns the rule off exists for tests only. Players do not see it.

## Out of scope

Other effects of stress, such as slower work or sick days, new moods, stress in Analysis or Test, a warning before a mistake is made, and new review questions. (INC)

## Open questions

- How are the 10 sensitive cards spread through the deck, so that players meet them in every round? Functional Design decides.
- How often does a round have no mistake made under stress at all? The balance check answers this during the build (NFR42).
