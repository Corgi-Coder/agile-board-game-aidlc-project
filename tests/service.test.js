'use strict';

// The service on a stand-in for Cloudflare: who gets in, what is stored, and what everyone is told.
const test = require('node:test');
const assert = require('node:assert/strict');
const { startService } = require('./helpers/stand-in-cloudflare.js');

// A game with these players, each with their own page.
async function openGame(names, options) {
  const service = await startService(options);
  const { gameId, pass } = await service.newGame();
  const facilitator = await service.openPage({ gameId, pass });
  const players = [];
  for (const name of names) {
    const page = await service.openPage({ gameId });
    await page.ask('join', { name, character: null });
    players.push(page);
  }
  return { service, gameId, facilitatorPass: pass, facilitator, players, everyone: [facilitator, ...players] };
}

async function startGame(room) {
  await room.facilitator.ask('start-game');
  await room.facilitator.ask('start-round', { phase: 'introduction', round: 1 });
  return room;
}

// ---- A thin game through everything ----

test('FR43.1 FR43.4 FR44.1 two people join with the link, and one move shows on all pages', async () => {
  const { facilitator, players: [first, second], everyone } = await startGame(await openGame(['Jo', 'Kim']));
  for (const page of everyone) assert.deepEqual(page.state().people.map(({ name }) => name), ['Jo', 'Kim']);
  const { you, game } = first.state();
  const own = Object.values(game.cards).find(({ ownerId }) => ownerId === you.personId);
  const answer = await first.ask('work', { card: own.id, round: 1, day: 1 });
  assert.equal(answer.kind, 'changes');
  const cards = [first, second, facilitator].map((page) => page.state().game.cards[own.id]);
  assert.ok(cards[0].workLeft < own.workLeft || cards[0].column !== own.column);
  assert.deepEqual([cards[1], cards[2]], [cards[0], cards[0]]);
});

test('BR40.4 a page without a pass is a visitor, and with a pass it gets its own place back', async () => {
  const { service, gameId, facilitator, players: [first] } = await openGame(['Jo']);
  const visitor = await service.openPage({ gameId });
  assert.equal(visitor.state().you.role, 'watcher');
  assert.equal(facilitator.state().you.role, 'facilitator');
  const again = await service.openPage({ gameId, pass: first.pass() });
  assert.deepEqual([again.state().you.role, again.state().you.placeId], ['player', first.state().you.placeId]);
});

test('FR44.2 only the sender hears that a move was refused', async () => {
  const { players: [first, second] } = await startGame(await openGame(['Jo', 'Kim']));
  const heard = second.heard().length;
  const answer = await first.ask('work', { card: 99, round: 1, day: 1 });
  assert.deepEqual([answer.kind, answer.reason], ['refused', 'no-such-card']);
  assert.equal(second.heard().length, heard);
});

// ---- Storing and deleting ----

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// A move that this player can make now.
function findOwnMove(page) {
  const { you, game, roundNumber } = page.state();
  const own = Object.values(game.cards).find(({ ownerId, part }) => ownerId === you.personId && part === 'doing');
  return { card: own.id, round: roundNumber, day: game.day };
}

test('NFR79.3 BR37.2 a move is stored once, and only then is everyone told', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim']));
  const { storage } = await room.service.roomOf(room.gameId);
  const writes = storage.writes;
  room.service.order.length = 0;
  await room.players[0].ask('work', findOwnMove(room.players[0]));
  assert.equal(storage.writes, writes + 1);
  assert.deepEqual(room.service.order, ['stored', 'told', 'told', 'told']);
});

test('NFR79.3 NFR85.5 a refused move, a sign of life and a count of messages store nothing', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim']));
  const { storage } = await room.service.roomOf(room.gameId);
  const writes = storage.writes;
  const before = storage.values.get('game').messagesToday.count;
  await room.players[0].ask('work', { card: 99, round: 1, day: 1 });
  room.players[0].send('alive');
  await room.service.settle();
  assert.equal(storage.writes, writes);
  await room.players[0].ask('work', findOwnMove(room.players[0]));
  assert.equal(storage.values.get('game').messagesToday.count, before + 3); // The count went along with the move.
});

