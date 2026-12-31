'use strict';

// The whole page in a stand-in for a browser, connected with the service on a stand-in for Cloudflare. So a test can
// click through an online game with several people, without a network and without waiting.
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { StandInElement, setAddress } = require('./stand-in-page.js');
const { startService } = require('./stand-in-cloudflare.js');

const ROOT = path.join(__dirname, '..', '..');
const HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const SERVICE = 'https://service.test';
const STEP = 250; // In milliseconds.

// The scripts of index.html, in its order. Tests give the address of the service themselves.
const SCRIPTS = [...HTML.matchAll(/<script src="([^"]+)"/g)].map(([, file]) => [file, fs.readFileSync(path.join(ROOT, file), 'utf8')]);
const TAGS = new Map([...HTML.matchAll(/(<(\w+)\b[^>]*\bid="([^"]+)"[^>]*>)([^<]*)/g)].map(([, start, tag, id, text]) => [id, { tag, isHidden: /\shidden(\s|>)/.test(start), text: text.trim() }]));

function createWebSocket(service, sockets) {
  return class {
    constructor(address) {
      sockets.push(this);
      this.address = address;
      if (sockets.isOffline) return; // Never opens. The page gives up by itself.
      this.opening = service.ask(new URL(address).pathname, { headers: { Upgrade: 'websocket' } }).then((response) => {
        if (!response.opened) {
          this.onclose({});
          return;
        }
        this.socket = response.webSocket;
        const missed = this.socket.received.splice(0);
        this.socket.arrive = (text) => { if (!sockets.isOffline) this.onmessage({ data: text }); };
        this.socket.whenClosed = () => this.onclose({});
        this.onopen({});
        for (const text of missed) this.onmessage({ data: text });
        if (!this.socket.isOpen) this.onclose({});
      });
    }

    send(text) { if (this.socket.isOpen && !sockets.isOffline) this.socket.send(text); }

    close() { if (this.socket) service.hangUp(this.socket); }
  };
}

// Opens the page. With a hash it is the link of a game. Several can be open at once, and share the time.
function openBrowser(service, { hash = '', address = SERVICE, protocol = 'https:', storage = new Map(), random = () => 0 } = {}) {
  const elements = new Map();
  const byId = (id) => {
    if (!TAGS.has(id)) return null; // As in a browser: what is not in index.html is not there.
    if (!elements.has(id)) {
      const { tag, isHidden, text } = TAGS.get(id);
      elements.set(id, Object.assign(new StandInElement(tag), { id, hidden: isHidden, ownText: text, select() {} }));
    }
    return elements.get(id);
  };
  const sockets = [];
  const requests = [];
  const asked = []; // The answers to them.
  const saved = [];
  const copied = [];
  let timers = [];
  let focused = new StandInElement('body');
  const listeners = { document: {}, window: {} };
  const { clock } = service;
  class StandInDate extends Date {
    constructor(...values) { super(...(values.length ? values : [clock.now])); }

    static now() { return clock.now; }
  }
  const addTimer = (run, delay, every = null) => {
    const timer = { run, at: clock.now + delay, every };
    timers.push(timer);
    return timer;
  };
  const removeTimer = (timer) => { timers = timers.filter((each) => each !== timer); };
  let currentHash = hash;
  const location = {
    protocol, origin: service.PAGE, pathname: '/agile-board-game-aidlc-project/', reload() { page.reloads += 1; },
    get hash() { return currentHash; },
    set hash(value) { currentHash = value && `#${value.replace(/^#/, '')}`; }, // As a browser does.
  };
  const document = {
    title: 'Agile board game',
    documentElement: new StandInElement('html'),
    body: focused,
    get activeElement() { return StandInElement.focused || focused; },
    getElementById: byId,
    createElement: (tag) => new StandInElement(tag),
    createElementNS: (namespace, tag) => new StandInElement(tag),
    querySelector: () => new StandInElement(),
    querySelectorAll: () => ['people', 'board'].flatMap((id) => byId(id).querySelectorAll('[data-testid]')),
    addEventListener: (type, run) => { listeners.document[type] = run; },
  };
  const window = {
    matchMedia: () => ({ matches: true }), scrollTo() {}, innerHeight: 720, location, print: () => { page.prints += 1; },
    addEventListener: (type, run) => { listeners.window[type] = run; },
    fetch: (target, options) => {
      requests.push(target);
      if (sockets.isOffline) return new Promise(() => {});
      const answer = service.ask(new URL(target).pathname, options);
      asked.push(answer);
      return answer;
    },
    WebSocket: createWebSocket(service, sockets),
    crypto: { subtle: { digest: async (_, bytes) => new Uint8Array(createHash('sha256').update(bytes).digest()).buffer } },
    localStorage: {
      getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: (key) => storage.delete(key),
      key: (index) => [...storage.keys()][index] ?? null, get length() { return storage.size; },
    },
    navigator: { clipboard: { writeText: async (text) => { copied.push(text); } } },
    Blob: class { constructor(parts, options) { Object.assign(this, { text: parts.join(''), ...options }); } },
    URL: { createObjectURL: (blob) => { saved.push(blob); return 'blob:1'; }, revokeObjectURL() {} },
    setTimeout: (run, delay) => addTimer(run, delay), clearTimeout: removeTimer,
    setInterval: (run, delay) => addTimer(run, delay, delay), clearInterval: removeTimer,
  };
  const context = vm.createContext({
    window, document, Date: StandInDate, TextEncoder, btoa,
    setTimeout: window.setTimeout, clearTimeout: removeTimer, setInterval: window.setInterval, clearInterval: removeTimer,
  });
  vm.runInContext('Math', context).random = random; // Of this page only.
  const page = {
    byId, sockets, requests, saved, copied, storage, location, document, listeners,
    reloads: 0,
    prints: 0,
    text: (id) => byId(id).textContent,
    isShown: (id) => !byId(id).hidden,
    click: async (id) => {
      const element = byId(id);
      if (element.hidden || element.disabled) throw new Error(`${id} cannot be clicked`);
      element.listeners.click({ detail: 1 });
      await page.settle();
    },
    // Something that was made by a script, by its test id.
    find: (testId, inId = 'board') => byId(inId).querySelectorAll('[data-testid]').find(({ dataset }) => dataset.testid === testId),
    press: async (element) => {
      page.startPress(element);
      await page.settle();
    },
    // A click also arrives at what is around the element, and here only the first one that listens hears it.
    startPress(element) {
      let place = element;
      while (!place.listeners.click) place = place.parentElement;
      place.listeners.click({ detail: 1 });
    },
    change: async (id, value) => {
      if (value !== undefined) byId(id).value = value;
      byId(id).listeners.change({});
      await page.settle();
    },
    // Twice, because a connection only opens after the link was scrambled, and only then can the page say hello.
    settle: async () => {
      for (let turn = 0; turn < 2; turn += 1) {
        await service.settle();
        await Promise.all([...asked, ...sockets.map(({ opening }) => opening)]);
      }
      await service.settle();
    },
    runTimers() {
      for (const timer of timers.filter(({ at }) => at <= clock.now)) {
        if (timer.every) timer.at = clock.now + timer.every;
        else removeTimer(timer);
        timer.run();
      }
    },
    // The computer has no network: nothing arrives, and nobody is told.
    setOffline: (isOffline) => { sockets.isOffline = isOffline; },
    shownScreen: () => ['first-page', 'lobby-screen', 'setup-screen', 'intro-screen', 'board-screen', 'review-screen', 'results-screen'].find((id) => !byId(id).hidden),
    // The names of the people on the board, with what is said about each.
    people: () => byId('people').children.map((box) => box.children.map((part) => part.textContent).filter(Boolean).join(' | ')),
    actions: () => byId('board').querySelectorAll('.card-action'),
  };
  for (const [file, code] of SCRIPTS) {
    vm.runInContext(file === 'js/online-address.js' ? setAddress(code, address) : code, context, { filename: file });
  }
  return page;
}

// A game with a facilitator and these players in their lobby, each with their own browser.
async function openOnlineGame(names, { watchers = 0 } = {}) {
  const service = await startService();
  const facilitator = openBrowser(service);
  await facilitator.click('start-online-game');
  const { hash } = facilitator.location;
  const open = async (options) => {
    const page = openBrowser(service, { hash, ...options });
    await page.settle();
    return page;
  };
  const players = [];
  for (const name of names) {
    const page = await open();
    page.byId('join-name').value = name;
    await page.click('join-game');
    players.push(page);
  }
  const watching = [];
  for (let count = 0; count < watchers; count += 1) watching.push(await open());
  const room = {
    service, hash, facilitator, players, watching, open,
    everyone: [facilitator, ...players, ...watching],
    // The time passes for the service and for every page.
    pass: async (seconds) => {
      for (let passed = 0; passed < 1000 * seconds; passed += STEP) {
        await service.passTime(STEP);
        for (const page of room.everyone) page.runTimers();
        await Promise.all(room.everyone.map((page) => page.settle()));
      }
    },
    start: async () => {
      await facilitator.click('start-online');
      await facilitator.click('start-round');
      return room;
    },
    // Ends every day of this round, and shows no results yet.
    playRound: async () => {
      while (facilitator.isShown('lead-end-day')) {
        await facilitator.click('lead-end-day');
        await room.pass(0.25); // Nobody clicks faster.
      }
      await room.pass(5); // The pause before the review. (BR41.6)
    },
  };
  return room;
}

module.exports = { openBrowser, openOnlineGame, startService };
