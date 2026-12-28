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
const outlines = require('../js/outlines.js');
const themes = require('../js/themes.js');
const timers = require('../js/timer.js');
const view = require('../js/view.js');

const PAGE_SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'js', 'page.js'), 'utf8');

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

  // A window over the page. Escape closes it without anything that page.js has to do.
  showModal() { this.open = true; }

  close() {
    this.open = false;
    this.listeners.close();
  }
}

// Opens the page on the setup screen. Every game it starts is the same. Only one timer of the simulation can be
// waiting. The timer for the discussion has a clock that the test moves.
function openSetup({ wantsLessMotion = true } = {}) {
  const elements = {};
  const byId = (id) => {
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
  vm.runInNewContext(PAGE_SCRIPT, {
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

const FAST = view.SIMULATION_SPEEDS.length - 1;

const STEADY = view.SIMULATION_SPEEDS.findIndex(({ name }) => name === 'Steady');

// The three lists in one of the places that have them, by column.
function listsIn(page, containerId) {
  const lists = page.byId(containerId).querySelectorAll('*').filter(({ tag }) => tag === 'select');
  return Object.fromEntries(engine.WORKING_COLUMNS.map((column, index) => [column, lists[index]]));
}

function chooseLimits(page, containerId, limits) {
  for (const [column, limit] of Object.entries(limits)) listsIn(page, containerId)[column].value = String(limit);
}

const chosenIn = (page, containerId) => Object.values(listsIn(page, containerId)).map(({ value }) => value);

const guessesOf = (page) => engine.GUESSES.map((guess) => page.byId(`guess-${guess}`));

const stacksOn = (page) => page.byId('board').querySelectorAll('.stack');

// Opens every stack, so that all cards are on the page. (FR37.5)
function openAllStacks(page) {
  for (;;) {
    const closed = stacksOn(page).find(({ classList }) => !classList.contains('stack-open'));
    if (!closed) return;
    closed.listeners.click();
  }
}

// Fills in what the introduction asks for, as a player must, and starts. (FR28.3, FR30.2)
function startRound(page, limits = { analysis: 2, dev: 3, test: 2 }) {
  if (!page.byId('choose-limits').hidden) chooseLimits(page, 'intro-limits', limits);
  if (!page.byId('make-guess').hidden) page.byId('guess-more').checked = true;
  page.act('start-round');
}

function startSimulation(page, speed = FAST) {
  startRound(page);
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
  page.act('show-results');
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

// ---- A face for each person, and three moods ----

// The first four of Professional, in which the page opens.
const DRAWINGS = { amir: 'amir', priya: 'priya', sam: 'sam', tess: 'tess' };
const PEOPLE = engine.TEAM.map(({ id }) => id);
const faceOf = (face) => [face.attributes['data-character'], face.attributes['data-mood']];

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
  page.act('show-results');
  page.act('leave-review');
  startRound(page);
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

test('FR24.3 FR24.4 FR40.2 every person has a large face with their own character, in every round', () => {
  const page = openPage();
  page.act('start-round');
  for (let round = 1; round <= 3; round += 1) {
    const large = findLargeFaces(page);
    assert.deepEqual(Object.keys(large), PEOPLE);
    for (const id of PEOPLE) assert.deepEqual(faceOf(large[id]), [DRAWINGS[id], 'happy'], `Round ${round}, ${id}`);
    if (round < 3) goToNextRound(page);
  }
});

test('FR24.4 the shapes on the page are those of the drawing, with only the head cut to a circle', () => {
  const page = openPage();
  page.act('start-round');
  const { head, marks } = faces.describeFace(DRAWINGS.sam, 'happy');
  const face = findLargeFaces(page).sam;
  assert.equal(face.attributes.viewBox, '0 0 64 64');
  const [group, ...others] = face.children;
  assert.match(group.attributes['clip-path'], /^url\(#[a-z-]+\)$/);
  assert.deepEqual(group.children.map(({ tag, attributes }) => [tag, attributes]), head);
  assert.deepEqual(others.map(({ tag, attributes }) => [tag, attributes]), marks);
});

test('FR24.5 FR25.2 FR25.5 at every step of a whole game, each name on a card has the character and the mood of the large face', () => {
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
  assert.deepEqual(small.map(faceOf), [[DRAWINGS.amir, 'stressed'], [DRAWINGS.amir, 'stressed']]);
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

// ---- Choosing limits and guessing ----

const isOnBoard = (page) => !page.byId('board-screen').hidden;

// Plays the round that is on the board, and goes on to the next introduction, or to the results.
function finishRound(page) {
  while (!page.byId('end-day').hidden) page.act('end-day');
  page.act('leave-board');
  page.act('show-results');
  page.act('leave-review');
}

// The introduction to Round 2 or 3.
function openIntroduction(round) {
  const page = openPage();
  startRound(page);
  finishRound(page);
  if (round === 3) {
    startRound(page);
    finishRound(page);
  }
  return page;
}

// On the board in Round 3.
function openRound3(limits) {
  const page = openIntroduction(3);
  startRound(page, limits);
  return page;
}

test('FR28.1 FR30.1 only the introduction to Round 3 has lists of limits, only those to Rounds 2 and 3 a guess, and all are empty', () => {
  const page = openPage();
  const seen = [];
  for (let round = 1; round <= 3; round += 1) {
    seen.push([!page.byId('choose-limits').hidden, !page.byId('make-guess').hidden]);
    assert.deepEqual(chosenIn(page, 'intro-limits'), ['', '', '']);
    assert.deepEqual(guessesOf(page).map(({ checked }) => checked), [false, false, false]); // Also after an earlier guess.
    assert.equal(page.byId('intro-message').textContent, '');
    startRound(page);
    finishRound(page);
  }
  assert.deepEqual(seen, [[false, false], [false, true], [true, true]]);
});

test('FR28.2 the introduction to Round 3 shows the hint beside the lists', () => {
  assert.match(openIntroduction(3).byId('intro-hint').textContent, /^You have 1 analyst, 2 developers and 1 tester\. /);
});

test('FR28.3 FR30.2 Round 3 does not start while something is missing: it is named, and the focus goes there', () => {
  const page = openIntroduction(3);
  const lists = listsIn(page, 'intro-limits');
  const press = () => {
    page.act('start-round');
    return [isOnBoard(page), page.byId('intro-message').textContent, StandInElement.focused];
  };
  assert.deepEqual(press(), [false, 'Choose a limit for Analysis, Dev and Test first.', lists.analysis]);
  chooseLimits(page, 'intro-limits', { analysis: 1 });
  assert.deepEqual(press(), [false, 'Choose a limit for Dev and Test first.', lists.dev]);
  chooseLimits(page, 'intro-limits', { dev: 4, test: 2 });
  assert.deepEqual(press(), [false, 'Make a guess first.', page.byId('guess-more')]);
  assert.deepEqual(chosenIn(page, 'intro-limits'), ['1', '4', '2']); // What was chosen stays.
  page.byId('guess-less').checked = true;
  page.act('start-round');
  assert.ok(isOnBoard(page));
  assert.match(page.message(), /^Day 1 begins\./);
});

test('FR30.2 Round 2 does not start without a guess', () => {
  const page = openIntroduction(2);
  page.act('start-round');
  assert.deepEqual([isOnBoard(page), page.byId('intro-message').textContent], [false, 'Make a guess first.']);
  page.byId('guess-same').checked = true;
  page.act('start-round');
  assert.ok(isOnBoard(page));
});

test('FR28.4 FR28.5 FR30.4 the chosen limits are on the board, and the review shows them and the guess', () => {
  const page = openRound3({ analysis: 1, dev: 4, test: 2 });
  assert.deepEqual(page.byId('board').querySelectorAll('.limit').map(({ textContent }) => textContent), ['0 of 1', '0 of 4', '0 of 2']);
  while (!page.byId('end-day').hidden) page.act('end-day');
  page.act('leave-board');
  assert.equal(page.byId('review-limits').textContent, 'Limits: Analysis 1, Dev 4, Test 2.');
  assert.equal(page.byId('review-guess').textContent, 'You guessed: more.');
  page.act('show-results');
  assert.match(page.byId('review-guess').textContent, /^You guessed: more\. It was .+ in Round 2\.$/);
});

test('FR28.5 FR30.4 the review of Round 1 has no guess and no limits', () => {
  const page = openPage();
  startRound(page);
  while (!page.byId('end-day').hidden) page.act('end-day');
  page.act('leave-board');
  for (const id of ['review-guess', 'review-limits']) assert.equal(page.byId(id).hidden, true);
});

// ---- Changing the limits ----

test('FR29.1 the button for the limits is there only while Round 3 is being played', () => {
  const page = openPage();
  const button = page.byId('change-limits');
  for (let round = 1; round <= 3; round += 1) {
    assert.equal(button.hidden, true, `before Round ${round}`);
    startRound(page);
    assert.equal(button.hidden, round < 3, `in Round ${round}`);
    while (!page.byId('end-day').hidden) page.act('end-day');
    assert.equal(button.hidden, true, `after Round ${round}`);
    page.act('leave-board');
    page.act('leave-review');
  }
  assert.equal(button.hidden, true);
});

test('FR29.1 FR29.3 the window opens with the limits of today, and confirming others changes them at once', () => {
  const page = openRound3({ analysis: 2, dev: 4, test: 1 });
  page.act('change-limits');
  assert.equal(page.byId('limits-window').open, true);
  assert.deepEqual(chosenIn(page, 'window-limits'), ['2', '4', '1']);
  assert.equal(StandInElement.focused, listsIn(page, 'window-limits').analysis);
  chooseLimits(page, 'window-limits', { dev: 2, test: 2 });
  page.act('confirm-limits');
  assert.equal(page.byId('limits-window').open, false);
  assert.equal(page.message(), 'Limits changed: Analysis 2, Dev 2 and Test 2.');
  assert.deepEqual(page.byId('board').querySelectorAll('.limit').map(({ textContent }) => textContent), ['0 of 2', '0 of 2', '0 of 2']);
  assert.equal(page.day(), 1);
});

test('FR29.2 after the change the button is off and says so, and the focus goes to "End day"', () => {
  const page = openRound3();
  assert.deepEqual([page.byId('change-limits').textContent, page.byId('change-limits').disabled], ['Change limits', false]);
  page.act('change-limits');
  chooseLimits(page, 'window-limits', { dev: 6 });
  page.act('confirm-limits');
  assert.deepEqual([page.byId('change-limits').textContent, page.byId('change-limits').disabled], ['Limits changed', true]);
  assert.equal(StandInElement.focused, page.byId('end-day'));
});

// Someone who has worked can still use points, so "End day" warns first.
function openWithWarning() {
  const page = openRound3();
  drop(page, 1, 'analysis');
  page.act('end-day');
  assert.match(page.message(), /Unused points are lost when the day ends\.$/);
  return page;
}

test('FR29.2 Cancel, Escape and the same limits change nothing, keep a waiting warning and do not use up the change', () => {
  for (const leave of [
    (page) => {
      chooseLimits(page, 'window-limits', { dev: 6 });
      page.act('cancel-limits');
    },
    (page) => {
      chooseLimits(page, 'window-limits', { dev: 6 });
      page.byId('limits-window').close(); // What the browser does for Escape.
    },
    (page) => page.act('confirm-limits'),
  ]) {
    const page = openWithWarning();
    const message = page.message();
    page.act('change-limits');
    leave(page);
    assert.equal(page.byId('limits-window').open, false);
    assert.equal(page.message(), message);
    assert.equal(page.byId('change-limits').disabled, false);
    assert.equal(StandInElement.focused, page.byId('change-limits'));
    page.act('change-limits');
    assert.deepEqual(chosenIn(page, 'window-limits'), ['2', '3', '2']); // Not what was picked before leaving.
    page.act('cancel-limits');
    page.act('end-day');
    assert.equal(page.day(), 2); // The second press goes ahead.
  }
});

test('FR29.2 BR21.2 a change takes the place of a waiting warning, as any other action does', () => {
  const page = openWithWarning();
  page.act('change-limits');
  chooseLimits(page, 'window-limits', { dev: 6 });
  page.act('confirm-limits');
  page.act('end-day');
  assert.equal(page.day(), 1);
  assert.match(page.message(), /Unused points are lost when the day ends\.$/);
});

test('FR29.5 opening the window stops the simulation, and it stays off afterwards', () => {
  const page = openIntroduction(3);
  startSimulation(page);
  while (page.day() < 2) page.tick();
  assert.notEqual(page.timer(), null);
  page.act('change-limits');
  assert.equal(page.timer(), null);
  assert.equal(page.byId('simulation-speed').textContent, 'Off');
  page.act('cancel-limits');
  assert.equal(page.timer(), null);
});

// ---- What if? ----

// The results screen of one game, for the tests that only add tries to it. Each opens its own.
function openResults(limits) {
  const page = openRound3(limits);
  finishRound(page);
  return page;
}

// Each row as [its name, its six figures, whether it is marked]. Spaces that hold a figure together are read as spaces.
function rowsOf(page) {
  return page.byId('tries-body').children.map((row) => {
    const [heading, ...cells] = row.children;
    const marks = heading.querySelectorAll('.latest-try');
    assert.equal(row.classList.contains('latest-row'), marks.length === 1);
    for (const mark of marks) assert.equal(mark.textContent, 'Latest'); // A word, and not only a colour.
    return [heading.ownText.replaceAll('\u00a0', ' '), cells.map(({ textContent }) => textContent), marks.length === 1];
  });
}

function tryLimits(page, limits) {
  chooseLimits(page, 'try-limits', limits);
  page.act('try-these-limits');
}

test('FR31.4 FR31.3 the table starts with the limits of the team and with no limits, and gives the figures of the engine', () => {
  const page = openResults({ analysis: 1, dev: 4, test: 2 });
  const rows = rowsOf(page);
  assert.deepEqual(rows.map(([name, , isLatest]) => [name, isLatest]), [['Your limits: 1 / 4 / 2', false], ['No limits', false]]);
  const game = engine.newGame(0.5 * 4294967296);
  rows.forEach(([, cells], index) => {
    const limits = [{ analysis: 1, dev: 4, test: 2 }, null][index];
    const [oneGame, typical] = [engine.playOneGame(game, limits), engine.playTypicalGames(limits)];
    const { rows: [{ values }] } = view.describeTries([{ limits: null, newCards: 0, oneGame, typical }], { latest: null, limitHistory: [] });
    assert.deepEqual(cells, values);
  });
  assert.deepEqual(chosenIn(page, 'try-limits'), ['', '', '']);
});

test('FR31.6 FR31.7 a try adds a row at the bottom and marks it, the same limits again get new cards, and each is announced', () => {
  const page = openResults();
  const [yours, none] = rowsOf(page);
  tryLimits(page, { analysis: 2, dev: 4, test: 2 });
  assert.match(page.byId('try-result').textContent, /^Analysis 2, Dev 4, Test 2: [\d.]+ coins? with your cards, typically [\d.]+ coins?\.$/);
  assert.deepEqual(chosenIn(page, 'try-limits'), ['2', '4', '2']); // So that changing just one is easy.
  tryLimits(page, { test: 1 });
  assert.match(page.byId('try-result').textContent, /^Analysis 2, Dev 4, Test 1: /);
  const namesAndMarks = () => rowsOf(page).map(([name, , isLatest]) => [name, isLatest]);
  assert.deepEqual(namesAndMarks(), [[yours[0], false], [none[0], false], ['2 / 4 / 2', false], ['2 / 4 / 1', true]]);
  tryLimits(page, { test: 2 });
  tryLimits(page, {});
  tryLimits(page, { dev: 3 });
  assert.deepEqual(namesAndMarks().slice(3), [
    ['2 / 4 / 1', false], ['2 / 4 / 2, new cards 1', false], ['2 / 4 / 2, new cards 2', false], ['2 / 3 / 2, new cards 1', true],
  ]);
  assert.match(page.byId('try-result').textContent, /^Analysis 2, Dev 3, Test 2: [\d.]+ coins? with new cards 1, typically /);
  const [first, , , , , , again] = rowsOf(page).map(([, cells]) => cells);
  assert.deepEqual(first, yours[1]);
  assert.notDeepEqual(again.slice(0, 3), first.slice(0, 3)); // Other cards,
  assert.deepEqual(again.slice(3), first.slice(3)); // but the same 200 games.
});

test('FR31.1 a try with an empty list plays nothing, names what is missing and goes there', () => {
  const page = openResults();
  tryLimits(page, { analysis: 2 });
  assert.equal(page.byId('try-message').textContent, 'Choose a limit for Dev and Test first.');
  assert.equal(StandInElement.focused, listsIn(page, 'try-limits').dev);
  assert.equal(rowsOf(page).length, 2);
  tryLimits(page, { dev: 6, test: 6 });
  assert.equal(page.byId('try-message').textContent, '');
  assert.equal(rowsOf(page).length, 3);
});

test('FR31.6 BR23.4 tries change nothing above them, and a new game has no tries, no guess and only empty lists', () => {
  const page = openResults();
  const above = () => ['results-headline', 'results-body', 'results-limits', 'results-pile-ups'].map((id) => page.byId(id).textContent);
  const before = above();
  tryLimits(page, { analysis: 6, dev: 6, test: 1 });
  tryLimits(page, { analysis: 1 });
  assert.deepEqual(above(), before);
  page.act('play-again');
  page.act('start-game');
  startRound(page);
  finishRound(page);
  startRound(page);
  finishRound(page);
  assert.deepEqual(chosenIn(page, 'intro-limits'), ['', '', '']);
  startRound(page, { analysis: 1, dev: 2, test: 1 });
  finishRound(page);
  assert.deepEqual(rowsOf(page).map(([name]) => name), ['Your limits: 1 / 2 / 1', 'No limits']);
  assert.deepEqual(chosenIn(page, 'try-limits'), ['', '', '']);
  for (const id of ['try-message', 'try-result']) assert.equal(page.byId(id).textContent, '');
});

test('FR28.5 FR31.4 after a change the results name both sets, and the first row plays the last one', () => {
  const page = openRound3();
  page.act('change-limits');
  chooseLimits(page, 'window-limits', { dev: 4 });
  page.act('confirm-limits');
  finishRound(page);
  assert.equal(page.byId('results-limits').textContent,
    'Limits in Round 3: Analysis 2, Dev 3, Test 2. Changed on day 1: Analysis 2, Dev 4, Test 2.');
  assert.equal(rowsOf(page)[0][0], 'Your limits after the change: 2 / 4 / 2');
});

test('FR31.3 the table has a heading for each group, and the first three figures can be explained', () => {
  const page = openResults();
  const [groups, figures] = page.byId('tries-head').children;
  assert.deepEqual(groups.children.map(({ ownText, colSpan, scope }) => [ownText, colSpan, scope]), [
    ['Limits', undefined, 'col'], ['One game', 3, 'colgroup'], ['Typical of 200 games', 3, 'colgroup'],
  ]);
  const names = ['Value delivered', 'Cards delivered', 'Average cycle time'];
  assert.deepEqual(figures.children.map((heading) => heading.ownText + heading.querySelectorAll('.last-word')[0].ownText), [...names, ...names]);
  assert.deepEqual(figures.children.map((heading) => heading.querySelectorAll('.explain-button').length), [1, 1, 1, 0, 0, 0]);
});

test('NFR56 FR28.1 every list has a label and an id and data-testid of its own, in all three places, and offers "Choose" and 1 to 6', () => {
  const page = openPage();
  const [ids, testIds] = [new Set(), new Set()];
  for (const place of ['intro-limits', 'window-limits', 'try-limits']) {
    const labels = page.byId(place).querySelectorAll('*').filter(({ tag }) => tag === 'label');
    assert.deepEqual(labels.map(({ textContent }) => textContent), ['Analysis', 'Dev', 'Test']);
    Object.values(listsIn(page, place)).forEach((list, index) => {
      assert.equal(labels[index].htmlFor, list.id);
      ids.add(list.id);
      testIds.add(list.dataset.testid);
      assert.deepEqual(list.children.map(({ value, textContent }) => [value, textContent]), [
        ['', 'Choose'], ...['1', '2', '3', '4', '5', '6'].map((number) => [number, number]),
      ]);
    });
  }
  assert.deepEqual([ids.size, testIds.size], [9, 9]);
});

// ---- The setup screen ----

const SCREENS = ['setup-screen', 'intro-screen', 'board-screen', 'review-screen', 'results-screen'];
const screenOf = (page) => SCREENS.filter((id) => !page.byId(id).hidden);
const boxesIn = (page) => page.byId('team-names').querySelectorAll('*').filter(({ tag }) => tag === 'input');
const labelsIn = (page) => page.byId('team-names').querySelectorAll('*').filter(({ tag }) => tag === 'label');
const isSeen = (element) => !element.hidden && (!element.parentElement || isSeen(element.parentElement));
const namesIn = (page) => boxesIn(page).filter(isSeen).map(({ value }) => value);

function pickSize(page, size) {
  page.byId('team-size').value = String(size);
  page.act('team-size', 'change');
}

function typeName(page, place, name) {
  fillBox(page, place, name);
  boxesIn(page)[place - 1].listeners.blur();
}

// The same without leaving the box.
function fillBox(page, place, name) {
  const box = boxesIn(page)[place - 1];
  box.value = name;
  box.listeners.input();
}

// Starts a game with this many people.
function openTeam(size, options) {
  const page = openSetup(options);
  pickSize(page, size);
  page.act('start-game');
  return page;
}

const peopleOn = (page) => page.byId('people').children.map((person) => textSeen(person.querySelectorAll('.person-name')[0]));

test('FR33.1 FR33.3 the page opens with the setup: 4 people with ready-made names, and nothing of a game', () => {
  const page = openSetup();
  assert.deepEqual(screenOf(page), ['setup-screen']);
  assert.deepEqual(namesIn(page), ['Amir', 'Priya', 'Sam', 'Tess']);
  assert.equal(page.byId('team-size').value, '4');
  assert.deepEqual(page.byId('team-size').children.map(({ value }) => value), engine.TEAM_SIZES.map(String));
  assert.deepEqual([page.byId('round-name').textContent, page.byId('day').textContent], ['', '']);
  for (const id of ['day-loss', 'change-limits', 'new-game', 'back-to-game', 'setup-note']) assert.equal(page.byId(id).hidden, true, id);
  assert.equal(page.byId('start-game').textContent, 'Start the game');
  assert.equal(StandInElement.focused, page.byId('setup-title'));
});

test('FR33.1 FR33.2 for every number of people there is a labelled box each, and exactly these people play', () => {
  for (const size of engine.TEAM_SIZES) {
    const page = openSetup();
    pickSize(page, size);
    const boxes = boxesIn(page).filter(isSeen);
    const labels = labelsIn(page).filter(isSeen);
    assert.deepEqual(labels.map(({ textContent }) => textContent), view.describeSetup(size, null).labels);
    assert.deepEqual(labels.map(({ htmlFor }) => htmlFor), boxes.map(({ id }) => id));
    for (const { maxLength } of boxes) assert.equal(maxLength, 14);
    assert.equal(new Set(boxes.map(({ dataset }) => dataset.testid)).size, size);
    page.act('start-game');
    assert.deepEqual(screenOf(page), ['intro-screen']);
    startRound(page);
    assert.equal(page.byId('people').children.length, size);
    openAllStacks(page);
    assert.equal(page.cards().length, 6 * size);
  }
});

test('FR33.4 leaving a box tidies the name, and an empty box gets its ready-made name back', () => {
  const page = openSetup();
  typeName(page, 1, '  Anna   Maria ');
  typeName(page, 2, '   ');
  assert.deepEqual(namesIn(page), ['Anna Maria', 'Priya', 'Sam', 'Tess']);
  fillBox(page, 3, ' Bo  '); // Starting tidies a box that nobody left.
  page.act('start-game');
  startRound(page);
  assert.deepEqual(peopleOn(page), ['Anna Maria', 'Priya', 'Bo', 'Tess']);
});

test('FR33.5 the names stay when the number changes, also those of people who do not play for a moment', () => {
  const page = openSetup();
  pickSize(page, 6);
  typeName(page, 1, 'Al');
  typeName(page, 6, 'Zed');
  pickSize(page, 2);
  assert.deepEqual(namesIn(page), ['Al', 'Priya']);
  pickSize(page, 7);
  assert.deepEqual(namesIn(page), ['Al', 'Priya', 'Sam', 'Tess', 'Noor', 'Zed', 'Mei']);
});

test('FR40.9 FR33.4 a team with double names just starts', () => {
  const page = openSetup();
  pickSize(page, 6);
  typeName(page, 3, 'Leo'); // The ready-made name of the sixth person.
  typeName(page, 1, 'LEO');
  page.act('start-game');
  assert.deepEqual(screenOf(page), ['intro-screen']);
  startRound(page);
  assert.deepEqual(peopleOn(page), ['LEO', 'Priya', 'Leo', 'Tess', 'Noor', 'Leo']);
});

test('FR33.6 "New game" opens the setup with the last team, and one click starts again with it', () => {
  const page = openSetup();
  pickSize(page, 3);
  typeName(page, 2, 'Bo');
  page.act('start-game');
  startSimulation(page);
  page.tick();
  page.act('new-game');
  assert.equal(page.timer(), null); // The simulation stopped.
  assert.deepEqual(screenOf(page), ['setup-screen']);
  assert.deepEqual(namesIn(page), ['Amir', 'Bo', 'Sam']);
  assert.deepEqual([page.byId('back-to-game').hidden, page.byId('start-game').textContent], [false, 'Start a new game']);
  assert.match(page.byId('setup-note').textContent, /^Your game is still there. .+ keeps its 3 people/);
  for (const id of ['day-loss', 'new-game']) assert.equal(page.byId(id).hidden, true, id);
  page.act('start-game');
  assert.deepEqual(screenOf(page), ['intro-screen']);
  startRound(page);
  assert.deepEqual([page.day(), peopleOn(page)], [1, ['Amir', 'Bo', 'Sam']]);
});

test('FR33.7 going back to the introduction to Round 3 keeps the limits and the guess that were filled in', () => {
  const page = openIntroduction(3);
  chooseLimits(page, 'intro-limits', { analysis: 2, dev: 5 });
  page.byId('guess-same').checked = true;
  page.act('new-game');
  page.act('back-to-game');
  assert.deepEqual(screenOf(page), ['intro-screen']);
  assert.deepEqual(chosenIn(page, 'intro-limits'), ['2', '5', '']);
  assert.deepEqual(guessesOf(page).map(({ checked }) => checked), [false, true, false]);
  assert.match(page.byId('round-name').textContent, /^Round 3 of 3/);
  assert.equal(page.byId('new-game').hidden, false);
});

test('FR33.7 going back to the board changes nothing, and keeps a warning that waits', () => {
  const page = openWithWarning();
  const everything = () => ['people', 'board', 'message-text', 'day', 'day-loss', 'end-day', 'change-limits'].map((id) => [page.byId(id).textContent, page.byId(id).hidden]);
  const before = everything();
  page.act('new-game');
  page.act('back-to-game');
  assert.deepEqual(screenOf(page), ['board-screen']);
  assert.deepEqual(everything(), before);
  page.act('end-day');
  assert.equal(page.day(), 2); // The second press goes ahead.
});

test('FR33.7 a corrected name shows on the board at once, and takes the place of the message', () => {
  const page = openPage();
  startRound(page);
  page.act('new-game');
  typeName(page, 1, 'Al');
  page.act('back-to-game');
  assert.deepEqual(peopleOn(page), ['Al', 'Priya', 'Sam', 'Tess']);
  assert.equal(page.message(), 'Names corrected. The game goes on where it was.');
  assert.equal(page.byId('pass').textContent, 'Pass for Al');
  assert.ok(page.cards().some((card) => card.querySelectorAll('.card-person').map(textSeen).includes('Al')));
  assert.equal(page.day(), 1);
});

test('FR40.9 FR33.7 a double name does not keep the player from going back either', () => {
  const page = openPage();
  startRound(page);
  page.act('new-game');
  typeName(page, 1, 'Sam');
  page.act('back-to-game');
  assert.deepEqual(screenOf(page), ['board-screen']);
  assert.deepEqual(peopleOn(page), ['Sam', 'Priya', 'Sam', 'Tess']);
  const played = () => page.byId('people').children.map((person) => person.attributes['aria-pressed']);
  assert.deepEqual(played(), ['true', 'false', 'false', 'false']);
  page.byId('people').children[2].listeners.click(); // The other Sam.
  assert.deepEqual(played(), ['false', 'false', 'true', 'false']);
});

test('FR33.7 another number is ignored on going back, and the list shows that of the game the next time', () => {
  const page = openPage();
  startRound(page);
  page.act('new-game');
  pickSize(page, 9);
  page.act('back-to-game');
  assert.deepEqual([page.byId('people').children.length, page.cards().length], [4, 24]);
  assert.match(page.message(), /^Day 1 begins./);
  page.act('new-game');
  assert.deepEqual([page.byId('team-size').value, namesIn(page).length], ['4', 4]);
});

test('FR33.7 going back to the comparison keeps the tries, and the review keeps its results', () => {
  const page = openResults();
  tryLimits(page, { analysis: 1, dev: 2, test: 1 });
  const rows = rowsOf(page);
  page.act('play-again');
  assert.deepEqual(screenOf(page), ['setup-screen']);
  page.act('back-to-game');
  assert.deepEqual(screenOf(page), ['results-screen']);
  assert.deepEqual(rowsOf(page), rows);
  assert.equal(StandInElement.focused, page.byId('play-again'));

  const other = openReview();
  other.act('show-results');
  const figures = other.byId('review-body').textContent;
  other.act('new-game');
  other.act('back-to-game');
  assert.deepEqual(screenOf(other), ['review-screen']);
  assert.deepEqual([other.byId('review-body').textContent, other.byId('review-results').hidden], [figures, false]);
});

test('FR33.7 Enter in a box does the safe thing: back to the game when there is one, and otherwise start', () => {
  const page = openSetup();
  const press = (key, more) => boxesIn(page)[0].listeners.keydown({ key, preventDefault() {}, ...more });
  press('a');
  press('Enter', { isComposing: true }); // It only ends a word that is being put together.
  assert.deepEqual(screenOf(page), ['setup-screen']);
  press('Enter');
  assert.deepEqual(screenOf(page), ['intro-screen']);
  startRound(page);
  page.act('end-day');
  page.act('new-game');
  press('Enter');
  assert.deepEqual([screenOf(page), page.day()], [['board-screen'], 2]);
});

test('FR33.7 Enter in a box is used up there, so that it does not also press the button that gets the focus', () => {
  const page = openSetup();
  const isUsedUp = (key) => {
    let isStopped = false;
    boxesIn(page)[0].listeners.keydown({ key, preventDefault() { isStopped = true; } });
    return isStopped;
  };
  assert.equal(isUsedUp('a'), false); // It is still typed.
  assert.equal(isUsedUp('Enter'), true);
  startRound(page);
  page.act('new-game');
  assert.equal(isUsedUp('Enter'), true); // The focus is now on "New game".
});

test('NFR63 names with signs of page code show exactly as typed, and break nothing in a whole round', () => {
  const page = openSetup();
  typeName(page, 1, '<b>Al</b>');
  typeName(page, 2, '"]');
  page.act('start-game');
  startSimulation(page);
  while (page.timer()) page.tick();
  assert.deepEqual(peopleOn(page).slice(0, 2), ['<b>Al</b>', '"]']);
  assert.equal(page.message(), 'Round 1 is over.');
});

test('FR34.5 FR34.7 the lists and the note below the guess follow the team, also when the next game has another one', () => {
  const page = openSetup();
  for (const [size, highest, note] of [[12, '18', '2 coins or less'], [3, '6', '1 coin or less']]) {
    if (size === 3) page.act('play-again');
    pickSize(page, size);
    page.act('start-game');
    for (const place of ['intro-limits', 'window-limits', 'try-limits']) {
      const lists = Object.values(listsIn(page, place));
      assert.deepEqual([lists.length, page.byId(place).children.length], [3, 3]);
      for (const list of lists) assert.equal(list.children.at(-1).value, highest);
    }
    startRound(page);
    finishRound(page);
    assert.equal(page.byId('guess-note').textContent, `About the same means a difference of ${note}.`);
    startRound(page);
    finishRound(page);
    startRound(page, { analysis: 1, dev: Number(highest), test: 1 });
    finishRound(page);
    assert.deepEqual(screenOf(page), ['results-screen']);
  }
});

test('FR34.8 "What if?" plays with this team, also after a game with another one', () => {
  const page = openPage();
  const rowAfter = (size) => {
    if (size !== 4) {
      page.act('play-again');
      pickSize(page, size);
      page.act('start-game');
    }
    for (let round = 1; round <= 3; round += 1) {
      startRound(page);
      finishRound(page);
    }
    return rowsOf(page)[0][1];
  };
  const limits = { analysis: 2, dev: 3, test: 2 };
  const [four, two] = [rowAfter(4), rowAfter(2)];
  const typicalOf = (size) => `${engine.toTenths(engine.playTypicalGames(limits, engine.createTeam(size)).value) / 10} coins`;
  assert.deepEqual([four[3], two[3]], [typicalOf(4), typicalOf(2)]);
  assert.notEqual(four[3], two[3]);
});

// ---- A review that first holds back its results, and the timer ----

const RESULTS = ['review-head', 'review-body', 'review-more-head', 'review-more-body', 'review-pile-up', 'review-legend', 'review-chart', 'questions-list', 'questions-note', 'leave-review'];

// The review of Round 1, as it opens.
function openReview(page = openPage()) {
  startRound(page);
  while (!page.byId('end-day').hidden) page.act('end-day');
  page.act('leave-board');
  return page;
}

test('FR35.1 FR35.2 a review opens without anything of the results, in every round', () => {
  const page = openPage();
  for (let round = 1; round <= 3; round += 1) {
    openReview(page);
    assert.equal(page.byId('review-question').textContent, 'What do you think happened in this round, and why?');
    assert.deepEqual([page.byId('show-results').hidden, page.byId('review-results').hidden], [false, true]);
    for (const id of RESULTS) assert.equal(page.byId(id).textContent, '', `${id}, round ${round}`); // Not only hidden.
    assert.equal(page.byId('review-guess').textContent, round === 1 ? '' : 'You guessed: more.');
    assert.equal(page.byId('day-loss').hidden, true);
    assert.equal(StandInElement.focused, page.byId('review-title'));
    page.act('show-results');
    for (const id of RESULTS) assert.notEqual(page.byId(id).textContent, '', id);
    page.act('leave-review');
  }
});

test('FR35.3 one click shows everything, takes the button away, and moves the focus to "What happened"', () => {
  const page = openReview();
  page.act('show-results');
  assert.deepEqual([page.byId('show-results').hidden, page.byId('review-results').hidden], [true, false]);
  assert.equal(page.byId('review-results-title').textContent, 'What happened');
  assert.equal(StandInElement.focused, page.byId('review-results-title'));
  assert.equal(page.byId('leave-review').textContent, 'Go to Round 2');
  assert.equal(page.byId('questions').hidden, true); // Those still have a button of their own.
});

test('FR35.4 the comparison after Round 3 is not held back', () => {
  const page = openResults();
  assert.deepEqual(screenOf(page), ['results-screen']);
  assert.match(page.byId('results-body').textContent, /Value delivered/);
});

const timerOf = (page) => [page.byId('timer-time').textContent, page.byId('timer-main').textContent, page.byId('timer-minutes').disabled];

function chooseMinutes(page, minutes) {
  page.byId('timer-minutes').value = String(minutes);
  page.act('timer-minutes', 'change');
}

test('FR36.1 FR36.2 the timer in a review starts ready, counts, pauses, goes on and starts over', () => {
  const page = openReview();
  assert.deepEqual(page.byId('timer-minutes').children.map(({ textContent }) => textContent), ['2 minutes', '3 minutes', '5 minutes', '10 minutes']);
  assert.equal(page.byId('timer-minutes').value, '5');
  assert.deepEqual([...timerOf(page), page.byId('timer-reset').hidden], ['5:00', 'Start', false, true]);
  assert.equal(page.isClockUsed(), false);
  chooseMinutes(page, 3);
  page.act('timer-main');
  page.passTime(1);
  assert.deepEqual([...timerOf(page), page.byId('timer-reset').hidden], ['2:59', 'Pause', true, false]);
  page.act('timer-main');
  page.passTime(600);
  assert.deepEqual(timerOf(page), ['2:59', 'Continue', true]);
  assert.equal(page.isClockUsed(), false);
  page.act('timer-main');
  page.passTime(9);
  assert.deepEqual(timerOf(page), ['2:50', 'Pause', true]);
  page.byId('timer-reset').focus();
  page.act('timer-reset');
  assert.deepEqual(timerOf(page), ['3:00', 'Start', false]);
  assert.equal(StandInElement.focused, page.byId('timer-main')); // "Reset" is gone.
});

test('FR36.3 FR36.5 when time is up it says so and does nothing else, and screen readers hear three things', () => {
  const page = openReview();
  const heard = [];
  const listen = () => {
    const text = page.byId('timer-news').textContent;
    if (text !== heard.at(-1)) heard.push(text);
  };
  chooseMinutes(page, 2);
  page.act('timer-main');
  listen();
  page.act('timer-main'); // Pausing and continuing are not announced.
  page.act('timer-main');
  listen();
  for (let second = 1; second <= 125; second += 1) {
    page.passTime(1);
    listen();
  }
  assert.deepEqual(heard, ['Timer started: 2 minutes.', '1 minute left.', 'Time is up.']);
  assert.equal(page.byId('timer-time').textContent, 'Time is up');
  assert.ok(page.byId('timer-time').classList.contains('time-is-up'));
  assert.deepEqual([page.byId('timer-main').hidden, page.byId('timer-reset').hidden], [true, false]);
  assert.equal(page.isClockUsed(), false);
  assert.deepEqual([page.byId('review-results').hidden, screenOf(page)], [true, ['review-screen']]);
  page.act('timer-reset');
  assert.deepEqual(timerOf(page), ['2:00', 'Start', false]);
  assert.ok(!page.byId('timer-time').classList.contains('time-is-up'));
});

test('FR36.4 the timer runs on when the results are shown, and during a visit to the setup', () => {
  const page = openReview();
  page.act('timer-main');
  page.passTime(10);
  page.act('show-results');
  assert.deepEqual(timerOf(page), ['4:50', 'Pause', true]);
  page.act('new-game');
  page.passTime(20);
  page.act('back-to-game');
  assert.deepEqual(timerOf(page), ['4:30', 'Pause', true]);
  page.passTime(1);
  assert.equal(page.byId('timer-time').textContent, '4:29');
});

test('FR36.4 leaving the review or starting a new game stops the timer, and the next one is ready with the same minutes', () => {
  const page = openReview();
  chooseMinutes(page, 10);
  page.act('timer-main');
  page.act('show-results');
  page.act('leave-review');
  assert.equal(page.isClockUsed(), false);
  openReview(page);
  assert.deepEqual([...timerOf(page), page.byId('timer-minutes').value], ['10:00', 'Start', false, '10']);
  page.act('timer-main');
  page.act('new-game');
  assert.equal(page.isClockUsed(), true);
  page.act('start-game');
  assert.equal(page.isClockUsed(), false);
  openReview(page);
  assert.deepEqual(timerOf(page), ['10:00', 'Start', false]);
});

// ---- A big team ----

test('NFR65 from 5 people on the board is compact, and the people fill their rows', () => {
  for (const [size, isCompact, rows] of [[2, false, [2, 2]], [4, false, [4, 4]], [5, true, [5, 3]], [9, true, [5, 3]], [12, true, [6, 4]]]) {
    const page = openTeam(size);
    startRound(page);
    assert.equal(page.byId('board-screen').classList.contains('big-team'), isCompact, `${size} people`);
    const { classList } = page.byId('people');
    assert.deepEqual([classList.contains(`per-row-${rows[0]}`), classList.contains(`narrow-per-row-${rows[1]}`)], [true, true], `${size} people`);
    assert.equal(page.byId('people').className.split(' ').length, 3); // Nothing is left of the team before.
  }
});

// ---- Themes and characters ----

const ADVENTURE = themes.findTheme('adventure').characters;
const pickTheme = (page, id) => page.byId('themes').children.find(({ dataset }) => dataset.testid === `theme-${id}`).listeners.click();
const faceButton = (page, place) => page.byId('team-names').querySelectorAll('.person-face')[place - 1];
const choicesIn = (page) => page.byId('character-choices').children;
const fullFormsIn = (page) => page.byId('team-names').querySelectorAll('.full-form').filter(isSeen).map(({ textContent }) => textContent);
const facesIn = (page) => page.byId('team-names').querySelectorAll('.face').filter(isSeen).map((face) => faceOf(face)[0]);
const turnsOn = (page) => page.byId('people').children.map((person) => person.querySelectorAll('.person-turn')[0].textContent);

function pickCharacter(page, place, number) {
  faceButton(page, place).listeners.click();
  choicesIn(page)[number - 1].listeners.click();
}

// The page with a game of four people in Adventure, on the board.
function openAdventure() {
  const page = openSetup();
  pickTheme(page, 'adventure');
  page.act('start-game');
  startRound(page);
  return page;
}

test('FR39.1 FR39.2 the page opens in Professional, with three theme buttons that each show a face of their own', () => {
  const page = openSetup();
  assert.equal(page.theme(), 'professional');
  const buttons = page.byId('themes').children;
  assert.deepEqual(buttons.map(({ dataset }) => dataset.testid), ['theme-professional', 'theme-nature', 'theme-adventure']);
  assert.deepEqual(buttons.map(textSeen), ['At the Office', 'In the Wild', 'On a Quest']);
  assert.deepEqual(buttons.map(({ type, attributes }) => [type, attributes['aria-label']]),
    [['button', 'At the Office, chosen'], ['button', 'In the Wild'], ['button', 'On a Quest']]);
  assert.deepEqual(buttons.map((button) => faceOf(button.querySelectorAll('.face')[0])[0]), ['priya', 'fox', 'mike']);
  assert.deepEqual(buttons.map(({ classList }) => classList.contains('theme-chosen')), [true, false, false]);
});

test('FR39.3 FR40.6 a theme changes the colours, the faces and the ready-made names at once, and back again', () => {
  const page = openSetup();
  const buttons = [...page.byId('themes').children];
  typeName(page, 2, 'Jack');
  pickTheme(page, 'adventure');
  assert.equal(page.theme(), 'adventure');
  assert.deepEqual(namesIn(page), ['Mike', 'Jack', 'Bob', 'Vera']);
  assert.deepEqual(facesIn(page), ['mike', 'ellie', 'bob', 'vera']);
  assert.deepEqual(fullFormsIn(page), ['Mike the Mage', '', 'Bob the Barbarian', 'Vera the Valkyrie']);
  assert.deepEqual(buttons.map(({ attributes }) => attributes['aria-label']), ['At the Office', 'In the Wild', 'On a Quest, chosen']);
  assert.deepEqual(page.byId('themes').children, buttons); // The same buttons, so that the focus stays.
  pickTheme(page, 'professional');
  assert.deepEqual([page.theme(), namesIn(page), fullFormsIn(page)], ['professional', ['Amir', 'Jack', 'Sam', 'Tess'], ['', '', '', '']]);
});

test('FR41.9 the outlines behind the start screen are those of the theme, and follow it', () => {
  const page = openSetup();
  const shown = () => page.byId('outlines').children.map(({ attributes }) => attributes.d);
  for (const id of ['professional', 'nature', 'adventure', 'professional']) {
    pickTheme(page, id);
    assert.deepEqual(shown(), outlines.describeOutlines(id).map(({ d }) => d), id);
  }
});

test('FR40.3 NFR74 a face opens the window with all 12 characters, and the focus starts on their own', () => {
  const page = openSetup();
  pickTheme(page, 'adventure');
  typeName(page, 3, 'Jack');
  const face = faceButton(page, 3);
  assert.deepEqual([face.type, face.dataset.testid, face.attributes['aria-label']], ['button', 'person-face-3', 'Jack, barbarian. Change character']);
  face.listeners.click();
  assert.equal(page.byId('character-window').open, true);
  assert.equal(page.byId('character-window-title').textContent, 'Choose a character for Jack');
  const choices = choicesIn(page);
  assert.deepEqual(choices.map((choice) => textSeen(choice)),
    ADVENTURE.map((character, index) => themes.nameInFull(character) + (index === 2 ? ' Jack now' : '')));
  assert.deepEqual(choices.map(({ dataset }) => dataset.testid), ADVENTURE.map((character, index) => `character-${index + 1}`));
  assert.equal(choices[2].attributes['aria-label'], 'Bob the Barbarian, Jack now');
  assert.deepEqual(choices.map(({ classList }) => classList.contains('character-own')), ADVENTURE.map((character, index) => index === 2));
  assert.equal(StandInElement.focused, choices[2]);
});

test('NFR74 in Professional the window and the faces say in words what each person looks like', () => {
  const page = openSetup();
  assert.equal(faceButton(page, 2).attributes['aria-label'], 'Priya: long black hair, earrings. Change character');
  faceButton(page, 2).listeners.click();
  assert.equal(choicesIn(page)[5].attributes['aria-label'], 'Leo: short brown hair, glasses');
  assert.equal(textSeen(choicesIn(page)[5]), 'Leo');
});

test('FR40.3 FR40.4 FR40.5 a click gives the character, says so, closes the window and changes nobody else', () => {
  const page = openSetup();
  pickTheme(page, 'adventure');
  pickCharacter(page, 1, 3); // Which the third person has too.
  assert.equal(page.byId('character-window').open, false);
  assert.equal(StandInElement.focused, faceButton(page, 1));
  assert.deepEqual([namesIn(page), facesIn(page)], [['Bob', 'Ellie', 'Bob', 'Vera'], ['bob', 'ellie', 'bob', 'vera']]);
  assert.equal(page.byId('character-news').textContent, '1 is now Bob the Barbarian.');
  typeName(page, 1, 'Jack');
  pickCharacter(page, 1, 9);
  assert.deepEqual([namesIn(page)[0], facesIn(page)[0], fullFormsIn(page)[0]], ['Jack', 'otto', '']);
  assert.equal(page.byId('character-news').textContent, '1 is now Jack, orc.');
  pickTheme(page, 'nature');
  assert.equal(page.byId('character-news').textContent, ''); // It would no longer be true.
});

test('FR40.3 "Close", Escape and their own character change nothing, and the focus goes back to the face', () => {
  const page = openSetup();
  const before = [namesIn(page), facesIn(page)];
  for (const leave of [
    () => page.act('close-characters'),
    () => page.byId('character-window').close(), // What Escape does.
    () => choicesIn(page)[3].listeners.click(),
  ]) {
    faceButton(page, 4).listeners.click();
    leave();
    assert.equal(page.byId('character-window').open, false);
    assert.equal(StandInElement.focused, faceButton(page, 4));
    assert.deepEqual([namesIn(page), facesIn(page), page.byId('character-news').textContent], [...before, '']);
  }
});

test('FR40.7 FR40.8 while typing, the full form and the words of the face follow, and an empty box gets the name of the character', () => {
  const page = openSetup();
  pickTheme(page, 'adventure');
  pickCharacter(page, 1, 3);
  fillBox(page, 1, 'Bo');
  assert.deepEqual([fullFormsIn(page)[0], faceButton(page, 1).attributes['aria-label']], ['', 'Bo, barbarian. Change character']);
  assert.equal(boxesIn(page)[0].value, 'Bo');
  fillBox(page, 1, '');
  assert.deepEqual([boxesIn(page)[0].value, fullFormsIn(page)[0]], ['', 'Bob the Barbarian']); // The box is left alone.
  boxesIn(page)[0].listeners.blur();
  assert.equal(boxesIn(page)[0].value, 'Bob');
});

test('FR40.5 "Mike" typed in Professional stays, also when leaving the box again in Adventure', () => {
  const page = openSetup();
  typeName(page, 1, 'Mike');
  pickTheme(page, 'adventure');
  boxesIn(page)[0].listeners.blur(); // Without typing anything.
  assert.deepEqual([namesIn(page)[0], fullFormsIn(page)[0]], ['Mike', '']);
  pickCharacter(page, 1, 3);
  assert.equal(namesIn(page)[0], 'Mike');
});

test('FR40.7 FR24.5 the board has the full form at the top only, with who is played beside the role', () => {
  const page = openAdventure();
  assert.deepEqual(peopleOn(page), ['Mike the Mage', 'Ellie the Elf', 'Bob the Barbarian', 'Vera the Valkyrie']);
  assert.deepEqual(turnsOn(page), ['Playing', 'Not played yet', 'Not played yet', 'Not played yet']);
  assert.match(textHeard(page.byId('people').children[0]), /Playing as Mike the Mage/);
  assert.equal(page.byId('pass').textContent, 'Pass for Mike');
  for (const card of page.cards()) assert.doesNotMatch(textSeen(card), / the (?:Mage|Elf|Barbarian|Valkyrie)/);
  const onCards = page.cards().flatMap((card) => card.querySelectorAll('.card-person')).map((person) => [textSeen(person), faceOf(person.querySelectorAll('.face-small')[0])[0]]);
  assert.ok(onCards.length > 0);
  for (const [name, drawing] of onCards) assert.equal(drawing, name.toLowerCase());
  page.byId('simulation').value = STEADY;
  page.act('simulation', 'change');
  const acting = page.byId('people').children.findIndex(({ classList }) => classList.contains('person-acting'));
  assert.ok(['Their turn', 'Turn used'].includes(turnsOn(page)[acting]));
  assert.match(textHeard(page.byId('people').children[acting]), new RegExp(`${themes.nameInFull(ADVENTURE[acting])}'s turn`));
});

test('FR40.7 a big team shows the full forms, and no "Playing" beside the role', () => {
  const page = openSetup();
  pickTheme(page, 'nature');
  pickSize(page, 12);
  page.act('start-game');
  startRound(page);
  assert.deepEqual(peopleOn(page), themes.findTheme('nature').characters.map(themes.nameInFull));
  assert.deepEqual([...new Set(turnsOn(page))], ['Not played yet']);
});

test('FR40.2 FR24.3 everyone keeps their character for all three rounds', () => {
  const page = openSetup();
  pickTheme(page, 'adventure');
  pickCharacter(page, 1, 9);
  page.act('start-game');
  startRound(page);
  const drawings = () => PEOPLE.map((id) => faceOf(findLargeFaces(page)[id])[0]);
  for (let round = 1; round <= 3; round += 1) {
    assert.deepEqual(drawings(), ['otto', 'ellie', 'bob', 'vera'], `Round ${round}`);
    if (round < 3) goToNextRound(page);
  }
});

test('FR40.10 themes and characters change nothing in how a game goes', () => {
  const play = (prepare) => {
    const page = openSetup();
    prepare(page);
    PEOPLE.forEach((id, place) => typeName(page, place + 1, `P${place + 1}`));
    page.act('start-game');
    startSimulation(page);
    while (page.timer()) page.tick();
    page.act('leave-board');
    page.act('show-results');
    return ['review-body', 'review-more-body', 'review-pile-up'].map((id) => page.byId(id).textContent);
  };
  const plain = play(() => {});
  assert.deepEqual(play((page) => { pickTheme(page, 'nature'); pickCharacter(page, 1, 9); pickCharacter(page, 2, 9); }), plain);
});

test('FR39.5 a next game opens with the theme, the characters and the names of the last one', () => {
  const page = openSetup();
  pickTheme(page, 'nature');
  pickCharacter(page, 1, 5);
  typeName(page, 2, 'Jack');
  page.act('start-game');
  startRound(page);
  page.act('new-game');
  assert.deepEqual([page.theme(), namesIn(page), facesIn(page)], ['nature', ['Ruby', 'Jack', 'Bruno', 'Oscar'], ['rabbit', 'cat', 'bear', 'owl']]);
  page.act('start-game');
  startRound(page);
  assert.deepEqual(peopleOn(page), ['Ruby the Rabbit', 'Jack', 'Bruno the Bear', 'Oscar the Owl']);
  assert.deepEqual(namesIn(openSetup()), ['Amir', 'Priya', 'Sam', 'Tess']); // The page that is loaded again.
});

test('FR39.4 another theme during a game gives the board new faces and names, and nothing else changes', () => {
  const page = openPage();
  startRound(page);
  page.act('end-day');
  page.act('end-day');
  const day = page.day();
  const others = () => [page.byId('day-loss').textContent, page.cards().map(({ dataset }) => dataset.testid)];
  const before = others();
  page.act('new-game');
  pickTheme(page, 'adventure');
  page.act('back-to-game');
  assert.deepEqual([screenOf(page), page.day(), others()], [['board-screen'], day, before]);
  assert.deepEqual(peopleOn(page), ['Mike the Mage', 'Ellie the Elf', 'Bob the Barbarian', 'Vera the Valkyrie']);
  assert.deepEqual(PEOPLE.map((id) => faceOf(findLargeFaces(page)[id])[0]), ['mike', 'ellie', 'bob', 'vera']);
  assert.equal(page.message(), 'The theme changed. The game goes on where it was.');
});

test('FR39.4 FR33.7 a name corrected together with the theme is still called corrected', () => {
  const page = openPage();
  startRound(page);
  page.act('new-game');
  pickTheme(page, 'adventure');
  typeName(page, 1, 'Al');
  page.act('back-to-game');
  assert.equal(page.message(), view.NAMES_CORRECTED);
});

test('FR39.4 FR33.7 a name typed before the game does not count as corrected when the theme changes', () => {
  const page = openSetup();
  typeName(page, 1, 'Al');
  page.act('start-game');
  startRound(page);
  page.act('new-game');
  pickTheme(page, 'nature');
  page.act('back-to-game');
  assert.equal(peopleOn(page)[0], 'Al');
  assert.equal(page.message(), view.THEME_CHANGED);
});

test('FR39.4 FR33.7 a warning on the board stays when only faces and colours change', () => {
  const page = openSetup();
  PEOPLE.forEach((id, place) => typeName(page, place + 1, `P${place + 1}`));
  page.act('start-game');
  startRound(page);
  page.act('end-day');
  page.byId('people').children[0].listeners.click();
  const message = page.message();
  page.act('new-game');
  pickTheme(page, 'nature');
  pickCharacter(page, 2, 8);
  page.act('back-to-game');
  assert.equal(page.message(), message);
  assert.deepEqual(PEOPLE.map((id) => faceOf(findLargeFaces(page)[id])[0]), ['fox', 'penguin', 'bear', 'owl']);
  assert.deepEqual(peopleOn(page), ['P1', 'P2', 'P3', 'P4']);
});

test('FR39.4 the review keeps its shown results, what was opened and the timer after a change of theme', () => {
  const page = openReview();
  page.act('show-results');
  page.act('toggle-questions');
  page.byId('review-more').open = true;
  page.act('timer-main');
  page.passTime(5);
  const parts = ['review-body', 'review-chart', 'questions-list'].map((id) => page.byId(id).children);
  page.act('new-game');
  pickTheme(page, 'nature');
  page.act('back-to-game');
  assert.deepEqual(screenOf(page), ['review-screen']);
  ['review-body', 'review-chart', 'questions-list'].forEach((id, index) => assert.equal(page.byId(id).children, parts[index], id)); // Not drawn again.
  assert.deepEqual([page.byId('review-results').hidden, page.byId('questions').hidden, page.byId('review-more').open], [false, false, true]);
  assert.equal(page.isClockUsed(), true);
  assert.equal(page.theme(), 'nature');
});

test('FR39.4 the comparison keeps its tries and what was opened after a change of theme', () => {
  const page = openResults();
  tryLimits(page, { analysis: 1, dev: 2, test: 1 });
  page.byId('results-more').open = true;
  const [rows, { children }] = [rowsOf(page), page.byId('tries-body')];
  page.act('play-again');
  pickTheme(page, 'adventure');
  page.act('back-to-game');
  assert.deepEqual([screenOf(page), rowsOf(page), page.byId('results-more').open], [['results-screen'], rows, true]);
  assert.equal(page.byId('tries-body').children, children);
});

test('NFR76 a name with signs of page code shows as typed in the window, on the face and in what is said', () => {
  const page = openSetup();
  pickTheme(page, 'adventure');
  typeName(page, 1, '<b>Al</b>');
  pickCharacter(page, 1, 3);
  assert.equal(page.byId('character-window-title').ownText, 'Choose a character for <b>Al</b>');
  assert.equal(page.byId('character-news').ownText, '1 is now <b>Al</b>, barbarian.');
  assert.equal(faceButton(page, 1).attributes['aria-label'], '<b>Al</b>, barbarian. Change character');
});

test('NFR65 a big team shows only names, and screen readers hear who is played and whose turn it is', () => {
  const page = openTeam(5);
  startRound(page);
  const nameOf = (place) => page.byId('people').children[place].children.filter(({ className }) => /person-name|visually-hidden/.test(className));
  const heard = (place) => nameOf(place).filter(({ attributes }) => attributes['aria-hidden'] !== 'true').map(({ textContent }) => textContent);
  assert.deepEqual(peopleOn(page), ['Amir', 'Priya', 'Sam', 'Tess', 'Noor']);
  assert.deepEqual([heard(0), heard(1)], [['Playing as Amir'], ['Priya']]);
  page.byId('simulation').value = FAST;
  page.act('simulation', 'change');
  const acting = page.byId('people').children.findIndex(({ classList }) => classList.contains('person-acting'));
  assert.deepEqual(heard(acting), [`${engine.READY_MADE_NAMES[acting]}'s turn`]);
});

test('NFR65 a small waiting card says in full to screen readers what it no longer shows', () => {
  const page = openTeam(5);
  startRound(page);
  let cards = [];
  while (cards.length === 0 || page.day() < 4) {
    page.act('end-day');
    openAllStacks(page);
    cards = page.cards().filter(({ classList }) => classList.contains('card-small'));
  }
  assert.ok(cards.length > 0);
  assert.equal(cards.length, page.cards().filter(({ classList }) => classList.contains('card-ready')).length);
  for (const card of cards) {
    assert.doesNotMatch(textSeen(card), /Waits for/);
    assert.equal(textHeard(card).match(/Waits for/g).length, 1);
    assert.match(textSeen(card), /Card \d+ Batch \d+/);
  }
});

test('NFR70 with 12 people each step takes 5 twelfths of the time, and the news as long as ever', () => {
  const page = openTeam(12);
  startSimulation(page, STEADY);
  const waits = new Set();
  while (page.timer()) {
    waits.add(Math.round(page.timer().milliseconds));
    page.tick();
  }
  assert.deepEqual([...waits].sort((first, second) => first - second), [333, 4000]);
});

test('NFR65 FR22.13 coins fall only from cards that are in view', () => {
  const page = openTeam(5, { wantsLessMotion: false });
  startRound(page);
  openAllStacks(page);
  const coins = () => page.byId('falling-coins').children.length;
  const board = page.byId('board');
  board.place = { top: 200, bottom: 700 };
  // Every card is drawn anew each day, so its place comes from the page as a whole.
  const placeAll = (place) => { StandInElement.prototype.getBoundingClientRect = function () { return this.place || place; }; };
  const original = StandInElement.prototype.getBoundingClientRect;
  try {
    placeAll({ left: 0, right: 50, top: 900, bottom: 913 }); // Below the board.
    page.act('end-day');
    assert.equal(coins(), 0);
    placeAll({ left: 0, right: 50, top: 210, bottom: 223 }); // Under the titles of the columns.
    page.act('end-day');
    assert.equal(coins(), 0);
    placeAll({ left: 0, right: 50, top: 400, bottom: 413 });
    page.act('end-day');
    assert.ok(coins() >= 25, `${coins()} coins`);
    page.act('new-game');
    assert.equal(coins(), 0); // They do not fall over another screen.
  } finally {
    StandInElement.prototype.getBoundingClientRect = original;
  }
});

// ---- Stacks (FR37) ----

const stackOn = (page, id) => stacksOn(page).find((stack) => stack.querySelectorAll('.stack-button')[0].dataset.testid === `stack-${id}`);
const cardOn = (page, id) => page.cards().find(({ dataset }) => dataset.testid === `card-${id}`);

// A big team in Round 2, where people choose their own cards.
function openRound2(options) {
  const page = openTeam(12, options);
  startRound(page);
  goToNextRound(page);
  return page;
}

test('FR37.5 a click opens a stack in its place and another one closes it, without a word or a move', () => {
  const page = openRound2();
  const id = 'backlog-worth-3';
  const [message, day, shown] = [page.message(), page.day(), page.cards().length];
  const buttonOf = () => stackOn(page, id).querySelectorAll('.stack-button')[0];
  const count = Number(buttonOf().textContent.match(/\d+/)[0]);
  assert.equal(buttonOf().attributes['aria-expanded'], 'false');
  assert.match(textSeen(stackOn(page, id)), /^\d+ cards 3 coins each at first \d+ of \d+ left Top: Card \d+$/);
  stackOn(page, id).listeners.click();
  assert.equal(page.cards().length, shown + count);
  assert.equal(buttonOf().attributes['aria-expanded'], 'true');
  assert.equal(StandInElement.focused, buttonOf());
  assert.ok(stackOn(page, id).classList.contains('stack-open'));
  stackOn(page, id).listeners.click();
  assert.deepEqual([page.cards().length, page.message(), page.day()], [shown, message, day]);
});

test('FR37.5 a closed stack drags the card that it names, and one with nothing to take cannot be dragged', () => {
  const page = openRound2();
  const stack = stackOn(page, 'backlog-worth-3');
  const [, top] = stack.textContent.match(/Top: Card (\d+)/);
  const dragged = {};
  assert.equal(stack.draggable, true);
  stack.listeners.dragstart({ dataTransfer: { setData: (type, data) => Object.assign(dragged, { type, data }) } });
  assert.deepEqual(dragged, { type: 'text/plain', data: top });
  drop(page, top, 'analysis');
  assert.match(page.message(), new RegExp(`took Card ${top} into Analysis`));
  assert.ok(cardOn(page, top));
  assert.doesNotMatch(stackOn(page, 'backlog-worth-3').textContent, new RegExp(`Top: Card ${top}$`));
  stackOn(page, 'backlog-worth-3').listeners.click();
  assert.equal(stackOn(page, 'backlog-worth-3').draggable, false);
  while (!stackOn(page, 'done')) page.act('end-day');
  assert.equal(stackOn(page, 'done').draggable, false);
});

test('FR37.5 an open stack stays open while the game goes on, and the next round starts with closed ones', () => {
  const page = openTeam(12);
  startRound(page);
  stackOn(page, 'backlog-batch-18').listeners.click();
  page.act('end-day');
  assert.ok(stackOn(page, 'backlog-batch-18').classList.contains('stack-open'));
  // Done is the stack that every round has.
  while (!stackOn(page, 'done')) page.act('end-day');
  stackOn(page, 'done').listeners.click();
  assert.ok(stackOn(page, 'done').classList.contains('stack-open'));
  goToNextRound(page);
  while (!stackOn(page, 'done')) page.act('end-day');
  assert.ok(stacksOn(page).every(({ classList }) => !classList.contains('stack-open')));
});

test('FR37.5 NFR67 every stack has a real button with a full name, open or closed', () => {
  const page = openRound2();
  stacksOn(page)[1].listeners.click();
  for (const stack of stacksOn(page)) {
    const [button] = stack.querySelectorAll('.stack-button');
    assert.deepEqual([button.tag, button.type], ['button', 'button']);
    assert.match(button.attributes['aria-label'], /^Backlog, \d+ cards, (?:[123] coins? each at first|Need another card first)$/);
    assert.ok(button.attributes['aria-label'].includes(button.textContent));
  }
});

test('FR37.3 a card that the message says to start first is not hidden in a stack', () => {
  const page = openRound2();
  const needs = stackOn(page, 'backlog-needs');
  const [, refused] = needs.textContent.match(/Top: Card (\d+)/);
  drop(page, refused, 'analysis');
  const [, needed] = page.message().match(/needs card (\d+), which hasn't been started\. Start card \1 first\./);
  assert.ok(cardOn(page, needed));
  drop(page, needed, 'analysis');
  assert.match(page.message(), new RegExp(`took Card ${needed} into Analysis`));
});

test('FR37.3 FR37.5 opening a stack does not stop the simulation, and the card it shows is always on the board', () => {
  const page = openTeam(12);
  startSimulation(page);
  stacksOn(page)[0].listeners.click();
  assert.ok(page.timer());
  let shown = 0;
  while (page.timer() && page.day() < 10) {
    page.tick();
    const actedOn = page.cards().filter(({ classList }) => classList.contains('card-acted-on'));
    if (/ (?:spent|took) .*(?:Card \d|urgent card)/.test(page.message())) {
      assert.equal(actedOn.length, 1, page.message());
      shown += 1;
    }
  }
  assert.ok(shown > 100, `${shown} steps`);
});

test('FR37.4 coins fall from a stack too, at most 3 for each', () => {
  const page = openRound2({ wantsLessMotion: false });
  page.byId('board').place = { top: 200, bottom: 700 };
  const original = StandInElement.prototype.getBoundingClientRect;
  StandInElement.prototype.getBoundingClientRect = function () { return this.place || { left: 0, right: 50, top: 400, bottom: 413 }; };
  try {
    page.byId('falling-coins').replaceChildren();
    page.act('pass');
    page.byId('end-day').listeners.click({ detail: 1 });
    if (page.day() === 1) page.act('end-day');
    const [stacks, coins] = [stacksOn(page).length, page.byId('falling-coins').children.length];
    assert.ok(stacks >= 3);
    assert.ok(coins >= 3 * 3, `${coins} coins`);
    assert.ok(coins <= 3 * stacks + page.cards().length, `${coins} coins`);
  } finally {
    StandInElement.prototype.getBoundingClientRect = original;
  }
});

test('FR38.2 the questions of a review come with a note about the closed figures', () => {
  const page = openReview();
  page.act('show-results');
  assert.equal(page.byId('questions-note').textContent, 'Under "More details": Work wasted on unwanted cards.');
});

test('FR38.2 the details are closed every time that results are shown', () => {
  const page = openReview();
  page.act('show-results');
  assert.equal(page.byId('review-more').open, false);
  assert.match(page.byId('review-body').textContent, /Value delivered/);
  assert.doesNotMatch(page.byId('review-body').textContent, /Stressed days/);
  assert.match(page.byId('review-more-body').textContent, /Stressed days/);
  page.byId('review-more').open = true;
  page.act('leave-review');
  openReview(page);
  page.act('show-results');
  assert.equal(page.byId('review-more').open, false);
  page.act('leave-review');
  openReview(page);
  page.act('show-results');
  page.byId('results-more').open = true;
  page.act('leave-review');
  assert.equal(page.byId('results-more').open, false);
  assert.match(page.byId('results-more-body').textContent, /Mistakes made under stress/);
});

test('FR33.7 going back shows the same part of a big board, although a browser forgets it for a screen that is hidden', () => {
  const page = openTeam(12);
  startRound(page);
  page.byId('board').scrollTop = 150;
  page.act('new-game');
  page.byId('board').scrollTop = 0; // What a browser does.
  page.act('back-to-game');
  assert.equal(page.byId('board').scrollTop, 150);
});
