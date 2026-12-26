'use strict';

// Runs the real page.js on a small stand-in for the browser's page, which knows only what page.js uses.
// How the page looks is not checked here.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const engine = require('../js/engine.js');
const faces = require('../js/faces.js');
const view = require('../js/view.js');

const PAGE_SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'js', 'page.js'), 'utf8');

class StandInElement {
  constructor(tag = '') {
    Object.assign(this, { tag, className: '', children: [], dataset: {}, attributes: {}, listeners: {}, ownText: '', style: { setProperty() {} } });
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

  setAttribute(name, value) {
    this.attributes[name] = value;
    if (name === 'class') this.className = value; // How a drawing gets its class.
  }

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
    createElementNS: (namespace, tag) => new StandInElement(tag),
    querySelector: () => new StandInElement(),
    querySelectorAll: () => byId('board').querySelectorAll('[data-testid]'),
  };
  vm.runInNewContext(PAGE_SCRIPT, {
    document,
    window: { BoardGameEngine: engine, BoardGameView: view, BoardGameFaces: faces, matchMedia: () => ({ matches: true }), scrollTo() {} },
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

const STEADY = view.SIMULATION_SPEEDS.findIndex(({ name }) => name === 'Steady');

function startSimulation(page, speed = FAST) {
  page.act('start-round');
  page.byId('simulation').value = speed;
  page.act('simulation', 'change');
}

function simulateUntilDay(page, day) {
  while (page.day() < day) page.tick();
}

test('FR22.3 FR22.4 below Fast, the simulation waits 4 seconds on the two days with news, and only there', () => {
  const page = openPage();
  startSimulation(page, STEADY);
  const longWaits = [];
  while (page.timer()) {
    const { milliseconds } = page.timer();
    if (milliseconds !== view.SIMULATION_SPEEDS[STEADY].secondsPerAction * 1000) longWaits.push([page.day(), milliseconds, page.message()]);
    page.tick();
  }
  assert.deepEqual(longWaits.map(([day, milliseconds]) => [day, milliseconds]), [[4, 4000], [6, 4000]]);
  assert.match(longWaits[0][2], /An urgent request came in/);
  assert.match(longWaits[1][2], /The customer no longer wants/);
});

test('FR22.3 FR22.4 at Fast the simulation never waits for the news, but still says it', () => {
  const page = openPage();
  startSimulation(page);
  const newsSeen = [];
  while (page.timer()) {
    assert.equal(page.timer().milliseconds, view.SIMULATION_SPEEDS[FAST].secondsPerAction * 1000);
    assert.equal(page.byId('simulation-speed').textContent, 'Fast');
    assert.ok(!page.byId('message').classList.contains('message-waiting'));
    if (/An urgent request came in|The customer no longer wants/.test(page.message())) newsSeen.push(page.day());
    page.tick();
  }
  assert.deepEqual(newsSeen, [4, 6]);
});

test('FR22.3 every speed but Fast has the news break', () => {
  assert.deepEqual(view.SIMULATION_SPEEDS.filter(({ skipsNewsBreak }) => skipsNewsBreak).map(({ name }) => name), ['Fast']);
});

test('FR22.3 choosing Fast during a news break ends it at once, and another speed does not', () => {
  const page = openPage();
  startSimulation(page, STEADY);
  simulateUntilDay(page, 4);
  const choose = (speed) => {
    page.byId('simulation').value = speed;
    page.act('simulation', 'input');
  };
  choose(1);
  assert.equal(page.timer().milliseconds, 4000);
  assert.equal(page.byId('simulation-speed').textContent, view.NEWS_BREAK);
  choose(FAST);
  assert.equal(page.timer().milliseconds, view.SIMULATION_SPEEDS[FAST].secondsPerAction * 1000);
  assert.equal(page.byId('simulation-speed').textContent, 'Fast');
  assert.doesNotMatch(page.message(), /An urgent request came in/); // Someone has acted.
  assert.equal(page.day(), 4);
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
    startSimulation(page, STEADY);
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
  startSimulation(page, STEADY);
  simulateUntilDay(page, 4);
  assert.equal(page.byId('simulation-speed').textContent, view.NEWS_BREAK);
  assert.ok(page.byId('message').classList.contains('message-waiting'));
  page.tick();
  assert.equal(page.byId('simulation-speed').textContent, 'Steady');
  assert.ok(!page.byId('message').classList.contains('message-waiting'));
  simulateUntilDay(page, 6);
  page.act('pass');
  assert.equal(page.byId('simulation-speed').textContent, 'Off');
  assert.ok(!page.byId('message').classList.contains('message-waiting'));
});

// ---- An animal for each person, and three moods ----

const ANIMALS = engine.newGame(0.5 * 4294967296).animals; // The game that openPage always starts.
const PEOPLE = engine.TEAM.map(({ id }) => id);
const faceOf = (face) => [face.attributes['data-animal'], face.attributes['data-mood']];

// The large face of each person, by name of the person.
function findLargeFaces(page) {
  return Object.fromEntries(page.byId('people').children.map((person) => {
    const large = person.querySelectorAll('.face-large');
    assert.equal(large.length, 1);
    return [person.dataset.testid.slice('person-'.length), large[0]];
  }));
}

function goToNextRound(page) {
  while (!page.byId('end-day').hidden) page.act('end-day');
  page.act('leave-board');
  page.act('leave-review');
  page.act('start-round');
}

function drop(page, cardId, columnId) {
  const column = page.byId('board').children.find(({ dataset }) => dataset.testid === `column-${columnId}`);
  column.listeners.drop({ preventDefault() {}, dataTransfer: { getData: () => String(cardId) } });
}

// The text of an element, without the parts that have been left out.
function textWithout(element, isLeftOut) {
  if (isLeftOut(element)) return '';
  const inside = element.children.map((child) => (typeof child === 'string' ? child : textWithout(child, isLeftOut)));
  return [element.ownText, ...inside].join(' ').replace(/\s+/g, ' ').trim();
}

const textSeen = (element) => textWithout(element, ({ classList }) => classList.contains('visually-hidden'));
const textHeard = (element) => textWithout(element, ({ attributes }) => attributes['aria-hidden'] === 'true');

// The second line of a card, or undefined.
const secondLineOf = (card) => card.querySelectorAll('.card-line')[1];

test('FR24.3 FR24.4 every person has a large face with their own animal, in every round', () => {
  const page = openPage();
  page.act('start-round');
  for (let round = 1; round <= 3; round += 1) {
    const large = findLargeFaces(page);
    assert.deepEqual(Object.keys(large), PEOPLE);
    for (const id of PEOPLE) assert.deepEqual(faceOf(large[id]), [ANIMALS[id], 'happy'], `Round ${round}, ${id}`);
    if (round < 3) goToNextRound(page);
  }
});

test('FR24.4 the shapes on the page are those of the drawing, with only the head cut to a circle', () => {
  const page = openPage();
  page.act('start-round');
  const { head, marks } = faces.describeFace(ANIMALS.sam, 'happy');
  const face = findLargeFaces(page).sam;
  assert.equal(face.attributes.viewBox, '0 0 64 64');
  const [group, ...others] = face.children;
  assert.match(group.attributes['clip-path'], /^url\(#[a-z-]+\)$/);
  assert.deepEqual(group.children.map(({ tag, attributes }) => [tag, attributes]), head);
  assert.deepEqual(others.map(({ tag, attributes }) => [tag, attributes]), marks);
});

test('FR24.5 FR25.2 FR25.5 at every step of a whole game, each name on a card has the animal and the mood of the large face', () => {
  const page = openPage();
  const moodsSeen = new Set();
  let namesSeen = 0;
  const check = () => {
    const large = findLargeFaces(page);
    for (const card of page.cards()) {
      const people = card.querySelectorAll('.card-person');
      assert.equal(card.querySelectorAll('.face').length, people.length); // None on a card without a name.
      for (const person of people) {
        const [small] = person.querySelectorAll('.face-small');
        const { id } = engine.TEAM.find(({ name }) => name === textSeen(person));
        assert.deepEqual(faceOf(small), faceOf(large[id]));
        moodsSeen.add(small.attributes['data-mood']);
        namesSeen += 1;
      }
    }
  };
  for (let round = 1; round <= 3; round += 1) {
    startSimulation(page);
    while (page.timer()) {
      check();
      page.tick();
    }
    check();
    page.act('leave-board');
    page.act('leave-review');
  }
  assert.ok(namesSeen > 500, `${namesSeen} names`);
  assert.ok(moodsSeen.has('happy') && moodsSeen.has('stressed'));
});

test('FR25.2 FR25.4 a face changes as soon as someone takes a second card, and the words change with it', () => {
  const page = openPage();
  page.act('start-round');
  goToNextRound(page); // Here people choose their own work. The game starts with Amir being played.
  const amir = () => page.byId('people').children[0];
  drop(page, 1, 'analysis');
  assert.equal(findLargeFaces(page).amir.attributes['data-mood'], 'happy');
  assert.equal(amir().querySelectorAll('.person-mood')[0].textContent, '');
  drop(page, 2, 'analysis');
  assert.equal(findLargeFaces(page).amir.attributes['data-mood'], 'stressed');
  assert.equal(amir().querySelectorAll('.person-mood')[0].textContent, 'Switching between 2 cards');
  const small = page.cards().flatMap((card) => card.querySelectorAll('.face-small'));
  assert.deepEqual(small.map(faceOf), [[ANIMALS.amir, 'stressed'], [ANIMALS.amir, 'stressed']]);
});

test('FR25.4 NFR37 screen readers skip every face', () => {
  const page = openPage();
  page.act('start-round');
  const all = [page.byId('people'), page.byId('board')].flatMap((place) => place.querySelectorAll('.face'));
  assert.ok(all.length > 4);
  for (const face of all) assert.equal(face.attributes['aria-hidden'], 'true');
});

test('FR24.7 on a card the short words are seen, and the full words are heard once', () => {
  const page = openPage();
  page.act('start-round');
  goToNextRound(page);
  drop(page, 1, 'analysis');
  const line = () => secondLineOf(page.cards().find(({ dataset }) => dataset.testid === 'card-1'));
  assert.match(textSeen(line()), /^\d left Amir$/);
  assert.match(textHeard(line()), /^\d points left Amir$/);
  page.byId('people').children[3].listeners.click(); // Tess, who helps.
  page.cards().find(({ dataset }) => dataset.testid === 'card-1').listeners.click();
  assert.match(page.message(), /^Tess spent /);
  assert.match(textSeen(line()), /^([\d.]+ left|Blocked: \d) Amir \+ Tess$/); // At half speed she can't finish it.
  assert.match(textHeard(line()), /^([\d.]+ points? left|Blocked: \d points?) Amir, helped by Tess$/);
});

test('FR24.7 words that are the same in short and in full are both seen and heard', () => {
  const page = openPage();
  page.act('start-round');
  while (page.day() < 5) page.act('end-day');
  const waiting = page.cards().filter(({ classList }) => classList.contains('card-ready')).map(secondLineOf);
  assert.ok(waiting.length > 0);
  for (const line of waiting) {
    assert.match(textSeen(line), /^Waits for /);
    assert.equal(textHeard(line), textSeen(line));
  }
});
