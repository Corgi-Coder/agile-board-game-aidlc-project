# Project-Level Rules

> Project-specific specialisation and corrections. Loaded after `org.md` and
> `team.md` as strict-additive guidance.
> Populated by practices-discovery and the self-learning loop.
>
> Use sparingly: most teams don't need a project layer. Reach for it
> only when this specific project needs stable, durable guidance beyond the
> team practice (for example, package-specific release checks or an additional
> regression suite for a legacy component).

## Way of Working

<!-- Project-specific specialisation. Example: -->
<!-- This monorepo requires package-scoped branch names and a package owner -->
<!-- review in addition to the team's normal merge policy. -->
<!-- A project that merges into another branch than team.md names says so on its own line, read before team.md's: -->
<!-- - **Integration branch**: develop -->

One-person project. `master` is the only long-lived branch. Each piece of work
gets a short-lived branch from an up-to-date `master`, merged back locally with
a merge commit. No pull requests. One increment in progress at a time; see
`docs/increments.md`.

- **Integration branch**: master

## Walking Skeleton

<!-- Project-specific specialisation. Example: -->
<!-- The walking skeleton must exercise the legacy service adapter as well -->
<!-- as the new service boundary. -->

Yes. Increment 1 is a thin game that runs end to end: three rounds, the board,
and the comparison screen. The owner plays it before anything is added.

## Testing Posture

<!-- Project-specific specialisation. -->

- **Methodology**: tdd
- **Ordering**: For each requirement, write a failing test first, then the code
  that makes it pass, then run the whole suite and keep it green.
- Game engine tests run with `node --test`. Randomness is passed in.
- The balance check in `docs/increments.md` is part of the suite.
- No coverage floor in Increment 1.
- Done means the full suite passes and the owner has played the increment.

## Guard Policy

<!-- Project-specific. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

<!-- Project-specific specialisation. -->

GitHub Pages serves the game from `master`, so pushing `master` updates the
playable link (owner, 2026-12-24). It must still open from disk. Online games use
a small service on Cloudflare's free plan. The game on one computer needs no
server. (owner, 2026-12-30)

## Code Style

<!-- Project-specific specialisation. -->

2-space indent, single quotes, semicolons, LF line endings. camelCase names,
UPPER_SNAKE constants, kebab-case CSS classes and `data-testid` values.
Requirement IDs in comments next to the code that satisfies them. The game engine
is pure logic, kept apart from page code.

## Tech Stack

<!-- Technology choices locked for this project. -->

Plain HTML, CSS and JavaScript as classic scripts, because ES modules do not load
from `file://`. Node's built-in test runner for the engine. No packages.

## Decided

<!-- Decisions made in earlier stages that should not be re-asked. -->
<!-- Format: DECIDED: [decision] (Stage [slug], [date]) -->

- DECIDED: The accepted game rules are in `docs/game-rules.md` (owner, 2026-12-24)
- DECIDED: Increment 1's scope is in `docs/increments.md`; later increments are a backlog, not a commitment (owner, 2026-12-24)

## Scope Overrides

<!-- Custom scope rules for this project. -->

## Forbidden

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - NEVER [behavior] (affirmed [date]) -->
<!-- Example: - NEVER throw exceptions across service layer boundaries (affirmed 2026-05-17) -->

- NEVER add a library, framework or tool without asking the project owner first and getting a yes (affirmed 2026-12-24)
- NEVER give a round a bonus or penalty because of its number; only the policy may differ between rounds (affirmed 2026-12-24)

## Mandated

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - ALWAYS [behavior] (affirmed [date]) -->
<!-- Example: - ALWAYS use Result<T,E> for fallible operations in service layer (affirmed 2026-05-17) -->

- ALWAYS keep the app runnable by double-clicking `index.html`, with no network, server, build step or install (affirmed 2026-12-24)
- ALWAYS add or update a test for each requirement that is added or changed, and keep the existing tests passing (affirmed 2026-12-24)
- ALWAYS treat text typed by a user as plain text, never as HTML, code or part of a CSS selector (affirmed 2026-12-24)
- ALWAYS ask the project owner a direct question, before the gate is approved, about anything visible that could look wrong or be hard to read (affirmed 2026-12-24)

## Corrections

<!-- Project-specific corrections from human feedback. -->
<!-- Format: NEVER/ALWAYS [behavior] (learned [date]) -->
- ALWAYS make the game simulate a real work environment where possible, for example people start new work and hop between tasks to stay busy (learned 2026-12-24) <!-- cid:261224-board-game-increment-1:requirements-analysis:d82e21ded6090144c81a1cf4399998202d4d402485629db505eba3c2b8ec57d6 -->
- ALWAYS make losses visible and painful on the screen, without making it busy (learned 2026-12-26) <!-- cid:261225-when-plans-change:build-and-test:5fd89e15cb37a0e316cfca8331b70ce1f7d6bcc83f7bd0442567c0080e6c19d1 -->
- ALWAYS show important moments large on the board, such as a new day or no points left, because small text is missed while playing (learned 2026-12-30) <!-- cid:261228-join-online:build-and-test:ce55ea2497eab1172d6a4b2ce3cf1ebd22336adfff3beed1689255632bd87c3f -->
- ALWAYS keep text that changes during play calm, so that it still works with twelve people (learned 2026-12-30) <!-- cid:261228-join-online:build-and-test:24daf9af28daa2b565b644f7ce8828be4ac659f81005c19a4630caf6587ef779 -->
- ALWAYS give people a brief moment to step back at the end of a round, with a slow fade instead of an abrupt change of screen (learned 2026-12-31) <!-- cid:261228-join-online:deployment-execution:98ff8fd12783483408b0ced0cbeeb9a2b693341b1bd86ced389e8e28c3eae54a -->
