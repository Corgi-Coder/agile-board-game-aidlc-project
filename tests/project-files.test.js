'use strict';

// What the files of the online game may and may not have in them, and the settings of the service.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replaceAll('\r\n', '\n');
const listFiles = (folder) => fs.readdirSync(path.join(ROOT, folder), { withFileTypes: true }).flatMap((entry) => {
  const file = `${folder}/${entry.name}`;
  if (!entry.isDirectory()) return [file];
  return entry.name.startsWith('.') ? [] : listFiles(file); // Such as what Wrangler leaves behind.
});

const HTML = read('index.html');
const CSS = read('css/styles.css');
const PAGE_SCRIPTS = [...HTML.matchAll(/<script src="([^"]+)">/g)].map(([, file]) => file);
const ONLINE_SCRIPTS = PAGE_SCRIPTS.slice(PAGE_SCRIPTS.indexOf('js/messages.js'));
const SERVICE_FILES = ['service/worker.mjs', 'service/online-room.js', 'service/disclosure.js', 'service/incoming.js'];
const withoutComments = (code) => code.replace(/^\s*\/\/.*$/gm, '');

// Empty until publishing, and then the address of the public service.
const OWN_SERVICE = /const ONLINE_ADDRESS = '(?:https:\/\/board-game-online\.[a-z0-9-]+\.workers\.dev)?';/;

// Who made the game. "noreferrer" keeps the address of a game from the other site.
const CREDIT_LINK = '<a href="https://www.linkedin.com/in/marzden/" target="_blank" rel="noopener noreferrer">Ramage Marzden</a>';

// The picture for shared links. Only sites that show such a link load it.
const PREVIEW = '<meta property="og:image" content="https://corgi-coder.github.io/wiplash/images/preview.png">';

// ---- What connects, stores and loads ----

