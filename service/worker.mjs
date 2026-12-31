// The service of the online games, and the only file that knows Cloudflare: the front door, one program for each game
// (GameRoom), and a list for the service itself (GameList). It has no rules of the game. (ADR-001)
//
// The program of a game can be put to sleep between two messages while its connections stay open. So it never waits
// with a timer in memory, and what a connection needs later is kept with the connection. (NFR79.4, NFR79.5)
import messages from '../js/messages.js';
import incoming from './incoming.js';
import disclosure from './disclosure.js';
import rooms from './online-room.js';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const RETRY_AFTER = 10 * MINUTE; // For a wake-up that failed. (NFR87.10)

const GAMES_PER_HOUR = 20; // From one network. (NFR85.3)
const MOST_WATCHERS = 40; // Besides those who can still join. (NFR85.2)
const MOST_CONNECTIONS = 60;
const MESSAGES_PER_SECOND = 10; // (NFR85.1)
const MESSAGES_PER_MINUTE = { facilitator: 120, player: 120, watcher: 20 };
const CUT_OFF_FOR = 10 * SECOND; // (BR45.2)
const MESSAGES_PER_DAY = 100000; // For one game. From half of it, only the class plays on. (NFR85.4)
const MOST_BROKEN = 10; // (NFR84.2)

const ASK_ON_BOARD = 5 * SECOND; // (BR40.2)
const ASK_ELSEWHERE = MINUTE;
const CALM_AFTER = 10 * MINUTE;
const QUIET_AFTER = HOUR;
const MOST_UNANSWERED = 2;
const SAY_HELLO_WITHIN = 10 * SECOND;
const COME_BACK_WITHIN = 10 * SECOND; // After a restart. (BR40.8)

// ---- Small helpers ----

