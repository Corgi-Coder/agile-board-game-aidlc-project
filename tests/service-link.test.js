'use strict';

// The browser's side of the connection, with a stand-in for the browser. The time only moves when a test says so.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash, webcrypto } = require('node:crypto');
const messages = require('../js/messages.js');
const { createLink } = require('../js/service-link.js');

const ADDRESS = 'https://service.test';
const GAME = 'g'.repeat(22);
const PASS = 'p'.repeat(22);
const SECOND = 1000;
const HOUR = 3600 * SECOND;

function openBrowser({ stored = {}, answer = () => new Promise(() => {}) } = {}) {
  const sockets = [];
  const requests = [];
  const values = new Map(Object.entries(stored));
  let timers = [];
  let lastTimer = 0;
  class StandInSocket {
    constructor(address) {
      Object.assign(this, { address, sent: [], isClosed: false });
      sockets.push(this);
    }

    send(text) { this.sent.push(JSON.parse(text)); }

    close() { this.isClosed = true; }

    // What the service does.
    hear(message) { this.onmessage({ data: JSON.stringify({ time: browser.time, ...message }) }); }

    accept(state = { revision: 5, phase: 'lobby' }) {
      this.onopen();
      this.hear({ kind: 'whole', state, answers: this.sent.at(-1).number });
    }

    drop() { this.onclose({}); }
  }
  const browser = {
    time: 1000000,
    fetch: (address, options) => {
      requests.push([address, options.method]);
      return answer();
    },
    WebSocket: StandInSocket,
    subtle: { digest: async (_, bytes) => new Uint8Array(createHash('sha256').update(bytes).digest()).buffer }, // In a known number of steps.
    storage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key),
      key: (index) => [...values.keys()][index] ?? null,
      get length() { return values.size; },
    },
    now: () => browser.time,
    random: () => 0.5,
    setTimeout: (run, delay) => {
      lastTimer += 1;
      timers.push({ id: lastTimer, run, at: browser.time + delay });
      return lastTimer;
    },
    clearTimeout: (id) => { timers = timers.filter((timer) => timer.id !== id); },
  };
  const seen = { changes: [], refused: [], connection: [] };
  const link = createLink({
    address: ADDRESS,
    browser,
    onChange: (change) => seen.changes.push(change),
    onRefusal: (refusal) => seen.refused.push(refusal),
    onConnection: (state) => seen.connection.push(state),
  });
  const settle = async () => { for (let turn = 0; turn < 8; turn += 1) await new Promise((done) => { setImmediate(done); }); };
  return {
    browser, link, sockets, requests, values, seen, settle,
    socket: () => sockets.at(-1),
    kinds: () => seen.connection.map(({ kind }) => kind),
    open: async () => {
      link.open(GAME);
      await settle();
      return sockets.at(-1);
    },
    pass: async (milliseconds) => {
      const end = browser.time + milliseconds;
      for (;;) {
        const [next] = timers.filter(({ at }) => at <= end).sort((first, second) => first.at - second.at);
        if (!next) break;
        timers = timers.filter((timer) => timer !== next);
        browser.time = Math.max(browser.time, next.at);
        next.run();
        await settle();
      }
      browser.time = end;
    },
  };
}

const keyOf = (gameId) => `agile-board-game ${gameId}`;
const storedPass = (lastUsedAt, pass = PASS) => JSON.stringify({ pass, lastUsedAt });

test('FR46.1 BR40.3 it tries again after 1, 2, 4 and 8 seconds and then every 10, and starts again at 1 after it worked', async () => {
  const page = openBrowser();
  (await page.open()).accept();
  const waits = [];
  let last = page.browser.time;
  page.socket().drop();
  for (let count = 0; count < 6; count += 1) {
    const { length } = page.sockets;
    while (page.sockets.length === length) await page.pass(100);
    waits.push((page.browser.time - last) / SECOND);
    last = page.browser.time;
    page.socket().drop();
  }
  assert.deepEqual(waits, [1, 2, 4, 8, 10, 10]);
  await page.pass(10 * SECOND);
  page.socket().accept();
  assert.equal(page.kinds().at(-1), 'connected');
  const { length } = page.sockets;
  page.socket().drop();
  await page.pass(SECOND);
  assert.equal(page.sockets.length, length + 1);
});

test('BR40.3 not everyone comes back in the same instant', async () => {
  const tries = [];
  for (const random of [0, 0.999]) {
    const page = openBrowser();
    page.browser.random = () => random;
    (await page.open()).drop();
    while (page.sockets.length === 1) await page.pass(10);
    tries.push(page.browser.time);
  }
  assert.ok(tries[1] - tries[0] >= 100 && tries[1] - tries[0] <= 500);
});

test('FR46.2 BR40.4 it shows its pass, and gets the whole state again', async () => {
  const page = openBrowser({ stored: { [keyOf(GAME)]: storedPass(999000) } });
  const socket = await page.open();
  socket.accept({ revision: 7, phase: 'board' });
  assert.deepEqual(socket.sent, [{ kind: 'hello', number: 1, version: messages.VERSION, gameId: GAME, pass: PASS }]);
  assert.deepEqual(page.seen.changes, [{ states: [{ revision: 7, phase: 'board' }], before: null, answers: 1 }]);
});

