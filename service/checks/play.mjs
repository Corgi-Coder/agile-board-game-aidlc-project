// Plays with real connections. The pretend people use js/service-link.js, as the page does. (NFR93.2)
//
//   node service/checks/play.mjs --on-this-computer --tools <folder with Wrangler>
//     Runs the service on this computer, plays a whole game with 33 connections, and disturbs it in every way.
//   node service/checks/play.mjs --service <address> --page <address>
//     Plays a whole game with 33 connections on a published service, and measures it.
//   node service/checks/play.mjs --service <address> --page <address> --short
//     Only starts a game, joins it and closes it.
//   node service/checks/play.mjs --service <address> --fill <link of a game> --players 5
//     Fills a game with pretend players, who play along until it is closed.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const engine = require('../../js/engine.js');
const messages = require('../../js/messages.js');
const words = require('../../js/online-words.js');
const { createLink } = require('../../js/service-link.js');

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const LOCAL_PORT = 8791;
const PLAYERS = 12;
const WATCHERS = 20;
const SECOND = 1000;

const wait = (milliseconds) => new Promise((done) => { setTimeout(done, milliseconds); });
const hasOption = (name) => process.argv.includes(`--${name}`);
const readOption = (name, otherwise) => (hasOption(name) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : otherwise);
const say = (text) => console.log(text);

async function until(isTrue, what, seconds = 30) {
  const end = Date.now() + seconds * SECOND;
  while (!isTrue()) {
    if (Date.now() > end) throw new Error(`This did not happen within ${seconds} seconds: ${what}`);
    await wait(20);
  }
}

// ---- The service on this computer ----