function toText(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function makeSecret() {
  return toText(crypto.getRandomValues(new Uint8Array(16))); // 128 bits. (NFR82.1)
}

function random() {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
}

// The days of the daily limits, which start at midnight UTC.
function dateOf(now) {
  return new Date(now).toISOString().slice(0, 10);
}

function nextMidnight(now) {
  return Date.parse(dateOf(now)) + DAY;
}

// Cloudflare's own message when something of the free plan is used up for today. (NFR80.1)
function isUsedUp({ message = '' }) {
  return /exceeded/i.test(message);
}

// Only what is needed to find the mistake: the text of an error could hold something that a person typed. (NFR87.3)
function reportError({ name, stack = '' }) {
  const [, place = 'unknown'] = String(stack).match(/\n\s+at (?:async )?([\w.$<>]+)/) || [];
  console.log(JSON.stringify({ event: 'error', version: messages.VERSION, kind: name, place }));
}

// ---- A game ----

// One game with its connections. What is kept with a connection:
// role, placeId, isRemoved: who it is, once it said hello. isWatching, watchName: a visitor who chose only to watch.
// isGone: it is closing, and no longer counts.
// connectedAt; askedAt, nextAt, unanswered: the questions for a sign of life, and when the next one was announced.
// broken: how many messages could not be read. sent: the moments of its last 10 messages. perSecond: how many it sent
// in each second of the last minute.
export class GameRoom {
  static makeSecret = makeSecret; // For the test of NFR82.1.

  constructor(context, env) {
    Object.assign(this, {
      context, env, online: null, isLoaded: false, alarmAt: null, queue: Promise.resolve(),
      comeBackUntil: null, // After a restart, for those who were connected. (BR40.8)
      cutOffs: new Map(), // Of each pass, the moments of the last hour at which it was cut off. (BR45.2)
    });
  }

  // One thing at a time, in the order of arrival. A mistake in one never stops the next. (BR37.2, NFR84.2)
  inTurn(run) {
    const done = this.queue.then(async () => {
      await this.load();
      return run();
    });
    this.queue = done.catch(() => {});
    return done;
  }

  async load() {
    if (this.isLoaded) return;
    this.online = await this.context.storage.get('game') || null;
    this.cutOffs = new Map(await this.context.storage.get('cut-offs'));
    this.alarmAt = await this.context.storage.getAlarm();
    this.isLoaded = true;
    if (this.canGoOn() && this.findMissing().length > 0) {
      this.comeBackUntil = Date.now() + COME_BACK_WITHIN;
      await this.planWakeUp();
    }
  }

  // There is a game, and this version of the service knows its form. (NFR92.2)
  canGoOn() {
    return this.online !== null && rooms.isReadable(this.online);
  }

  // Said to be connected, but without a connection.
  findMissing() {
    const here = this.findConnections().map(({ connection }) => connection);
    const { isFacilitatorConnected, facilitatorLostAt, places } = this.online;
    const isFacilitatorMissing = isFacilitatorConnected && facilitatorLostAt === null && !here.some(({ role }) => role === 'facilitator');
    return [
      ...(isFacilitatorMissing ? [{ role: 'facilitator' }] : []),
      ...places.filter(({ isConnected, placeId }) => isConnected && !here.some((each) => each.placeId === placeId))
        .map(({ placeId }) => ({ role: 'player', placeId })),
    ];
  }

  // ---- What the front door asks ----

  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === '/make') return this.make(await request.json());
    if (pathname === '/check') return Response.json(await this.inTurn(() => this.check()));
    return this.inTurn(() => this.accept());
  }

  make({ gameId, facilitatorPass }) {
    return this.inTurn(async () => {
      const online = rooms.createGame({ gameId, facilitatorPass, logNumber: makeSecret().slice(0, 4), now: Date.now() });
      await this.context.storage.put('game', online);
      this.online = online;
      this.log('game-made');
      await this.planWakeUp();
      return new Response(null, { status: 204 });
    });
  }

  // For the daily check: a game that should be gone is deleted, and otherwise it says when to look again. (NFR87.10)
  async check() {
    if (this.online && this.isOver()) await this.forget('no-game');
    return { checkAfter: this.online ? this.online.lastUsedAt + rooms.KEPT_FOR : null };
  }

  isOver() {
    return this.online.lastUsedAt + rooms.KEPT_FOR <= Date.now();
  }

  // Who it is becomes known with the hello. Of those that wait for that, the oldest makes room. (NFR85.2)
  async accept() {
    const { 0: client, 1: server } = new WebSocketPair();
    const waiting = this.listSockets().filter(({ connection }) => !connection.role);
    if (waiting.length >= MOST_CONNECTIONS) this.sayGoodbye(waiting[0].socket, 'full');
    this.context.acceptWebSocket(server);
    this.keep(server, { role: null, connectedAt: Date.now(), broken: 0, sent: [], perSecond: {} });
    if (this.online) await this.planWakeUp();
    else this.sayGoodbye(server, 'no-game'); // The same for a wrong, a closed and a deleted game. (NFR82.2)
    return new Response(null, { status: 101, webSocket: client });
  }

  // ---- What the pages send ----

  webSocketMessage(socket, text) {
    return this.inTurn(() => this.receive(socket, text)).catch((error) => this.reportTo(socket, text, error));
  }

  webSocketClose(socket) {
    try {
      socket.close(1000); // Without an answer the other side would keep it half open.
    } catch {
      // It was broken off, so nobody waits for an answer.
    }
    return this.inTurn(async () => {
      if (!this.canGoOn() || socket.deserializeAttachment().isGone) return;
      await this.lose([socket]);
      await this.planWakeUp();
    }).catch(reportError);
  }

  webSocketError(socket) {
    return this.webSocketClose(socket);
  }

  // The sender hears that something went wrong, and nothing about what. When the storage is used up for today,
  // everyone hears that. The game is as it was after the last thing that was stored. (NFR84.3, NFR80.1)
  reportTo(socket, text, error) {
    reportError(error);
    if (isUsedUp(error)) {
      for (const each of this.listSockets()) this.sayGoodbye(each.socket, 'used-up', nextMidnight(Date.now()));
      return;
    }
    const message = incoming.read(text);
    if (message) this.send(socket, { kind: 'refused', answers: message.number, reason: 'went-wrong' });
  }

  async receive(socket, text) {
    const connection = socket.deserializeAttachment();
    if (connection.isGone || !this.online) return;
    if (this.isFlood(socket, connection)) await this.cutOff(socket, connection);
    else if (await this.isWithinDay()) await this.handle(socket, incoming.read(text));
    if (this.online) await this.planWakeUp();
  }

  async handle(socket, message) {
    const connection = socket.deserializeAttachment();
    const isExpected = message && (message.kind === 'hello') === (connection.role === null);
    if (!isExpected) {
      await this.countBroken(socket, connection);
      return;
    }
    if (message.kind === 'hello') await this.welcome(socket, message);
    else if (message.kind === 'whole') this.sendWhole(socket, message.number);
    else if (message.kind === 'watch') this.chooseWatching(socket, connection, message);
    else if (message.kind !== 'alive') await this.act(socket, connection, message);
  }

  // As if nothing came, and after ten of them the connection is cut. (BR45.1)
  async countBroken(socket, connection) {
    this.keep(socket, { broken: connection.broken + 1 });
    if (connection.broken + 1 < MOST_BROKEN) return;
    await this.lose([socket], 'broken');
  }

  // ---- Limits (NFR85) ----

  // Every message is a sign of life too. Whoever was a player keeps that limit for a minute, because what they sent as
  // a player still counts.
  isFlood(socket, { role, connectedAt, sent, perSecond, playedUntil = 0 }) {
    const now = Date.now() - connectedAt;
    const second = Math.floor(now / SECOND);
    const lastMinute = Object.entries(perSecond).filter(([each]) => each >= second - 60);
    const counts = Object.fromEntries(lastMinute);
    counts[second] = (counts[second] || 0) + 1;
    this.keep(socket, { unanswered: 0, sent: [...sent, now].slice(-MESSAGES_PER_SECOND), perSecond: counts });
    const isTooFast = sent.length === MESSAGES_PER_SECOND && now - sent[0] < SECOND;
    const inMinute = Object.values(counts).reduce((sum, count) => sum + count, 0);
    return isTooFast || inMinute > MESSAGES_PER_MINUTE[now - playedUntil < MINUTE && playedUntil ? 'player' : role || 'watcher'];
  }

  // For 10 seconds, and the third time in an hour until an hour after the first. It is stored, because the program
  // can be put to sleep meanwhile. That is at most three times an hour for each pass. (BR45.2)
  async cutOff(socket, connection) {
    const pass = this.passOf(connection);
    const now = Date.now();
    const times = [...this.findCutOffs(pass), now];
    this.log('connection-cut-off');
    await this.lose([socket], 'flood', endOfCutOff(times));
    if (!pass) return;
    this.cutOffs.set(pass, times);
    for (const each of this.cutOffs.keys()) if (this.findCutOffs(each).length === 0) this.cutOffs.delete(each);
    await this.context.storage.put('cut-offs', [...this.cutOffs]);
  }

  passOf({ role, placeId }) {
    if (role === 'facilitator') return this.online.facilitatorPass;
    return role === 'player' ? this.online.places.find((place) => place.placeId === placeId).pass : null;
  }

  findCutOffs(pass) {
    return (this.cutOffs.get(pass) || []).filter((moment) => moment > Date.now() - HOUR);
  }

  // Counts this message. The count goes along with the next thing that is stored anyway. (NFR85.4, NFR85.5)
  async isWithinDay() {
    if (!this.canGoOn()) return true;
    const now = Date.now();
    const { count, date } = this.online.messagesToday;
    const today = date === dateOf(now) ? count + 1 : 1;
    if (today <= MESSAGES_PER_DAY) this.online.messagesToday = { count: today, date: dateOf(now) };
    if (today >= MESSAGES_PER_DAY) {
      await this.lose(this.listSockets().map(({ socket }) => socket), 'game-limit', nextMidnight(now));
      return false;
    }
    if (today * 2 === MESSAGES_PER_DAY) {
      const watching = this.listSockets().filter(({ connection }) => connection.role === 'watcher');
      await this.lose(watching.map(({ socket }) => socket), 'watchers-off', nextMidnight(now));
      return true;
    }
    return true;
  }

  // ---- Coming in and going (BR40) ----

  async welcome(socket, { version, gameId, pass, number }) {
    if (version !== messages.VERSION) {
      this.log('version-mismatch');
      this.sayGoodbye(socket, 'version'); // Before anything of the game is sent. (BR45.3)
      return;
    }
    if (!rooms.isReadable(this.online) || gameId !== this.online.gameId) {
      this.sayGoodbye(socket, gameId === this.online.gameId ? 'cannot-continue' : 'no-game');
      return;
    }
    const cutOffs = this.findCutOffs(pass);
    if (cutOffs.length > 0 && endOfCutOff(cutOffs) > Date.now()) {
      this.sayGoodbye(socket, 'flood', endOfCutOff(cutOffs));
      return;
    }
    const role = rooms.findRole(this.online, pass);
    if (role.role === 'watcher') await this.welcomeWatcher(socket, role, number);
    else await this.welcomeBack(socket, role, number);
  }

  async welcomeWatcher(socket, role, number) {
    if (this.online.messagesToday.count * 2 >= MESSAGES_PER_DAY) {
      this.sayGoodbye(socket, 'watchers-off', nextMidnight(Date.now()));
    } else if (this.countWatchers() >= MOST_WATCHERS + rooms.countFreePlaces(this.online) || this.findConnections().length >= MOST_CONNECTIONS) {
      this.sayGoodbye(socket, 'full');
    } else {
      this.keep(socket, role);
      this.sendWhole(socket, number);
      this.ask(socket);
      this.tellWatchers(socket);
    }
  }

  // It is no change of the game, so nothing is stored. (FR43.4)
  chooseWatching(socket, { role }, { number, isWatching, name }) {
    if (role !== 'watcher') {
      this.send(socket, { kind: 'refused', answers: number, reason: 'not-allowed', details: {} });
      return;
    }
    this.keep(socket, { isWatching, watchName: isWatching ? rooms.nameWatcher(name) : '' });
    this.tellAll([], { sender: socket, number });
    this.tellWatchers(socket);
  }

  // The newest page of someone counts. (BR40.7)
  async welcomeBack(socket, role, number) {
    for (const { socket: older, connection } of this.findConnections()) {
      if (connection.role === role.role && connection.placeId === role.placeId) this.sayGoodbye(older, 'replaced');
    }
    this.keep(socket, role);
    await this.change((online, tools) => rooms.connect(online, role, tools), { newcomer: socket });
    this.sendWhole(socket, number);
    this.ask(socket);
  }

  // These connections are over: closed, silent, or cut off for this reason. It is one change, stored once. (BR40.5)
  async lose(sockets, reason = null, backAt = undefined) {
    const lost = sockets.map((socket) => socket.deserializeAttachment()).filter(({ isGone }) => !isGone);
    for (const socket of sockets) {
      if (reason) this.sayGoodbye(socket, reason, backAt);
      else this.keep(socket, { isGone: true });
    }
    await this.disconnect(lost.filter(({ role }) => role === 'facilitator' || role === 'player'), { isSilent: false });
    if (lost.some(({ role }) => role === 'watcher')) this.tellWatchers();
  }

  async disconnect(lost, how) {
    if (lost.length === 0 || !this.canGoOn()) return;
    await this.change((online, tools) => {
      for (const each of lost) rooms.disconnect(online, each, tools, how);
      return { ok: true };
    });
  }

  // ---- Signs of life (BR40.2) ----

  // How long until this connection is asked again, or null when nobody has done anything for an hour.
  findInterval({ role }, now) {
    const unusedFor = now - this.online.lastUsedAt;
    if (unusedFor >= QUIET_AFTER) return null;
    const isPlaying = this.online.phase === 'board' && role !== 'watcher' && unusedFor < CALM_AFTER;
    return isPlaying ? ASK_ON_BOARD : ASK_ELSEWHERE;
  }

  // Never later than announced, and earlier when a round begins or someone does something again.
  findNextQuestion(connection, now) {
    const interval = this.findInterval(connection, now);
    const moments = [connection.nextAt, interval && connection.askedAt + interval].filter((moment) => moment);
    return moments.length ? Math.min(...moments) : null;
  }

  ask(socket) {
    const connection = socket.deserializeAttachment();
    const now = Date.now();
    const interval = this.findInterval(connection, now);
    this.keep(socket, { askedAt: now, nextAt: interval && now + interval, unanswered: (connection.unanswered || 0) + 1 });
    this.send(socket, { kind: 'question', next: interval && interval / SECOND });
  }

  // Those whose turn is near are asked too, so that all of them soon share one wake-up. (NFR79.4)
  async askAll() {
    const now = Date.now();
    const connections = this.findConnections();
    const near = Math.min(...connections.map(({ connection }) => this.findInterval(connection, now) || 0)) / 2;
    const due = connections.filter(({ connection }) => {
      const next = this.findNextQuestion(connection, now);
      return next !== null && next <= now + near;
    });
    const isSilent = ({ connection }) => connection.unanswered >= MOST_UNANSWERED;
    for (const { socket } of due.filter((each) => !isSilent(each))) this.ask(socket);
    return due.filter(isSilent);
  }

  // ---- Changing the game ----

  async act(socket, connection, message) {
    const answer = await this.change((online, tools) => rooms.act(online, connection, message, tools), { sender: socket, number: message.number });
    if (answer.isClosed) await this.forget('closed');
    else if (message.kind === 'join' || message.kind === 'leave') this.tellWatchers(socket);
  }

  // Checks, applies, stores once, and only then tells. Everything is done on a copy, so that a refusal or a mistake
  // changes nothing. (BR37.2, NFR79.3)
  async change(run, { sender = null, number, newcomer = null } = {}) {
    const online = structuredClone(this.online);
    const list = [];
    let last = disclosure.showToAll(this.online);
    const tell = (game) => {
      const next = disclosure.showToAll(game);
      list.push({ revision: game.revision, changes: incoming.compare(last, next) });
      last = next;
    };
    const answer = run(online, { now: Date.now(), random, makeSecret, tell });
    if (!answer.ok) {
      const { ok, reason, ...details } = answer;
      if (sender) this.send(sender, { kind: 'refused', answers: number, reason, details });
      return answer;
    }
    if (!answer.isUnchanged) {
      const { phase } = this.online;
      await this.context.storage.put('game', online);
      this.online = online;
      if (phase === 'lobby' && online.phase === 'introduction') this.log('game-started');
      if (phase === 'review' && online.phase === 'comparison') this.log('game-finished');
    }
    this.changeRoles(answer, sender);
    if (!answer.isClosed) this.tellAll(list, { sender, number, newcomer });
    return answer;
  }

  // Joining, leaving and being removed change who a connection is. (BR36.9, NFR83.5)
  changeRoles({ pass, placeId, freedPlaceId, removedPlaceId }, sender) {
    if (pass) {
      this.keep(sender, { role: 'player', placeId });
      this.send(sender, { kind: 'pass', pass }); // Once, and only to its owner. (NFR83.3)
    }
    for (const { socket, connection } of this.findConnections()) {
      if (connection.role !== 'player') continue;
      const asWatcher = { role: 'watcher', placeId: undefined, playedUntil: Date.now() - connection.connectedAt };
      if (connection.placeId === freedPlaceId) this.keep(socket, asWatcher);
      if (connection.placeId === removedPlaceId) this.keep(socket, { ...asWatcher, isRemoved: true });
    }
  }

  tellAll(list, { sender, number, newcomer }) {
    for (const { socket, connection } of this.findConnections()) {
      if (socket === newcomer || (list.length === 0 && socket !== sender)) continue;
      this.send(socket, { kind: 'changes', list, own: this.ownPart(connection), ...(socket === sender && { answers: number }) });
    }
  }

  // It is no change of the game, so nothing is stored.
  tellWatchers(except = null) {
    for (const { socket, connection } of this.findConnections()) {
      if (socket !== except) this.send(socket, { kind: 'changes', list: [], own: this.ownPart(connection) });
    }
  }

  // ---- What the pages get ----

  keep(socket, details) {
    socket.serializeAttachment({ ...socket.deserializeAttachment(), ...details });
  }

  listSockets() {
    return this.context.getWebSockets().map((socket) => ({ socket, connection: socket.deserializeAttachment() }))
      .filter(({ connection }) => connection && !connection.isGone);
  }

  // Those who said hello.
  findConnections() {
    return this.listSockets().filter(({ connection }) => connection.role);
  }

  countWatchers() {
    return this.findConnections().filter(({ connection }) => connection.role === 'watcher').length;
  }

  ownPart(connection) {
    const watching = this.findConnections().filter((each) => rooms.isWatching(this.online, each.connection));
    return disclosure.showToOne(this.online, connection, watching.map((each) => each.connection.watchName || ''));
  }

  sendWhole(socket, number) {
    const connection = socket.deserializeAttachment();
    this.send(socket, { kind: 'whole', state: { ...disclosure.showToAll(this.online), ...this.ownPart(connection) }, answers: number });
  }

  // Every message has the time of the service. (BR42.3)
  send(socket, message) {
    try {
      socket.send(JSON.stringify({ ...message, time: Date.now() }));
    } catch {
      // The connection is closing, and its close event follows.
    }
  }

  sayGoodbye(socket, reason, backAt) {
    this.keep(socket, { isGone: true });
    this.send(socket, { kind: 'bye', reason, backAt });
    socket.close(1000, reason);
  }

  // One of the agreed lines, with nothing that is personal. (NFR87.7, NFR87.8)
  log(event) {
    const { logNumber, places } = this.online;
    const players = Array.isArray(places) ? places.length : null;
    console.log(JSON.stringify({ event, version: messages.VERSION, game: logNumber, players, watchers: this.countWatchers() }));
  }

  // ---- Waking up and deleting ----

  // One moment, the earliest of everything that is waited for. An earlier one that is planned already stays, because
  // looking too early does no harm and planning again costs a stored row. (NFR79.4)
  async planWakeUp() {
    if (!this.online) return;
    const next = Math.min(...this.listMoments());
    if (this.alarmAt !== null && this.alarmAt <= next) return;
    await this.context.storage.setAlarm(next);
    this.alarmAt = next;
  }

  listMoments() {
    const sockets = this.listSockets().map(({ connection }) => connection);
    const helloUntil = sockets.filter(({ role }) => !role).map(({ connectedAt }) => connectedAt + SAY_HELLO_WITHIN);
    if (!this.canGoOn()) return [this.online.lastUsedAt + rooms.KEPT_FOR, ...helloUntil];
    const now = Date.now();
    const questions = sockets.filter(({ role }) => role).map((connection) => this.findNextQuestion(connection, now)).filter((moment) => moment !== null);
    return [rooms.nextWakeUp(this.online), ...helloUntil, ...questions, ...(this.comeBackUntil === null ? [] : [this.comeBackUntil])];
  }

  async alarm() {
    try {
      await this.inTurn(async () => {
        this.alarmAt = null;
        if (this.online) await this.look();
        await this.planWakeUp();
      });
    } catch (error) {
      reportError(error);
      const next = Date.now() + RETRY_AFTER;
      await this.context.storage.setAlarm(next); // If this fails too, Cloudflare tries again, and later the daily check. (NFR87.10)
      this.alarmAt = next;
    }
  }

  // Everything that is due, in one change, so that it is stored at most once. (NFR79.3)
  async look() {
    const now = Date.now();
    if (this.isOver()) {
      await this.forget('no-game');
      return;
    }
    for (const { socket, connection } of this.listSockets()) {
      if (!connection.role && connection.connectedAt + SAY_HELLO_WITHIN <= now) this.sayGoodbye(socket, 'broken');
    }
    if (!this.canGoOn()) return;
    const silent = await this.askAll();
    for (const { socket } of silent) this.sayGoodbye(socket, 'silent');
    const lost = silent.map(({ connection }) => connection).filter(({ role }) => role !== 'watcher');
    if (this.comeBackUntil !== null && this.comeBackUntil <= now) {
      this.comeBackUntil = null;
      for (const each of this.findMissing()) if (!lost.some(({ placeId, role }) => role === each.role && placeId === each.placeId)) lost.push(each);
    }
    await this.change((online, tools) => {
      for (const each of lost) rooms.disconnect(online, each, tools, { isSilent: true });
      const { isUnchanged } = rooms.wake(online, tools);
      return { ok: true, isUnchanged: isUnchanged && lost.length === 0 };
    });
    if (silent.some(({ connection }) => connection.role === 'watcher')) this.tellWatchers();
  }

  // Nothing of the game is left. (FR49.2, NFR87.5)
  async forget(reason) {
    const address = await messages.scramble(this.online.gameId, crypto.subtle);
    await this.context.storage.deleteAll();
    await this.context.storage.deleteAlarm();
    this.log(reason === 'closed' ? 'game-closed' : 'game-deleted');
    Object.assign(this, { online: null, alarmAt: null, comeBackUntil: null, cutOffs: new Map() });
    for (const { socket } of this.listSockets()) this.sayGoodbye(socket, reason);
    try {
      await askList(this.env, '/forget', { address });
    } catch (error) {
      reportError(error); // The daily check finds that the game is gone.
    }
  }
}

