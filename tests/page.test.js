'use strict';

// Runs the real page.js on a small stand-in for the browser's page, which knows only what page.js uses.
// How the page looks is not checked here.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const engine = require('../js/engine.js');
const view = require('../js/view.js');

const PAGE_SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'js', 'page.js'), 'utf8');

class StandInElement {
  constructor() {
    Object.assign(this, { className: '', children: [], dataset: {}, attributes: {}, listeners: {}, ownText: '', style: { setProperty() {} } });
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

  setAttribute(name, value) { this.attributes[name] = value; }

  addEventListener(type, listener) { this.listeners[type] = listener; }

  getBoundingClientRect() { return { left: 0, top: 0 }; }

  focus() {}
}

// Opens the page with a game that is the same every time. Only one timer can be waiting.
function openPage() {
  const elements = {};
  const byId = (id) => {
    elements[id] = elements[id] || new StandInElement();
    return elements[id];
  };
  let timer = null;
  const document = {
    activeElement: new StandInElement(),
    getElementById: byId,
    createElement: () => new StandInElement(),
    createElementNS: () => new StandInElement(),
    querySelector: () => new StandInElement(),
    querySelectorAll: () => byId('board').querySelectorAll('[data-testid]'),
  };
  vm.runInNewContext(PAGE_SCRIPT, {
    document,
    window: { BoardGameEngine: engine, BoardGameView: view, matchMedia: () => ({ matches: true }), scrollTo() {} },
    Math: Object.assign(Object.create(Math), { random: () => 0.5 }),
    setTimeout: (run, milliseconds) => {
      timer = { run, milliseconds };
      return timer;
    },
    clearTimeout: (cleared) => { if (cleared === timer) timer = null; },
  });
  return {
    byId,
    act: (id, type = 'click') => byId(id).listeners[type]({ detail: 1 }),
    timer: () => timer,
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

const FAST = view.SIMULATION_SPEEDS.length - 1;

function startSimulation(page) {
  page.act('start-round');
  page.byId('simulation').value = FAST;
  page.act('simulation', 'change');
}

function simulateUntilDay(page, day) {
  while (page.day() < day) page.tick();
}

test('FR22.3 FR22.4 the simulation waits 4 seconds on the two days with news, and only there', () => {
  const page = openPage();
  startSimulation(page);
  const longWaits = [];
  while (page.timer()) {
    const { milliseconds } = page.timer();
    if (milliseconds !== view.SIMULATION_SPEEDS[FAST].secondsPerAction * 1000) longWaits.push([page.day(), milliseconds, page.message()]);
    page.tick();
  }
  assert.deepEqual(longWaits.map(([day, milliseconds]) => [day, milliseconds]), [[4, 4000], [6, 4000]]);
  assert.match(longWaits[0][2], /An urgent request came in/);
  assert.match(longWaits[1][2], /The customer no longer wants/);
});

test('FR22.3 the simulation can be stopped while it waits, and nobody has acted yet', () => {
  for (const stop of [
    (page) => {
      page.byId('simulation').value = 0;
      page.act('simulation', 'input');
    },
    (page) => page.act('pass'),
  ]) {
    const page = openPage();
    startSimulation(page);
    simulateUntilDay(page, 4);
    assert.match(page.message(), /An urgent request came in/);
    stop(page);
    assert.equal(page.timer(), null);
    assert.equal(page.day(), 4);
  }
});

test('FR22.3 there is no wait when the player ends the days', () => {
  const page = openPage();
  page.act('start-round');
  while (page.day() < 4) page.act('end-day');
  assert.match(page.message(), /An urgent request came in/);
  assert.equal(page.timer(), null);
});

test('FR22.1 NFR32 every card shows its coins, or an amount and one coin, and says it in words', () => {
  const page = openPage();
  page.act('start-round');
  const coinsOf = (card) => {
    const [coins] = card.querySelectorAll('.card-coins');
    const [words] = card.querySelectorAll('.visually-hidden');
    assert.equal(coins.attributes['aria-hidden'], 'true'); // The words say the same.
    return { count: coins.querySelectorAll('.coin').length, amount: coins.querySelectorAll('.coin-amount').map((item) => item.textContent)[0], words: words.textContent };
  };
  const atStart = page.cards().map(coinsOf);
  assert.equal(atStart.length, 24);
  for (const { count, amount, words } of atStart) {
    assert.equal(amount, undefined);
    assert.equal(words, `Worth ${count} coin${count === 1 ? '' : 's'} today`);
  }
  assert.deepEqual([1, 2, 3].map((worth) => atStart.filter(({ count }) => count === worth).length), [8, 8, 8]);
  while (page.day() < 4) page.act('end-day');
  const urgent = page.cards().filter(({ classList }) => classList.contains('card-urgent'));
  assert.deepEqual(urgent.map(coinsOf), [{ count: 1, amount: '6', words: 'Worth 6 coins today' }]);
});

test('FR22.2 on the page the urgent card is named in its title and on its button, and never by its number', () => {
  const page = openPage();
  page.act('start-round');
  while (page.day() < 4) page.act('end-day');
  const [card] = page.cards().filter(({ classList }) => classList.contains('card-urgent'));
  assert.equal(card.querySelectorAll('.card-title')[0].textContent, 'Urgent card');
  assert.equal(card.querySelectorAll('.card-action')[0].attributes['aria-label'], 'Work: Urgent card');
  for (const element of [page.byId('board'), page.byId('message'), page.byId('message-text')]) assert.doesNotMatch(element.textContent, /card 25/i);
});

test('FR22.11 the introduction says how plans can change, after what can go wrong', () => {
  assert.match(openPage().byId('intro-text').textContent, /Work can go wrong: .+ New: plans can change\. /);
});

test('FR22.5 NFR31 in the table a figure never breaks inside its brackets', () => {
  const page = openPage();
  page.act('start-round');
  while (!page.byId('end-day').hidden) page.act('end-day');
  page.act('leave-board');
  const text = page.byId('review-body').textContent;
  assert.match(text, / days? \(\d+\u00a0cards?\)/);
  assert.doesNotMatch(text, /\([^)]* [^)]*\)/); // An ordinary space would let the line break there.
});

test('FR22.13 the loss of the day is shown beside the day, from day 2 until the round is over', () => {
  const page = openPage();
  page.act('start-round');
  assert.equal(page.byId('day-loss').hidden, true);
  page.act('end-day');
  assert.equal(page.byId('day-loss').hidden, false);
  assert.match(page.byId('day-loss').textContent, /^\u2212[\d.]+ coins? today$/);
  while (!page.byId('end-day').hidden) page.act('end-day');
  assert.equal(page.byId('day-loss').hidden, true);
});

test('FR22.3 while the simulation waits for the news, the slider and the message show that it does', () => {
  const page = openPage();
  startSimulation(page);
  simulateUntilDay(page, 4);
  assert.equal(page.byId('simulation-speed').textContent, view.NEWS_BREAK);
  assert.ok(page.byId('message').classList.contains('message-waiting'));
  page.tick();
  assert.equal(page.byId('simulation-speed').textContent, 'Fast');
  assert.ok(!page.byId('message').classList.contains('message-waiting'));
  simulateUntilDay(page, 6);
  page.act('pass');
  assert.equal(page.byId('simulation-speed').textContent, 'Off');
  assert.ok(!page.byId('message').classList.contains('message-waiting'));
});