test('BR40.1 a move whose answer never came is not sent again, and after 5 seconds the connection counts as lost', async () => {
  const page = openBrowser();
  const first = await page.open();
  first.accept();
  page.link.send('work', { card: 3, round: 1, day: 1 });
  assert.equal(page.link.isWaiting(), true);
  await page.pass(4900);
  assert.equal(page.kinds().at(-1), 'connected');
  await page.pass(100);
  assert.deepEqual([page.kinds().at(-1), first.isClosed, page.link.isWaiting()], ['lost', true, false]);
  assert.equal(page.link.send('work', { card: 3, round: 1, day: 1 }), null); // Nothing goes out without a connection.
  await page.pass(SECOND);
  page.socket().accept();
  assert.deepEqual(page.socket().sent.map(({ kind }) => kind), ['hello']);
});

test('BR42.3 changes are put together in order, and a missing number brings the whole state', async () => {
  const page = openBrowser();
  const socket = await page.open();
  socket.accept({ revision: 5, phase: 'lobby', people: { a: 1 } });
  socket.hear({ kind: 'changes', list: [{ revision: 6, changes: [[['people', 'a'], 2], [['revision'], 6]] }, { revision: 7, changes: [[['people', 'b'], 3], [['revision'], 7]] }], own: { yourClock: 9 }, answers: 4 });
  const { states, before, answers } = page.seen.changes.at(-1);
  assert.deepEqual(states.map(({ people, yourClock }) => [people, yourClock]), [[{ a: 2 }, 9], [{ a: 2, b: 3 }, 9]]);
  assert.deepEqual([before.people, answers], [{ a: 1 }, 4]);
  const { length } = page.seen.changes;
  socket.hear({ kind: 'changes', list: [{ revision: 9, changes: [[['people', 'c'], 1]] }], own: {} });
  assert.equal(page.seen.changes.length, length);
  assert.equal(socket.sent.at(-1).kind, 'whole');
  socket.hear({ kind: 'whole', state: { revision: 9 }, answers: socket.sent.at(-1).number });
  assert.deepEqual(page.seen.changes.at(-1).states, [{ revision: 9 }]);
});

test('BR40.2 every question is answered at once, and one that is more than 7 seconds late means that the connection is lost', async () => {
  const page = openBrowser();
  const socket = await page.open();
  socket.accept();
  socket.hear({ kind: 'question', next: 5 });
  assert.equal(socket.sent.at(-1).kind, 'alive');
  await page.pass(11900);
  assert.equal(page.kinds().at(-1), 'connected');
  socket.hear({ kind: 'question', next: null }); // Nobody did anything for an hour.
  await page.pass(HOUR);
  assert.equal(page.kinds().at(-1), 'connected');
  socket.hear({ kind: 'question', next: 60 });
  await page.pass(68 * SECOND);
  assert.equal(page.kinds().at(-1), 'lost');
});

test('FR46.5 BR40.7 a page that is replaced stops, and can take over again', async () => {
  const page = openBrowser({ stored: { [keyOf(GAME)]: storedPass(999000) } });
  const socket = await page.open();
  socket.accept();
  socket.hear({ kind: 'bye', reason: 'replaced' });
  socket.drop();
  await page.pass(60 * SECOND);
  assert.deepEqual([page.sockets.length, page.seen.connection.at(-1)], [1, { kind: 'over', reason: 'replaced', backAt: null }]);
  page.link.open(GAME);
  await page.settle();
  page.socket().accept();
  assert.equal(page.socket().sent[0].pass, PASS);
});

test('FR46.6 BR36.11 NFR87.6 when the game is gone, the pass is thrown away and nothing is tried again', async () => {
  for (const reason of ['no-game', 'closed']) {
    const page = openBrowser({ stored: { [keyOf(GAME)]: storedPass(999000) } });
    const socket = await page.open();
    socket.onopen();
    socket.hear({ kind: 'bye', reason });
    await page.pass(60 * SECOND);
    assert.deepEqual([page.values.size, page.sockets.length, page.seen.connection.at(-1).reason], [0, 1, reason]);
  }
});

test('BR45.3 NFR92.1 with another version the page stops and shows no state', async () => {
  const page = openBrowser();
  const socket = await page.open();
  socket.onopen();
  socket.hear({ kind: 'bye', reason: 'version' });
  await page.pass(60 * SECOND);
  assert.deepEqual([page.sockets.length, page.seen.connection.at(-1).reason, page.seen.changes.length], [1, 'version', 0]);
});

