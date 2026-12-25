# Design mapping

The game has no component library, only `css/styles.css`. New parts reuse it where they can.

| New part | Reuses | New |
|---|---|---|
| Review and results screens | `.panel`, `.panel-wide` | A smaller top margin |
| Figures | `.results`, `.explain` | Shading for the round just played, softer text for earlier ones |
| Reason box | The look of `.intro-reason` | Larger text |
| Waiting cards in a pile-up | `.card`, `.card-ready` | One line per card: number left, reason right |
| Buttons | `.button`, `.button-main` | Nothing |
| Flow chart | Nothing | Drawn as SVG in the page, with no library |

## New colours, for the chart only

| Band | Colour | Contrast on white |
|---|---|---|
| Done | `#1762a5` | 6.3 to 1 |
| Being worked on | `#3f97dd` | 3.1 to 1 |
| Waiting | `#b87a00` with `#f3d08a` stripes, like waiting cards on the board | 3.6 to 1 for the darker stripe |

The three main colours passed a check for the common kinds of colour blindness. Changing the game's own colours stays in the backlog.
