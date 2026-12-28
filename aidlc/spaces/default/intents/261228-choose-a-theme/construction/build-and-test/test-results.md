# Test results: Increment 9

## Build

No build step. All seven scripts pass `node --check`.

## Automated tests (Node)

Command: the second one in `../code-generation/unit-test-instructions.md`, which names all test files. It was run as `node --test`, which finds the same files.

**685 tests: 685 passed, 0 failed, 0 skipped.** No coverage floor applies.

## Changed after the owner played

Other theme titles, five other characters, and outlines behind the start screen (FR41.9). See "Owner's play-through".

- Tests were changed or added first. They failed, and pass since the change. Six are new.
- The browser checks below that depend on the looks were run again after it.

## Changed after the approval of the build

The owner approved the build and asked for R-02 to be fixed. After a change of only the theme during a game, the board said "Names corrected". Now it says "The theme changed. The game goes on where it was."

- One test was changed and two were added. The changed one and one of the new ones failed first, and pass since the fix in `js/view.js` and `js/page.js`.
- When someone also types another name, the message is still "Names corrected".
- The new message still takes the place of the one before it, because that one may have an old name in it.
- After choosing only another character, the message is "Names corrected", because the name changed with it.

## Checked in a real browser

In Microsoft Edge without a window, with `index.html` opened from disk:

- **48 games of three rounds:** each theme, with 2, 4, 7 and 12 people, at 940 and 1280 pixels wide, with full forms and with typed names of 14 characters. No card leaves its column and nothing scrolls sideways. Only a name of 14 letters M or W does not fit in its box.
- **Another theme during a game:** a review, its timer, the comparison and a try stay as they were. The new message shows in all three themes.
- **Start screen:** in each theme at 940, 1280 and 1920 pixels wide, the outlines lie behind the panel, make nothing scroll sideways, and are gone on the next screens.
- **Contrast:** no text below 4.5 to 1 and no mark below 3 to 1.
- **Moving parts:** coins that fall and points that come off a card were looked at in pictures of all three themes, and stand out. This was before the new looks, which do not touch them.
- No errors, and nothing was loaded from anywhere else.

Choosing with the keyboard only and dragging were checked in Code Generation, before the fix. Neither the fix nor the new looks touch them.

**Not checked:** a real screen reader, zooming in to 200%, phones, other browsers than Edge, and windows lower than 640 pixels.

## Owner's play-through

**2026-12-28.** Played before the new looks.

| Question | Answer |
|---|---|
| Would you open it in front of any class? | "Yes. Although I'm not sure I like the theme titles as they are. Feel free to suggest alternates." |
| Are the characters easy to tell apart, and respectful? | "Yes, although something about leo and noor appear odd at first. Something about the colors and shape of the characters. Tess could probably also use a different hairstyle. While we're at it I'm not a fan of the gnome or dwarf. Either pick a different fantasy class altogether or change the image." |
| Does each theme feel like itself, and is everything easy to read? | "We could probably add a bit of whimsy to the starting page." With outlines over the background: briefcases and coffee cups, leaves and acorns, compasses and dragons. |
| Did anything look wrong? | "Nothing particular" |

The owner then saw drafts of all of this: "looks great, go for it using your picks".
