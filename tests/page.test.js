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

  focus() { StandInElement.focused = this; }

  // A window over the page. Escape closes it without anything that page.js has to do.
  showModal() { this.open = true; }

  close() {
    this.open = false;
    this.listeners.close();
  }
}

// Opens the page with a game that is the same every time. Only one timer can be waiting.
function openPage() {
  const elements = {};
  const byId = (id) => {
    elements[id] = elements[id] || new StandInElement();
    return elements[id];
  };
  let timer = null;
  StandInElement.focused = new StandInElement();
  const document = {
    get activeElement() { return StandInElement.focused; },
    getElementById: byId,
    createElement: (tag) => new StandInElement(tag),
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

// ---- Choosing limits and guessing ----

const isOnBoard = (page) => !page.byId('board-screen').hidden;

// Plays the round that is on the board, and goes on to the next introduction, or to the results.
function finishRound(page) {
  while (!page.byId('end-day').hidden) page.act('end-day');
  page.act('leave-board');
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