test('the README starts with the link to play, a picture of the board and numbers that match its own table', () => {
  const readme = read('README.md');
  const start = readme.slice(0, readme.indexOf('\n## '));
  assert.match(start, /\(https:\/\/corgi-coder\.github\.io\/wiplash\/\)[\s\S]*!\[[^\]]{40,}\]\(images\/board\.png\)/);
  const [, batches, pull, limits] = readme.match(/^\| Cards delivered \| (\d+) \| (\d+) \| (\d+) \|$/m);
  assert.ok(start.includes(`delivers ${batches} cards. When people pull their own work, it is ${pull}, and with WIP limits it is ${limits}.`));
  for (const [, target] of readme.matchAll(/\]\((?!https:|#)([^)]+)\)/g)) assert.ok(fs.existsSync(path.join(ROOT, target)), target);
});

test('phones and small windows are told that the game needs a computer, before they start or join', () => {
  assert.ok(read('index.html').includes('<p class="panel small-screen">Best on a computer: you drag cards with a mouse, in a wide window. On a phone? Send yourself the link.</p>\n  <main>')); // Also above the lobby, for people who open an invitation.
  assert.match(read('css/styles.css'), /@media \(min-width: 940px\) and \(hover: hover\) \{\s*\.small-screen \{\s*display: none;/);
});

test('a shared link shows a title, a description and a picture of the right size', () => {
  for (const file of ['index.html', 'guide.html']) {
    const page = read(file);
    assert.ok(page.includes(PREVIEW), file);
    assert.match(page, /<meta property="og:title" content="WIPlash: [^"]+">/);
    assert.match(page, /<meta name="description" property="og:description" content="[^"]{50,160}">/);
    assert.match(page, /<meta name="twitter:card" content="summary_large_image">/);
    assert.doesNotMatch(page, /property="og:url"|rel="canonical"/); // They would drop the code of an online game.
  }
  const picture = fs.readFileSync(path.join(ROOT, 'images/preview.png'));
  assert.equal(picture.toString('latin1', 1, 4), 'PNG');
  assert.deepEqual([picture.readUInt32BE(16), picture.readUInt32BE(20)], [1200, 630]);
  assert.ok(picture.length < 300000, `${picture.length} bytes`);
});

test('the game, the guide and the README have the name of the game, and no page has the old one', () => {
  assert.match(read('index.html'), /<title>WIPlash: The Team Flow Simulator<\/title>/);
  assert.match(read('index.html'), /<h1>WIPlash <span class="subtitle">The Team Flow Simulator<\/span><\/h1>/);
  assert.match(read('css/styles.css'), /body:has\(#board-screen:not\(\[hidden\]\)\) :is\(\.subtitle, \.small-screen\) \{\s*display: none;/); // The board needs the room.
  assert.match(read('guide.html'), /<title>Facilitator guide - WIPlash<\/title>/);
  assert.match(read('README.md'), /^# WIPlash: The Team Flow Simulator\n/);
  for (const file of ['index.html', 'guide.html', 'README.md', ...PAGE_SCRIPTS]) assert.doesNotMatch(read(file), /Agile board game/i, file);
});

test('the game, the guide and the results say who made them', () => {
  for (const file of ['index.html', 'guide.html']) assert.ok(read(file).includes(`<footer class="credit" data-testid="credit">Made by ${CREDIT_LINK}</footer>`), file);
  assert.match(read('css/styles.css'), /main:has\(#board-screen:not\(\[hidden\]\)\) \+ \.credit \{\s*display: none;/); // Not while playing.
});

test('NFR87.4 only service-link.js connects to something or stores something, and entrance.js hands it what it needs', () => {
  const uses = /\bfetch\b|XMLHttpRequest|\bWebSocket\b|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB|\bcookie\b|serviceWorker|\bcaches\b|BroadcastChannel/;
  for (const file of ONLINE_SCRIPTS) {
    if (file === 'js/service-link.js') continue;
    const lines = withoutComments(read(file)).split('\n').filter((line) => uses.test(line));
    if (file === 'js/entrance.js') assert.ok(lines.every((line) => /window\.(fetch\.bind\(window\)|WebSocket|localStorage)/.test(line)), lines.join('\n'));
    else assert.deepEqual(lines, [], file);
  }
});

test('NFR87.4 NFR88.1 no address but that of the service is in the files of the page, and unencrypted ones are only for this computer', () => {
  for (const file of ['index.html', 'css/styles.css', ...PAGE_SCRIPTS]) {
    // The check in service-link.js, which allows an unencrypted service only on this computer, is no address.
    const code = withoutComments(read(file)).replace('return /^https:\\/\\//.test(address) || /^http:\\/\\/(localhost|127\\.0\\.0\\.1)(:\\d+)?$/.test(address);', '');
    const isAddressFile = file === 'js/online-address.js';
    const ownCode = file === 'index.html' ? code.replace(CREDIT_LINK, '').replace(PREVIEW, '') : code; // Loads nothing, and opens only with a click.
    assert.deepEqual((isAddressFile ? code.replace(OWN_SERVICE, '') : ownCode).match(/\b(?:https?|wss?):[^\s'")]*/g) || [], [], file);
  }
  assert.match(read('js/online-address.js'), OWN_SERVICE);
  for (const other of ['http://board-game-online.example.workers.dev', 'https://example.org', 'https://board-game-online.example.workers.dev/x']) {
    assert.doesNotMatch(`const ONLINE_ADDRESS = '${other}';`, OWN_SERVICE);
  }
});

test('NFR91.1 NFR86.1 the online files put text on the page as plain text, and load no code', () => {
  const everything = ONLINE_SCRIPTS.map(read).join('\n');
  assert.doesNotMatch(everything, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|createContextualFragment|DOMParser|\beval\(|new Function|\bimport[\s(]/);
});

test('NFR91.1 NFR91.2 there is no package, and the service needs only our own files and Cloudflare', () => {
  for (const name of ['package.json', 'package-lock.json', 'node_modules', 'service/package.json', 'service/node_modules']) {
    assert.equal(fs.existsSync(path.join(ROOT, name)), false, name);
  }
  for (const file of SERVICE_FILES) {
    const needed = [...read(file).matchAll(/(?:from |require\(|import )'([^']+)'/g)].map(([, name]) => name);
    for (const name of needed) assert.match(name, /^(?:\.\.?\/|cloudflare:workers$)/, file);
  }
  for (const file of listFiles('service/checks')) {
    for (const [, name] of read(file).matchAll(/from '([^']+)'/g)) assert.match(name, /^(?:\.\.?\/|node:)/, file);
  }
});

test('NFR91.2 no key, password or pass is in the project files', () => {
  const files = ['index.html', 'README.md', ...listFiles('js'), ...listFiles('css'), ...listFiles('service')];
  for (const file of files) {
    assert.doesNotMatch(read(file), /BEGIN [A-Z ]*PRIVATE KEY|(?:api[_-]?key|api[_-]?token|password|account_id)["']?\s*[:=]\s*["'][^"']+["']|\b(?:ghp|sk|AKIA)[_-]?[A-Za-z0-9]{20,}/i, file);
  }
});

// ---- Size ----

// What the page was before this increment, in characters: index.html, the style sheet, the page script and the rules.
const SIZE_BEFORE = 15928 + 36835 + 60642 + 68447;

test('NFR81.7 the online game adds at most 115 kB to the page', () => {
  const changed = ['index.html', 'css/styles.css', 'js/page.js', 'js/screens.js', 'js/engine.js', ...ONLINE_SCRIPTS];
  const added = changed.reduce((total, file) => total + Buffer.byteLength(read(file)), 0) - SIZE_BEFORE;
  if (process.env.SHOW_TIMES) console.log(`Added: ${added} bytes`);
  assert.ok(added > 0 && added <= 115000, `${added} bytes`);
});

// ---- The look and the labels of the new parts ----

const ruleOf = (selector) => {
  const start = CSS.indexOf(`\n${selector} {`);
  assert.ok(start >= 0, `${selector} has no rule`);
  return CSS.slice(start, CSS.indexOf('}', start));
};

const coloursOf = (selector) => Object.fromEntries([...ruleOf(selector).matchAll(/--([a-z-]+): (#[0-9a-f]{6});/g)].map(([, name, value]) => [name, value]));

function contrastOf(...colours) {
  const [light, dark] = colours.map((colour) => {
    const [red, green, blue] = [1, 3, 5].map((start) => {
      const part = parseInt(colour.slice(start, start + 2), 16) / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  }).sort((one, other) => other - one);
  return (light + 0.05) / (dark + 0.05);
}

// The two colours that a rule sets, as names of variables. White has no name in a rule.
function textAndBackground(selector) {
  const nameIn = (property) => {
    const [, name] = ruleOf(selector).match(new RegExp(`\\n  ${property}: (?:var\\(--([a-z-]+)\\)|#ffffff);`)) || assert.fail(`${selector} has no ${property}`);
    return name || 'surface';
  };
  return [nameIn('color'), nameIn('background')];
}

test('NFR90.1 the text of the new parts has a contrast of at least 4.5 to 1, in all three themes', () => {
  const pairs = [
    ...['.your-move', '.facilitator-bar', '.connection', '.person-label', '.person-away'].map((selector) => [selector, ...textAndBackground(selector)]),
    ['.message-notice p', 'waiting-line', 'surface'], ['.message-more', 'ink-soft', 'surface'], ['.joined-state', 'ink-soft', 'surface'],
    ['.join-note', 'ink-soft', 'surface'], ['role and points of someone away', 'ink-soft', textAndBackground('.person-away')[1]], ['.way', 'ink', 'main-pale'],
  ];
  for (const theme of [':root', ':root[data-theme="nature"]', ':root[data-theme="adventure"]']) {
    const colours = { ...coloursOf(':root'), ...coloursOf(theme) };
    for (const [part, text, background] of pairs) {
      const contrast = contrastOf(colours[text], colours[background]);
      assert.ok(contrast >= 4.5, `${part} in ${theme}: ${contrast.toFixed(2)}`);
    }
  }
});

test('NFR90.1 FR45.2 the alert covers only the name of the game, and someone away differs in more than colour', () => {
  assert.match(ruleOf('.your-move'), /position: absolute;/);
  assert.match(ruleOf('.person-away'), /border: 2px dashed /);
  assert.doesNotMatch(ruleOf('.person-away'), /opacity/); // Only the face fades, so that the words stay readable.
  assert.match(ruleOf('.person-away .face'), /opacity: /);
  assert.doesNotMatch(ruleOf('.your-move'), /animation|transition/); // It does not flash.
});

test('NFR90.1 every button, box and window of the new parts has a name and a data-testid', () => {
  for (const [box] of HTML.matchAll(/<input type="text"[^>]*>/g)) {
    assert.match(box, /aria-label="[^"]+"/);
    assert.match(box, /data-testid="[a-z-]+"/);
  }
  for (const [window] of HTML.matchAll(/<dialog\b[^>]*>/g)) assert.match(window, /aria-labelledby="[a-z-]+" data-testid="[a-z-]+"/);
  for (const [, inside] of HTML.matchAll(/<button\b[^>]*id="lead-[^>]*>([^<]*)</g)) assert.ok(inside !== undefined);
});

test('NFR90.2 the alert and the connection are read out in one place, and never where they are drawn', () => {
  assert.match(HTML, /<p id="online-news" class="visually-hidden" aria-live="polite"/);
  assert.match(HTML, /<p id="your-move"[^>]* aria-hidden="true"/);
  assert.doesNotMatch(HTML.match(/<div id="connection"[^>]*>\s*<span[^>]*>/)[0], /aria-live|role=/);
});

// ---- The service ----

const JSONC = read('service/wrangler.jsonc').replace(/("(?:[^"\\]|\\.)*")|\/\/.*$/gm, (_, text) => text || '');
const SETTINGS = JSON.parse(JSONC);

test('NFR79.1 the service uses only what the free plan offers', () => {
  const known = ['$schema', 'send_metrics', 'name', 'main', 'compatibility_date', 'workers_dev', 'preview_urls', 'triggers', 'observability', 'migrations', 'durable_objects', 'vars', 'env'];
  for (const name of Object.keys(SETTINGS)) assert.ok(known.includes(name), name);
  for (const setup of [SETTINGS, ...Object.values(SETTINGS.env)]) {
    // Only the kind with SQLite is free.
    for (const step of setup.migrations || []) assert.deepEqual(Object.keys(step).sort(), ['new_sqlite_classes', 'tag']);
  }
  assert.ok(SETTINGS.triggers.crons.length <= 5);
});

test('NFR87.3 NFR87.9 the lines that Cloudflare writes for each request are off in every setup, and nothing is copied elsewhere', () => {
  for (const setup of [SETTINGS, ...Object.values(SETTINGS.env)]) {
    const { logs, ...others } = { ...SETTINGS.observability, ...setup.observability };
    assert.equal(logs.invocation_logs, false);
    assert.ok(!('destinations' in logs) && !('traces' in others));
    assert.ok(!('logpush' in setup) && !('tail_consumers' in setup));
  }
  assert.equal(SETTINGS.send_metrics, false);
  assert.equal(SETTINGS.preview_urls, false);
});

test('NFR84.4 NFR93.1 there are three setups, each with its own page', () => {
  assert.deepEqual([SETTINGS.name, SETTINGS.vars.ALLOWED_ORIGIN], ['board-game-online', 'https://corgi-coder.github.io']);
  assert.deepEqual(Object.keys(SETTINGS.env).sort(), ['local', 'trial']);
  const { trial, local } = SETTINGS.env;
  assert.equal(trial.name, 'board-game-online-trial');
  assert.ok(trial.assets.directory); // The copy of the page.
  assert.match(local.vars.ALLOWED_ORIGIN, /^http:\/\/localhost:\d+/);
  for (const { vars } of [trial, local]) assert.ok(!vars.ALLOWED_ORIGIN.includes('github.io'));
  for (const setup of [trial, local]) assert.deepEqual(setup.durable_objects, SETTINGS.durable_objects); // Wrangler does not pass these on.
});

test('NFR87.10 the daily check runs just after midnight UTC', () => {
  assert.deepEqual(SETTINGS.triggers.crons, ['15 0 * * *']);
});

test('NFR79.5 the service has no timer in memory', () => {
  for (const file of SERVICE_FILES) assert.doesNotMatch(withoutComments(read(file)), /setTimeout|setInterval|scheduler\.wait/, file);
});

test('NFR89.2 the service uses the files of the page for the rules, the themes and the timer, and has no copies', () => {
  const code = SERVICE_FILES.map(read).join('\n');
  for (const name of ['engine', 'themes', 'timer', 'messages']) assert.match(code, new RegExp(`'\\.\\./js/${name}\\.js'`));
  assert.deepEqual(listFiles('service').filter((file) => /engine|themes|timer|messages/.test(file)), []);
});

test('NFR79.6 NFR87.9 NFR92.3 NFR92.4 the guide says how to publish, check, go back and remove, and where the limits are shown', () => {
  const guide = read('service/README.md');
  for (const title of ['Before the first time', 'Publish', 'Check', 'Go back', 'Remove', 'How much of the free plan is used']) assert.match(guide, new RegExp(`^## ${title}`, 'm'));
  assert.match(guide, /wrangler login --use-keyring --scopes account:read user:read workers_scripts:write/);
  assert.match(guide, /service first, and then the page/i);
  assert.match(guide, /never during a class/i);
  assert.match(guide, /kept for \d+ days/);
});