function endOfCutOff(times) {
  return times.length >= 3 ? times[0] + HOUR : times.at(-1) + CUT_OFF_FOR;
}

// ---- The list ----

function askList(env, path, details) {
  return env.GAME_LIST.get(env.GAME_LIST.idFromName('all')).fetch(`https://list${path}`, { method: 'POST', body: JSON.stringify(details) });
}

// What the service has to know apart from any game: when to look at which game, and how many games a network
// started. It has no names and no links, and addresses only scrambled. (NFR87.1, NFR87.2)
export class GameList {
  constructor(context, env) {
    Object.assign(this, { storage: context.storage, env });
  }

  async fetch(request) {
    const { pathname } = new URL(request.url);
    const details = await request.json();
    if (pathname === '/new') return Response.json({ isAllowed: await this.countNewGame(details) });
    if (pathname === '/forget') await this.storage.delete(`game ${details.address}`);
    if (pathname === '/check') await this.checkGames();
    return Response.json({});
  }

  // Exactly 20 in an hour, counted from the first. (NFR85.3)
  async countNewGame({ network, address }) {
    const now = Date.now();
    const key = `count ${await messages.scramble(`${await this.findSecret(now)} ${network}`, crypto.subtle)}`;
    const known = await this.storage.get(key);
    const count = known && known.endsAt > now ? known : { count: 0, endsAt: now + HOUR };
    if (count.count >= GAMES_PER_HOUR) return false;
    await this.storage.put(key, { ...count, count: count.count + 1 });
    await this.storage.put(`game ${address}`, { checkAfter: now + rooms.KEPT_FOR });
    await this.planCleaning();
    return true;
  }

