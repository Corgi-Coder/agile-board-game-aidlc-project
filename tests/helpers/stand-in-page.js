'use strict';

// A small stand-in for the browser's page, which knows only what the scripts of the page use, and the page opened on
// it. How the page looks is not checked here.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const engine = require('../../js/engine.js');
const faces = require('../../js/faces.js');
const outlines = require('../../js/outlines.js');
const themes = require('../../js/themes.js');
const timers = require('../../js/timer.js');
const view = require('../../js/view.js');

// Whatever address the project has, a test uses its own. (FR42.4)
function setAddress(code, address) {
  const pattern = /ONLINE_ADDRESS = '[^']*'/;
  assert.match(code, pattern);
  return code.replace(pattern, `ONLINE_ADDRESS = '${address}'`);
}

// In the order of index.html. The rules and the words come in ready-made, because tests compare with them.
const SCRIPTS = ['screens.js', 'page.js', 'online-address.js', 'online-page.js', 'entrance.js'].map((name) => fs.readFileSync(path.join(__dirname, '..', '..', 'js', name), 'utf8'));

const IDS = new Set([...fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8').matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id));

class StandInElement {
  static focused = null; // Of the page that was opened last.

  constructor(tag = '') {
    Object.assign(this, { tag, value: '', className: '', children: [], dataset: {}, attributes: {}, listeners: {}, ownText: '', style: { setProperty() {} } });
    const names = () => this.className.split(' ').filter(Boolean);
    const set = (name, isOn) => { this.className = [...names().filter((other) => other !== name), ...(isOn ? [name] : [])].join(' '); };
    this.classList = { contains: (name) => names().includes(name), toggle: set, add: (name) => set(name, true), remove: (name) => set(name, false) };
  }

  get textContent() {
    return this.ownText + this.children.map((child) => (typeof child === 'string' ? child : child.textContent)).join(' ');
  }

  set textContent(text) {
    this.ownText = String(text);
    this.children = [];
  }

  append(...children) {
    this.children.push(...children);
    for (const child of children) if (typeof child !== 'string') child.parentElement = this;
    // A browser picks the first option that can be chosen, until the page says otherwise. (FR28.1)
    if (this.tag === 'select') this.value = this.children.find(({ disabled }) => !disabled)?.value ?? '';
  }

  replaceChildren(...children) {
    this.textContent = '';
    this.append(...children);
  }

  querySelectorAll(selector) {
    const inside = this.children.filter((child) => typeof child !== 'string').flatMap((child) => [child, ...child.querySelectorAll('*')]);
    if (selector === '*') return inside;
    if (selector === '[data-testid]') return inside.filter(({ dataset }) => dataset.testid);
    return inside.filter(({ classList }) => classList.contains(selector.slice(1)));
  }

  querySelector(selector) { return this.querySelectorAll(selector)[0]; }

  setAttribute(name, value) {
    this.attributes[name] = value;
    if (name === 'class') this.className = value; // How a drawing gets its class.
  }

  addEventListener(type, listener) { this.listeners[type] = listener; }

  getBoundingClientRect() { return this.place || { left: 0, top: 0 }; }

  // Coins fall, and are never taken away here.
  animate() { return {}; }

  focus() { StandInElement.focused = this; }

  // Such as a link that saves a file.
  click() {}

  // A window over the page. Escape closes it without anything that page.js has to do.
  showModal() { this.open = true; }

  close() {
    this.open = false;
    if (this.listeners.close) this.listeners.close();
  }
}

// Opens the page on the setup screen. Every game it starts is the same. Only one timer of the simulation can be
// waiting. The timer for the discussion has a clock that the test moves.
function openSetup({ wantsLessMotion = true } = {}) {
  const elements = {};
  const byId = (id) => {
    if (!IDS.has(id)) return null; // As in a browser: what is not in index.html is not there.
    elements[id] = elements[id] || new StandInElement();
    return elements[id];
  };
  let timer = null;
  const clock = { now: 1700000000000, everySoOften: null };
  StandInElement.focused = new StandInElement();
  const documentElement = new StandInElement('html');
  const document = {
    documentElement,
    get activeElement() { return StandInElement.focused; },
    getElementById: byId,
    createElement: (tag) => new StandInElement(tag),
    createElementNS: (namespace, tag) => new StandInElement(tag),
    querySelector: () => new StandInElement(),
    querySelectorAll: () => ['people', 'board'].flatMap((id) => byId(id).querySelectorAll('[data-testid]')),
  };
  const context = vm.createContext({
    document,
    window: {
      BoardGameEngine: engine, BoardGameView: view, BoardGameFaces: faces, BoardGameTimer: timers, BoardGameThemes: themes, BoardGameOutlines: outlines,
      matchMedia: () => ({ matches: wantsLessMotion }), scrollTo() {}, innerHeight: 720,
    },
    Date: { now: () => clock.now },
    setInterval: (run) => {
      assert.equal(clock.everySoOften, null); // Never two at once.
      clock.everySoOften = run;
      return run;
    },
    clearInterval: (cleared) => { if (cleared === clock.everySoOften) clock.everySoOften = null; },
    Math: Object.assign(Object.create(Math), { random: () => 0.5 }),
    setTimeout: (run, milliseconds) => {
      timer = { run, milliseconds };
      return timer;
    },
    clearTimeout: (cleared) => { if (cleared === timer) timer = null; },
  });
  for (const script of SCRIPTS) vm.runInContext(script.includes('ONLINE_ADDRESS =') ? setAddress(script, '') : script, context);
  return {
    byId,
    theme: () => documentElement.dataset.theme,
    act: (id, type = 'click') => byId(id).listeners[type]({ detail: 1 }),
    timer: () => timer,
    isClockUsed: () => clock.everySoOften !== null,
    passTime: (seconds) => {
      clock.now += 1000 * seconds;
      if (clock.everySoOften) clock.everySoOften();
    },
    tick: () => {
      const { run } = timer;
      timer = null;
      run();
    },
    day: () => Number(byId('day').textContent.match(/\d+/)[0]),
    message: () => byId('message-text').textContent,
    cards: () => byId('board').querySelectorAll('.card'),
  };
}

// The same with a game of four people that has begun, as a player must do first. (FR33.6)
function openPage(options) {
  const page = openSetup(options);
  page.act('start-game');
  return page;
}

module.exports = { StandInElement, setAddress, openSetup, openPage };
