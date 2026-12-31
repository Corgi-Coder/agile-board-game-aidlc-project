'use strict';

// The form of what page and service send each other.
const test = require('node:test');
const assert = require('node:assert/strict');
const messages = { ...require('../js/messages.js'), ...require('../service/incoming.js') };

const SECRET = 'abcdefghijklmnopqrstuv';
const LIMITS = { analysis: 2, dev: 3, test: null };

// One right message of every kind in functional-spec.md, and wrong values for its fields.
const KINDS = {
  hello: [{ version: messages.VERSION, gameId: SECRET, pass: SECRET }, { version: '1', gameId: 'short', pass: 'x y' }],
  alive: [{}, {}],
  join: [{ name: 'Jo', character: null }, { name: 5, character: 13 }],
  'change-me': [{ name: '', character: 12 }, { name: null, character: 0 }],
  leave: [{}, {}],
  watch: [{ isWatching: true, name: 'Ana' }, { isWatching: 'yes', name: 5 }],
  here: [{}, {}],
  work: [{ card: 1, round: 1, day: 1 }, { card: '1', round: 4, day: 11 }],
  take: [{ card: 1, column: 'dev', round: 3, day: 10 }, { card: 1.5, column: 'backlog', round: 0, day: -1 }],
  'clock-out': [{ round: 1, day: 1 }, { round: null, day: 1e300 }],
  theme: [{ theme: 'nature' }, { theme: 'space' }],
  'start-game': [{}, {}],
  remove: [{ place: 3 }, { place: [3] }],
  limits: [{ limits: LIMITS }, { limits: { analysis: 2, dev: 3 } }],
  guess: [{ guess: 'more' }, { guess: 'maybe' }],
  'start-round': [{ phase: 'introduction', round: 2 }, { phase: 'lobby', round: '2' }],
  'go-on': [{ phase: 'review', round: 2 }, { phase: 'board', round: 2.5 }],
  'end-day': [{ round: 1, day: 10 }, { round: true, day: {} }],
  pause: [{}, {}],
  'start-clocks': [{}, {}],
  'change-limits': [{ limits: { analysis: 1, dev: 1, test: 1 }, round: 3, day: 2 }, { limits: { ...LIMITS, dev: '3' }, round: 9, day: 0 }],
  timer: [{ action: 10 }, { action: 4 }],
  'show-results': [{ round: 1 }, { round: 'one' }],
  'start-over': [{}, {}],
  close: [{}, {}],
  whole: [{}, {}],
};
const write = (kind, details) => JSON.stringify({ kind, number: 7, ...details });

test('NFR84.1 BR45.1 every kind of message is read as it was sent', () => {
  for (const [kind, [right]] of Object.entries(KINDS)) assert.deepEqual(messages.read(write(kind, right)), { kind, number: 7, ...right }, kind);
  assert.deepEqual(messages.KINDS, Object.keys(KINDS)); // Nothing else can be asked for.
});

test('NFR84.1 BR45.1 a wrong, missing or extra value makes a message broken', () => {
  for (const [kind, [right, wrong]] of Object.entries(KINDS)) {
    for (const [name, value] of Object.entries(wrong)) assert.equal(messages.read(write(kind, { ...right, [name]: value })), null, `${kind} ${name}`);
    for (const name of Object.keys(right).filter((each) => each !== 'pass')) {
      const { [name]: _, ...rest } = right;
      assert.equal(messages.read(write(kind, rest)), null, `${kind} without ${name}`);
    }
    assert.equal(messages.read(write(kind, { ...right, personId: 'amir' })), null, `${kind} with more`);
  }
  assert.equal(messages.read(write('limits', { limits: { ...LIMITS, done: 1 } })), null);
});

test('NFR84.1 empty, broken, unknown, too long and strange messages are not read', () => {
  const strange = ['', '{', 'null', '5', '"work"', '[]', '{}', '{"kind":"dance","number":1}', '{"kind":"alive"}', '{"kind":"alive","number":-1}',
    '{"kind":"alive","number":1e999}', '{"kind":["alive"],"number":1}', '{"kind":"__proto__","number":1}', '{"kind":"constructor","number":1}',
    '{"kind":"toString","number":1}', '{"kind":"alive","number":1,"__proto__":{"role":"facilitator"}}'];
  for (const text of strange) assert.equal(messages.read(text), null, text);
  for (const notText of [undefined, null, new ArrayBuffer(4), 5]) assert.equal(messages.read(notText), null);
  const padded = (length) => write('join', { name: 'x'.repeat(length - write('join', { name: '', character: null }).length), character: null });
  assert.ok(messages.read(padded(2000)));
  assert.equal(messages.read(padded(2001)), null);
});

test('NFR92.1 BR45.3 a hello of another version is still understood, whatever else is in it', () => {
  assert.deepEqual(messages.read('{"kind":"hello","number":1,"version":99,"colour":"blue"}'), { kind: 'hello', number: 1, version: 99 });
  assert.equal(messages.read('{"kind":"hello","number":1}'), null);
});

test('NFR86.2 control characters and characters that turn text around are taken out of a name', () => {
  assert.equal(messages.cleanName('J\u0000o\u0007\u202E\u2066\u200F'), 'Jo');
  assert.equal(messages.cleanName('Jo\tAnn\nB'), 'Jo Ann B');
  assert.equal(messages.cleanName('\u200B\u200D \u2060'), ''); // Nothing that can be seen.
  assert.equal(messages.cleanName('A\uD83D'), 'A'); // Half of a character.
  for (const name of ['<b>Al</b>', 'Zoë', '"><s>a\'b', '\u{1F600}', '李明']) assert.equal(messages.cleanName(name), name);
});

test('NFR82.3 the scramble fits in an address, is always the same, and does not show the secret', async () => {
  const { subtle } = require('node:crypto').webcrypto;
  const first = await messages.scramble(SECRET, subtle);
  assert.match(first, /^[\w-]{43}$/);
  assert.equal(await messages.scramble(SECRET, subtle), first);
  assert.notEqual(await messages.scramble(`${SECRET.slice(0, -1)}w`, subtle), first);
});

// ---- Changes ----

test('BR42.3 NFR89.3 the changes between two states turn the first into the second, and leave the first alone', () => {
  const before = { a: 1, cards: { 1: { workLeft: 3, tags: [] }, 2: { workLeft: 1 } }, list: [1, 2, 3], gone: true, empty: null };
  const after = { a: 1, cards: { 1: { workLeft: 2, tags: ['x'] }, 3: { workLeft: 5 } }, list: [1, 9, 3], empty: { b: [] }, isNew: false };
  const saved = structuredClone(before);
  const changes = messages.compare(before, after);
  assert.deepEqual(messages.apply(before, JSON.parse(JSON.stringify(changes))), after);
  assert.deepEqual(before, saved);
  assert.ok(changes.some(([path]) => path.join() === 'list,1')); // Only what changed is sent.
  assert.deepEqual(messages.compare(after, structuredClone(after)), []);
  for (const [one, other] of [[null, { a: 1 }], [{ a: 1 }, null], [[1], [1, 2]], [{}, []]]) {
    assert.deepEqual(messages.apply(one, messages.compare(one, other)), other);
  }
});

test('NFR84.1 a change can never reach the built-in properties of an object', () => {
  for (const key of ['__proto__', 'constructor', 'prototype']) {
    assert.throws(() => messages.apply({}, [[[key, 'isFacilitator'], true]]), /change/);
  }
  assert.equal({}.isFacilitator, undefined);
});
