# Decisions carried over from earlier projects

Sources: `team.md` and `project.md` in `wheelname-aidlc-project` (local folder
`my-aidlc-project`) and `secret-santa-aidlc-project`.

The owner approved the project setup on 2026-12-24. The `poc` scope has no
practices-discovery stage, so these were written straight into
`aidlc/spaces/default/memory/project.md`, which is the version that counts.
C6 is partly carried over: the `/done-check` skill is not copied yet, because it
needs this app's test command first.

## Carry over (both projects agree)

| # | Decision |
|---|---|
| C1 | One-person project. `master` is the only long-lived branch. Each piece of work gets a short-lived branch, merged locally with a merge commit. No pull requests. |
| C2 | Tests before code. Add or update a test for each requirement that changes, and keep existing tests green. |
| C3 | NEVER add a library, framework or tool without the owner's yes. |
| C4 | ALWAYS treat typed text (here: participant names) as plain text, never as HTML, code or a selector. |
| C5 | ALWAYS ask the owner directly about anything visible that could look wrong, before the gate. |
| C6 | Work is done only when the done-check passes, including by-hand looks by a person. Wheelname's `/done-check` skill needs its test command changed for this app. |
| C7 | 2-space indent, single quotes, semicolons, LF. Requirement IDs in comments. Pure logic kept apart from page code, with randomness passed in. |

## The projects differ, so we chose

| # | Topic | Choice made | Why |
|---|---|---|---|
| D1 | Double-click `index.html` (wheelname) or a Node server (Secret Santa) | Double-click for now | One user on one computer needs no server. Real multiplayer will need one. |
| D2 | Thin end-to-end slice first: no (wheelname) or yes (Secret Santa) | Yes | This is a new app, and early feedback is the goal. |
| D3 | In-browser test runner (wheelname) or `node --test` (Secret Santa) | `node --test` for the game engine | It is built into Node, which is installed. Hundreds of games can run without a page. |
| D4 | 80% coverage floor (Secret Santa) | Not in Increment 1 | The balance check in `increments.md` matters more at this point. |
