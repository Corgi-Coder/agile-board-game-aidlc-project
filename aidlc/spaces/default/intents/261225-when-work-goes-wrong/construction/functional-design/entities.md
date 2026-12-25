# Entities: when work goes wrong

What the game has to remember for Increment 3. Only new or changed parts are listed. The rest is as built in Increments 1 and 2. It comes from `requirements.md` and the code as it is today, because this plan has no separate list of units or components.

```yaml
entities:
  - name: Setup
    description: Everything random in a game, drawn from the seed before play and shared by all three rounds.
    attributes:
      - { name: seed, type: whole number, required: true, unique: true }
      - { name: troubleIsOn, type: yes/no, required: true, default: yes, constraint: "Off only in tests. Off means no problems, dependencies or defects, and anyone may test." }
      - { name: dayCount, type: whole number, required: true, default: 10, constraint: "More than 10 only in tests. The extra days are drawn last, so the first 10 stay the same." }
    constraints:
      - "The new draws come after the existing ones, so a seed still gives the same cards, daily capacity and hops as before."
      - "The deck holds exactly 5 problems, 5 defects and 3 dependencies."
    relationships:
      - { to: Card, cardinality: "1 to 24", direction: "Setup describes Cards" }

  - name: Card
    description: One piece of work. New parts only.
    attributes:
      - { name: neededCard, type: card number, required: false, references: Card, constraint: "From the Round 1 batch just before this card's batch" }
      - { name: builder, type: person, required: false, references: Person, constraint: "Set when someone takes the card into Dev. Changes only under BR7.5." }
      - { name: isUntouched, type: yes/no, required: true, default: no, constraint: "Taken into Dev today, and the taker has done no work on it yet" }
      - { name: isTakenOver, type: yes/no, required: true, default: no }
      - { name: devFinishedDay, type: day, required: false, min: 1, max: 10 }
      - { name: gotStuck, type: yes/no, required: true, default: no }
      - { name: stuckDays, type: whole number, required: true, default: 0, min: 0, max: 10 }
    constraints:
      - "At most one problem and one defect. Both can be on the same card, and that card can also need another card."
    relationships:
      - { to: Problem, cardinality: "1 to 0..1", direction: "Card has Problem" }
      - { to: Defect, cardinality: "1 to 0..1", direction: "Card has Defect" }
      - { to: Card, cardinality: "0..n to 0..1", direction: "Card needs Card" }

  - name: Problem
    description: Something unexpected that stops all work on a card.
    attributes:
      - { name: column, type: text, required: true, allowed: [analysis, dev, test] }
      - { name: textNumber, type: whole number, required: true, min: 1, max: 3, constraint: "Picks one of three texts for that column" }
      - { name: state, type: text, required: true, allowed: [hidden, open, cleared], default: hidden }
      - { name: appearsAt, type: points of work, required: true, constraint: "Half the card's work in that column, rounded up" }
      - { name: pointsLeft, type: whole number, required: true, default: 3, min: 0, max: 3 }
      - { name: appearedDay, type: day, required: false }
      - { name: isDue, type: yes/no, required: true, default: no, constraint: "Used by the Round 1 manager only" }

  - name: Defect
    description: A mistake made in Dev and found when testing finishes.
    attributes:
      - { name: state, type: text, required: true, allowed: [hidden, found, fixed], default: hidden }
      - { name: cost, type: points of Dev work, required: false, min: 2, max: 6, constraint: "Set once, when the defect is found" }
      - { name: pointsLeft, type: points of Dev work, required: false, min: 0, max: 6 }
      - { name: capacitySpent, type: points of capacity, required: true, default: 0, min: 0 }

  - name: RoundResult
    description: The figures of a finished round. New parts only.
    attributes:
      - { name: averageBlocked, type: days, required: false, constraint: "Empty when no card got stuck. Never 0 in that case." }
      - { name: defectPoints, type: points of capacity, required: true, min: 0 }
      - { name: averageDefectCost, type: points of Dev work, required: false, constraint: "Empty when no defect was found" }
      - { name: defectsFound, type: whole number, required: true, min: 0, max: 5 }
      - { name: defectsFixed, type: whole number, required: true, min: 0, max: 5 }
      - { name: cardsHeldUp, type: whole number, required: true, min: 0, max: 3, constraint: "Cards that got stuck on a dependency. Shown only in the balance report." }

  - name: WaitingReason
    description: Why a card waited at the end of a day. One value is added.
    attributes:
      - { name: reason, type: text, required: true, allowed: [batch, free, full, pull, needs], constraint: "needs is new" }

numbers:
  - { name: problemCount, value: 5 }
  - { name: problemCost, value: 3 }
  - { name: defectCount, value: 5 }
  - { name: defectBaseCost, value: 2 }
  - { name: defectCostPerDay, value: 1 }
  - { name: defectMaxCost, value: 6 }
  - { name: dependencyCount, value: 3 }
```

## Summary

- **A card** gains a card it may need, the person who built it, and a count of the days it was stuck.
- **A problem** and **a defect** each belong to one card and stay hidden until they come up.
- **The seven numbers** sit beside the existing shared numbers. They are the only ones that may change if the balance check fails (NFR16).
- **Nothing about a round is stored on a problem or a defect.** The same card goes wrong in the same way in every round.
