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

test('NFR6 the page loads one local style sheet, and nothing comes from the internet', () => {
  const html = read('index.html');
  assert.deepEqual(html.match(/<link\b[^>]*>/g), ['<link rel="stylesheet" href="css/styles.css">']);
  const everything = [html, read('css/styles.css'), ...SCRIPTS.map(read)].join('\n');
  assert.doesNotMatch(everything, /https?:|\/\/[a-z0-9-]+\.[a-z]|@import|\burl\(/i);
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

test('FR3.11 the simulation is one labelled slider with a stop for every speed, and starts off', () => {
  const html = read('index.html');
  const [slider] = html.match(/<input\b[^>]*data-testid="simulation"[^>]*>/) || [''];
  const { SIMULATION_SPEEDS } = require('../js/view.js');
  for (const part of ['type="range"', 'min="0"', `max="${SIMULATION_SPEEDS.length - 1}"`, 'step="1"', 'value="0"']) {
    assert.ok(slider.includes(part), part);
  }
  assert.match(html, /<label for="simulation">/);
});