test('FR46.2 FR46.7 BR40.8 after a restart in the middle of a day everything is as it was after the last move', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim']));
  await room.players[0].ask('work', findOwnMove(room.players[0]));
  const { game, people } = room.players[0].state();
  room.service.restart(await room.service.roomOf(room.gameId));
  const again = await room.service.openPage({ gameId: room.gameId, pass: room.players[0].pass() });
  assert.deepEqual([again.state().game, again.state().people.map(({ name }) => name)], [game, people.map(({ name }) => name)]);
  await room.service.openPage({ gameId: room.gameId, pass: room.facilitatorPass });
  const other = await room.service.openPage({ gameId: room.gameId, pass: room.players[1].pass() }); // Who surely has points left.
  assert.equal((await other.ask('work', findOwnMove(other))).kind, 'changes');
});

test('NFR79.5 a connection still works after the program slept, without a new hello', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim']));
  room.service.restart(await room.service.roomOf(room.gameId), { keepsConnections: true });
  assert.equal((await room.players[0].ask('work', findOwnMove(room.players[0]))).kind, 'changes');
  assert.deepEqual(room.players[1].state().game, room.players[0].state().game);
});

test('FR49.2 NFR87.5 BR44.2 closing deletes everything at once, tells every page, and the link is dead', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim']));
  await room.facilitator.ask('close');
  for (const page of room.everyone) {
    assert.equal(page.last('bye').reason, 'closed');
    assert.ok(page.socket.closedWith);
  }
  const { storage } = await room.service.roomOf(room.gameId);
  assert.deepEqual([storage.values.size, storage.alarm], [0, null]);
  assert.deepEqual([...room.service.list().storage.values.keys()].filter((key) => key.startsWith('game')), []);
  const later = await room.service.openPage({ gameId: room.gameId, pass: room.facilitatorPass });
  assert.equal(later.last('bye').reason, 'no-game');
});

test('FR49.3 NFR87.5 BR44.3 a game is deleted 24 hours after its last use, and an open page is no use', async () => {
  const room = await openGame(['Jo', 'Kim']);
  await room.service.passTime(DAY - 1000);
  const { storage } = await room.service.roomOf(room.gameId);
  assert.equal(storage.values.size, 1);
  await room.service.openPage({ gameId: room.gameId }); // Someone who only looks.
  await room.service.passTime(2000);
  assert.deepEqual([storage.values.size, storage.alarm], [0, null]);
});

test('NFR87.10 a wake-up that fails plans the next one itself', async () => {
  const room = await openGame(['Jo', 'Kim']);
  const { storage } = await room.service.roomOf(room.gameId);
  await room.service.passTime(DAY - 1000);
  storage.isBroken = 'Broken for a while';
  await room.service.passTime(HOUR);
  assert.ok(storage.alarm > room.service.clock.now);
  storage.isBroken = null;
  await room.service.passTime(HOUR);
  assert.equal(storage.values.size, 0);
});

test('NFR87.10 when wake-ups failed for 48 hours, the daily check deletes the game', async () => {
  const room = await openGame(['Jo', 'Kim']);
  const { storage } = await room.service.roomOf(room.gameId);
  Object.assign(storage, { isBroken: 'Broken for long', isAlarmBroken: true });
  await room.service.passTime(2 * DAY);
  await room.service.checkEveryDay(); // It finds the game broken, and has to come back for it.
  Object.assign(storage, { isBroken: null, isAlarmBroken: false });
  assert.equal(storage.values.size, 1);
  await room.service.checkEveryDay();
  assert.equal(storage.values.size, 0);
  assert.deepEqual([...room.service.list().storage.values.keys()].filter((key) => key.startsWith('game')), []);
});

test('NFR87.10 the daily check leaves a game in use alone, and looks again when it could be over', async () => {
  const room = await openGame(['Jo', 'Kim']);
  await room.service.passTime(20 * HOUR);
  await room.facilitator.ask('theme', { theme: 'nature' });
  await room.service.passTime(5 * HOUR);
  await room.service.checkEveryDay();
  const { storage } = await room.service.roomOf(room.gameId);
  assert.equal(storage.values.size, 1);
  const [line] = [...room.service.list().storage.values].filter(([key]) => key.startsWith('game')).map(([, value]) => value);
  assert.equal(line.checkAfter, storage.values.get('game').lastUsedAt + DAY);
});

test('NFR85.3 one network can start 20 games in an hour, and another one is not touched by that', async () => {
  const service = await startService();
  for (let count = 0; count < 20; count += 1) assert.ok((await service.newGame()).gameId);
  const refused = await service.ask('/new', { method: 'POST' });
  assert.deepEqual([refused.status, (await refused.json()).reason], [429, 'too-many-games']);
  assert.equal(refused.headers.get('Access-Control-Allow-Origin'), service.PAGE);
  assert.ok((await service.newGame({ ip: '192.0.2.2' })).gameId);
  await service.passTime(HOUR + 1000);
  assert.ok((await service.newGame()).gameId);
});