  // It makes the scramble of an address impossible to work out, and is new every day. (NFR87.2)
  async findSecret(now) {
    const known = await this.storage.get('secret');
    if (known && known.madeOn === dateOf(now)) return known.secret;
    const secret = makeSecret();
    await this.storage.put('secret', { secret, madeOn: dateOf(now) });
    return secret;
  }

  // At the end of the first hour, or of the day for the secret.
  async planCleaning() {
    const ends = [...(await this.storage.list({ prefix: 'count ' })).values()].map(({ endsAt }) => endsAt);
    const secret = await this.storage.get('secret');
    if (secret) ends.push(Date.parse(secret.madeOn) + DAY);
    if (ends.length) await this.storage.setAlarm(Math.min(...ends));
  }

  async alarm() {
    try {
      const now = Date.now();
      for (const [key, { endsAt }] of await this.storage.list({ prefix: 'count ' })) if (endsAt <= now) await this.storage.delete(key);
      const secret = await this.storage.get('secret');
      if (secret && Date.parse(secret.madeOn) + DAY <= now) await this.storage.delete('secret');
      await this.planCleaning();
    } catch (error) {
      reportError(error);
      await this.storage.setAlarm(Date.now() + RETRY_AFTER);
    }
  }

  // Once a day, for games whose own wake-ups failed. One that cannot answer is asked again the next day. (NFR87.10)
  async checkGames() {
    const now = Date.now();
    for (const [key, { checkAfter }] of await this.storage.list({ prefix: 'game ' })) {
      if (checkAfter > now) continue;
      try {
        const answer = await (await findRoom(this.env, key.slice('game '.length)).fetch('https://room/check')).json();
        if (answer.checkAfter === null) await this.storage.delete(key);
        else await this.storage.put(key, { checkAfter: answer.checkAfter });
      } catch (error) {
        reportError(error);
      }
    }
  }
}