// Wrangler keeps everything on this computer, in a folder that goes away again, and asks nothing of Cloudflare.
async function startService(tools, page) {
  const wrangler = path.join(tools, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  const folder = await mkdtemp(path.join(os.tmpdir(), 'board-game-check-'));
  const service = { address: `http://localhost:${LOCAL_PORT}`, program: null, log: '' };

  service.start = async () => {
    service.program = spawn(process.execPath, [
      wrangler, 'dev', '--config', path.join(ROOT, 'service', 'wrangler.jsonc'), '--env', 'local', '--local', '--ip', '127.0.0.1',
      '--port', String(LOCAL_PORT), '--persist-to', folder, '--var', `ALLOWED_ORIGIN:${page}`,
    ], {
      cwd: folder,
      env: {
        ...process.env, CLOUDFLARE_CF_FETCH_ENABLED: 'false', WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', WRANGLER_LOG_PATH: folder, CI: 'true',
      },
    });
    for (const stream of ['stdout', 'stderr']) service.program[stream].on('data', (text) => { service.log += text; });
    for (let tries = 0; tries < 120; tries += 1) {
      const answer = await fetch(`${service.address}/health`).then((response) => response.json()).catch(() => null);
      if (answer) return answer;
      await wait(250);
    }
    throw new Error(`The service did not start.\n${service.log}`);
  };

  // Only our own program, with the ones that it started.
  service.stop = async () => {
    const { program } = service;
    if (!program || program.exitCode !== null || program.signalCode !== null) return;
    const hasEnded = new Promise((done) => { program.once('exit', done); });
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(program.pid), '/t', '/f']);
    else program.kill();
    await hasEnded;
  };

  service.cleanUp = async () => {
    await service.stop();
    await wait(500);
    await rm(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    await rm(path.join(ROOT, 'service', '.wrangler', 'tmp'), { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  };
  return service;
}

// ---- Pretend people ----

const traffic = { sent: 0, received: 0, bytes: 0, largestMove: 0, largestOther: 0, largestWhole: 0 };

// A move that ends no day, anything else that changes, or a whole state. (NFR81.4)
function findKind({ kind, list }) {
  if (kind === 'whole') return 'largestWhole';
  const paths = (list || []).flatMap(({ changes }) => changes.map(([[first]]) => first));
  return paths.includes('latest') && !paths.includes('lastDayEnd') && !paths.includes('phase') ? 'largestMove' : 'largestOther';
}

// What js/service-link.js needs of a browser. Every connection says which page it comes from, as a browser does.
function createBrowser(page, { sockets, sentTimes }) {
  return {
    fetch: (address, options) => fetch(address, { ...options, headers: { Origin: page } }),
    WebSocket: class extends WebSocket {
      constructor(address) {
        super(address, { headers: { Origin: page } });
        sockets.push(this);
        this.addEventListener('message', ({ data }) => {
          const size = Buffer.byteLength(data);
          traffic.received += 1;
          traffic.bytes += size;
          const kind = findKind(JSON.parse(data));
          traffic[kind] = Math.max(traffic[kind], size);
        });
      }

      send(text) {
        traffic.sent += 1;
        sentTimes.push(performance.now());
        super.send(text);
      }
    },
    subtle: crypto.subtle, storage: null, now: Date.now, random: Math.random, setTimeout, clearTimeout,
  };
}

// One page: a facilitator, a player or a watcher.
function createPerson(name, { address, page }) {
  const person = { name, state: null, connection: 'opening', reason: null, refusals: [], timesLost: 0, sockets: [], sentTimes: [], seenAt: new Map(), sentAt: new Map() };
  const link = createLink({
    address,
    browser: createBrowser(page, person),
    onChange: ({ states, answers }) => {
      const now = performance.now();
      for (const { revision } of states) if (!person.seenAt.has(revision)) person.seenAt.set(revision, now);
      person.state = states.at(-1);
      if (person.sentAt.has(answers)) person.moves.push({ revision: person.state.revision, sentAt: person.sentAt.get(answers) });
    },
    onRefusal: (refusal) => person.refusals.push(refusal),
    onConnection: ({ kind, reason }) => {
      Object.assign(person, { connection: kind, reason });
      if (kind === 'lost') person.timesLost += 1;
    },
  });
  return Object.assign(person, {
    link,
    moves: [],
    act: (kind, details) => {
      const number = link.send(kind, details);
      if (number !== null) person.sentAt.set(number, performance.now());
      return number;
    },
    isIn: () => person.connection === 'connected' && link.isReady(),
  });
}

async function openGame(where) {
  const facilitator = createPerson('the facilitator', where);
  const { ok, gameId, reason } = await facilitator.link.startGame();
  if (!ok) throw new Error(`No game could be started: ${reason}`);
  await facilitator.link.open(gameId);
  await until(facilitator.isIn, 'the facilitator gets in');
  return { facilitator, gameId };
}

async function comeIn(person, gameId) {
  await person.link.open(gameId);
  await until(() => person.isIn() || person.connection === 'over', `${person.name} gets in`);
  if (!person.isIn()) throw new Error(`${person.name} did not get in: ${person.reason}`);
}

async function join(person, gameId) {
  await comeIn(person, gameId);
  person.act('join', { name: '', character: null });
  await until(() => person.state.you.role === 'player' || person.refusals.length > 0, `${person.name} joins`);
  if (person.state.you.role !== 'player') throw new Error(`${person.name} could not join: ${person.refusals[0].reason}`);
}

// The next move of someone who does what the computer would do, from only what their page knows.
function playOnce({ state, act, link, isIn }) {
  if (!isIn() || link.isWaiting() || state.phase !== 'board' || !state.waitingFor.includes(state.you.placeId)) return;
  const { round } = words.toGame(state);
  const moment = { round: state.roundNumber, day: state.game.day };
  const action = engine.chooseAction(round, state.you.personId);
  if (action.type === 'work') act('work', { card: action.cardId, ...moment });
  else if (action.type === 'take') act('take', { card: action.cardId, column: action.column, ...moment });
  else act('clock-out', moment);
}

// Until it is stopped. The pauses differ, as with people.
function keepPlaying(person, shortest, longest) {
  let timer = null;
  const goOn = () => {
    playOnce(person);
    timer = setTimeout(goOn, shortest + Math.random() * (longest - shortest));
  };
  goOn();
  return () => clearTimeout(timer);
}

// ---- What is measured ----

function describeSpeed(everyone) {
  const times = everyone.flatMap(({ moves }) => moves).flatMap(({ revision, sentAt }) => (
    everyone.filter(({ seenAt }) => seenAt.has(revision)).map(({ seenAt }) => seenAt.get(revision) - sentAt)
  )).sort((first, second) => first - second);
  const within = (part) => times[Math.min(times.length - 1, Math.floor(times.length * part))];
  return { count: everyone.flatMap(({ moves }) => moves).length, most: within(0.95), nearlyAll: within(0.99), slowest: times.at(-1) };
}

// ---- A whole game (NFR81.1) ----

async function playWholeGame(where, disturb = {}) {
  const start = performance.now();
  const { facilitator, gameId } = await openGame(where);
  const players = Array.from({ length: PLAYERS }, (_, index) => createPerson(`player ${index + 1}`, where));
  for (const player of players) await join(player, gameId); // One by one, so that everyone knows which place they have.
  const watchers = Array.from({ length: WATCHERS }, (_, index) => createPerson(`watcher ${index + 1}`, where));
  await Promise.all(watchers.map((watcher) => comeIn(watcher, gameId)));
  const everyone = [facilitator, ...players, ...watchers];
  await until(() => facilitator.state.watchers.length === WATCHERS, 'everyone is in');
  say(`${everyone.length} connections are in one game.`);

  const phase = () => facilitator.state.phase;
  facilitator.act('start-game');
  await until(() => phase() === 'introduction', 'the first introduction');
  const stops = players.map((player) => keepPlaying(player, 700, 1100)); // At most 86 in a minute, with room for the rest.
  try {
    for (let round = 1; round <= 3; round += 1) {
      const game = words.toGame(facilitator.state);
      if (engine.needsLimits(game)) facilitator.act('limits', { limits: { analysis: 3, dev: 4, test: 3 } });
      if (engine.needsGuess(game)) facilitator.act('guess', { guess: 'less' });
      facilitator.act('start-round', { phase: 'introduction', round });
      await until(() => phase() === 'board', `round ${round} begins`);
      const started = performance.now();
      if (disturb[round]) await disturb[round]({ facilitator, players, watchers, everyone, gameId, where, stops });
      await until(() => phase() === 'review', `the end of round ${round}`, 180);
      say(`Round ${round} took ${((performance.now() - started) / SECOND).toFixed(0)} seconds.`);
      facilitator.act('show-results', { round });
      await until(() => facilitator.state.isRevealed, 'the results of the round');
      facilitator.act('go-on', { phase: 'review', round });
      await until(() => phase() === (round === 3 ? 'comparison' : 'introduction'), 'the next screen');
    }
  } finally {
    for (const stop of stops) stop();
  }
  const { revision, figures } = facilitator.state;
  assert.equal(figures.length, 3);
  const present = everyone.filter((person) => !person.isLeftOut);
  await until(() => present.every((person) => person.isIn() && person.state.revision >= revision), 'everyone has the results');
  for (const person of present) assert.deepEqual(person.state.figures, figures, `${person.name} sees other results`);

  facilitator.act('close');
  await until(() => present.every(({ reason }) => reason === 'closed'), 'everyone hears that the game is closed');
  const late = createPerson('someone too late', where);
  await late.link.open(gameId);
  await until(() => late.reason === 'no-game', 'a closed game is gone');
  for (const person of [...everyone, late]) person.link.leave();

  const { count, most, nearlyAll, slowest } = describeSpeed(everyone);
  say(`${count} actions in ${((performance.now() - start) / SECOND).toFixed(0)} seconds. From the click to every screen: 95% within ${most.toFixed(0)} ms, 99% within ${nearlyAll.toFixed(0)} ms, the slowest ${slowest.toFixed(0)} ms.`);
  say(`Messages: ${traffic.sent} to the service (${Math.ceil(traffic.sent / 20)} requests of the free plan), ${traffic.received} back, ${(traffic.bytes / 1e6).toFixed(1)} MB. The largest move ${traffic.largestMove} bytes, the largest other change ${traffic.largestOther} bytes, the largest whole state ${traffic.largestWhole} bytes.`);
  assert.ok(traffic.largestMove <= 5000 && traffic.largestWhole <= 100000, 'NFR81.4: a move is at most 5 kB, and a whole state 100 kB');
  return { most, nearlyAll };
}

function checkSpeed({ most, nearlyAll }) {
  assert.ok(most <= SECOND, 'NFR81.1: 95% of the moves have to show within 1 second');
  assert.ok(nearlyAll <= 2 * SECOND, 'NFR81.1: 99% of the moves have to show within 2 seconds');
}

// ---- Disturbances ----

const moveCount = ({ players }) => players.reduce((sum, { moves }) => sum + moves.length, 0);

// Connections that break come back by themselves, to the same place. (FR46.2)
async function breakConnections({ players }) {
  await wait(2 * SECOND);
  const broken = players.slice(0, 3);
  const places = broken.map(({ state }) => state.you.placeId);
  const before = broken.map(({ timesLost }) => timesLost); // The first can be back before the last one notices.
  for (const { sockets } of broken) sockets.at(-1).close();
  await until(() => broken.every(({ timesLost }, index) => timesLost > before[index]), 'the connections are lost');
  await until(() => broken.every((person) => person.isIn()), 'they come back');
  assert.deepEqual(broken.map(({ state }) => state.you.placeId), places);
  say('Three broken connections came back by themselves, each to its own place.');
}

// A connection of its own, which does not follow the rules of the page.
async function openRaw({ address, page }, gameId) {
  const socket = new WebSocket(`${address.replace(/^http/, 'ws')}/join/${await messages.scramble(gameId, crypto.subtle)}`, { headers: { Origin: page } });
  const heard = [];
  const raw = { socket, heard, isClosed: false };
  socket.addEventListener('message', ({ data }) => heard.push(JSON.parse(data)));
  socket.addEventListener('close', () => { raw.isClosed = true; });
  await new Promise((done) => { socket.addEventListener('open', done, { once: true }); });
  socket.send(JSON.stringify({ kind: 'hello', number: 1, version: messages.VERSION, gameId }));
  await until(() => heard.some(({ kind }) => kind === 'whole'), 'a visitor gets in');
  return raw;
}

// Ten broken messages cut only the one who sends them, and nothing else happens. (NFR84.2)
async function sendBroken({ where, gameId, facilitator }) {
  const before = structuredClone(facilitator.state.people);
  const raw = await openRaw(where, gameId);
  const broken = ['', '{', 'null', '[]', '{"kind":"nothing","number":2}', '{"kind":"work","number":3,"card":"1"}', '{"kind":"__proto__","number":4}',
    '{"kind":"end-day","number":5,"round":1}', 'x'.repeat(2001), '{"kind":"join","number":-1,"name":"","character":null}'];
  for (const text of broken) {
    raw.socket.send(text);
    await wait(120); // Slower than the limit, so that it is the content that counts.
  }
  await until(() => raw.isClosed, 'the sender of broken messages is cut off');
  assert.equal(raw.heard.at(-1).reason, 'broken');
  assert.deepEqual(facilitator.state.people.map(({ name }) => name), before.map(({ name }) => name));
  say('After ten broken messages only their sender was cut off.');
}

// A hundred messages at once, while a player makes a move. (NFR85.1)
async function sendMany(game) {
  const raw = await openRaw(game.where, game.gameId);
  const before = moveCount(game);
  const start = performance.now();
  for (let number = 2; number < 102; number += 1) raw.socket.send(JSON.stringify({ kind: 'whole', number }));
  await until(() => raw.isClosed, 'the one who sends too much is cut off');
  assert.equal(raw.heard.at(-1).reason, 'flood');
  await until(() => moveCount(game) > before, 'the next move of a player', 5);
  const moves = game.players.flatMap((player) => player.moves).filter(({ sentAt }) => sentAt > start);
  const slowest = Math.max(...moves.map(({ revision, sentAt }) => game.facilitator.seenAt.get(revision) - sentAt));
  assert.ok(slowest <= SECOND, 'NFR85.1: another move has to show within a second');
  say(`A hundred messages at once cut off only their sender. The next move showed within ${slowest.toFixed(0)} ms.`);
}

// Just under 10 in a second for a minute. The limit of 120 in a minute stops it, and the others play on. (NFR85.1)
async function sendSteadily(game) {
  const flooder = game.players.at(-1);
  game.stops.at(-1)();
  flooder.isLeftOut = true;
  const before = moveCount(game);
  const start = performance.now();
  let sentBefore = 0; // In the minute before the first cut-off, with the moves and the answers to the service.
  const { sentTimes } = flooder;
  let cutOffs = 0;
  let wasIn = true;
  for (let turn = 1; performance.now() - start < 60 * SECOND; turn += 1) {
    if (flooder.isIn()) flooder.link.send('whole');
    if (wasIn && !flooder.isIn()) {
      cutOffs += 1;
      sentBefore ||= sentTimes.filter((time) => time > performance.now() - 60 * SECOND).length;
    }
    wasIn = flooder.isIn();
    await wait(Math.max(0, start + turn * 115 - performance.now())); // With the answers to the service, almost 9 in a second.
  }
  assert.ok(cutOffs >= 1, 'NFR85.1: more than 120 messages in a minute have to be stopped');
  assert.ok(sentBefore >= 119, `NFR85.1: cut off after ${sentBefore} messages in a minute, although none came too fast`);
  assert.ok(moveCount(game) > before, 'The others have to play on');
  say(`Just under 10 messages in a second for a minute: cut off after ${sentBefore} in that minute, and ${cutOffs} times in all. The others made ${moveCount(game) - before} moves meanwhile.`);
}

// The service stops in the middle of a day and starts again. Nothing that was accepted is lost. (FR46.7)
async function restart(service, { facilitator, everyone }) {
  await wait(3 * SECOND);
  await service.stop();
  await until(() => everyone.every(({ connection }) => connection === 'lost'), 'everyone notices');
  const newest = Math.max(...everyone.map(({ state }) => state.revision));
  const { game, roundNumber } = structuredClone(everyone.find(({ state }) => state.revision === newest).state);
  await service.start();
  const start = performance.now();
  await until(() => everyone.every((person) => person.isIn()), 'everyone comes back', 40);
  assert.ok(facilitator.state.revision >= newest, 'FR46.7: a move was lost');
  assert.ok(facilitator.state.roundNumber > roundNumber || facilitator.state.game.day >= game.day);
  say(`After a restart all ${everyone.length} were back in ${((performance.now() - start) / SECOND).toFixed(1)} seconds, and nothing was lost.`);
}

// Another page cannot use the service. (NFR84.4)
async function comeFromElsewhere({ address }, gameId) {
  const refused = await fetch(`${address}/new`, { method: 'POST', headers: { Origin: 'https://example.com' } });
  assert.equal(refused.status, 403);
  const socket = new WebSocket(`${address.replace(/^http/, 'ws')}/join/${await messages.scramble(gameId, crypto.subtle)}`, { headers: { Origin: 'https://example.com' } });
  const result = await new Promise((done) => {
    for (const kind of ['open', 'error', 'close']) socket.addEventListener(kind, () => done(kind));
  });
  assert.notEqual(result, 'open');
  say('Another page cannot start a game or join one.');
}

// ---- What can be asked for ----

async function checkOnThisComputer() {
  const page = 'http://localhost:8790';
  const service = await startService(readOption('tools', path.join(ROOT, '..', 'agile-board-game-tools')), page);
  try {
    const health = await service.start();
    assert.equal(health.version, messages.VERSION);
    const where = { address: service.address, page };
    const result = await playWholeGame(where, {
      1: async (game) => {
        await comeFromElsewhere(where, game.gameId);
        await breakConnections(game);
        await sendBroken(game);
        await sendMany(game);
      },
      2: (game) => restart(service, game),
      3: sendSteadily,
    });
    checkSpeed(result);
    const errors = service.log.split('\n').filter((line) => /"event":"error"|Uncaught/.test(line));
    assert.deepEqual(errors, [], 'The service reported errors');
  } finally {
    await service.cleanUp();
  }
}

// After publishing: does it start a game, let someone join, and close it?
async function checkShortly(where) {
  const { facilitator, gameId } = await openGame(where);
  const player = createPerson('a player', where);
  await join(player, gameId);
  facilitator.act('close');
  await until(() => player.reason === 'closed', 'the player hears that the game is closed');
  for (const { link } of [facilitator, player]) link.leave();
  say('A game was started, joined and closed.');
}

async function fill(where, link) {
  const gameId = new URL(link).hash.slice(1);
  const count = Number(readOption('players', 5));
  if (!Number.isInteger(count) || count < 1 || count > PLAYERS) throw new Error(`--players has to be 1 to ${PLAYERS}`);
  const players = Array.from({ length: count }, (_, index) => createPerson(`player ${index + 1}`, where));
  for (const player of players) await join(player, gameId);
  say(`${count} pretend ${count === 1 ? 'player has' : 'players have'} joined. They play until the game is closed, or until you press Ctrl+C.`);
  const stops = players.map((player) => keepPlaying(player, 1500, 6000));
  await until(() => players.every(({ connection }) => connection === 'over'), 'the game is closed', 48 * 60 * 60);
  for (const stop of stops) stop();
}

const where = { address: readOption('service', `http://localhost:${LOCAL_PORT}`), page: readOption('page', 'http://localhost:8790') };
try {
  if (hasOption('on-this-computer')) await checkOnThisComputer();
  else if (hasOption('fill')) await fill({ ...where, page: new URL(readOption('fill')).origin }, readOption('fill'));
  else if (hasOption('short')) await checkShortly(where);
  else if (hasOption('service')) checkSpeed(await playWholeGame(where));
  else throw new Error('Say what to do: --on-this-computer, --service, --short or --fill. The first lines of this file explain them.');
  say('Everything passed.');
  process.exit(0);
} catch (error) {
  console.error(error);
  process.exit(1);
}