test('NFR87.1 NFR87.2 a network address is only kept scrambled, with a secret that is replaced every day, and for an hour', async () => {
  const service = await startService();
  await service.newGame();
  const { storage } = service.list();
  const kept = () => JSON.stringify([...storage.values]);
  assert.ok(!kept().includes('192.0.2.1'));
  const { secret } = storage.values.get('secret');
  assert.ok(secret.length >= 22);
  await service.passTime(HOUR + 1000);
  assert.ok(!kept().includes('count')); // The count is gone after its hour.
  await service.passTime(DAY);
  assert.ok(!kept().includes(secret));
  await service.newGame();
  assert.notEqual(storage.values.get('secret').secret, secret);
});

// ---- The front door ----

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const MIDNIGHT = Date.UTC(2026, 11, 29);

test('NFR80.4 the simple check answers everyone with the version, and touches no game', async () => {
  const service = await startService();
  const answer = await service.ask('/health', { origin: null });
  assert.deepEqual(await answer.json(), { ok: true, version: 1, release: 'test' });
  assert.equal(service.programs.size, 0);
});

test('NFR84.4 NFR88.1 another website, no website, another address and an open connection are refused', async () => {
  const service = await startService();
  for (const origin of ['https://example.com', 'https://corgi-coder.github.io.example.com', 'null', null]) {
    assert.equal((await service.ask('/new', { method: 'POST', origin })).status, 403);
    assert.equal((await service.ask(`/join/${'a'.repeat(43)}`, { origin, headers: { Upgrade: 'websocket' } })).status, 403);
  }
  for (const address of ['/', '/games', '/join/', '/join/short', '/make', '/check']) assert.equal((await service.ask(address)).status, 404, address);
  assert.equal((await service.ask('/new')).status, 404); // Only looking makes no game.
  assert.equal((await service.ask(`/join/${'a'.repeat(43)}`)).status, 426); // Not a connection.
  const open = new Request('http://service.test/new', { method: 'POST', headers: { Origin: service.PAGE } });
  assert.equal((await service.service.default.fetch(open, service.env)).status, 403);
  assert.equal(service.programs.size, 0);
});

test('NFR82.1 the link and the passes have 128 random bits, and no two are the same', async () => {
  const { gameId, facilitatorPass, players } = await openGame(['Jo']);
  const secrets = new Set([gameId, facilitatorPass, players[0].pass()]);
  assert.equal(secrets.size, 3);
  for (const secret of secrets) assert.equal(Buffer.from(secret, 'base64url').length, 16);
  const { makeSecret } = (await import('../service/worker.mjs')).GameRoom;
  const many = new Set(Array.from({ length: 10000 }, makeSecret));
  assert.equal(many.size, 10000);
});

test('FR43.9 NFR82.2 a wrong link, a closed game and a deleted game get the same answer', async () => {
  const closed = await openGame(['Jo']);
  await closed.facilitator.ask('close');
  const deleted = await openGame(['Jo']);
  await deleted.service.passTime(DAY);
  const unknown = { service: await startService(), gameId: 'x'.repeat(22) };
  const answers = [];
  for (const { service, gameId } of [closed, deleted, unknown]) {
    const page = await service.openPage({ gameId });
    const { time, ...bye } = page.last('bye');
    answers.push([bye, page.heard().length, page.socket.closedWith.code]);
  }
  assert.deepEqual(answers[0], [{ kind: 'bye', reason: 'no-game' }, 1, 1000]);
  assert.deepEqual([answers[1], answers[2]], [answers[0], answers[0]]);
});

test('NFR85.2 NFR85.3 53 people behind one address get in, the 41st watcher does not, and the facilitator always does', async () => {
  const room = await openGame(Array(12).fill(''));
  const { service, gameId, facilitatorPass, players } = room;
  const watchers = [];
  for (let count = 0; count < 41; count += 1) watchers.push(await service.openPage({ gameId }));
  assert.equal(watchers[39].state().watchers.length, 40);
  assert.equal(watchers[40].last('bye').reason, 'full');
  assert.equal(room.facilitator.state().watchers.length, 40); // Everyone in the lobby hears it.
  assert.equal((await service.openPage({ gameId, pass: facilitatorPass })).state().you.role, 'facilitator');
  assert.equal((await service.openPage({ gameId, pass: players[3].pass() })).state().you.role, 'player');
});

