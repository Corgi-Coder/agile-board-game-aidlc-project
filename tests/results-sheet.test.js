'use strict';

// The sheet with the results, to print or to save. (FR48)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const view = require('../js/view.js');
const sheet = require('../js/results-sheet.js');
const { playWholeGame } = require('./helpers/online.js');

const NAMES = ['Josephine', '<b>Kim</b>', 'Beatrix', 'Alexander'];
const { game } = playWholeGame({ players: NAMES, seed: 12 }).game;
const DATE = new Date(2026, 11, 28, 15, 0, 0);
const PEOPLE = NAMES.map((name, index) => ({ name, role: `Role ${index + 1}`, drawing: ['fox', 'cat', 'bear', 'owl'][index] }));
const html = sheet.toHtml(sheet.describeSheet(game, DATE, { themeId: 'nature', people: PEOPLE }));
const text = html.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

test('FR48.1 FR48.2 BR43.1 the sheet has the title, the date, the headline and all figures of the three rounds', () => {
  const { headline, figures, moreFigures, limits } = view.describeComparison(game);
  for (const part of ['Agile board game: the results', 'December 28, 2026', headline, limits]) assert.ok(text.includes(part), part);
  for (const { label, values } of [...figures.rows, ...moreFigures.rows]) {
    assert.ok(text.includes(label), label);
    for (const value of values) assert.ok(text.includes(value), value);
  }
});

test('FR48.2 it has the worst pile-up and a chart for each round', () => {
  const { rounds } = view.describeComparison(game);
  for (const { name } of rounds) assert.ok(text.includes(name), name);
  assert.equal(html.match(/<svg[^>]* role="img"/g).length, 3);
  assert.equal(html.match(/End of day/g).length, 3);
});

test('FR48.2 BR43.2 beside the figures it says who played, with their face and role, and names are written as text', () => {
  assert.ok(text.includes('Who played'));
  for (const { role } of PEOPLE) assert.ok(text.includes(role), role);
  for (const name of ['Josephine', 'Beatrix', 'Alexander', '&lt;b&gt;Kim&lt;/b&gt;']) assert.ok(html.includes(name), name);
  assert.ok(!html.includes('<b>'));
  assert.equal(html.match(/class="sheet-face"/g).length, 4);
});

test('FR48.2 the sheet has the colours of the theme, the same as the game, and prints them', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'styles.css'), 'utf8');
  const blocks = { professional: ':root {', nature: ':root[data-theme="nature"] {', adventure: ':root[data-theme="adventure"] {' };
  const readColours = (start) => Object.fromEntries([...css.slice(css.indexOf(start), css.indexOf('}', css.indexOf(start))).matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map(([, name, colour]) => [name, colour]));
  for (const [themeId, start] of Object.entries(blocks)) {
    const colours = { ...readColours(blocks.professional), ...readColours(start) };
    const own = sheet.toHtml(sheet.describeSheet(game, DATE, { themeId, people: [] }));
    for (const name of ['ink', 'line', 'main', 'main-pale', 'band-done', 'band-doing', 'band-waiting', 'band-waiting-pale']) assert.ok(own.includes(colours[name]), `${themeId} ${name}`);
  }
  assert.match(html, /print-color-adjust: exact/);
});

test('FR48.2 in black and white the three bands still differ: dark, light, and striped', () => {
  const brightness = (colour) => [1, 3, 5].reduce((sum, at, index) => sum + [0.299, 0.587, 0.114][index] * parseInt(colour.slice(at, at + 2), 16), 0);
  for (const colours of Object.values(sheet.COLOURS)) assert.ok(brightness(colours['band-doing']) - brightness(colours['band-done']) > 50);
  assert.match(html, /<pattern/);
});

test('NFR86.3 the file is one page that loads and runs nothing', () => {
  assert.match(html, /^<!DOCTYPE html>\n<html lang="en">/);
  assert.doesNotMatch(html, /<script|<link|<img|<iframe|https?:|\ssrc=|\shref=|@import|\son\w+=|url\((?!#)/i);
  assert.match(html, /<meta charset="utf-8">/);
});

test('the sheet ends with who made the game, as text', () => {
  assert.match(html, /Agile board game, made by Ramage Marzden: linkedin\.com\/in\/marzden<\/p><\/div><\/body><\/html>$/);
});

test('NFR86.3 text that looks like code is written as text', () => {
  assert.equal(sheet.toHtml(['p', { title: '"&' }, ['<i>\'x\'</i>']]), '<p title="&quot;&amp;">&lt;i&gt;&#39;x&#39;&lt;/i&gt;</p>');
});

test('FR48.2 no figure or chart is split over two pages', () => {
  assert.match(html, /break-inside: avoid/);
  assert.match(html, /<pattern/); // Waiting is striped.
});

test('FR48.1 the name of the file has the date of that day', () => {
  assert.equal(sheet.fileName(DATE), 'agile-board-game-results-2026-12-28.html');
  assert.equal(sheet.fileName(new Date(2027, 0, 5, 0, 30)), 'agile-board-game-results-2027-01-05.html');
});
