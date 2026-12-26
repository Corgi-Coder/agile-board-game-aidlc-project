# Design mapping

The game has no component library, only `css/styles.css`. Every colour gets a name in one place there (FR23.2).

## Colours

| Name | Today | New | Used for |
|---|---|---|---|
| `--ink` | `#1d2733` | `#261c4d` | Text |
| `--ink-soft` | `#46535f` | `#574d7d` | Less important text |
| `--page` | `#eef1f4` | `#f4f1ff` | Page |
| `--line` | `#c3ccd5` | `#cfc4f3` | Thin lines |
| `--main`, `--main-dark`, `--main-pale` | Blues | `#5a3cc4`, `#43299f`, `#e9e2ff` | Buttons, the person being played |
| `--dark` (new) | Was the text colour | `#3f2b8c` | Top bar |
| `--label` (new) | Was the text colour | `#261c4d` | Tags and "Urgent card": almost black, because purple means that something can be clicked |
| `--column` (new) | `#dde3e9` | `#e2daf9` | Columns |
| `--card-line` (new) | `#8795a3`, `#9aa7b3` | `#8573bd` | Edge of a card, line in a column |
| `--waiting`, `--waiting-stripe`, `--waiting-line` | Sand | `#fff3d6`, `#ffe5b0`, `#955500` | Waiting cards |
| `--refused`, `--refused-pale` | `#a3281f`, `#fdecea` | `#b3203f`, `#ffe9ee` | Problems, refusals, losses |
| `--rework` | `#6b3a99` | `#0b6e68` | Rework. Teal, because purple is now everywhere |
| `--allowed`, `--allowed-pale` (new) | `#1b7a3d`, `#dcefe2` | `#1b7a3d`, `#d9f2e0` | Where a card can go |
| `--hit` (new) | `#ffd9d4` | `#ffcfd8` | A card being worked on in the simulation |
| `--coin`, `--coin-light`, `--coin-dark` | Gold | Unchanged | Coins |
| `--coin-lost` | `#d3d8de` | `#d8d4e4` | The empty part of a coin |
| `--band-done` | `#1762a5` | `#4226a4` | Chart |
| `--band-doing` | `#3f97dd` | `#9b7fe6` | Chart |
| `--band-waiting`, `--band-waiting-pale` | `#b87a00`, `#f3d08a` | `#b87a00`, `#ffdf9a` | Chart |

The colours inside the animals, the mug and the sweat belong to the drawings, and are kept with them, not in this list (FR23.2). The red ring of a stressed face uses `--refused`.

## Parts

| Part | Reuses | New |
|---|---|---|
| Face | The way charts are drawn, as SVG shapes made by the page | The shapes of eight animals and three moods, in a file of their own |
| Person | `.person` | Four lines instead of three |
| Name on a card | `.card-line` | Room for the face before the name |
| "Needs card 3" on the top edge | `.card-tag` | Also for cards in "Doing" |