test('NFR85.2 BR36.4 while there are free places, visitors who can still join do not take those of the watchers', async () => {
  const { service, gameId } = await openGame(['Jo', 'Kim']);
  const visitors = [];
  for (let count = 0; count < 51; count += 1) visitors.push(await service.openPage({ gameId }));
  assert.deepEqual([visitors[49].state().you.role, visitors[50].last('bye').reason], ['watcher', 'full']); // 40, and 10 free places.
  assert.equal((await visitors[49].ask('join', { name: 'Bea', character: null })).kind, 'changes');
});

test('FR43.4 BR36.4 only who chose to watch, or cannot join, is counted as watching', async () => {
  const { service, gameId, facilitator, players: [jo] } = await openGame(['Jo', 'Kim']);
  const visitor = await service.openPage({ gameId });
  assert.deepEqual([facilitator.state().watchers.length, visitor.state().you.isWatching], [0, false]);
  assert.equal((await visitor.ask('watch', { isWatching: true, name: ' <b>Ana</b> ' })).kind, 'changes');
  assert.deepEqual([facilitator.state().watchers.length, visitor.state().you.isWatching], [1, true]);
  await visitor.ask('watch', { isWatching: false, name: '' });
  assert.equal(facilitator.state().watchers.length, 0);
  assert.equal((await jo.ask('watch', { isWatching: true, name: ' <b>Ana</b> ' })).reason, 'not-allowed');
  await startGame({ facilitator });
  assert.equal(visitor.state().you.isWatching, true); // Nobody can join any more.
  assert.deepEqual(facilitator.state().watchers, ['']); // Without a name.
});

test('FR43.7 NFR85.1 an active player who is removed, or leaves, is not cut off for what they sent as a player', async () => {
  const { service, facilitator, players: [jo, kim] } = await openGame(['Jo', 'Kim', 'Bea']);
  const sendCalmly = async (page, count) => {
    for (let each = 0; each < count; each += 1) {
      page.send('alive');
      await service.settle();
      await service.passTime(SECOND / 4);
    }
  };
  for (const page of [jo, kim]) await sendCalmly(page, 40);
  await kim.ask('leave');
  await startGame({ facilitator });
  await facilitator.ask('remove', { place: facilitator.state().people[0].placeId });
  for (const page of [jo, kim]) await sendCalmly(page, 5);
  assert.deepEqual([jo.last('bye'), kim.last('bye')], [undefined, undefined]);
  await service.passTime(70 * SECOND);
  await sendCalmly(jo, 30); // After a minute they have the limit of a watcher.
  assert.equal(jo.last('bye').reason, 'flood');
});

test('FR43.4 NFR86.2 NFR87.1 everyone gets the names of those who watch, also in a game, and they are not stored', async () => {
  const { service, gameId, facilitator, players: [jo] } = await openGame(['Jo', 'Kim']);
  const visitor = await service.openPage({ gameId });
  await visitor.ask('watch', { isWatching: true, name: '  Ana   \u202E Maria the Third ' });
  assert.deepEqual([facilitator.state().watchers, jo.state().watchers], [['Ana Maria the'], ['Ana Maria the']]);
  await startGame({ facilitator });
  const late = await service.openPage({ gameId });
  assert.deepEqual(jo.state().watchers, ['Ana Maria the', '']);
  assert.ok(!JSON.stringify((await service.roomOf(gameId)).instance.online).includes('Ana'));
  assert.ok(!service.logs.some((line) => line.includes('Ana')));
  late.socket.close?.();
});

test('NFR85.2 a connection that never says who it is, is cut after 10 seconds', async () => {
  const { service, gameId } = await openGame(['Jo']);
  const silent = await service.openPage({ gameId, sayHello: false });
  await service.passTime(9 * SECOND);
  assert.equal(silent.socket.closedWith, null);
  await service.passTime(SECOND);
  assert.ok(silent.socket.closedWith);
});

test('NFR92.1 NFR84.1 BR45.3 an older and a newer page get nothing of the game', async () => {
  const { service, gameId, facilitatorPass } = await openGame(['Jo']);
  for (const version of [0, 2]) {
    const page = await service.openPage({ gameId, pass: facilitatorPass, version });
    assert.deepEqual(page.heard().map(({ kind, reason }) => [kind, reason]), [['bye', 'version']]);
  }
});

