<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-28T00:24:52Z — Read "the last batch may be smaller" as: cards that need another card never sit in that batch, because the trial shows the drawing never reaches it.
- 2026-12-28T00:24:52Z — Read "a corrected name shows everywhere" as: names are looked up when shown, and the one message already on the board is replaced.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-28T00:24:52Z — Asked the owner no new questions: the two open points were about layout and pace, and a trial in the browser answered both.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-28T00:24:52Z — Shorter steps in a big team instead of several people acting at once, so each action keeps its own message.
- 2026-12-28T00:24:52Z — The board scrolls below fixed people and messages, and stays still while the simulation plays. In Round 1 with 12 people about 1 in 3 actions happen below the visible part at 1280 by 720.
- 2026-12-28T00:24:52Z — A compact look from 5 people on, so that 4 people keep the look they know.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-28T00:24:52Z — Ask the owner after playing whether actions below the visible part of the board are a problem with 12 people.
