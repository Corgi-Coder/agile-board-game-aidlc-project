'use strict';

// The outlines behind the start screen. (FR41.9)

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const outlines = require('../js/outlines.js');
const themes = require('../js/themes.js');

const IDS = themes.THEMES.map(({ id }) => id);

test('FR41.9 every theme has 9 outlines, and no outline is used twice', () => {
  for (const id of IDS) assert.equal(outlines.describeOutlines(id).length, 9, id);
  assert.equal(new Set(IDS.flatMap((id) => outlines.describeOutlines(id).map(({ d }) => d))).size, 27);
});

test('FR41.9 every outline is a complete path with a place and a turn of its own', () => {
  for (const id of IDS) {
    const all = outlines.describeOutlines(id);
    for (const { d, transform } of all) {
      assert.match(d, /^M[-\d .MHVLQZa]+$/, id);
      assert.match(transform, /^translate\(\d+ \d+\) rotate\(-?\d+ 29 29\) scale\(1\.2\)$/, id);
    }
    assert.equal(new Set(all.map(({ transform }) => transform)).size, 9, id);
  }
});

test('FR41.9 an unknown theme is an error, never an empty background', () => {
  assert.throws(() => outlines.describeOutlines('space'), /Unknown theme: space/);
  assert.throws(() => outlines.describeOutlines('toString'), /Unknown theme: toString/);
});

test('NFR77 the outlines know nothing of the page or the game', () => {
  const script = fs.readFileSync(path.join(__dirname, '..', 'js', 'outlines.js'), 'utf8');
  assert.doesNotMatch(script, /document|require\(|https?:|BoardGame(?!Outlines)/);
});