test('NFR92.2 a stored game that this service cannot read is not guessed at', async () => {
  const { service, gameId, facilitatorPass } = await startGame(await openGame(['Jo', 'Kim']));
  const program = await service.roomOf(gameId);
  program.storage.values.get('game').formVersion = 99;
  service.restart(program);
  const page = await service.openPage({ gameId, pass: facilitatorPass });
  assert.deepEqual(page.heard().map(({ kind, reason }) => [kind, reason]), [['bye', 'cannot-continue']]);
  await service.passTime(DAY + MINUTE);
  assert.equal(program.storage.values.size, 0);
});

test('BR40.7 the newest page of a person counts, and the older one hears that', async () => {
  const { service, gameId, players: [first, second] } = await openGame(['Jo', 'Kim']);
  const newer = await service.openPage({ gameId, pass: first.pass() });
  assert.equal(first.last('bye').reason, 'replaced');
  assert.ok(first.socket.closedWith);
  assert.equal(newer.state().you.placeId, first.state().you.placeId);
  assert.ok(second.state().people.every(({ isConnected }) => isConnected));
});

test('FR43.7 BR36.9 someone who is removed only watches from then on', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim', 'Bea']));
  const [first] = room.players;
  const { placeId } = first.state().you;
  await room.facilitator.ask('remove', { place: placeId });
  assert.deepEqual(first.state().you, { role: 'watcher', placeId: null, personId: null, isRemoved: true, isWatching: true });
  assert.equal((await first.ask('clock-out', { round: 1, day: 1 })).reason, 'watching');
});

// ---- Too much, and broken ----

test('NFR84.2 BR45.1 ten broken messages in the middle of a day change nothing and cut the connection', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim']));
  await room.service.passTime(SECOND); // So that these are not too many at once either.
  const [first, second] = room.players;
  const { game } = second.state();
  const broken = ['', '{', '[]', '{"kind":"__proto__","number":1}', '"x"', 'x'.repeat(5000), '{"kind":"work","number":2,"card":"1","round":1,"day":1}', 'null', '7'];
  for (const text of broken) first.sendRaw(text);
  await room.service.settle();
  assert.equal(first.socket.closedWith, null);
  first.sendRaw('{"kind":"hello","number":1}');
  await room.service.settle();
  assert.equal(first.last('bye').reason, 'broken');
  assert.deepEqual(second.state().game, game);
  assert.equal((await second.ask('work', findOwnMove(second))).kind, 'changes');
});

test('NFR85.1 BR45.2 a flood cuts off for 10 seconds, and the third time for the rest of the hour, without hindering anyone', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim']));
  const { service, gameId, players: [, second] } = room;
  const pass = room.players[0].pass();
  let [flooder] = room.players;
  const backAt = [];
  for (let time = 0; time < 3; time += 1) {
    for (let count = 0; count < 100; count += 1) flooder.send('alive');
    assert.equal((await second.ask('work', { card: 99, round: 1, day: 1 })).reason, 'no-such-card'); // Still answered.
    assert.equal(flooder.last('bye').reason, 'flood');
    backAt.push((flooder.last('bye').backAt - service.clock.now) / SECOND);
    const tooEarly = await service.openPage({ gameId, pass });
    assert.equal(tooEarly.last('bye').reason, 'flood');
    await service.passTime(10 * SECOND);
    if (time < 2) flooder = await service.openPage({ gameId, pass });
    if (time < 2) assert.equal(flooder.state().you.role, 'player');
  }
  assert.deepEqual(backAt.slice(0, 2), [10, 10]);
  assert.equal(backAt[2], (HOUR - 20 * SECOND) / SECOND); // An hour after the first time.
  assert.equal((await service.openPage({ gameId, pass })).last('bye').reason, 'flood');
});

test('NFR85.1 BR45.2 who was cut off is still known after the program slept', async () => {
  const { service, gameId, players: [flooder] } = await openGame(['Jo', 'Kim']);
  for (let count = 0; count < 100; count += 1) flooder.send('alive');
  await service.settle();
  service.restart(await service.roomOf(gameId), { keepsConnections: true });
  const tooEarly = await service.openPage({ gameId, pass: flooder.pass() });
  assert.equal(tooEarly.last('bye').reason, 'flood');
  await service.passTime(10 * SECOND);
  assert.equal((await service.openPage({ gameId, pass: flooder.pass() })).state().you.role, 'player');
});