test('NFR80.1 NFR80.2 BR45.2 after a limit it waits until the time that the service said', async () => {
  for (const reason of ['flood', 'used-up', 'game-limit', 'watchers-off']) {
    const page = openBrowser();
    const socket = await page.open();
    socket.accept();
    const backAt = page.browser.time + HOUR;
    socket.hear({ kind: 'bye', reason, backAt });
    socket.drop();
    assert.deepEqual(page.seen.connection.at(-1), { kind: 'waiting', reason, backAt });
    await page.pass(HOUR - SECOND);
    assert.equal(page.sockets.length, 1);
    await page.pass(3 * SECOND);
    assert.equal(page.sockets.length, 2);
  }
});

test('NFR80.1 BR35.4 starting a game says why it did not work, at the latest after 10 seconds', async () => {
  const cases = [
    [() => Promise.reject(new Error('Offline')), { ok: false, reason: 'no-answer' }],
    [() => Response.json({ reason: 'too-many-games' }, { status: 429 }), { ok: false, reason: 'too-many-games' }],
    [() => Response.json({ reason: 'used-up', backAt: 77 }, { status: 503 }), { ok: false, reason: 'used-up', backAt: 77 }],
    [() => new Response('<html>'), { ok: false, reason: 'no-answer' }],
    [() => Response.json({ version: 2, gameId: GAME, pass: PASS }), { ok: false, reason: 'version' }],
    [() => Response.json({ version: 1, gameId: GAME, pass: PASS }), { ok: true, gameId: GAME }],
  ];
  for (const [answer, expected] of cases) assert.deepEqual(await openBrowser({ answer: async () => answer() }).link.startGame(), expected);
  const page = openBrowser();
  let result = null;
  page.link.startGame().then((value) => { result = value; });
  await page.pass(9900);
  assert.equal(result, null);
  await page.pass(200);
  assert.deepEqual(result, { ok: false, reason: 'no-answer' });
});

test('NFR82.3 NFR83.3 no address that is asked for has the link or the pass in it', async () => {
  const page = openBrowser({ answer: async () => Response.json({ version: 1, gameId: GAME, pass: PASS }) });
  await page.link.startGame();
  await page.open();
  const addresses = [...page.requests.map(([address]) => address), ...page.sockets.map(({ address }) => address)];
  assert.deepEqual(addresses, ['https://service.test/new', `wss://service.test/join/${await messages.scramble(GAME, webcrypto.subtle)}`]);
  assert.ok(!addresses.join().includes(GAME) && !addresses.join().includes(PASS));
});

test('NFR87.6 the browser keeps only the pass, for 2 days after its last use, and that is noted every hour', async () => {
  const day = 24 * HOUR;
  const now = 1000000;
  const page = openBrowser({ stored: { [keyOf('old')]: storedPass(now - 2 * day - 1), [keyOf('new')]: storedPass(now - day), [keyOf('bad')]: '{', other: 'x' } });
  const socket = await page.open();
  assert.deepEqual([...page.values.keys()], [keyOf('new'), 'other']);
  socket.accept();
  socket.hear({ kind: 'pass', pass: PASS });
  assert.deepEqual(JSON.parse(page.values.get(keyOf(GAME))), { pass: PASS, lastUsedAt: now });
  socket.hear({ kind: 'question', next: null });
  await page.pass(HOUR);
  assert.equal(JSON.parse(page.values.get(keyOf(GAME))).lastUsedAt, now + HOUR);
});

test('BR40.4 a browser that stores nothing still plays, until the page is closed', async () => {
  const page = openBrowser();
  const broken = () => { throw new Error('Not allowed'); };
  Object.assign(page.browser.storage, { getItem: broken, setItem: broken, removeItem: broken, key: broken });
  const socket = await page.open();
  socket.accept();
  socket.hear({ kind: 'pass', pass: PASS });
  socket.drop();
  await page.pass(SECOND);
  page.socket().onopen();
  assert.equal(page.socket().sent[0].pass, PASS);
});

test('NFR88.1 it only connects encrypted, except to this computer', () => {
  const browser = {};
  for (const address of ['http://service.test', 'ws://service.test', 'http://localhost.service.test', '//service.test']) {
    assert.throws(() => createLink({ address, browser }), /encrypted/);
  }
  for (const address of ['https://service.test', 'http://localhost:8791', 'http://127.0.0.1:8791']) assert.doesNotThrow(() => createLink({ address, browser }));
});

test('BR42.3 it knows the time of the service, also when the clock of this computer is wrong', async () => {
  const page = openBrowser();
  const socket = await page.open();
  socket.accept();
  socket.hear({ kind: 'question', next: 60, time: page.browser.time + 90000 });
  assert.equal(page.link.serviceTime(), page.browser.time + 90000);
});

test('FR42.2 BR40.4 whoever leaves is not connected again, and keeps the pass for later', async () => {
  const page = openBrowser({ stored: { [keyOf(GAME)]: storedPass(1000000) } });
  (await page.open()).accept();
  page.link.leave();
  const { length } = page.sockets;
  assert.equal(page.sockets.at(-1).isClosed, true);
  await page.pass(2 * HOUR);
  assert.equal(page.sockets.length, length);
  assert.ok(page.values.has(keyOf(GAME)));
});
