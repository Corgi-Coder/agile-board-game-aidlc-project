# From code to public: join from different computers

How a change gets from this computer to the public game. There is no automatic pipeline. One person works on this, so the same steps are done by hand, in a fixed order.

## Steps and gates

| Step | What happens | Goes on when |
|---|---|---|
| 1. Test the logic | `node --test tests/` | Everything passes. This works without Wrangler |
| 2. Test real connections | Wrangler runs the service on this computer, and a script plays whole games, breaks connections and sends broken messages | Everything passes |
| 3. Look for secrets and packages | A test in step 1 looks through the files (NFR91.2, and for passwords and keys) | Nothing is found |
| 4. Put the trial online | The service with a copy of the page | `/health` shows the new release |
| 5. Measure | A script with 33 connections plays a whole game on the trial | NFR79.2 and NFR81.1 are met |
| 6. The owner tries it | At least two computers, one facilitator and two players | **The owner approves** |
| 7. Put the public service online | The same files as in the trial. Then a script starts a game on it, joins it and closes it, as if it were the public page | `/health` shows the new release, and the script succeeds |
| 8. Publish the page | Commit, merge into `master`, and push | **The owner says so.** Then the live page starts a game, and two windows join it |
| 9. Clean up | Remove the trial, and sign Wrangler out | The trial address no longer answers |

Steps 4 to 9 need the owner's Cloudflare account. The owner signs in themself, in the browser.

## Order when both change

1. The service first, then the page (NFR92.3). The page of today does not know the service, so the first time nothing can go wrong in between.
2. Later, a new service must also understand the page before it, or that page says "Reload the page" (NFR92.1). GitHub Pages can take some minutes to show a new page.
3. Never during a class (NFR92.4). Everyone's connection breaks for a moment when the service changes.

The change is made at once for everyone. Letting only some people have the new version makes no sense here, because everyone in one game needs the same one.

## Going back

| What is wrong | What to do | How long |
|---|---|---|
| Only online play is broken | Make the address in `js/online-address.js` empty, and push. The page then offers only the local game | Some minutes |
| The new service is broken, the one before was fine | "Rollback" on Cloudflare's website. The command `wrangler rollback` does the same, after signing in again. If `version` had changed, also undo the merge of the page. Otherwise the new page keeps asking everyone to reload | Under a minute, and some minutes with the page |
| The page is broken | Undo the merge in git, and push | Some minutes |
| Misuse, or anything unclear | Switch off the `workers.dev` address of the service on Cloudflare's website | Under a minute |

- Cloudflare refuses to go back over a change in the list of its Durable Object kinds (`GameRoom`, `GameList`). So such a change is published alone, and the way back from it is the first row of this table.
- Stored games stay when going back. A game that the older version cannot read says that it cannot be continued (NFR92.2).
- Going back is tried once on the trial, before the first time in public.

## Secrets

There are none in the project, and none are needed for the service. The sign-in of Wrangler is kept in the safe store of Windows, and only while publishing.

## What tests what

| Test | Where | Wrangler needed |
|---|---|---|
| Rules, room, disclosure, messages, limits | `tests/`, with Node's own test runner | No |
| The service with pretended Cloudflare parts: storing, waking up, failing | `tests/` | No |
| Real connections, sleep, restart and flooding | `service/checks/`, on this computer | Yes |
| Speed and use of the free plan | The same script, on the trial | Yes, to put it online |

`node --test tests/` stays the only command needed for the local game, and works on a computer without Wrangler.

## Before the last step of this increment

`project.md` says that there is no server yet. When the owner approves publishing, that rule needs a new sentence that names Cloudflare as the place for the service. It is changed with the owner's yes, and not before.