test('NFR87.1 NFR87.5 of a cut-off only the moment and the pass are stored, and closing deletes them too', async () => {
  const { service, gameId, facilitator, players: [flooder] } = await openGame(['Jo', 'Kim']);
  const visitor = await service.openPage({ gameId });
  for (let count = 0; count < 100; count += 1) for (const page of [flooder, visitor]) page.send('alive');
  await service.settle();
  const { storage } = await service.roomOf(gameId);
  assert.deepEqual([...storage.values.keys()], ['game', 'cut-offs']);
  assert.deepEqual(storage.values.get('cut-offs'), [[flooder.pass(), [service.clock.now]]]); // A visitor has no pass.
  await facilitator.ask('close');
  assert.equal(storage.values.size, 0);
});

test('NFR85.3 every way to write an address of the newer kind counts for the same network', async () => {
  const service = await startService();
  const start = async (ip) => (await service.ask('/new', { method: 'POST', ip })).status;
  const ways = (index) => [`2001:db8::1:${index}`, `2001:0db8:0:0:${index}::7`, `2001:db8::${index}:0:0:9`, `2001:DB8:0:0::${index}`];
  for (let count = 0; count < 20; count += 1) assert.equal(await start(ways(count + 1)[count % 4]), 200);
  for (const ip of ways(99)) assert.equal(await start(ip), 429, ip);
  for (const ip of ['2001:db8:0:1::1', '2001:db8:1::1', '::ffff:192.0.2.7', '192.0.2.8']) assert.equal(await start(ip), 200, ip);
});

test('NFR85.1 a player can send 120 in a minute, and a watcher 20', async () => {
  const room = await openGame(['Jo']);
  const watcher = await room.service.openPage({ gameId: room.gameId });
  await room.service.passTime(MINUTE + SECOND); // What they said so far no longer counts.
  const send = async (page, count) => {
    for (let sent = 0; sent < count && page.socket.isOpen; sent += 1) {
      page.send('alive');
      if (sent % 9 === 8) {
        await room.service.settle();
        room.service.clock.now += SECOND;
      }
    }
    await room.service.settle();
    return page.socket.isOpen;
  };
  assert.equal(await send(room.players[0], 119), true);
  assert.equal(await send(room.players[0], 2), false);
  assert.equal(await send(watcher, 19), true);
  assert.equal(await send(watcher, 2), false);
});

test('NFR85.4 BR45.2 from half of the messages of a day watchers go, and at the end the game waits until midnight UTC', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim']));
  const { service, gameId, facilitatorPass, players: [first] } = room;
  const watcher = await service.openPage({ gameId });
  const { instance } = await service.roomOf(gameId);
  instance.online.messagesToday.count = 49999;
  assert.equal((await first.ask('work', findOwnMove(first))).kind, 'changes');
  assert.deepEqual([watcher.last('bye').reason, watcher.last('bye').backAt], ['watchers-off', MIDNIGHT]);
  assert.equal((await service.openPage({ gameId })).last('bye').reason, 'watchers-off');
  instance.online.messagesToday.count = 99999;
  first.send('alive');
  await service.settle();
  for (const page of room.everyone) assert.deepEqual([page.last('bye').reason, page.last('bye').backAt], ['game-limit', MIDNIGHT]);
  assert.equal((await service.openPage({ gameId, pass: facilitatorPass })).last('bye').reason, 'game-limit');
  service.clock.now = MIDNIGHT;
  const back = await service.openPage({ gameId, pass: facilitatorPass });
  assert.equal(back.state().phase, 'board');
});

test('NFR84.3 NFR84.2 a mistake inside is not explained to anyone, and the game goes on', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim']));
  const { service, players: [first] } = room;
  const { storage } = await service.roomOf(room.gameId);
  const { game } = first.state();
  storage.isBroken = 'Secret details at line 7 for Jo';
  const { time, ...answer } = await first.ask('work', findOwnMove(first));
  assert.deepEqual(answer, { kind: 'refused', answers: answer.answers, reason: 'went-wrong' });
  storage.isBroken = null;
  assert.deepEqual(first.state().game, game);
  assert.equal((await first.ask('work', findOwnMove(first))).kind, 'changes');
  const errors = service.logs.map((line) => JSON.parse(line)).filter(({ event }) => event === 'error');
  assert.equal(errors.length, 1);
  assert.ok(!JSON.stringify(errors).includes('Jo'));
});

const LIMIT = 'Exceeded allowed rows written in Durable Objects free tier.';

