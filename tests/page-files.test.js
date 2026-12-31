'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const SCRIPTS = ['js/engine.js', 'js/view.js', 'js/timer.js', 'js/faces.js', 'js/outlines.js', 'js/themes.js', 'js/screens.js', 'js/page.js'];
const ONLINE_SCRIPTS = ['js/messages.js', 'js/online-address.js', 'js/online-words.js', 'js/service-link.js', 'js/results-sheet.js', 'js/online-page.js', 'js/entrance.js'];
const PAGE_CODE = ['js/page.js', 'js/screens.js'].map(read).join('\n'); // The drawing is in the second one. (ADR-004)

test('NFR6 the page loads only local classic scripts, in the order they need each other', () => {
  const tags = read('index.html').match(/<script\b[^>]*>/g);
  assert.deepEqual(tags, [...SCRIPTS, ...ONLINE_SCRIPTS].map((file) => `<script src="${file}">`));
});

test('NFR6 NFR21 the page loads one local style sheet, and nothing comes from the internet', () => {
  const html = read('index.html');
  assert.deepEqual(html.match(/<link\b[^>]*>/g), ['<link rel="stylesheet" href="css/styles.css">']);
  const credit = '<a href="https://www.linkedin.com/in/marzden/" target="_blank" rel="noopener noreferrer">'; // Only opens with a click.
  const preview = '<meta property="og:image" content="https://corgi-coder.github.io/wiplash/images/preview.png">'; // Only for shared links.
  const everything = [html.replace(credit, '').replace(preview, ''), read('css/styles.css'), ...SCRIPTS.map(read)].join('\n');
  assert.doesNotMatch(everything, /https?:|\/\/[a-z0-9-]+\.[a-z]|@import|\burl\((?!#)/i); // url(#...) points inside the page.
  assert.doesNotMatch(everything, /\bfetch\(|XMLHttpRequest|WebSocket|\bimport[\s(]|^export /m);
});

test('FR42.1 the drawing makes no moves and starts no game: it only shows, and reports what was clicked', () => {
  const screens = read('js/screens.js');
  const moves = ['workOn', 'takeCard', 'pass', 'changeLimits', 'startRound', 'startNextRound', 'startDay', 'endDay', 'endDayOfGame', 'newGame', 'correctNames',
    'nextAutomaticAction', 'playAutomatically', 'handOutCards'];
  for (const move of moves) assert.doesNotMatch(screens, new RegExp(`engine\\.${move}\\b`), move);
  assert.doesNotMatch(screens, /Math\.random|\bonline\b/i); // It does not know which kind of game it shows.
  assert.match(screens, /window\.BoardGameScreens = /);
});

test('NFR6 text goes into the page as plain text, never as HTML', () => {
  const scripts = SCRIPTS.map(read).join('\n');
  assert.doesNotMatch(scripts, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|createContextualFragment|DOMParser/);
  assert.match(PAGE_CODE, /\.textContent = /);
});

test('NFR6 every button in the page has a data-testid', () => {
  const buttons = read('index.html').match(/<button\b[^>]*>/g) || [];
  assert.ok(buttons.length > 0);
  for (const button of buttons) assert.match(button, /data-testid="[a-z-]+"/);
});

test('NFR11 every url(#...) in the game points to something that is in the page itself', () => {
  const html = read('index.html');
  const links = [html, ...SCRIPTS.map(read)].join('\n').match(/\burl\(#[^)]*\)/g) || [];
  assert.ok(links.length > 0);
  for (const link of links) assert.ok(html.includes(`id="${link.slice('url(#'.length, -1)}"`), link);
});

// The declarations of the first rule for exactly this selector, and where it starts.
function readRule(selector) {
  const css = read('css/styles.css').replaceAll('\r\n', '\n');
  const start = css.indexOf(`\n${selector} {`);
  assert.ok(start >= 0, `${selector} has no rule`);
  return { text: css.slice(start, css.indexOf('}', start)), start };
}

test('NFR23 a waiting card, a problem and rework each have their own kind of edge, not only a colour', () => {
  assert.match(readRule('.card-ready').text, /border: 2px dashed /);
  assert.match(readRule('.card-problem').text, /border: 3px solid /);
  assert.match(readRule('.card-rework').text, /border: 4px double /);
  // Later rules win, and a card that can be worked on also has an edge of its own.
  for (const selector of ['.card-problem', '.card-rework']) {
    assert.ok(readRule(selector).start > readRule('.card-workable').start, selector);
  }
});

test('FR18.1 NFR23 the tag sits on the top edge of a card, where it adds no height', () => {
  assert.match(readRule('.card-tag').text, /position: absolute;/);
  assert.match(readRule('.card-tag').text, /top: -/);
});

test('FR18.1 FR18.9 the page shows the tag, the look of the trouble and the news of the round', () => {
  const page = PAGE_CODE;
  assert.match(page, /className: 'card-tag', text: tag/);
  assert.match(page, /card-\$\{trouble\}/);
  assert.match(page, /className: 'intro-news', text: news/);
});

// The part of the page that belongs to one screen.
function readScreen(id) {
  const [screen] = read('index.html').match(new RegExp(`<section id="${id}"[\\s\\S]*?</section>`)) || [''];
  return screen;
}

function assertInOrder(screen, ids) {
  const places = ids.map((id) => screen.indexOf(` id="${id}"`));
  ids.forEach((id, index) => assert.ok(places[index] >= 0, `${id} is missing`));
  assert.deepEqual([...places].sort((first, second) => first - second), places);
}

test('FR9.1 FR9.4 FR35.1 FR38 the review has its timer, question and guess, then its key figures and pile-up, then the details, then the buttons, then the questions', () => {
  assertInOrder(readScreen('review-screen'), [
    'review-title', 'review-timer', 'review-question', 'review-guess', 'review-limits', 'show-results',
    'review-results', 'review-results-title', 'review-body', 'review-pile-up', 'review-more', 'review-more-body', 'review-legend', 'review-chart',
    'toggle-questions', 'leave-review', 'questions',
  ]);
});

test('FR38.2 on both screens the details are a closed fold, and only they hold the other figures and the charts', () => {
  for (const [id, inside] of [['review', ['review-more-body', 'review-chart']], ['results', ['results-more-body', 'results-pile-ups', 'results-charts']]]) {
    const [fold] = readScreen(`${id}-screen`).match(/<details\b[\s\S]*?<\/details>/) || [''];
    assert.match(fold, new RegExp(`^<details id="${id}-more" [^>]*data-testid="${id}-more">\\s*<summary[^>]*>More details</summary>`));
    for (const part of inside) assert.ok(fold.includes(` id="${part}"`), part);
    for (const part of [`${id}-body"`, 'review-pile-up"', 'tries-body"']) assert.ok(!fold.includes(` id="${part}`), part);
  }
});

test('FR9.4 the questions start hidden, and their button says whether they are open', () => {
  const screen = readScreen('review-screen');
  const [button] = screen.match(/<button\b[^>]*id="toggle-questions"[^>]*>/) || [''];
  assert.match(button, /aria-expanded="false"/);
  assert.match(button, /aria-controls="questions"/);
  assert.match(screen, /<div id="questions"[^>]* hidden>/);
  assert.match(PAGE_CODE, /setAttribute\('aria-expanded', /);
});

test('FR12.4 FR38 the results screen has the headline first, then the key figures and "What if?", then the details', () => {
  assertInOrder(readScreen('results-screen'), [
    'results-title', 'results-headline', 'results-reason', 'results-note', 'results-loss', 'results-body', 'results-limits',
    'what-if-title', 'try-limits', 'try-these-limits', 'try-message', 'tries-head', 'tries-body', 'try-result', 'results-more', 'results-more-body', 'results-pile-ups', 'results-legend', 'results-charts', 'play-again',
  ]);
});

test('FR28.1 FR30.1 the choices come after "How to play" and just above "Start the round": the limits, the guess, and what is missing', () => {
  const screen = readScreen('intro-screen');
  assertInOrder(screen, ['intro-text', 'choose-limits', 'intro-hint', 'intro-limits', 'make-guess', 'guess-more', 'guess-same', 'guess-less', 'intro-message', 'start-round']);
  assert.ok(screen.indexOf('How to play') < screen.indexOf('id="choose-limits"'));
  assert.match(screen, />Choose your limits</);
  assert.match(screen, />Make a guess</);
  assert.doesNotMatch(screen, /intro-reason|Why these limits/);
});

test('FR30.1 FR30.3 NFR56 the guess is one group of three labelled choices, and says what "About the same" means', () => {
  const screen = readScreen('intro-screen');
  assert.match(screen, /<fieldset [^>]*data-testid="guess"[^>]*>\s*<legend[^>]*>How much value will the team deliver, compared with last round\?<\/legend>/);
  for (const [guess, label] of [['more', 'More'], ['same', 'About the same'], ['less', 'Less']]) {
    assert.ok(screen.includes(`<input type="radio" id="guess-${guess}" name="guess" data-testid="guess-${guess}">`), guess);
    assert.ok(screen.includes(`<label for="guess-${guess}">${label}</label>`), label);
  }
  assert.ok(screen.includes('About the same means a difference of 2 coins or less.'));
});

test('FR29.1 FR29.2 the button for the limits is in the top bar, left of "New game", and starts hidden', () => {
  const [bar] = read('index.html').match(/<header class="top-bar">[\s\S]*?<\/header>/);
  assertInOrder(bar, ['day-loss', 'change-limits', 'new-game']);
  assert.match(bar, /<button [^>]*id="change-limits"[^>]* hidden>/);
});

test('FR29.1 NFR56 the window is a dialog with a title, the lists, what to know, and two buttons', () => {
  const [dialog] = read('index.html').match(/<dialog\b[\s\S]*?<\/dialog>/) || [''];
  assert.match(dialog, /^<dialog id="limits-window" [^>]*aria-labelledby="limits-window-title"/);
  assertInOrder(dialog, ['limits-window-title', 'window-limits', 'confirm-limits', 'cancel-limits']);
  assert.match(dialog, />Change the limits</);
  assert.ok(dialog.includes('You can do this once. Cards that are already in a column stay there.'));
  assert.match(PAGE_CODE, /\.showModal\(\)/); // Which also blocks the page behind it.
});

test('FR31.1 FR31.5 FR31.7 "What if?" says that the simulation plays every row, and announces a try in one place', () => {
  const screen = readScreen('results-screen');
  assert.match(screen, />What if you had chosen other limits\?</);
  assert.ok(screen.includes('The simulation plays every row below by itself, so your own result above can differ. The first try of any limits uses your cards. Try the same limits again to use new ones.'));
  assert.match(screen, /<button [^>]*id="try-these-limits"[^>]*>Try these limits</);
  assert.match(screen, /<p id="try-result" class="visually-hidden" aria-live="polite"/);
});

test('NFR55 nothing on the page is a form, so nothing can load it again', () => {
  assert.doesNotMatch(read('index.html'), /<form\b/);
});

test('FR3.11 the simulation is one labelled slider with a stop for every speed, and starts off', () => {
  const html = read('index.html');
  const [slider] = html.match(/<input\b[^>]*data-testid="simulation"[^>]*>/) || [''];
  const { SIMULATION_SPEEDS } = require('../js/view.js');
  for (const part of ['type="range"', 'min="0"', `max="${SIMULATION_SPEEDS.length - 1}"`, 'step="1"', 'value="0"']) {
    assert.ok(slider.includes(part), part);
  }
  assert.match(html, /<label for="simulation">/);
});

test('FR22.1 NFR31 the coins sit on the top right edge of a card, where they add no height', () => {
  const { text } = readRule('.card-coins');
  assert.match(text, /position: absolute;/);
  assert.match(text, /top: -/);
  assert.match(text, /right: /);
});

test('FR22.1 FR22.2 NFR32 a coin has an edge and the urgent card a dark band, so neither needs colour', () => {
  assert.match(readRule('.coin').text, /border: [\d.]+px solid var\(--coin-dark\);/);
  const band = readRule('.card-urgent .card-title').text;
  assert.match(band, /background: var\(--label\);/);
  assert.match(band, /color: #ffffff;/);
});

test('FR22.2 the urgent card takes the full width in the backlog and in Done', () => {
  assert.match(readRule('.card-backlog.card-urgent, .card-done.card-urgent').text, /grid-column: 1 \/ -1;/);
});

test('FR22.1 the number that pops off a card stays to the left of the coins', () => {
  const [, right] = readRule('.hit').text.match(/right: (\d+)px;/);
  assert.ok(Number(right) >= 45, `${right}px`); // Three coins, or an amount and its coin.
});

test('FR18.1 FR22.1 on a card with a tag, the coins move together and the tag starts at the edge, so three coins fit', () => {
  assert.match(readRule('.card-tagged .card-tag').text, /left: 1px;\s+padding: 0 3px;/);
  assert.match(readRule('.card-tagged .card-coins').text, /right: 1px;\s+gap: 0;/);
  assert.match(readRule('.card-tagged .coin + .coin').text, /margin-left: -\dpx;/);
});

test('FR18.1 the number that pops off a card stays above the tag, also above the higher tag of rework', () => {
  const topOf = (selector) => Number(readRule(selector).text.match(/top: (-?\d+)px;/)[1]);
  const height = Number(readRule('.hit').text.match(/font-size: (\d+)px;/)[1]);
  assert.ok(topOf('.card-tagged .hit') + height <= topOf('.card-tag'));
  assert.ok(topOf('.card-rework.card-tagged .hit') + height <= topOf('.card-rework .card-tag'));
});

test('FR22.13 a falling coin keeps its own place above the page, and clicks go through it', () => {
  assert.match(readRule('.falling-coins .coin').text, /position: absolute;/); // Stronger than the place of a coin on a card.
  assert.match(readRule('.falling-coins').text, /position: fixed;[^}]*pointer-events: none;/);
});

test('FR22.1 the coins and tags on the first card of a list stay clear of the heading above it', () => {
  assert.match(readRule('.cards').text, /padding-top: 7px;/);
});

// ---- The colours ----

// The rules at the top of the style sheet: every colour, with the values of Professional, and then for each other
// theme those that it changes. (FR41.4)
const [ROOT_RULE, NATURE_RULE, ADVENTURE_RULE] = [':root', ':root[data-theme="nature"]', ':root[data-theme="adventure"]']
  .map((selector) => `${readRule(selector).text.slice(1)}}`);
const coloursOf = (rule) => Object.fromEntries([...rule.matchAll(/--([a-z-]+): (#[0-9a-f]{6});/g)].map(([, name, value]) => [name, value]));
const COLOURS = coloursOf(ROOT_RULE);
const WHITE = '#ffffff';

// The approved colours. Those that mean something are the same in every theme, from design-system-mapping.md.
const FIXED = {
  surface: WHITE, waiting: '#fff3d6', 'waiting-stripe': '#ffe5b0', 'waiting-line': '#955500',
  allowed: '#1b7a3d', 'allowed-pale': '#d9f2e0', refused: '#b3203f', 'refused-pale': '#ffe9ee',
  rework: '#0b6e68', hit: '#ffcfd8',
  coin: '#f7b718', 'coin-light': '#ffd964', 'coin-dark': '#8a5200',
  'band-waiting': '#b87a00', 'band-waiting-pale': '#ffdf9a',
};

// The 14 that follow the theme, from entities.md of Increment 9. Those of Adventure are the ones from before.
const BY_THEME = {
  professional: {
    ink: '#12283f', 'ink-soft': '#45596e', page: '#f7fbff', line: '#c3def3',
    main: '#1a6fb5', 'main-dark': '#135a96', 'main-pale': '#e6f3fd', dark: '#1f74ba', label: '#12283f',
    column: '#e1f0fb', 'card-line': '#5f8db3', 'coin-lost': '#d3dbe2', 'band-done': '#123f73', 'band-doing': '#5b96cc',
  },
  nature: {
    ink: '#25301a', 'ink-soft': '#505d40', page: '#f6f8ec', line: '#ccd9ac',
    main: '#36501a', 'main-dark': '#263b10', 'main-pale': '#e8f0d0', dark: '#2f4716', label: '#25301a',
    column: '#e4ebc6', 'card-line': '#75883f', 'coin-lost': '#d9dccf', 'band-done': '#2f4716', 'band-doing': '#7f9b38',
  },
  adventure: {
    ink: '#261c4d', 'ink-soft': '#574d7d', page: '#f4f1ff', line: '#cfc4f3',
    main: '#5a3cc4', 'main-dark': '#43299f', 'main-pale': '#e9e2ff', dark: '#3f2b8c', label: '#261c4d',
    column: '#e2daf9', 'card-line': '#8573bd', 'coin-lost': '#d8d4e4', 'band-done': '#4226a4', 'band-doing': '#9b7fe6',
  },
};

// Those of Increment 4 that were replaced, with a name or without one.
const REPLACED = [
  '#1d2733', '#46535f', '#eef1f4', '#c3ccd5', '#1f5f8b', '#17486a', '#e3eff8', '#fdf3dc', '#f8e6bd', '#96690a', '#a3281f',
  '#fdecea', '#6b3a99', '#d3d8de', '#1762a5', '#3f97dd', '#f3d08a', '#dde3e9', '#dcefe2', '#9aa7b3', '#8795a3', '#ffd9d4',
];

test('FR23.1 FR23.4 FR39.2 the game has exactly the approved colours, at first those of Professional, and the coins keep their gold', () => {
  assert.deepEqual(COLOURS, { ...FIXED, ...BY_THEME.professional });
});

test('FR41.4 FR41.5 another theme changes exactly the 14 colours that follow it, and none that mean something', () => {
  for (const [id, rule] of [['nature', NATURE_RULE], ['adventure', ADVENTURE_RULE]]) {
    assert.deepEqual(coloursOf(rule), BY_THEME[id], id);
    assert.equal(rule.match(/[\w-]+:(?= )/g).length, 14, id); // No size, font or anything else.
  }
  for (const colours of Object.values(BY_THEME)) assert.deepEqual(Object.keys(colours).sort(), Object.keys(BY_THEME.adventure).sort());
  assert.deepEqual(require('../js/themes.js').THEMES.map(({ id }) => id), Object.keys(BY_THEME));
  assert.equal(read('css/styles.css').match(/data-theme/g).length, 2); // Nothing but these colours depends on the theme.
});

test('FR23.2 every colour but white is named in one place, and every name is used', () => {
  const css = read('css/styles.css').replaceAll('\r\n', '\n');
  const rules = [ROOT_RULE, NATURE_RULE, ADVENTURE_RULE].reduce((left, rule) => left.replace(rule, ''), css);
  const elsewhere = [rules, read('index.html'), ...SCRIPTS.filter((file) => file !== 'js/faces.js').map(read)].join('\n');
  assert.deepEqual([...new Set(elsewhere.match(/(?<!&)#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b(?!-)/gi))], [WHITE]); // #face-circle is no colour.
  assert.doesNotMatch(elsewhere, /\b(?:rgb|hsl|hwb|lab|lch|color)a?\(/);
  assert.doesNotMatch(rules, /(?:color|background|border[a-z-]*|fill|stroke|outline): [^;]*\b(?:black|white|red|green|blue|gr[ae]y|gold|purple|orange|yellow|teal|pink)\b(?!-)/);
  const used = new Set([...rules.matchAll(/var\(--([a-z-]+)/g)].map(([, name]) => name));
  for (const name of Object.keys(COLOURS)) assert.ok(used.has(name), `--${name} is never used`);
  const setByPage = ['lost', 'wait', 'action-time'];
  for (const name of used) assert.ok(name in COLOURS || setByPage.includes(name), `--${name} has no value`);
});

test('FR23.2 none of the replaced colours is left', () => {
  const everything = ['css/styles.css', 'index.html', ...SCRIPTS].map(read).join('\n').toLowerCase();
  for (const colour of REPLACED) assert.ok(!everything.includes(colour), colour);
});

test('FR23.3 tags and the urgent card have almost black labels, and the top bar has the dark colour of the theme', () => {
  assert.match(readRule('.card-tag').text, /background: var\(--label\);/);
  assert.match(readRule('.card-urgent .card-title').text, /background: var\(--label\);/);
  assert.match(readRule('.top-bar').text, /background: var\(--dark\);/);
});

test('FR23.3 FR23.5 waiting cards and the waiting band of the chart keep their stripes', () => {
  assert.match(readRule('.card-ready').text, /repeating-linear-gradient\(135deg, var\(--waiting\) 0 8px, var\(--waiting-stripe\) 8px 16px\)/);
  assert.match(read('index.html'), /<pattern id="waiting-stripes"[^>]*>\s*<rect class="stripe-dark"[^>]*>\s*<rect class="stripe-pale"/);
  assert.match(readRule('.stripe-dark').text, /fill: var\(--band-waiting\);/);
  assert.match(readRule('.stripe-pale').text, /fill: var\(--band-waiting-pale\);/);
});

test('FR23.4 a coin keeps its ring and its bar', () => {
  const { text } = readRule('.coin');
  assert.match(text, /linear-gradient\(var\(--coin-dark\), var\(--coin-dark\)\) center \/ 2px 5px no-repeat/);
  assert.match(text, /radial-gradient\(circle, var\(--coin-light\) 3\.2px, var\(--coin\) 3\.8px\)/);
});

// How bright a colour is, and the contrast of two, as in the web's accessibility guidelines.
function brightnessOf(colour) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const part = parseInt(colour.slice(start, start + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastOf(first, second) {
  const [light, dark] = [first, second].map(brightnessOf).sort((one, other) => other - one);
  return (light + 0.05) / (dark + 0.05);
}

// Each colour with everything it is seen on, in every theme. (NFR72)
function assertContrast(pairs, atLeast) {
  for (const [theme, rule] of [['professional', ''], ['nature', NATURE_RULE], ['adventure', ADVENTURE_RULE]]) {
    const colours = { ...COLOURS, ...coloursOf(rule) };
    for (const [name, backgrounds] of Object.entries(pairs)) {
      for (const background of backgrounds) {
        const contrast = contrastOf(colours[name], colours[background]);
        assert.ok(contrast >= atLeast, `${theme}, ${name} on ${background}: ${contrast.toFixed(2)}`);
      }
    }
  }
}

test('NFR37 NFR72 text has a contrast of at least 4.5 to 1 on everything it is written on', () => {
  assertContrast({
    ink: ['page', 'surface', 'main-pale', 'column', 'coin-lost', 'allowed-pale', 'waiting', 'waiting-stripe', 'refused-pale', 'hit'],
    'ink-soft': ['page', 'surface', 'main-pale', 'column', 'coin-lost', 'allowed-pale', 'waiting', 'waiting-stripe', 'refused-pale', 'hit'],
    main: ['surface'],
    'main-dark': ['surface', 'main-pale'],
    refused: ['surface', 'refused-pale'],
    surface: ['main', 'main-dark', 'dark', 'label', 'ink', 'refused'], // White text.
  }, 4.5);
});

test('NFR37 NFR72 edges and marks that mean something have a contrast of at least 3 to 1', () => {
  assertContrast({
    'card-line': ['column', 'surface'],
    'waiting-line': ['column', 'waiting', 'waiting-stripe', 'surface'],
    refused: ['column', 'refused-pale', 'surface'],
    rework: ['column', 'surface'],
    main: ['column', 'surface'],
    'main-dark': ['column', 'page', 'main-pale'],
    allowed: ['column', 'allowed-pale', 'surface'],
    'coin-dark': ['surface', 'column', 'coin', 'coin-light', 'coin-lost'],
    'band-done': ['surface'],
    'band-doing': ['surface'],
    'band-waiting': ['surface'],
    ink: ['page', 'column'], // Where the focus is.
    surface: ['dark'],
  }, 3);
});

// ---- The faces ----

test('FR24.4 every face is cut to the same circle, which is as big as the drawing', () => {
  const [, id] = PAGE_CODE.match(/'clip-path': 'url\(#([a-z-]+)\)'/) || [];
  assert.match(read('index.html'), new RegExp(`<clipPath id="${id}">\\s*<circle cx="32" cy="32" r="32"/>\\s*</clipPath>`));
});

test('FR25.6 "How to play" explains the three moods in one line', () => {
  assert.ok(readScreen('intro-screen').includes(
    '<li>Each face shows how someone is doing: happy, stressed from switching between cards, or relaxed with a coffee when no useful work is left.</li>',
  ));
});

test('FR27.5 "How to play" says right after the line about the faces that stressed people make more mistakes', () => {
  assert.match(readScreen('intro-screen').replaceAll('\r\n', '\n'),
    /<li>Each face shows .+? when no useful work is left\.<\/li>\n +<li>Stressed people make more mistakes\.<\/li>\n/);
});

test('NFR38 no face moves by itself', () => {
  const rules = read('css/styles.css').match(/[^{}]+\{[^{}]*\}/g);
  const ofFaces = rules.filter((rule) => /\.(face|card-person|person)\b/.test(rule.split('{')[0]));
  assert.ok(ofFaces.length >= 5);
  for (const rule of ofFaces) assert.doesNotMatch(rule, /animation|transition/);
  assert.doesNotMatch(['index.html', ...SCRIPTS].map(read).join('\n'), /<animate|<set\b|animateTransform|animateMotion/);
});

test('NFR36 a small face is held by its name and adds no height to the card', () => {
  assert.match(readRule('.card-person').text, /position: relative;/);
  assert.match(readRule('.face-small').text, /position: absolute;/);
});

// ---- A team of any size ----

test('FR33.1 FR33.6 FR39.1 the setup has the themes, its number, the boxes and the buttons in this order, and only it is open at first', () => {
  const screen = readScreen('setup-screen');
  assertInOrder(screen, ['themes', 'setup-title', 'team-size', 'team-names', 'character-news', 'setup-note', 'back-to-game', 'start-game']);
  assert.match(screen, />Who is playing\?</);
  assert.ok(screen.includes('Pick the number of people and give them names. The game picks the roles.'));
  assert.doesNotMatch(screen.match(/<section [^>]*>/)[0], / hidden/);
  for (const id of ['intro-screen', 'board-screen', 'review-screen', 'results-screen']) {
    assert.match(readScreen(id).match(/<section [^>]*>/)[0], / hidden>/, id);
  }
});

test('NFR67 every new list, box and button has a label and a data-testid', () => {
  const html = read('index.html');
  for (const [id, label] of [['team-size', 'Number of people'], ['timer-minutes', 'Discussion time']]) {
    assert.match(html, new RegExp(`<label for="${id}">${label}</label>`));
    assert.match(html, new RegExp(`<select id="${id}"[^>]* data-testid="${id}"`));
  }
  for (const id of ['back-to-game', 'start-game', 'show-results', 'timer-main', 'timer-reset']) {
    assert.match(html, new RegExp(`<button type="button" id="${id}"[^>]* data-testid="${id}"`), id);
  }
  assert.match(html, /<div id="team-names"[^>]* role="group" aria-labelledby="setup-title"/);
});

test('FR40.9 nothing is left of the check and the message for a double name', () => {
  assert.doesNotMatch(['index.html', 'css/styles.css', ...SCRIPTS].map(read).join('\n'), /setup-message|same-name|whyNotTeam|DoubleName|are called/);
});

test('FR39.1 FR40.3 NFR74 the themes are a named group, and what changed is said in a hidden line', () => {
  const screen = readScreen('setup-screen');
  assert.match(screen, /<div id="themes"[^>]* role="group" aria-label="Theme" data-testid="themes">/);
  assert.match(screen, /<p id="character-news" class="visually-hidden" aria-live="polite" data-testid="character-news">/);
});

test('FR41.9 the outlines are only on the start screen, behind it, in the colour of lines, and not read aloud', () => {
  const html = read('index.html');
  const [svg] = html.match(/<svg class="outlines"[\s\S]*?<\/svg>/);
  assert.equal(html.split('class="outlines"').length, 2);
  const start = html.indexOf('id="setup-screen"');
  assert.ok(html.indexOf(svg) > start && html.indexOf(svg) < html.indexOf('</section>', start));
  assert.match(svg, /^<svg class="outlines" aria-hidden="true"/);
  assert.match(svg, /<g id="outlines">/);
  const css = read('css/styles.css');
  const [, layer] = css.match(/^\.outlines \{([^}]*)\}/m);
  for (const line of ['position: fixed;', 'z-index: -1;', 'pointer-events: none;']) assert.ok(layer.includes(line), line);
  const [, lines] = css.match(/^#outlines \{([^}]*)\}/m);
  for (const line of ['fill: none;', 'stroke: var(--line);']) assert.ok(lines.includes(line), line);
});

test('FR40.3 NFR74 the window with characters is a dialog with a title, a line, the characters and "Close"', () => {
  const [dialog] = read('index.html').match(/<dialog id="character-window"[\s\S]*?<\/dialog>/) || [''];
  assert.match(dialog, /^<dialog [^>]*aria-labelledby="character-window-title" data-testid="character-window">/);
  assertInOrder(dialog, ['character-window-title', 'character-choices', 'close-characters']);
  assert.ok(dialog.includes('More than one person can have the same one.'));
  assert.match(dialog, /<div id="character-choices"[^>]* role="group" aria-labelledby="character-window-title"/);
  assert.match(dialog, /<button type="button" id="close-characters"[^>]* data-testid="close-characters">Close</);
});

test('FR41.6 a column where a card can go has a solid green edge inside it, which takes no room and stays below the pointer', () => {
  const { text, start } = readRule('.column-can-drop');
  assert.match(text, /outline: 3px solid var\(--allowed\);/);
  assert.match(text, /outline-offset: -3px;/);
  assert.match(text, /border-color: var\(--allowed\);/);
  assert.match(text, /background: var\(--allowed-pale\);/);
  assert.doesNotMatch(text, /dashed|border(?:-width)?: \d/);
  assert.ok(start > readRule('.column-drop-target').start); // Later rules win, also below the pointer.
});

test('NFR73 a long name takes two lines rather than leave its card, in a window of any width', () => {
  const rules = [...read('css/styles.css').matchAll(/\n *\.card-person \{([^}]*)\}/g)].map(([, rule]) => rule);
  assert.ok(rules.some((rule) => /overflow-wrap: anywhere;/.test(rule)));
  for (const rule of rules) assert.doesNotMatch(rule, /nowrap/);
});

test('NFR77 nothing of a theme or a character needs anything but the page itself', () => {
  assert.doesNotMatch(read('js/themes.js'), /document|require\(|BoardGame(?!Themes)/);
  assert.doesNotMatch(read('index.html'), /<img\b|<iframe\b/);
});

test('FR36.5 what the timer announces is in a place of its own outside the screens, and the counting itself is not read aloud', () => {
  const html = read('index.html');
  assert.match(html, /<p id="timer-news" class="visually-hidden" aria-live="polite"/);
  assert.ok(!readScreen('review-screen').includes('timer-news')); // So it is heard during a visit to the setup too.
  assert.doesNotMatch(html.match(/<span id="timer-time"[^>]*>/)[0], /aria-live|role="timer"/);
});

test('FR35.2 the results of a review start hidden, all in one place', () => {
  const screen = readScreen('review-screen');
  assert.match(screen, /<div id="review-results"[^>]* hidden>/);
  assert.ok(screen.indexOf('id="show-results"') < screen.indexOf('id="review-results"'));
});

test('NFR64 the names stay in the page: nothing is stored, sent or put in an address', () => {
  const everything = ['index.html', ...SCRIPTS].map(read).join('\n');
  assert.doesNotMatch(everything, /localStorage|sessionStorage|indexedDB|\bcookie|\bcaches\b|serviceWorker/i);
  assert.doesNotMatch(everything, /sendBeacon|EventSource|postMessage|BroadcastChannel|\blocation\b|pushState|replaceState|window\.open|window\.name/);
});

test('NFR65 the board of a big team scrolls by itself, and a card with the focus stays clear of the titles above', () => {
  assert.match(readRule('.big-team .board').text, /overflow-y: auto;/);
  assert.match(readRule('.big-team .board').text, /scroll-padding-top: \d+px;/);
  assert.match(readRule('.big-team .board').text, /min-height: 260px;/);
  for (const selector of ['.big-team .column-header', '.big-team .part h4']) assert.match(readRule(selector).text, /position: sticky;/);
});

test('NFR65 on a small card the tag has a line of its own, so that it never covers the coins', () => {
  assert.match(readRule('.card-small .card-tag').text, /position: static;/);
});

test('NFR65 with a big team no text is lower than 12 pixels', () => {
  const css = read('css/styles.css').replaceAll('\r\n', '\n');
  const small = [...css.matchAll(/\n *([^{}\n]+) \{[^{}]*font-size: (\d+)px;/g)].filter(([, , size]) => Number(size) < 12).map(([, selector]) => selector);
  assert.deepEqual(small, ['.card-tag', '.coin-amount']); // Those of a small team, as they were.
  assert.match(readRule('.big-team .card-tag, .big-team .coin-amount').text, /font-size: 12px;/);
});

test('FR36.3 "Time is up" is white on red', () => {
  const { text } = readRule('.time-is-up');
  assert.match(text, /background: var\(--refused\);/);
  assert.match(text, /color: #ffffff;/);
});

test('NFR65 the lists on the board never get wider than their column, whatever is on their cards', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'styles.css'), 'utf8');
  const lists = [...css.matchAll(/([^{}]*\.cards)\s*\{([^}]*)\}/g)].filter(([, selector]) => !/pile-cards/.test(selector));
  const columns = lists.map(([, , rule]) => rule.match(/grid-template-columns: ([^;]+);/)).filter(Boolean).map(([, tracks]) => tracks);
  assert.ok(columns.length >= 4);
  assert.match(lists[0][2], /grid-template-columns: minmax\(0, 1fr\);/); // The list that all others start from.
  // A bare "1fr" grows with a word that cannot wrap, such as "Batch 12".
  for (const tracks of columns) assert.doesNotMatch(tracks.replace(/minmax\((?:[^()]|\([^()]*\))*\)/g, ''), /\dfr/, tracks);
});
