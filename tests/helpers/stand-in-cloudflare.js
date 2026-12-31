'use strict';

// A small stand-in for what Cloudflare gives the service: storage, wake-ups, connections and the time. The time only
// moves when a test says so. The real connections are tried by service/checks/play.mjs.
const { webcrypto } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const messages = require('../../js/messages.js');

const PAGE = 'https://corgi-coder.github.io';
const START = Date.UTC(2026, 11, 28, 9, 0, 0);

const RealResponse = globalThis.Response;

// Node refuses the answer that opens a connection, and Cloudflare does not.
class StandInResponse extends RealResponse {
  constructor(body, options = {}) {
    super(body, options.status === 101 ? { ...options, status: 200 } : options);
    this.opened = options.status === 101;
    this.webSocket = options.webSocket;
  }
}

// One end of a connection. What is sent arrives at the other end, in order.
class StandInSocket {
  constructor() {
    Object.assign(this, { other: null, isOpen: true, attachment: null, handler: null, received: [], closedWith: null });
  }

  accept() { this.isAccepted = true; }

  send(text) {
    if (!this.isOpen) throw new Error('The connection is closed');
    this.other.arrive(String(text));
  }

  arrive(text) { this.received.push(text); }

  close(code = 1000, reason = '') {
    if (!this.isOpen) {
      this.hasAnswered = true; // The other side closed it, and hears that this one knows.
      return;
    }
    this.isOpen = false;
    this.other.isOpen = false;
    this.other.closedWith = { code, reason };
    if (this.other.whenClosed) this.other.whenClosed();
  }

  serializeAttachment(value) {
    const text = JSON.stringify(value);
    if (text.length > 2048) throw new Error('Too much to keep with a connection');
    this.attachment = text;
  }

  deserializeAttachment() { return this.attachment === null ? null : JSON.parse(this.attachment); }
}

class StandInStorage {
  constructor(owner) {
    Object.assign(this, { owner, values: new Map(), alarm: null, isBroken: null, isAlarmBroken: false, writes: 0, alarmWrites: 0 });
  }

  check() { if (this.isBroken) throw new Error(this.isBroken); }

  async get(key) {
    this.check();
    return structuredClone(this.values.get(key));
  }

  async put(key, value) {
    this.check();
    this.writes += 1;
    this.owner.order.push('stored');
    this.values.set(key, structuredClone(value));
  }

  async delete(key) {
    this.check();
    return this.values.delete(key);
  }

  async list({ prefix = '' } = {}) {
    this.check();
    return new Map([...this.values].filter(([key]) => key.startsWith(prefix)).map(([key, value]) => [key, structuredClone(value)]));
  }

  async deleteAll() {
    this.check();
    this.values.clear();
  }

  async getAlarm() { return this.alarm; }

  async setAlarm(moment) {
    if (this.isAlarmBroken) throw new Error('No alarm');
    this.alarmWrites += 1;
    this.alarm = Number(moment);
  }

  async deleteAlarm() { this.alarm = null; }
}