test('NFR80.1 NFR80.2 a used-up daily limit is told with the time, and the game goes on where it was', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim']));
  const { service, gameId, facilitatorPass, players: [first, second] } = room;
  await first.ask('work', findOwnMove(first));
  const { game } = first.state();
  const { storage } = await service.roomOf(gameId);
  storage.isBroken = LIMIT;
  await second.ask('work', findOwnMove(second)); // Who surely has points left.
  for (const page of room.everyone) assert.deepEqual([page.last('bye').reason, page.last('bye').backAt], ['used-up', MIDNIGHT]);
  service.env.GAME_ROOM.isBroken = LIMIT; // Now the program of the game cannot even start.
  const refused = await service.openPage({ gameId, pass: facilitatorPass });
  assert.deepEqual([refused.last('bye').reason, refused.last('bye').backAt], ['used-up', MIDNIGHT]);
  service.env.GAME_LIST.isBroken = LIMIT;
  const answer = await service.ask('/new', { method: 'POST' });
  assert.deepEqual([answer.status, await answer.json()], [503, { reason: 'used-up', backAt: MIDNIGHT }]);
  Object.assign(storage, { isBroken: null });
  service.env.GAME_ROOM.isBroken = null;
  service.clock.now = MIDNIGHT;
  const back = await service.openPage({ gameId, pass: facilitatorPass });
  assert.deepEqual([back.state().phase, back.state().game], ['board', game]);
});

// ---- Signs of life ----

const countOf = (page, kind) => page.heard().filter((message) => message.kind === kind).length;

test('BR40.2 on the board players are asked every 5 seconds, and watchers and everyone elsewhere once a minute', async () => {
  const room = await openGame(['Jo', 'Kim']);
  const watcher = await room.service.openPage({ gameId: room.gameId });
  const pages = [room.facilitator, room.players[0], watcher];
  const during = async (minutes) => {
    const before = pages.map((page) => countOf(page, 'question'));
    await room.service.passTime(minutes * MINUTE);
    return pages.map((page, index) => countOf(page, 'question') - before[index]);
  };
  await during(1);
  assert.deepEqual(await during(5), [5, 5, 5]);
  await startGame(room);
  assert.deepEqual((await during(5)).map((count) => Math.round(count / 5)), [12, 12, 1]);
  const { next, time } = room.facilitator.last('question');
  assert.deepEqual([next, typeof time], [5, 'number']);
});

test('BR40.2 BR40.5 two questions without an answer mean that a player is lost, and a reload keeps the place', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim', 'Bea']));
  const [, second] = room.players;
  second.isSilent = true;
  await room.service.passTime(4 * SECOND);
  assert.equal(room.facilitator.state().people[1].isConnected, true);
  await room.service.passTime(12 * SECOND);
  assert.equal(room.facilitator.state().people[1].isConnected, false);
  assert.ok(second.socket.closedWith);
  await room.service.openPage({ gameId: room.gameId, pass: second.pass() });
  assert.equal(room.facilitator.state().people[1].isConnected, true);
});

test('FR46.4 BR40.6 BR40.8 after a restart everyone has 10 seconds to come back', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim']));
  const { service, gameId, facilitatorPass, players } = room;
  service.restart(await service.roomOf(gameId));
  const back = await service.openPage({ gameId, pass: players[0].pass() });
  assert.deepEqual([back.state().pausedBecause, back.state().people[1].isConnected], [null, true]);
  await service.passTime(8 * SECOND);
  const facilitator = await service.openPage({ gameId, pass: facilitatorPass });
  await service.passTime(3 * SECOND);
  assert.deepEqual([facilitator.state().pausedBecause, facilitator.state().people[1].isConnected], [null, false]);
});

test('NFR79.4 a forgotten game with 13 open pages wakes up at most 200 times in 24 hours, and then it is gone', async () => {
  const room = await startGame(await openGame(Array(12).fill('')));
  const wakeUps = await room.service.passTime(DAY + SECOND);
  assert.ok(wakeUps > 100 && wakeUps <= 200, `${wakeUps} times`);
  const { storage } = await room.service.roomOf(room.gameId);
  assert.equal(storage.values.size, 0);
  assert.equal(room.facilitator.last('bye').reason, 'no-game');
});

