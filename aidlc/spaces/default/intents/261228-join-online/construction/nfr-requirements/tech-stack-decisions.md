# Technology decisions: join from different computers

What the online game is built with, and what the owner still has to decide.

## Chosen

| Part | Choice | Why | Rejected |
|---|---|---|---|
| The page | Plain HTML, CSS and JavaScript as classic scripts, as now | It must open from disk, without a build step (PROJECT) | A framework: a package, and a build step |
| The host of the service | Cloudflare Workers with Durable Objects, on the free plan | Chosen by the owner. One small program for each game fits our design (ADR-001), and it refuses instead of charging | A rented server: costs money and upkeep. A ready-made service for live data: the rules would have to run in a browser |
| The language of the service | Plain JavaScript | The rules are in it, and the same files are used (ADR-006) | TypeScript: another tool and a build step |
| Storage | The storage that belongs to each Durable Object | It is the only kind on the free plan, and the game is stored next to the program | A separate database: more to set up, and slower |
| The connection | WebSockets that let the program sleep in between | The service can tell pages something by itself, and a sleeping game costs nothing | Asking again every second: about 33 times more requests |
| Random secrets and scrambling | What browsers and Cloudflare have built in | No package, and made for this | Our own random numbers, which are made to be repeatable and so can be guessed |
| Saving the pass | The browser's own storage | It survives a closed page, and is not sent along by itself | Cookies: they would be sent with every request |
| Tests of the logic | Node's own test runner, as now | No package | A test framework |

## Requirements

| ID | Requirement | Pass when |
|---|---|---|
| NFR91.2 | No package is added without the owner's yes. | A test finds no package file or folder in the project, apart from what the owner approved. |
| NFR91.3 | A tool that only helps to publish or test the service is not part of the page or the service, and playing never needs it. | The page opens from disk on a computer without any tools. |
| NFR90.1 | The lobby, alerts, controls and messages meet the checks of Increments 8 and 9: contrast of 4.5 to 1, readable text sizes, keyboard and screen reader, and no movement for people who switched that off. | The same tests run on the new parts, in all three themes, at 940 and 1280 pixels wide. |
| NFR90.2 | The alert, the countdown and the connection messages are each read out once, and never take the focus. | A test, and one try with a screen reader's text. |
| NFR90.3 | It works in the current versions of Chrome, Edge, Firefox and Safari. | Tried in Chrome or Edge and in Firefox. Safari needs a Mac, so it is checked against the documentation and said openly. |
| NFR93.1 | The owner tries it before the public page changes, with one facilitator and two players, and with at least one of them on a second computer. The trial uses the real service, and a page that is not announced or that runs on the owner's computer. | The three questions of NFR93 are asked and the answers written down. Infrastructure Design says how the trial page is reached. |
| NFR93.2 | A helper script can fill a game with up to 12 pretend players, so that the owner can see a full game alone. | It uses the same messages as a page, and is not part of the page. |

## Open, for the owner

These are asked at Infrastructure Design, when it is clear what each one is for:

1. May Cloudflare's own command-line tool be used to publish the service? It has to be installed, and is never part of the game.
2. May the same tool, or another one, run the service on this computer for testing?

Without a yes to the first, the service can be put online by hand in Cloudflare's website. Without a yes to the second, real connections can only be tested on the published service, before the public page uses it.
