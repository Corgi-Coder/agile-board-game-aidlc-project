# Entities: stress causes mistakes

What the game has to remember for Increment 6. Only new or changed parts are listed. It comes from `requirements.md` and the code as it is today, because this plan has no separate list of units or components.

```yaml
entities:
  - name: Setup
    description: Everything random in a game, drawn from the seed before play and shared by all three rounds.
    attributes:
      - { name: sensitiveCards, type: list of 10 card numbers, required: true, constraint: "2 from each of 1-5, 6-10, 11-15, 16-20 and 21-24, never one with a planned defect. Empty when stressIsOn is off." }
      - { name: urgentIsSensitive, type: yes/no, required: true, constraint: "Drawn with a chance of 1 in 2. Means nothing when the urgent card has a planned defect." }
      - { name: stressIsOn, type: yes/no, required: true, default: yes, constraint: "Off only in tests. Off means no sensitive cards, and no point given back in the morning (BR18.6). Set on a new game, and the same in all three rounds." }
    constraints:
      - "The new draws use random numbers of their own, made from the same seed. So every older draw stays the same."
      - "With all trouble switched off, stress is off too."
    relationships:
      - { to: Card, cardinality: "1 to 25", direction: "Setup describes Cards" }

  - name: Card
    description: One piece of work. New parts only.
    attributes:
      - { name: isSensitive, type: yes/no, required: true, default: no, constraint: "The words and the page never read it." }
      - { name: stressedBuilders, type: list of people, required: true, default: empty, references: Person, constraint: "Who spent points on its Dev work while stressed, each once, in the order they did. Kept for every card. The words read it only for a found stress defect." }

  - name: Defect
    description: A mistake in a card. New parts only.
    attributes:
      - { name: isFromStress, type: yes/no, required: true, default: no, constraint: "Never changes. A planned defect says no." }

  - name: RoundResult
    description: The figures of a finished round. New parts only.
    attributes:
      - { name: stressDefectsMade, type: whole number, required: true, min: 0, max: 11 }
      - { name: stressDefectsFound, type: whole number, required: true, min: 0, constraint: "Never more than made" }

numbers:
  - { name: sensitivePerFifth, value: "2 cards in each fifth of the deck" }
  - { name: urgentSensitiveChance, value: "1 in 2" }
```

## Summary

- **The setup** gains the sensitive cards, drawn once for all three rounds.
- **A card** remembers whether it is sensitive, and who was stressed while building it.
- **A defect** remembers whether stress caused it.
- **The result of a round** gains two counts, made and found.
