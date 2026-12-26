# Entities: when plans change

What the game has to remember for Increment 4. Only new or changed parts are listed. The rest is as built in Increments 1 to 3. It comes from `requirements.md` and the code as it is today, because this plan has no separate list of units or components.

```yaml
entities:
  - name: Setup
    description: Everything random in a game, drawn from the seed before play and shared by all three rounds.
    attributes:
      - { name: urgentCard, type: Card, required: true, constraint: "Card number 25. Not in the deck of 24." }
      - { name: unwantedCards, type: list of 3 card numbers, required: true, constraint: "One from each of 1-8, 9-16 and 17-24, and never a card that another card needs" }
      - { name: plansChange, type: yes/no, required: true, default: yes, constraint: "Off only in tests. Off means every card is worth 1 coin, and there is no urgent request and no unwanted card." }
    constraints:
      - "The new draws come after the existing ones and before any extra test days, so a seed keeps its cards, trouble, daily capacity and hops."
      - "The number of draws is always the same, whatever the draws give."
    relationships:
      - { to: Card, cardinality: "1 to 25", direction: "Setup describes Cards" }

  - name: Card
    description: One piece of work. New parts only.
    attributes:
      - { name: worth, type: whole coins, required: true, allowed: [1, 2, 3, 6], constraint: "Starting worth. 6 only for the urgent card." }
      - { name: isUrgent, type: yes/no, required: true, default: no }
      - { name: capacitySpent, type: points of capacity, required: true, default: 0, min: 0, constraint: "All capacity spent on it: work, clearing and fixing" }
    constraints:
      - "The urgent card has no batch, needs no card, and no card needs it."
      - "Earned worth is not stored. It follows from the starting worth and the day the card was done."

  - name: Round
    description: A round in play. New parts only.
    attributes:
      - { name: cards, type: list of Cards, required: true, constraint: "The cards on the board now: 24, then 25 from day 4, then fewer from day 6" }
      - { name: urgentCard, type: Card, required: false, constraint: "Waits here until day 4, and then joins cards" }
      - { name: unwantedCards, type: list of card numbers, required: true, constraint: "Waits here until day 6. The words and the page never read it." }
      - { name: droppedCards, type: list of Cards, required: true, default: empty, constraint: "Cards that left on day 6, exactly as they were at that moment, but held by nobody" }
      - { name: news, type: DayNews, required: false, constraint: "What happened at the start of today. Empty on every day but 4 and 6." }
    relationships:
      - { to: Card, cardinality: "1 to 0..3", direction: "Round has dropped Cards" }

  - name: DayNews
    description: What the message at the start of day 4 or day 6 has to say.
    attributes:
      - { name: urgentArrived, type: yes/no, required: true }
      - { name: holder, type: person, required: false, references: Person, constraint: "Who got the urgent card, in Round 1 only" }
      - { name: dropped, type: list of card numbers, required: true, default: empty }
      - { name: kept, type: list of card numbers, required: true, default: empty, constraint: "Unwanted cards that were already done" }
      - { name: wastedPoints, type: points of capacity, required: true, default: 0, min: 0 }

  - name: RoundResult
    description: The figures of a finished round. New parts only.
    attributes:
      - { name: value, type: hundredths of a coin, required: true, min: 0, constraint: "Whole hundredths, so adding never rounds" }
      - { name: urgentDays, type: days, required: false, min: 1, max: 7, constraint: "Empty when the urgent card was not done" }
      - { name: wastedPoints, type: points of capacity, required: true, min: 0 }
      - { name: wastedCards, type: whole number, required: true, min: 0, max: 3, constraint: "Dropped cards that somebody had spent capacity on" }

numbers:
  - { name: worths, value: "1, 2 and 3 coins, 8 cards each" }
  - { name: fadingPerDay, value: "5% of the starting worth" }
  - { name: urgentDay, value: 4 }
  - { name: urgentWorth, value: 6 }
  - { name: urgentFadingPerDay, value: "20% of the starting worth" }
  - { name: urgentTroubleChance, value: "1 in 5, for a problem and for a defect" }
  - { name: planChangeDay, value: 6 }
  - { name: unwantedCount, value: 3 }
```

## Summary

- **A card** gains a starting worth and a count of the capacity spent on it.
- **The urgent card** is a 25th card. It joins the board on day 4.
- **Dropped cards** leave the board for a list of their own. Everything that counts cards on the board then skips them without a special rule.
- **The eight numbers** sit beside the existing shared numbers. If the balance check fails, only the worths, the fading, the days and the number of unwanted cards may change (NFR26). The 1 in 5 chance of trouble may not.