// ---- The front door ----

function findRoom(env, address) {
  return env.GAME_ROOM.get(env.GAME_ROOM.idFromName(address));
}

// The pages that may play online: the public one, or a few of this computer while testing. (NFR84.4)
function isOwnPage(origin, { ALLOWED_ORIGIN }) {
  return Boolean(origin) && ALLOWED_ORIGIN.split(',').includes(origin);
}

// Someone with the newer kind of address can use any with the same first half. It can be written in several ways, with
// "::" for a row of zeros, so it is written out first. An older address can be at the end of a newer one.
function networkOf(request) {
  const address = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (!address.includes(':')) return address;
  if (address.includes('.')) return address.slice(address.lastIndexOf(':') + 1);
  const [start, end = []] = address.split('::').map((part) => part.split(':').filter(Boolean));
  const groups = [...start, ...Array(8 - start.length - end.length).fill('0'), ...end];
  return groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16)).join(':');
}

async function startGame(request, env) {
  const [gameId, pass] = [makeSecret(), makeSecret()];
  const address = await messages.scramble(gameId, crypto.subtle);
  const { isAllowed } = await (await askList(env, '/new', { network: networkOf(request), address })).json();
  if (!isAllowed) return Response.json({ reason: 'too-many-games' }, { status: 429 });
  await findRoom(env, address).fetch('https://room/make', { method: 'POST', body: JSON.stringify({ gameId, facilitatorPass: pass }) });
  return Response.json({ version: messages.VERSION, gameId, pass });
}