// Starts the service. Everything it logs is kept. (NFR87.7)
async function startService({ settings = {} } = {}) {
  const clock = { now: START };
  const logs = [];
  const order = []; // What was stored and told, in the order in which it happened. (NFR79.3)
  Object.assign(globalThis, {
    Response: StandInResponse,
    WebSocketPair: class {
      constructor() {
        const [client, server] = [new StandInSocket(), new StandInSocket()];
        Object.assign(client, { other: server });
        Object.assign(server, { other: client });
        return { 0: client, 1: server };
      }
    },
  });
  Date.now = () => clock.now;
  console.log = (line) => logs.push(line);
  const service = await import(pathToFileURL(path.join(__dirname, '..', '..', 'service', 'worker.mjs')));
  const programs = new Map();

  function createNamespace(kind, className) {
    return {
      isBroken: null,
      idFromName: (name) => ({ name }),
      get({ name }) {
        const find = () => findProgram(kind, className, name);
        return {
          fetch: async (address, options) => {
            if (this.isBroken) throw new Error(this.isBroken);
            const program = find();
            const request = address instanceof Request ? address : new Request(address, options);
            return program.instance.fetch(request);
          },
        };
      },
    };
  }

  function findProgram(kind, className, name) {
    const key = `${kind}/${name}`;
    if (!programs.has(key)) {
      const program = { name, order, sockets: [] };
      program.storage = new StandInStorage(program);
      programs.set(key, program);
      startProgram(program, className);
    }
    return programs.get(key);
  }

  function startProgram(program, className) {
    program.className = className;
    program.context = {
      storage: program.storage,
      acceptWebSocket(socket) {
        program.sockets.push(socket);
        // Everything that arrives waits for its turn, as at Cloudflare.
        socket.arrive = (text) => {
          program.busy = (program.busy || Promise.resolve()).then(() => program.instance.webSocketMessage(socket, text));
        };
        const { send } = socket;
        socket.send = (text) => {
          order.push('told');
          send.call(socket, text);
        };
      },
      getWebSockets: () => program.sockets.filter(({ isOpen }) => isOpen),
      blockConcurrencyWhile: (run) => run(),
      waitUntil() {},
    };
    program.instance = new service[className](program.context, env);
  }

  const env = { ALLOWED_ORIGIN: PAGE, RELEASE: 'test', ...settings };
  env.GAME_ROOM = createNamespace('room', 'GameRoom');
  env.GAME_LIST = createNamespace('list', 'GameList');

  // Until nothing is left to do. Scrambling takes a few turns of its own.
  async function settle() {
    for (let turn = 0; turn < 6; turn += 1) {
      await Promise.all([...programs.values()].map(({ busy }) => busy));
      await new Promise((done) => { setImmediate(done); });
    }
  }

  const ask = (address, { origin = PAGE, ip = '192.0.2.1', ...options } = {}) => service.default.fetch(
    new Request(`https://service.test${address}`, { ...options, headers: { ...(origin && { Origin: origin }), 'CF-Connecting-IP': ip, ...options.headers } }), env,
  );

  async function newGame(options) {
    const response = await ask('/new', { method: 'POST', ...options });
    return response.json();
  }

  // Opens the link as a page does. Without a pass it is a visitor. (FR43.1)
  async function openPage({ gameId, pass, version = messages.VERSION, sayHello = true, ...options }) {
    const address = await messages.scramble(gameId, webcrypto.subtle);
    const response = await ask(`/join/${address}`, { ...options, headers: { Upgrade: 'websocket' } });
    if (!response.opened) return { status: response.status };
    const socket = response.webSocket;
    const page = createPage(socket);
    page.address = address;
    if (sayHello) page.send('hello', { version, gameId, ...(pass && { pass }) });
    await settle();
    return page;
  }

  // What a page knows: the state, put together from what it was sent. (BR42.3)
  function createPage(socket) {
    let number = 0;
    const page = {
      socket,
      isSilent: false, // Its computer sleeps, or its network is gone, and nobody was told. (BR40.2)
      send(kind, details = {}) {
        number += 1;
        if (socket.isOpen) socket.send(JSON.stringify({ kind, number, ...details })); // A browser drops what comes too late.
        return number;
      },
      sendRaw: (text) => { if (socket.isOpen) socket.send(text); },
      ask: async (kind, details) => {
        const sent = page.send(kind, details);
        await settle();
        return page.heard().find((message) => message.answers === sent);
      },
      heard: () => socket.received.map((text) => JSON.parse(text)),
      last: (kind) => page.heard().findLast((message) => message.kind === kind),
      state: () => page.heard().reduce((state, message) => {
        if (message.kind === 'whole') return message.state;
        if (message.kind !== 'changes') return state;
        return { ...message.list.reduce((before, { changes }) => messages.apply(before, changes), state), ...message.own };
      }, null),
      pass: () => page.last('pass')?.pass,
      leave: async () => {
        await hangUp(socket);
        await settle();
      },
    };
    const { arrive } = socket;
    socket.arrive = (text) => {
      arrive.call(socket, text);
      if (JSON.parse(text).kind === 'question' && !page.isSilent) page.send('alive');
    };
    return page;
  }

  // Lets the time pass, with every wake-up at its own moment. (NFR79.4)
  async function passTime(milliseconds) {
    const end = clock.now + milliseconds;
    let wakeUps = 0;
    for (;;) {
      const next = [...programs.values()].filter(({ storage }) => storage.alarm !== null && storage.alarm <= end)
        .sort((first, second) => first.storage.alarm - second.storage.alarm)[0];
      if (!next) break;
      clock.now = Math.max(clock.now, next.storage.alarm);
      next.storage.alarm = null;
      wakeUps += 1;
      await next.instance.alarm().catch(() => {}); // Cloudflare tries a few more times, and then gives up.
      await settle();
    }
    clock.now = end;
    return wakeUps;
  }

  // What a browser does when its page closes a connection.
  const hangUp = async (socket) => {
    if (!socket.isOpen) return;
    socket.isOpen = false;
    socket.other.isOpen = false;
    const program = [...programs.values()].find(({ sockets }) => sockets.includes(socket.other));
    if (program) await program.instance.webSocketClose(socket.other);
  };

  return {
    PAGE, clock, hangUp, logs, order, env, service, programs, settle, ask, newGame, openPage, passTime,
    roomOf: async (gameId) => programs.get(`room/${await messages.scramble(gameId, webcrypto.subtle)}`),
    list: () => programs.get('list/all'),
    checkEveryDay: () => service.default.scheduled({}, env, { waitUntil() {} }),
    // The program is thrown out of its memory. Connections stay open if it only slept. (FR46.7)
    restart: (program, { keepsConnections = false } = {}) => {
      if (!keepsConnections) {
        for (const socket of program.sockets) socket.close(1006);
        program.sockets = [];
      }
      program.busy = undefined;
      startProgram(program, program.className);
    },
  };
}

module.exports = { startService, PAGE, START };