test('BR40.2 after an hour of silence the questions stop, and start again when someone does something', async () => {
  const room = await openGame(['Jo', 'Kim']);
  await room.service.passTime(2 * HOUR);
  assert.equal(room.facilitator.last('question').next, null);
  const before = countOf(room.players[0], 'question');
  await room.service.passTime(HOUR);
  assert.equal(countOf(room.players[0], 'question'), before);
  await room.facilitator.ask('theme', { theme: 'nature' });
  await room.service.passTime(MINUTE);
  assert.ok(countOf(room.players[0], 'question') > before);
});

test('NFR79.3 a whole game stores at most once for each accepted action or wake-up', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim', 'Bea', 'Al']));
  const { storage } = await room.service.roomOf(room.gameId);
  let writes = storage.writes;
  while (room.facilitator.state().phase === 'board') {
    const { game, roundNumber } = room.facilitator.state();
    await room.facilitator.ask('end-day', { round: roundNumber, day: game.day });
    assert.equal(storage.writes, writes + 1);
    writes += 1;
    if (game.day === 3) {
      const wakeUps = await room.service.passTime(MINUTE);
      assert.ok(storage.writes > writes && storage.writes <= writes + wakeUps);
      writes = storage.writes;
      await room.players[0].ask('here');
      writes += 1;
      assert.equal(storage.writes, writes);
    }
  }
});

// ---- The log ----

test('NFR87.3 NFR87.7 NFR87.8 the log of a whole game has only the agreed lines, without anything personal', async () => {
  const room = await startGame(await openGame(['Josephine', 'Kim']));
  const { service, gameId, facilitatorPass, players } = room;
  const facilitator = {
    ...room.facilitator,
    ask: async (...details) => {
      await service.passTime(SECOND); // Nobody clicks faster.
      return room.facilitator.ask(...details);
    },
  };
  for (let round = 1; round <= 3; round += 1) {
    while (facilitator.state().phase === 'board') await facilitator.ask('end-day', { round, day: facilitator.state().game.day });
    await facilitator.ask('show-results', { round });
    await facilitator.ask('go-on', { phase: 'review', round });
    if (round === 2) await facilitator.ask('limits', { limits: { analysis: 2, dev: 2, test: 2 } });
    if (round < 3) await facilitator.ask('guess', { guess: 'same' });
    if (round < 3) await facilitator.ask('start-round', { phase: 'introduction', round: round + 1 });
  }
  assert.equal(facilitator.state().phase, 'comparison');
  await service.openPage({ gameId, version: 2 });
  for (let count = 0; count < 20; count += 1) players[0].send('alive');
  await service.settle();
  await facilitator.ask('close');
  const lines = service.logs.map((line) => JSON.parse(line));
  assert.deepEqual(lines.map(({ event }) => event),
    ['game-made', 'game-started', 'game-finished', 'version-mismatch', 'connection-cut-off', 'game-closed']);
  for (const line of lines) assert.deepEqual(Object.keys(line).sort(), ['event', 'game', 'players', 'version', 'watchers']);
  assert.equal(new Set(lines.map(({ game }) => game)).size, 1);
  assert.deepEqual([lines[1].players, lines[1].watchers], [2, 0]);
  const secrets = ['Josephine', 'Kim', gameId, facilitatorPass, players[0].pass(), '192.0.2.1', facilitator.address];
  for (const secret of secrets) assert.ok(!service.logs.join().includes(secret));
});

test('NFR87.7 a game that is deleted after 24 hours leaves one line', async () => {
  const room = await openGame(['Jo']);
  await room.service.passTime(DAY + SECOND);
  assert.deepEqual(room.service.logs.map((line) => JSON.parse(line).event), ['game-made', 'game-deleted']);
});

test('NFR87.1 only what the design lists is stored, in one record for the game', async () => {
  const room = await startGame(await openGame(['Jo', 'Kim']));
  const { storage } = await room.service.roomOf(room.gameId);
  assert.deepEqual([...storage.values.keys()], ['game']);
  assert.ok(!JSON.stringify([...storage.values]).includes('192.0.2'));
  const kinds = [...room.service.list().storage.values.keys()].map((key) => key.split(' ')[0]).sort();
  assert.deepEqual(kinds, ['count', 'game', 'secret']);
  assert.ok(!JSON.stringify([...room.service.list().storage.values]).includes(room.gameId));
});

test('BR40.5 a page that closes its connection gets an answer, so that it is not left half open', async () => {
  const service = await startService();
  const { gameId } = await service.newGame();
  const page = await service.openPage({ gameId });
  await page.leave();
  assert.equal(page.socket.other.hasAnswered, true);
});
