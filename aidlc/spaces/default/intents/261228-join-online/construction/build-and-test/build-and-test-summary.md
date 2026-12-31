# Build and Test summary: Increment 10

## Status

Everything that can be tested on this computer passes but one: NFR85.1 for a visitor. The owner has played it and is content. It is not yet proven at Cloudflare.

This follows `code-generation-plan.md` and `unit-test-instructions.md`, after the fixes listed in `code-summary.md`.

## Test types

| Type | Where it is described | Where it ran |
|---|---|---|
| Rules, service and words | unit-test-instructions.md | Node |
| The whole page with the whole service | integration-test-instructions.md | Node with stand-ins, and real connections on this computer |
| Security | security-test-instructions.md | Node, and a review of the code |
| Speed and size | performance-test-instructions.md | Node, real connections, and Chrome 156 |

## Coverage expectations

No floor is set. Every requirement has a test, or a reason why not.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| FR42 to FR49 | requirements.md | Every requirement has a test or a reason | `sensor-traceability`: nothing uncovered. FR42.5 (README) changes at publishing | cross-unit-traceability.md | build-and-test | Met |
| Test posture | project.md | The full suite passes | 914 passed, 0 failed | `node --test tests/*.test.js` | build-and-test | Met |
| Test posture | project.md | The owner has played the increment | Played on 2026-12-30, and asked for changes. They are made, and the owner answered "looks good", with one more wish: to notice when the points are used up. That is made too, and the owner says it is clear | The owner's answers | build-and-test | Met |
| CI before merge | code-generation-plan.md | Tests in CI | The plan runs no CI Pipeline | aidlc-state.md | - | N/A |
| NFR79.1 | scalability | Only the free plan | The settings name nothing that needs a paid plan | project-files.test.js | build-and-test | Met |
| NFR79.2 | scalability | One large game at most 5% of a daily limit | Not measured at Cloudflare. A short game here: 95 requests, 0.1% | play.mjs | deployment-execution | Unverified |
| NFR79.3 to NFR79.5 | scalability | Stored once, few wake-ups, no timers | As required | service.test.js, project-files.test.js | build-and-test | Met |
| NFR79.6 | observability | The guide says where to see the use | It is in the guide | service/README.md | build-and-test | Met |
| NFR80.1 to NFR80.4 | scalability, observability | Clear when used up, local game unaffected | As required | service.test.js, online-page.test.js | build-and-test | Met |
| NFR81.1 | performance | 95% in 1 s, 99% in 2 s, on the published service | On this computer 80 ms and 107 ms in the last run, and 24 ms and 33 ms in the one before | play.mjs | deployment-execution | Unverified |
| NFR81.2 | performance | 95% decided and stored in 50 ms | 6.9 ms on stand-ins, with other tests running. Over real connections every step together took 24 to 80 ms | online-games.test.js, play.mjs | build-and-test | Met |
| NFR81.3 | performance | Drawn within 100 ms | 95% in 12 ms, slowest 24 ms, 181 changes, 12 people, without painting. Measured before the changes of 2026-12-30 | Chrome 156 | build-and-test | Met |
| NFR81.4 | performance | 5 kB and 100 kB | 1.3 kB and 59 kB. With 40 people watching, their names add up to 1.9 kB | play.mjs | build-and-test | Met |
| NFR81.5 | performance | Lobby or board within 3 s on a normal connection | Only tried on this computer | - | deployment-execution | Unverified |
| NFR81.6 | performance | Back within 2 s | 0.2 s for all 33 | play.mjs | build-and-test | Met |
| NFR81.7 | performance | 115 kB (raised by the owner), and 100 ms later at most | 109,781 bytes. Half of the starts within 32 ms, and 28 ms for the published version | project-files.test.js, Chrome 156 | build-and-test | Met |
| NFR82, NFR83, NFR84, NFR86 | security | See security-requirements.md | As required | The security tests | build-and-test | Met |
| NFR85.1 | scalability | A flood cuts off for 10 seconds, or the rest of the hour | Players and the facilitator: as required. A visitor is cut off, but can connect again at once, because they have no pass | service.test.js, play.mjs, security-test-instructions.md | build-and-test | Not Met |
| NFR85.2 to NFR85.5 | scalability | Crowds and daily limits | As required | service.test.js | build-and-test | Met |
| NFR87.1 to NFR87.8, NFR87.10 | security, observability | Little is stored, and not for long | As required | service.test.js, project-files.test.js | build-and-test | Met |
| NFR87.9 | observability | README names how long lines are kept | Written on the day of publishing | - | deployment-execution | Unverified |
| NFR88.1 | security | Only encrypted | As required | project-files.test.js | build-and-test | Met |
| NFR89.1 to NFR89.3 | reliability | Same figures as the local game | 20 games are the same, and all saved games match | online-games.test.js, unchanged-rules.test.js | build-and-test | Met |
| NFR90.1, NFR90.2 | tech-stack-decisions | Contrast, sizes, keyboard, read out once | The tests pass in Node. In Chrome 156 looked at 1280 wide, the board also at 940. No screen reader was used | project-files.test.js, online-page.test.js | deployment-execution | Unverified |
| NFR90.3 | tech-stack-decisions | Tried in Chrome or Edge, and in Firefox | Chrome 156 only. Firefox is not on this computer, and Safari needs a Mac | - | deployment-execution | Unverified |
| NFR91.1 to NFR91.3 | security, tech-stack-decisions | No packages | None | project-files.test.js | build-and-test | Met |
| NFR92.1, NFR92.2 | reliability | Versions that do not fit are told | As required. There is no earlier version of a stored game yet | service.test.js | build-and-test | Met |
| NFR92.3, NFR92.4 | reliability | Service first, and not during a class | In the guide, and done when publishing | service/README.md | deployment-execution | Unverified |
| NFR93.1 | tech-stack-decisions | The owner tries it on the real service, with a second computer | Not yet | - | deployment-execution | Unverified |
| NFR93.2 | tech-stack-decisions | A script fills a game | Tried with 5 and 12 pretend players | play.mjs --fill | build-and-test | Met |

## Readiness

| For | Ready |
|---|---|
| Building | Yes, there is nothing to build |
| Testing | Yes |
| Publishing | Not yet: the trial at Cloudflare comes first. The owner has played it and is content |

## Known limitations

- A visitor who floods can connect again at once (NFR85.1). Nobody else is hindered.
- What needs Cloudflare, a second computer, Firefox, Safari or a screen reader is not verified.
- Taking a card into a column in Rounds 2 and 3 works only by dragging, as in the local game.
- The limits in `security-test-instructions.md`.

## Accepted by the owner

On 2026-12-30 the owner accepted that NFR85.1 is not met for a visitor, who can connect again at once after a flood. It stays Not Met. A fix that blocks their network could block a whole class.

The owner also accepted that the targets marked Unverified are checked when publishing, before the game goes live. They stay Unverified until then.
