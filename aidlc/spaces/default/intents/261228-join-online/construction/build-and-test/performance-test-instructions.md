# Performance test instructions: Increment 10

## On this computer

| What | How | Limit |
|---|---|---|
| From click to all screens | `play.mjs --on-this-computer`, see `integration-test-instructions.md` | 95% in 1 s, 99% in 2 s, on the published service |
| Sizes | `node --test tests/online-games.test.js tests/project-files.test.js` | 5 kB, 100 kB and 115,000 bytes |
| Deciding a move | `SHOW_TIMES=1 node --test tests/online-games.test.js` | 95% in 50 ms |
| Drawing a change | In a browser with 12 pretend players: the time of handling each message, with the layout | 100 ms |
| Start of the local game | In a browser, 15 loads of the published version and 15 of this one | 100 ms more |

## On the published service

NFR79.2, NFR81.1 and NFR81.5 can only be measured there, during Deployment Execution. The guide in `service/README.md` has the commands.
