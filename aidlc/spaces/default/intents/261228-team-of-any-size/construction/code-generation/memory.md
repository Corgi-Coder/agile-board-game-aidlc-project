<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-28T01:14:29Z — a double name on going back also puts the number of people back to that of the game, so that the second box can be seen
- 2026-12-28T01:14:29Z — the message about a double name stays until the next press of a button or another number
- 2026-12-28T02:42:35Z — a stack of a batch leaves out the word left beside its coins, because it does not fit in the narrowest list; screen readers still hear it

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-28T01:14:29Z — the balance check plays 200 games for each size instead of 60: with 3 people the bad limits happened to tie with Round 2 in the first 60
- 2026-12-28T01:14:29Z — two existing tests outside the list in the plan were changed (FR20.5, FR24.6), after the owner said yes on 2026-12-27
- 2026-12-28T01:14:29Z — helpers in no-lock-ups.test.js now take a team, which the list in the plan does not name
- 2026-12-28T01:14:29Z — Enter in a name box also pressed "New game", found only with real keys: the stand-in for the page has no default actions
- 2026-12-28T02:42:35Z — the revision after the rejection was made in this session instead of by a separate developer, because the reasons and measurements were at hand

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-28T01:14:29Z — random moves with 12 people play 20 games for each policy instead of 40, to keep the tests short
- 2026-12-28T01:14:29Z — "Needs 12" stands on a line of its own on a small card, so it never covers the coins, at the price of a higher card
- 2026-12-28T02:42:35Z — Doing stays single cards even with 12 people, so Round 1 still scrolls: every one of those cards is in the hands of someone

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-28T01:14:29Z — with 12 people the lower part of the board has to be scrolled to: does that work for the owner?
- 2026-12-28T01:14:29Z — with 3 people bad limits lose from Round 2 by less than a coin: is that lesson clear enough?
- 2026-12-28T02:42:35Z — are the results screens calm enough now, and do stacks read well at a glance? Both are for the owner to say after playing
