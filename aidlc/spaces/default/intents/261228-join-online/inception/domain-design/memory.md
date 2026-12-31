<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-28T23:08:00Z — FR45.4 does not say when the computer finishes the day of someone who just became away; read as after everyone present, so that one rule covers every day (ADR-005)

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-28T23:08:00Z — no questions file: every open choice was technical, or belongs to Functional Design where the owner can see it; the two boundary choices are shown as options in components.md

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-28T23:08:00Z — whole game stored after each change instead of a list of moves; simpler to restore and delete, and 52 to 69 kB is small enough

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-28T23:08:00Z — a waiting person without a possible move could have kept a day open forever after the R-01 fix; closed by the second rule in ADR-005, to be worked out in Functional Design