// So that the page may read the answer.
function letPageRead(response, origin) {
  response.headers.set('Access-Control-Allow-Origin', origin);
  response.headers.set('Vary', 'Origin');
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

// The page hears it on a connection that is opened for only that, because a browser does not tell a page why a
// connection was refused. (NFR80.1)
function sayUsedUp() {
  const { 0: client, 1: server } = new WebSocketPair();
  const now = Date.now();
  server.accept();
  server.send(JSON.stringify({ kind: 'bye', reason: 'used-up', backAt: nextMidnight(now), time: now }));
  server.close(1000, 'used-up');
  return new Response(null, { status: 101, webSocket: client });
}

async function answerNew(request, env) {
  try {
    return await startGame(request, env);
  } catch (error) {
    reportError(error);
    if (isUsedUp(error)) return Response.json({ reason: 'used-up', backAt: nextMidnight(Date.now()) }, { status: 503 });
    return Response.json({ reason: 'went-wrong' }, { status: 500 });
  }
}

async function answerJoin(request, env, address) {
  if (request.headers.get('Upgrade') !== 'websocket') return new Response(null, { status: 426 });
  try {
    return await findRoom(env, address).fetch(request);
  } catch (error) {
    reportError(error);
    return isUsedUp(error) ? sayUsedUp() : new Response(null, { status: 500 });
  }
}

// Whether the service is there, and which version. It touches no game. (NFR80.4)
function answerHealth({ RELEASE = 'unknown' }) {
  return Response.json({ ok: true, version: messages.VERSION, release: RELEASE }, { headers: { 'Cache-Control': 'no-store' } });
}

// Open connections only while testing on this computer. (NFR88.1)
function isEncrypted({ protocol, hostname }) {
  return protocol === 'https:' || ['localhost', '127.0.0.1'].includes(hostname);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!isEncrypted(url)) return new Response(null, { status: 403 });
    const { pathname } = url;
    if (pathname === '/health') return answerHealth(env);
    const isNew = pathname === '/new' && request.method === 'POST';
    const [, address] = pathname.match(/^\/join\/([\w-]{43})$/) || [];
    if (!isNew && !address) return new Response(null, { status: 404 });
    const origin = request.headers.get('Origin');
    if (!isOwnPage(origin, env)) return new Response(null, { status: 403 });
    return isNew ? letPageRead(await answerNew(request, env), origin) : answerJoin(request, env, address);
  },

  // Every day, just after the daily limits start again. (NFR87.10)
  async scheduled(event, env) {
    await askList(env, '/check', {}).catch(reportError);
  },
};
