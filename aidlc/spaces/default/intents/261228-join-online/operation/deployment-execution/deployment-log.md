# Deployment log: Increment 10

The test results that this builds on (build-test-results) are in `test-results.md`. The steps are in `service/README.md`. There is no separate pipeline or list of environments: `service/wrangler.jsonc` has the public service, the trial and this computer.

## What was done

| When | Step | Result |
|---|---|---|
| 2026-12-30 | The owner made the Cloudflare account, and chose `corgi-coder` for the address | Done |
| 2026-12-30 | Signed in with the four rights that are needed, checked with `whoami`. The key is encrypted, with its key in the safe store of Windows. That needed the package `@napi-rs/keyring` 1.3.0 beside Wrangler, with a yes from the owner | Done |
| 2026-12-30 | Trial `board-game-online-trial`, release 2026-12-30.1 | Online |
| 2026-12-30 | The same as release 2026-12-30.2, and then back to 2026-12-30.1 with `wrangler rollback` | `/health` showed each release in turn |
| 2026-12-30 | The owner tried the trial with a second device. Someone left, the computer played for them, and they came back | It works. The owner asked for a calmer end of a round |
| 2026-12-30 | Trial, release 2026-12-30.3: a pause before the review (BR41.6) | Online, and tried with three pretend players |
| 2026-12-30 | The owner saw the pause, and said to publish | "It feels better now" |
| 2026-12-30 | Public service `board-game-online`, release 2026-12-30.1 | Online. A short game passed |
| 2026-12-30 | The owner read the README, and agreed to the new note about the server in `project.md` | "Yes, publish it" |
| 2026-12-30 | `master` pushed, merge `1a1f40a` | The page was live within a minute or two |
| 2026-12-30 | Trial deleted, and signed out of Cloudflare | Done. Wrangler ended the deletion with an error, because it also looked for a kind of storage that we do not use. Cloudflare says that the trial does not exist any more |

## Going back

`service/README.md` has a table for each kind of trouble. Going back was practised on the trial. Going back does not change stored games.

## Stored data

There is nothing to change: the service is new.

## Security

- The key of the sign-in is not in the project, and is removed with `wrangler logout` when publishing is finished.
- Anyone with its address could start a game on the trial, so it was deleted after publishing.
- Nothing in git holds a key, the number of the account or an email address of it.
