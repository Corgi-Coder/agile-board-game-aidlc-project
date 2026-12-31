# The service for online games

This small program keeps the online games. It runs at Cloudflare, on the free plan. The game on one computer does not need it.

| File | What it does |
|---|---|
| `worker.mjs` | The front door, one small program for each game, and the list of games |
| `online-room.js` | The rules of an online game: who may do what, the clocks, and what the computer does for someone who is away |
| `disclosure.js` | What each page may know |
| `incoming.js` | Checks everything that a page sends |
| `wrangler.jsonc` | The settings, with three setups: the public service, the trial, and this computer |
| `checks/` | Three scripts: one that plays, one that shows the page on this computer, and one that copies the page for the trial |

The rules of the game, the themes and the timer are the files of the page, in `js/`. There are no copies of them.

## Before the first time

1. Make a free Cloudflare account, and add no way to pay. Without one nothing can cost money: at a limit the service stops until the next day.
2. On Cloudflare's website open "Workers & Pages" once, and choose the `<name>` for `<name>.workers.dev`. Everyone who plays online can see it in the address of the service, so do not use your own name.
3. Install Wrangler, Cloudflare's own tool, outside this project. It was tried with version 4.177.0. The commands below expect it in `../agile-board-game-tools`.

Open Git Bash in the folder of the project. These lines make the commands shorter, and stop Wrangler from reporting how it is used:

```bash
export WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true CLOUDFLARE_CF_FETCH_ENABLED=false
wrangler() { node ../agile-board-game-tools/node_modules/wrangler/bin/wrangler.js "$@"; }
```

## Try it on this computer

Nothing of this leaves the computer, and no account is needed.

```bash
node service/checks/play.mjs --on-this-computer --tools ../agile-board-game-tools
```

That plays a whole game with 33 connections and disturbs it, in two to four minutes. To play yourself, use two windows of Git Bash, with the two lines above in the first one:

```bash
wrangler dev --config service/wrangler.jsonc --env local --ip 127.0.0.1 --port 8791
node service/checks/serve-page.mjs --port 8790 --service http://localhost:8791
```

Then open `http://localhost:8790`. To fill a game with pretend players, copy its link from the lobby:

```bash
node service/checks/play.mjs --service http://localhost:8791 --fill "<the link>" --players 5
```

## Publish

The order is always the service first, and then the page. A new service also has to understand the page before it. Publish never during a class, because everyone's connection breaks for some seconds.

1. `node --test tests/*.test.js` and the script above both pass.
2. Sign in. The browser opens, and you say yes there. These are the only rights that are needed, and the key goes into the safe store of Windows:

   ```bash
   wrangler login --use-keyring --scopes account:read user:read workers_scripts:write
   ```

3. Put the trial online, with a copy of the page. Use a new release name every time:

   ```bash
   node service/checks/copy-page.mjs --address https://board-game-online-trial.<name>.workers.dev
   wrangler deploy --config service/wrangler.jsonc --env trial --var ALLOWED_ORIGIN:https://board-game-online-trial.<name>.workers.dev --var RELEASE:<date>.1
   ```

4. Check the trial, as below, and let people try it at that address, from at least two computers.
5. When that is approved, put the public service online, and check it:

   ```bash
   wrangler deploy --config service/wrangler.jsonc --env="" --var RELEASE:<date>.1
   ```

6. The first time: put the address `https://board-game-online.<name>.workers.dev` in `js/online-address.js`.
7. Commit, merge into `master` and push. GitHub Pages shows the new page after some minutes. Start a game there, and join it from a second window.
8. Remove the trial, and sign out: `wrangler logout`.

## Check

- Open `https://board-game-online.<name>.workers.dev/health`. It shows `ok`, the version of the messages, and the release that you just gave.
- Measure the trial with a whole game of 33 connections. It passes when 95% of the moves show within 1 second, and 99% within 2:

  ```bash
  node service/checks/play.mjs --service https://board-game-online-trial.<name>.workers.dev --page https://board-game-online-trial.<name>.workers.dev
  ```

- Start, join and close one game on the public service:

  ```bash
  node service/checks/play.mjs --service https://board-game-online.<name>.workers.dev --page https://corgi-coder.github.io --short
  ```

- Look at the log on Cloudflare's website: "Workers & Pages", `board-game-online`, "Observability". A line with `"event":"error"` is always a mistake of ours. The log has no names, no links and no addresses. Lines are kept for 7 days at most on the free plan, and we copy them to nowhere else.

## Go back

| What is wrong | What to do |
|---|---|
| Only online play is broken | Make the address in `js/online-address.js` empty, and push. The page then offers only the game on one computer |
| The new service is broken, and the one before was fine | On Cloudflare's website: `board-game-online`, "Deployments", "Rollback". Or sign in and use `wrangler rollback --name board-game-online`. If the version of the messages had changed, undo the merge of the page too |
| The page is broken | Undo the merge in git, and push |
| Misuse, or anything unclear | On Cloudflare's website: `board-game-online`, "Settings", "Domains & Routes", and switch off the `workers.dev` address |

Then open `/health` again: it shows the release that is running. Stored games stay. A game that the older service cannot read says so. Cloudflare does not go back over a change of `migrations` in `wrangler.jsonc`, so publish such a change alone. Try going back once with the trial, before the first time in public.

## Remove

This deletes the service with every game in it, and cannot be undone. Make the address in `js/online-address.js` empty first, and push.

```bash
wrangler delete board-game-online-trial
wrangler delete board-game-online
```

Then the address no longer answers. Wrangler can end with an authentication error, because it also looks for a kind of storage that we do not use. To be sure, `wrangler deployments list --name <the service>` says that it does not exist. `wrangler logout` signs out.

## How much of the free plan is used

All limits start again at midnight UTC. Look on Cloudflare's website, under "Workers & Pages":

| Limit for each day | Where |
|---|---|
| 100,000 requests to the front door | `board-game-online`, "Metrics" |
| 100,000 requests to the games. 20 messages count as one | "Durable Objects", "Metrics" |
| 100,000 stored rows | "Durable Objects", "Metrics" |
| 13,000 GB-s of running time | "Durable Objects", "Metrics" |

Look closer when one of them is over half. The 99th percentile of the processing time, also under "Metrics", should stay under 50 ms. Cloudflare changes its website now and then, so the names of the places are checked in the first trial.

When a limit is reached, online play stops for that day, and the page says when it is back. The game on one computer goes on.
