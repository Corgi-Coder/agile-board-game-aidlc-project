'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const SCRIPTS = ['js/engine.js', 'js/view.js', 'js/page.js'];

test('NFR6 the page loads only local classic scripts, in the order they need each other', () => {
  const tags = read('index.html').match(/<script\b[^>]*>/g);
  assert.deepEqual(tags, SCRIPTS.map((file) => `<script src="${file}">`));
});

test('NFR6 NFR21 the page loads one local style sheet, and nothing comes from the internet', () => {
  const html = read('index.html');
  assert.deepEqual(html.match(/<link\b[^>]*>/g), ['<link rel="stylesheet" href="css/styles.css">']);
  const everything = [html, read('css/styles.css'), ...SCRIPTS.map(read)].join('\n');
  assert.doesNotMatch(everything, /https?:|\/\/[a-z0-9-]+\.[a-z]|@import|\burl\((?!#)/i); // url(#...) points inside the page.
  assert.doesNotMatch(everything, /\bfetch\(|XMLHttpRequest|WebSocket|\bimport[\s(]|^export /m);
});

test('NFR6 text goes into the page as plain text, never as HTML', () => {
  const scripts = SCRIPTS.map(read).join('\n');
  assert.doesNotMatch(scripts, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|createContextualFragment|DOMParser/);
  assert.match(read('js/page.js'), /\.textContent = /);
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
  const page = read('js/page.js');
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

test('FR9.1 FR9.4 the review has its figures, pile-up and chart, then the buttons, then the questions', () => {
  assertInOrder(readScreen('review-screen'), [
    'review-title', 'review-body', 'review-pile-up', 'review-legend', 'review-chart',
    'toggle-questions', 'leave-review', 'questions',
  ]);
});

test('FR9.4 the questions start hidden, and their button says whether they are open', () => {
  const screen = readScreen('review-screen');
  const [button] = screen.match(/<button\b[^>]*id="toggle-questions"[^>]*>/) || [''];
  assert.match(button, /aria-expanded="false"/);
  assert.match(button, /aria-controls="questions"/);
  assert.match(screen, /<div id="questions"[^>]* hidden>/);
  assert.match(read('js/page.js'), /setAttribute\('aria-expanded', /);
});

test('FR12.4 the results screen has the headline first, then the figures, then the pile-ups and charts', () => {
  assertInOrder(readScreen('results-screen'), [
    'results-title', 'results-headline', 'results-reason', 'results-note', 'results-body',
    'results-pile-ups', 'results-legend', 'results-charts', 'play-again',
  ]);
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
  assert.match(band, /background: var\(--ink\);/);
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
