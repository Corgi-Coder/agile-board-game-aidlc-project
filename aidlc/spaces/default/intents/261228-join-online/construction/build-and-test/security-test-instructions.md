# Security test instructions and review: Increment 10

`security-requirements.md` asks for tests, and for a review of the finished code before it goes online.

## Tests

```
node --test tests/service.test.js tests/online-room.test.js tests/disclosure.test.js tests/messages.test.js tests/service-link.test.js tests/project-files.test.js
```

They cover guessing and listing games, every kind of message for every role, broken and oversized messages, floods, names with code in them, what each page is told, what is stored, and what is logged.

## Review of the finished code, 2026-12-29

Done by me, reading `worker.mjs`, `incoming.js` and `disclosure.js` in full, the rights in `online-room.js`, and every place in the page that shows text, stores or connects. It was not done by someone independent.

| Looked at | Found |
|---|---|
| Getting in | Links and passes are 128 random bits. Wrong, closed and deleted games answer the same |
| Rights | The service takes the sender from the connection. Every action has a role, and a phase where it needs one |
| What comes in | Size, form, kind and values are checked first. Unknown fields are refused |
| What goes out | A written-out list. Nothing hidden, and no pass, is on it |
| Text on the page | All through `textContent`. No `innerHTML`, no `eval`. The saved results are escaped |
| Storing and logs | No network address and no name in a log. Closing deletes everything |
| Keys | None in the project |

**Fixed during the review:** after a game was closed, the list of who was cut off stayed in the memory of the program until it ended. It is now cleared too.

## Known limits

- **Someone with the link** can fill the places for visitors, or join with made-up names. The facilitator can remove players, or close the game and start another.
- **A visitor who floods** is cut off, but can connect again at once, because a visitor has no pass. Blocking their network could block a whole class.
- **A stranger with their own program** could use up the free daily limit. Online play would then be off until midnight UTC. It costs nothing, and the local game still works.
- **The check for the public page** stops other websites. It does not stop someone with their own program, who gets no more rights than a player.
