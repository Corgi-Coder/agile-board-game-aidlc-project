<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-26T01:10:10Z — news about untouched cards comes before the news of the day; "Round 1 delivered 0" can appear when its only cards had faded to nothing

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-26T01:10:10Z — NFR20 is checked with plans that never change, because 2 of 200 real games miss it in Round 3; the owner has to decide

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-26T01:10:10Z — on a card with a tag the coins overlap each other a little, so that three coins and "Needs card 12" fit without making the card taller

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-26T01:10:10Z — Round 1 shows a short cycle time when the urgent card is the only one it delivers (10 of 200 games); is that confusing?
