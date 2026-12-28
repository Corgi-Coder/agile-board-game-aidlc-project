'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');

const PULL = { assignment: 'choose', batchSize: null, helpingAllowed: true, limits: null };
const PUSH = { assignment: 'push', batchSize: 2, helpingAllowed: false, limits: null };

function withLimits(analysis, dev, testing) {
  return { ...PULL, limits: { analysis, dev, test: testing } };
}

function forEachPerson(makeValue) {
  return Object.fromEntries(engine.TEAM.map((person) => [person.id, makeValue(person.id)]));
}

// A hand-made game: each card is written as [analysis, dev, test] work.
function makeSetup(works, { capacity = 6, hopping = [] } = {}) {
  return {
    deck: works.map(([analysis, dev, testing], index) => (
      { id: index + 1, work: { analysis, dev, test: testing } }
    )),
    dailyCapacity: forEachPerson(() => Array(engine.ROUND_DAYS).fill(capacity)),
    hopRolls: forEachPerson((id) => Array(engine.ROUND_DAYS).fill(hopping.includes(id))),
  };
}

function makeRound(policy, works, options) {
  return engine.createRound(policy, makeSetup(works, options));
}

function cardOf(round, id) {
  return round.cards.find((card) => card.id === id);
}

function place(round, id, column, part, fields = {}) {
  const card = cardOf(round, id);
  const workLeft = part === 'doing' ? card.work[column] : 0;
  Object.assign(card, { column, part, workLeft, startedDay: 1 }, fields);
  return card;
}

// ---- Cards, people and seeded numbers ----

test('FR1.1 the team is one analyst, two developers and one tester', () => {
  assert.deepEqual(engine.TEAM.map((person) => person.specialties), [['analysis'], ['dev'], ['dev'], ['test']]);
  assert.deepEqual(engine.TEAM.map((person) => person.name), ['Amir', 'Priya', 'Sam', 'Tess']);
  const round = makeRound(PULL, [[2, 4, 2]]);
  assert.deepEqual(Object.keys(round.personDays), engine.TEAM.map((person) => person.id));
});

test('FR1.3 every round of a game starts with the same cards and work', () => {
  const setup = engine.drawSetup(7);
  const decks = engine.ROUND_POLICIES.map((policy) => (
    engine.createRound(policy, setup).cards.map((card) => ({ id: card.id, work: card.work }))
  ));
  assert.equal(decks[0].length, 24);
  assert.deepEqual(decks[1], decks[0]);
  assert.deepEqual(decks[2], decks[0]);
  for (const { work } of decks[0]) {
    assert.ok(work.analysis >= 2 && work.analysis <= 4);
    assert.ok(work.dev >= 4 && work.dev <= 8);
    assert.ok(work.test >= 2 && work.test <= 4);
  }
});

test('FR3.3 the same seed gives the same capacity and hopping rolls, and another seed does not', () => {
  const setup = engine.drawSetup(7);
  assert.deepEqual(engine.drawSetup(7), setup);
  assert.notDeepEqual(engine.drawSetup(8), setup);
  const values = Object.values(setup.dailyCapacity).flat();
  assert.equal(values.length, 4 * 10);
  assert.deepEqual([...new Set(values)].sort(), [5, 6, 7]);
  assert.equal(Object.values(setup.hopRolls).flat().length, 4 * 10);
});

test('FR3.3 daily capacity is the same in all three rounds and is available on day 1', () => {
  const setup = engine.drawSetup(7);
  for (const policy of engine.ROUND_POLICIES) {
    const round = engine.createRound(policy, setup);
    assert.deepEqual(round.dailyCapacity, setup.dailyCapacity);
    assert.equal(round.personDays.priya.capacityLeft, setup.dailyCapacity.priya[0]);
  }
});

test('FR1.4 a new game is at round 1, day 1, with an empty board', () => {
  const game = engine.newGame(7);
  assert.equal(game.roundIndex, 0);
  assert.equal(game.round.day, 1);
  assert.deepEqual(game.results, []);
  assert.ok(game.round.cards.every((card) => card.column === 'backlog' && card.ownerId === null));
});

// ---- Moving and working on cards ----

// Runs a move that must be refused, and checks that nothing at all changed. (FR5.1, FR5.2)
function assertRefused(round, move, reason) {
  const before = structuredClone(round);
  const result = move();
  assert.equal(result.ok, false);
  assert.equal(result.reason, reason);
  assert.deepEqual(round, before);
  return result;
}

test('FR2.5 taking a card from the backlog moves it, gives it to that person and costs no capacity', () => {
  const round = makeRound(PULL, [[2, 4, 2]]);
  assert.equal(engine.takeCard(round, 'amir', 1, 'analysis').ok, true);
  const card = cardOf(round, 1);
  assert.deepEqual(
    [card.column, card.part, card.workLeft, card.ownerId, card.startedDay],
    ['analysis', 'doing', 2, 'amir', 1],
  );
  assert.equal(round.personDays.amir.capacityLeft, 6);
  assert.equal(round.personDays.amir.played, true);
});

test('FR2.5 a ready card can be taken into the next column, and keeps the day it was started', () => {
  const round = makeRound(PULL, [[2, 4, 2]]);
  place(round, 1, 'analysis', 'ready');
  round.day = 3;
  assert.equal(engine.takeCard(round, 'priya', 1, 'dev').ok, true);
  const card = cardOf(round, 1);
  assert.deepEqual([card.column, card.workLeft, card.startedDay], ['dev', 4, 1]);
});

test('FR2.3 a move backwards, past a column or within a column is refused', () => {
  const round = makeRound(PULL, [[2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'analysis', 'ready');
  assertRefused(round, () => engine.takeCard(round, 'priya', 1, 'backlog'), 'wrong-column');
  assertRefused(round, () => engine.takeCard(round, 'priya', 1, 'test'), 'wrong-column');
  assertRefused(round, () => engine.takeCard(round, 'priya', 1, 'analysis'), 'wrong-column');
  assertRefused(round, () => engine.takeCard(round, 'priya', 2, 'dev'), 'wrong-column');
});

test('FR2.4 an unfinished card, a done card and a card that does not exist cannot be taken', () => {
  const round = makeRound(PULL, [[2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 2, 'done', null);
  assertRefused(round, () => engine.takeCard(round, 'tess', 1, 'test'), 'work-not-finished');
  assertRefused(round, () => engine.takeCard(round, 'tess', 2, 'test'), 'already-done');
  assertRefused(round, () => engine.takeCard(round, 'tess', 99, 'test'), 'no-such-card');
});

test('FR2.4 finished work moves to ready by itself, and finished Test work moves to Done', () => {
  const round = makeRound(PULL, [[2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'analysis', 'doing', { ownerId: 'amir' });
  place(round, 2, 'test', 'doing', { ownerId: 'tess' });
  engine.workOn(round, 'amir', 1);
  engine.workOn(round, 'tess', 2);
  const [first, second] = round.cards;
  assert.deepEqual([first.column, first.part, first.workLeft, first.ownerId], ['analysis', 'ready', 0, null]);
  assert.deepEqual([second.column, second.part, second.doneDay, second.ownerId], ['done', null, 1, null]);
});

test('FR3.8 one click works until the capacity runs out or the work is finished', () => {
  const round = makeRound(PULL, [[2, 8, 2], [2, 4, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 2, 'dev', 'doing', { ownerId: 'sam' });
  assert.equal(engine.workOn(round, 'priya', 1).spent, 6);
  assert.equal(cardOf(round, 1).workLeft, 2);
  assert.equal(round.personDays.priya.capacityLeft, 0);
  assert.equal(engine.workOn(round, 'sam', 2).spent, 4);
  assert.equal(round.personDays.sam.capacityLeft, 2);
  assert.equal(round.capacitySpent, 10);
});

test('FR3.8 only a card in doing can be worked on, and only with capacity left', () => {
  const round = makeRound(PULL, [[2, 8, 2], [2, 4, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  assertRefused(round, () => engine.workOn(round, 'priya', 2), 'not-in-doing');
  assertRefused(round, () => engine.workOn(round, 'priya', 99), 'no-such-card');
  engine.workOn(round, 'priya', 1);
  assertRefused(round, () => engine.workOn(round, 'priya', 1), 'no-capacity');
});

test('FR3.4 work outside the specialty goes at half speed', () => {
  const round = makeRound(PULL, [[2, 8, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'tess' });
  assert.equal(engine.workOn(round, 'tess', 1).spent, 6);
  assert.equal(cardOf(round, 1).workLeft, 5);
});

test('FR3.4 finishing the last half point of work uses a whole point', () => {
  const round = makeRound(PULL, [[2, 8, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya', workLeft: 0.5 });
  assert.equal(engine.workOn(round, 'priya', 1).spent, 1);
  assert.equal(cardOf(round, 1).part, 'ready');
  assert.equal(round.personDays.priya.capacityLeft, 5);
});

test('FR3.5 taking a second and third card costs a point each, at once', () => {
  const round = makeRound(PULL, [[2, 4, 2], [2, 4, 2], [2, 4, 2]]);
  engine.takeCard(round, 'amir', 1, 'analysis');
  assert.equal(round.personDays.amir.capacityLeft, 6);
  engine.takeCard(round, 'amir', 2, 'analysis');
  assert.equal(round.personDays.amir.capacityLeft, 5);
  engine.takeCard(round, 'amir', 3, 'analysis');
  assert.equal(round.personDays.amir.capacityLeft, 4);
  assert.equal(round.capacitySpent, 0);
});

test('FR3.5 extra cards already held are charged at the start of the day', () => {
  const round = makeRound(PULL, [[2, 8, 2], [2, 8, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 2, 'dev', 'doing', { ownerId: 'priya' });
  round.day = 2;
  engine.startDay(round);
  assert.equal(round.personDays.priya.capacityLeft, 5);
  assert.equal(round.personDays.sam.capacityLeft, 6);
});

test('FR3.5 finishing a card and taking a replacement costs nothing more', () => {
  const round = makeRound(PULL, [[2, 4, 2], [2, 4, 2], [2, 4, 2]], { capacity: 7 });
  engine.takeCard(round, 'amir', 1, 'analysis');
  engine.takeCard(round, 'amir', 2, 'analysis');
  engine.workOn(round, 'amir', 1);
  assert.equal(round.personDays.amir.capacityLeft, 4);
  engine.takeCard(round, 'amir', 3, 'analysis');
  assert.equal(round.personDays.amir.capacityLeft, 4);
});

test('FR3.5 switching time never takes capacity below zero', () => {
  const round = makeRound(PULL, [[2, 4, 2], [2, 4, 2]], { capacity: 0 });
  engine.takeCard(round, 'amir', 1, 'analysis');
  assert.equal(engine.takeCard(round, 'amir', 2, 'analysis').ok, true);
  assert.equal(round.personDays.amir.capacityLeft, 0);
});

test('FR3.6 a teammate can help, and the card stays with its owner', () => {
  const round = makeRound(PULL, [[2, 8, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  assert.equal(engine.workOn(round, 'sam', 1).ok, true);
  engine.workOn(round, 'priya', 1);
  assert.equal(cardOf(round, 1).part, 'ready');
  assert.equal(round.personDays.sam.mostExtraCards, 0);
});

test('FR3.6 helping is refused when the policy does not allow it', () => {
  const round = makeRound(PUSH, [[2, 8, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  assertRefused(round, () => engine.workOn(round, 'sam', 1), 'not-your-card');
});

test('FR3.7 a pass leaves the capacity unused and ends that day for the person', () => {
  const round = makeRound(PULL, [[2, 8, 2], [2, 4, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  assert.equal(engine.pass(round, 'priya').ok, true);
  assert.equal(round.personDays.priya.played, true);
  assert.equal(round.capacitySpent, 0);
  assertRefused(round, () => engine.workOn(round, 'priya', 1), 'day-ended');
  assertRefused(round, () => engine.takeCard(round, 'priya', 2, 'analysis'), 'day-ended');
  assertRefused(round, () => engine.pass(round, 'priya'), 'day-ended');
});

test('FR3.10 an unfinished card stays with the person who took it, also the next day', () => {
  const round = makeRound(PULL, [[2, 8, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  engine.workOn(round, 'priya', 1);
  assert.deepEqual(cardOf(round, 1).workedTodayBy, ['priya']);
  round.day = 2;
  engine.startDay(round);
  assert.equal(cardOf(round, 1).ownerId, 'priya');
  assert.deepEqual(cardOf(round, 1).workedTodayBy, []);
});

// ---- The three policies ----

function ownersOf(round) {
  return round.cards.map((card) => card.ownerId);
}

test('FR4.1 with assigned work, nobody can take a card or help', () => {
  const round = makeRound(PUSH, [[2, 4, 2], [2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'analysis', 'doing', { ownerId: 'amir' });
  assertRefused(round, () => engine.takeCard(round, 'priya', 1, 'dev'), 'cards-assigned');
  assertRefused(round, () => engine.takeCard(round, 'priya', 3, 'analysis'), 'cards-assigned');
  assertRefused(round, () => engine.workOn(round, 'priya', 2), 'not-your-card');
});

test('FR4.2 the day starts with a card for everyone, and the rest wait in the backlog', () => {
  const round = makeRound(PUSH, Array(6).fill([2, 4, 2]));
  engine.startDay(round);
  assert.deepEqual(ownersOf(round), ['amir', 'priya', 'sam', 'tess', null, null]);
  assert.deepEqual(round.cards.map((card) => card.startedDay), [1, 1, 1, 1, null, null]);
  assert.equal(cardOf(round, 5).column, 'backlog');
});

test('FR4.2 someone who finishes a card is given the next one at once', () => {
  const round = makeRound(PUSH, Array(6).fill([2, 4, 2]));
  engine.startDay(round);
  engine.workOn(round, 'amir', 1);
  assert.equal(cardOf(round, 1).part, 'ready');
  assert.equal(cardOf(round, 5).ownerId, 'amir');
});

test('FR4.2 a finished card can also give work to someone idle who already had their turn', () => {
  const round = makeRound(PUSH, [[2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'analysis', 'doing', { ownerId: 'amir' });
  engine.pass(round, 'priya');
  engine.workOn(round, 'amir', 2);
  assert.deepEqual(ownersOf(round), ['priya', 'sam']);
});

test('FR4.2 once the specialists have work, the rest goes out in team order, oldest batch first', () => {
  const round = makeRound(PUSH, [[2, 4, 2], [2, 4, 2], [2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'dev', 'ready');
  place(round, 2, 'dev', 'ready');
  engine.handOutCards(round);
  assert.deepEqual(ownersOf(round), ['tess', 'priya', 'amir', 'sam']);
});

test('FR4.2 people get work in their specialty first, even when an older batch is waiting', () => {
  const round = makeRound(PUSH, Array(6).fill([2, 4, 2]));
  for (const id of [1, 2]) place(round, id, 'analysis', 'ready');
  place(round, 5, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 6, 'dev', 'doing', { ownerId: 'sam' });
  engine.handOutCards(round);
  // Amir starts batch 2. Tess has nothing to test, and gets the oldest waiting card.
  assert.deepEqual(ownersOf(round), ['tess', null, 'amir', null, 'priya', 'sam']);
});

test('FR4.2 nobody takes a card that someone idle with the right specialty could have', () => {
  const round = makeRound(PUSH, [[2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'dev', 'ready');
  place(round, 2, 'done', null);
  engine.handOutCards(round);
  assert.deepEqual(ownersOf(round), ['tess', null]);
});

test('FR4.3 a batch waits until all its work in a phase is finished', () => {
  const round = makeRound(PUSH, [[2, 4, 2], [4, 4, 2]]);
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'analysis', 'doing', { ownerId: 'sam' });
  engine.handOutCards(round);
  assert.deepEqual(ownersOf(round), [null, 'sam']);
  place(round, 2, 'analysis', 'ready', { ownerId: null });
  engine.handOutCards(round);
  assert.deepEqual(ownersOf(round), ['priya', 'sam']);
});

test('FR4.3 a batch does not enter Test while one of its cards still has Dev work', () => {
  const round = makeRound(PUSH, [[2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'dev', 'ready');
  place(round, 2, 'dev', 'doing', { ownerId: 'priya' });
  engine.handOutCards(round);
  assert.equal(cardOf(round, 1).column, 'dev');
});

test('FR4.3 other batches do not hold a batch up', () => {
  const round = makeRound(PUSH, [[2, 4, 2], [2, 4, 2], [2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'analysis', 'doing', { ownerId: 'amir' });
  place(round, 3, 'analysis', 'ready');
  place(round, 4, 'analysis', 'ready');
  engine.handOutCards(round);
  assert.deepEqual(ownersOf(round), [null, 'amir', 'priya', 'sam']);
});

test('FR4.4 when people choose, one ready card moves on alone and anyone can start a card', () => {
  const round = makeRound(PULL, [[2, 4, 2], [2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'analysis', 'doing', { ownerId: 'amir' });
  assert.equal(engine.takeCard(round, 'priya', 1, 'dev').ok, true);
  assert.equal(engine.takeCard(round, 'tess', 3, 'analysis').ok, true);
  engine.startDay(round);
  assert.deepEqual(ownersOf(round), ['priya', 'amir', 'tess']);
});

test('FR4.5 only the third policy has limits', () => {
  const limits = engine.ROUND_POLICIES.map((policy) => policy.limits);
  assert.deepEqual(limits, [null, null, { analysis: 2, dev: 3, test: 2 }]);
});

test('FR5.1 FR5.2 a move over the limit is refused, and nothing in the game changes', () => {
  const round = makeRound(withLimits(1, 3, 2), [[2, 4, 2], [2, 4, 2]]);
  assert.equal(engine.takeCard(round, 'amir', 1, 'analysis').ok, true);
  const refusal = assertRefused(round, () => engine.takeCard(round, 'priya', 2, 'analysis'), 'column-full');
  assert.deepEqual([refusal.column, refusal.count, refusal.limit], ['analysis', 1, 1]);
  assert.equal(round.personDays.priya.played, false);
});

test('FR5.5 a limit counts the doing and the ready cards together', () => {
  const round = makeRound(withLimits(2, 2, 2), Array(4).fill([2, 4, 2]));
  place(round, 1, 'dev', 'ready');
  place(round, 2, 'analysis', 'ready');
  place(round, 3, 'analysis', 'ready');
  assert.equal(engine.takeCard(round, 'priya', 2, 'dev').ok, true);
  assertRefused(round, () => engine.takeCard(round, 'sam', 3, 'dev'), 'column-full');
  assert.equal(engine.takeCard(round, 'tess', 1, 'test').ok, true);
  assert.equal(engine.takeCard(round, 'sam', 3, 'dev').ok, true);
});

// ---- Automatic players and the end of the day ----

test('FR6.1 with assigned work, an automatic player works on their own card and never chooses one', () => {
  const round = makeRound(PUSH, [[4, 4, 2], [2, 8, 2]]);
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'analysis', 'doing', { ownerId: 'amir', workLeft: 9 });
  engine.playAutomatically(round, 'sam');
  assert.equal(cardOf(round, 1).ownerId, null);
  assert.equal(cardOf(round, 2).workLeft, 9);
  engine.playAutomatically(round, 'amir');
  assert.equal(cardOf(round, 2).workLeft, 3);
});

test('FR6.2 habit 1: keep working on a card they have, oldest first', () => {
  const round = makeRound(PULL, [[2, 8, 2], [2, 8, 2], [2, 4, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya', startedDay: 3 });
  place(round, 2, 'dev', 'doing', { ownerId: 'priya', startedDay: 2 });
  place(round, 3, 'analysis', 'ready');
  assert.deepEqual(engine.chooseAction(round, 'priya'), { type: 'work', cardId: 2 });
});

test('FR6.2 habit 2: pull the oldest waiting card in their specialty before starting a new one', () => {
  const round = makeRound(PULL, [[2, 4, 2], [2, 4, 2], [2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'dev', 'ready');
  place(round, 2, 'analysis', 'ready', { startedDay: 2 });
  place(round, 3, 'analysis', 'ready', { startedDay: 1 });
  assert.deepEqual(engine.chooseAction(round, 'priya'), { type: 'take', cardId: 3, column: 'dev' });
});

test('FR6.2 habit 3: start a card from the backlog before helping someone', () => {
  const round = makeRound(PULL, [[2, 8, 2], [2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  assert.deepEqual(engine.chooseAction(round, 'sam'), { type: 'take', cardId: 2, column: 'analysis' });
});

test('FR6.2 FR6.5 habit 4: help in their specialty first, then the oldest card', () => {
  const round = makeRound(withLimits(1, 9, 9), [[4, 8, 2], [2, 8, 2], [2, 8, 2], [2, 4, 2]]);
  place(round, 1, 'analysis', 'doing', { ownerId: 'amir', startedDay: 1 });
  place(round, 2, 'dev', 'doing', { ownerId: 'sam', startedDay: 3 });
  place(round, 3, 'dev', 'doing', { ownerId: 'sam', startedDay: 2 });
  assert.deepEqual(engine.chooseAction(round, 'priya'), { type: 'work', cardId: 3 });
  assert.deepEqual(engine.chooseAction(round, 'tess'), { type: 'work', cardId: 1 });
});

test('FR6.2 habit 5: pass when there is nothing else to do', () => {
  const round = makeRound(withLimits(1, 1, 1), [[2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'dev', 'ready');
  assert.deepEqual(engine.chooseAction(round, 'priya'), { type: 'pass' });
  engine.playAutomatically(round, 'priya');
  assert.equal(round.personDays.priya.passed, true);
  assert.equal(round.personDays.priya.capacityLeft, 6);
});

test('FR6.2 they repeat their habits until the capacity runs out', () => {
  const round = makeRound(PULL, [[2, 4, 2], [2, 4, 2], [4, 4, 2], [2, 4, 2]]);
  engine.playAutomatically(round, 'amir');
  assert.deepEqual(round.cards.map((card) => card.part), ['ready', 'ready', 'doing', null]);
  assert.equal(cardOf(round, 3).workLeft, 2);
});

test('FR6.4 someone who hops first takes one more card and works on it before their own', () => {
  const round = makeRound(PULL, [[2, 8, 2], [2, 4, 2], [2, 4, 2]], { hopping: ['priya'] });
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 2, 'analysis', 'ready');
  engine.playAutomatically(round, 'priya');
  assert.equal(cardOf(round, 2).part, 'ready'); // 1 point for switching, 4 on the new card
  assert.equal(cardOf(round, 1).workLeft, 7); // and the last point on the first card
  assert.equal(cardOf(round, 3).column, 'backlog');
});

test('FR6.4 a limit can stop a hop, and they carry on as usual', () => {
  const round = makeRound(withLimits(1, 1, 1), [[2, 8, 2], [2, 4, 2], [2, 4, 2]], { hopping: ['priya'] });
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 2, 'analysis', 'ready');
  engine.playAutomatically(round, 'priya');
  assert.equal(cardOf(round, 2).column, 'analysis');
  assert.equal(cardOf(round, 1).workLeft, 2);
});

test('FR3.2 FR3.9 ending the day plays everyone not yet played, and nobody twice', () => {
  const works = [[2, 8, 2], [2, 8, 2], [20, 4, 2], [20, 4, 2], [20, 4, 2]];
  const round = makeRound(PULL, works, { hopping: ['priya'] });
  place(round, 1, 'dev', 'doing', { ownerId: 'priya', workLeft: 3 });
  place(round, 2, 'dev', 'doing', { ownerId: 'sam' });
  engine.workOn(round, 'priya', 1);
  engine.endDay(round);
  assert.equal(round.day, 2);
  assert.equal(round.cards.some((card) => card.ownerId === 'priya'), false); // no turn for her 3 points left
  assert.equal(cardOf(round, 2).workLeft, 2); // Sam worked once, with 6
  assert.equal(round.personDays.priya.played, false);
});

test('FR3.2 selecting nobody still gives everyone one turn', () => {
  const round = makeRound(PULL, Array(9).fill([20, 4, 2]));
  engine.endDay(round);
  assert.equal(round.capacitySpent, 4 * 6);
});

test('FR1.2 a round ends after 10 days, and then no more moves are possible', () => {
  const round = makeRound(PULL, Array(9).fill([20, 4, 2]));
  for (let day = 1; day <= 10; day += 1) {
    assert.equal(engine.isRoundOver(round), false);
    assert.equal(engine.endDay(round).ok, true);
  }
  assert.equal(engine.isRoundOver(round), true);
  assertRefused(round, () => engine.endDay(round), 'round-over');
  assertRefused(round, () => engine.takeCard(round, 'amir', 9, 'analysis'), 'round-over');
  assertRefused(round, () => engine.workOn(round, 'amir', 1), 'round-over');
  assertRefused(round, () => engine.pass(round, 'amir'), 'round-over');
});

function finishRound(game) {
  engine.startDay(game.round);
  while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
}

test('FR1.2 a game has three rounds in order: push, pull, pull with limits', () => {
  const game = engine.newGame(7);
  assert.equal(engine.startNextRound(game).reason, 'round-not-over');
  const policies = [];
  for (let index = 0; index < 3; index += 1) {
    policies.push([game.round.policy.assignment, game.round.policy.limits !== null]);
    finishRound(game);
    assert.equal(engine.startNextRound(game).ok, index < 2);
  }
  assert.deepEqual(policies, [['push', false], ['choose', false], ['choose', true]]);
  assert.equal(engine.startNextRound(game).reason, 'game-over');
});

test('FR1.4 a new game after playing has different cards and nothing left from the last one', () => {
  const played = engine.newGame(7);
  finishRound(played);
  const fresh = engine.newGame(8);
  assert.notDeepEqual(fresh.round.cards.map((card) => card.work), played.round.cards.map((card) => card.work));
  assert.deepEqual([fresh.roundIndex, fresh.round.day, fresh.round.capacitySpent], [0, 1, 0]);
  assert.ok(fresh.round.cards.every((card) => card.column === 'backlog' && card.startedDay === null));
});

test('FR3.3 FR6.5 the same seed and the same moves give exactly the same game', () => {
  const [first, second] = [engine.newGame(7), engine.newGame(7)];
  finishRound(first);
  finishRound(second);
  assert.deepEqual(first, second);
});

// ---- Results ----

test('FR7.2 FR7.3 FR7.4 the worked example gives 3 days, 1 card of 4 days, and 70 percent', () => {
  const round = makeRound(PULL, Array(4).fill([2, 4, 2]));
  place(round, 1, 'done', null, { startedDay: 2, doneDay: 2 });
  place(round, 2, 'done', null, { startedDay: 2, doneDay: 6 });
  place(round, 3, 'dev', 'ready', { startedDay: 7 });
  Object.assign(round, { capacitySpent: 70, capacityTotal: 100 });
  assert.deepEqual(engine.summariseRound(round), {
    delivered: 2,
    averageCycleTime: 3,
    unfinished: 1,
    averageAge: 4,
    percentBusy: 70,
    // Nothing went wrong here. (FR18.5, FR18.6)
    averageBlocked: null,
    defectPoints: 0,
    defectsFound: 0,
    defectsFixed: 0,
    averageDefectCost: null,
    cardsTested: 2,
    cardsHeldUp: 0,
    // Two cards of 1 coin, done on days 2 and 6. No urgent card came and no card left. (FR22.12)
    value: 95 + 75,
    urgentDays: null,
    wastedPoints: 0,
    wastedCards: 0,
    stressedDays: 0, // (FR25.8)
    // Nobody made a mistake because of stress. (FR27.2)
    stressDefectsMade: 0,
    stressDefectsFound: 0,
  });
});

test('FR7.2 with nothing finished there is no cycle time, not 0', () => {
  const round = makeRound(PULL, [[2, 4, 2]]);
  place(round, 1, 'dev', 'doing', { startedDay: 10, ownerId: 'priya' });
  const summary = engine.summariseRound(round);
  assert.deepEqual([summary.delivered, summary.averageCycleTime], [0, null]);
  assert.deepEqual([summary.unfinished, summary.averageAge], [1, 1]);
});

test('FR7.3 with nothing left unfinished there is no average age, not 0', () => {
  const round = makeRound(PULL, [[2, 4, 2], [2, 4, 2]]);
  place(round, 1, 'done', null, { startedDay: 1, doneDay: 3 });
  const summary = engine.summariseRound(round);
  assert.deepEqual([summary.unfinished, summary.averageAge], [0, null]);
});

test('FR7.4 half-speed work counts in full, and switching and unused capacity do not count', () => {
  const round = makeRound(PULL, [[2, 8, 2], [2, 8, 2]]);
  engine.takeCard(round, 'tess', 1, 'analysis');
  engine.takeCard(round, 'tess', 2, 'analysis'); // costs 1 point
  engine.workOn(round, 'tess', 1); // 4 points for 2 work
  engine.pass(round, 'tess'); // leaves 1 point
  assert.equal(round.capacityTotal, 4 * 10 * 6);
  assert.equal(engine.summariseRound(round).percentBusy, (100 * 4) / 240);
});

test('FR7.1 a finished round adds its result to the game, once', () => {
  const game = engine.newGame(7);
  finishRound(game);
  assert.equal(game.results.length, 1);
  assert.deepEqual(game.results[0], engine.summariseRound(game.round));
  engine.endDayOfGame(game);
  assert.equal(game.results.length, 1);
});

test('NFR1 a policy gives the same result in any round position', () => {
  const setup = engine.drawSetup(7);
  const playRound = (policy) => {
    const round = engine.createRound(policy, setup);
    engine.startDay(round);
    while (!engine.isRoundOver(round)) engine.endDay(round);
    return round;
  };
  const inOrder = engine.ROUND_POLICIES.map(playRound);
  const reversed = [...engine.ROUND_POLICIES].reverse().map(playRound).reverse();
  assert.deepEqual(reversed, inOrder);
  assert.deepEqual(playRound(engine.ROUND_POLICIES[0]), inOrder[0]);

  const game = engine.newGame(7);
  for (const round of inOrder) {
    finishRound(game);
    assert.deepEqual(game.round, round);
    engine.startNextRound(game);
  }
  assert.deepEqual(game.results, inOrder.map(engine.summariseRound));
  assert.equal(inOrder.some((round) => 'roundIndex' in round), false);
});

test('FR3.9 people with points to use are those played, not passed, with something left to do', () => {
  const round = engine.createRound(engine.ROUND_POLICIES[1], engine.drawSetup(1));
  engine.startDay(round);
  assert.deepEqual(engine.peopleWithUnusedPoints(round), []);
  engine.takeCard(round, 'amir', 1, 'analysis');
  const before = structuredClone(round);
  assert.deepEqual(engine.peopleWithUnusedPoints(round), ['amir']);
  assert.deepEqual(round, before);

  // A card to pull counts as something to do, even with nothing to work on.
  Object.assign(round.cards[0], { column: 'done', part: null, ownerId: null });
  assert.deepEqual(engine.peopleWithUnusedPoints(round), ['amir']);
  for (const card of round.cards) Object.assign(card, { column: 'done', part: null, ownerId: null });
  assert.deepEqual(engine.peopleWithUnusedPoints(round), []);
});

test('FR3.9 nobody has points to use once their capacity is spent', () => {
  const round = engine.createRound(engine.ROUND_POLICIES[1], engine.drawSetup(1));
  engine.startDay(round);
  engine.takeCard(round, 'amir', 1, 'analysis');
  round.personDays.amir.capacityLeft = 0;
  assert.deepEqual(engine.peopleWithUnusedPoints(round), []);
});

test('FR2.5 whether a person can take a card is known before it is dropped, and asking changes nothing', () => {
  const round = makeRound(withLimits(1, 3, 2), [[2, 4, 2], [2, 4, 2]]);
  const before = structuredClone(round);
  assert.equal(engine.canTake(round, 'amir', 1), true);
  assert.deepEqual(round, before);
  engine.takeCard(round, 'amir', 1, 'analysis');
  assert.equal(engine.canTake(round, 'amir', 2), false); // Analysis is full.
  assert.equal(engine.canTake(round, 'amir', 1), false); // Its work is not finished.
  round.policy = PUSH;
  assert.equal(engine.canTake(round, 'amir', 2), false);
});

// ---- Remembering each day ----

// Ends a day on which nobody does anything, so the cards stay exactly where they were placed.
function endIdleDay(round) {
  for (const person of engine.TEAM) engine.pass(round, person.id);
  engine.endDay(round);
  return round.days.at(-1);
}

// A day record with this many cards waiting after Analysis and after Dev.
function makeDay(day, afterAnalysis, afterDev) {
  const wait = (column, count) => Array.from({ length: count }, (_, index) => (
    { cardId: index + 1, column, reason: 'pull', waitsFor: [] }
  ));
  return { day, backlog: 0, doing: 0, done: 0, waiting: [...wait('analysis', afterAnalysis), ...wait('dev', afterDev)] };
}

test('FR8.1 every day of a finished round has a record that accounts for the whole deck', () => {
  const game = engine.newGame(7, { troubleIsOn: false, plansChange: false }); // The reasons to wait when nothing goes wrong.
  for (const reasons of [['batch', 'free'], ['pull'], ['full', 'pull']]) {
    finishRound(game);
    const { days, cards } = game.round;
    assert.deepEqual(days.map(({ day }) => day), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const { backlog, doing, done, waiting } of days) {
      assert.equal(backlog + doing + done + waiting.length, 24);
      assert.ok(waiting.every(({ reason }) => reasons.includes(reason)));
    }
    assert.equal(days[9].done, cards.filter((card) => card.column === 'done').length);
    engine.startNextRound(game);
  }
});

test('FR8.1 a record counts the cards after everyone has played and before the next day begins', () => {
  const round = makeRound(PUSH, Array(7).fill([2, 4, 2]));
  place(round, 1, 'done', null);
  place(round, 2, 'test', 'doing', { ownerId: 'tess' });
  place(round, 3, 'analysis', 'ready');
  place(round, 4, 'analysis', 'ready');
  const { waiting, ...counts } = endIdleDay(round);
  assert.deepEqual(counts, { day: 1, backlog: 3, doing: 1, done: 1 });
  assert.deepEqual(waiting.map(({ cardId, column }) => [cardId, column]), [[3, 'analysis'], [4, 'analysis']]);
  assert.equal(cardOf(round, 3).column, 'dev'); // Handed out as day 2 began, after the record was made.
});

test('FR8.1 FR10.2 when cards are handed out, one waits for its batch or for someone to be free', () => {
  const round = makeRound({ ...PUSH, batchSize: 3 }, Array(9).fill([2, 4, 2]));
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'analysis', 'doing', { ownerId: 'amir' });
  for (const id of [4, 5, 6]) place(round, id, 'dev', 'ready');
  // Nobody is free.
  place(round, 7, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 8, 'dev', 'doing', { ownerId: 'sam' });
  place(round, 9, 'dev', 'doing', { ownerId: 'tess' });
  assert.deepEqual(endIdleDay(round).waiting, [
    { cardId: 1, column: 'analysis', reason: 'batch', waitsFor: [2, 3] },
    { cardId: 4, column: 'dev', reason: 'free', waitsFor: [] },
    { cardId: 5, column: 'dev', reason: 'free', waitsFor: [] },
    { cardId: 6, column: 'dev', reason: 'free', waitsFor: [] },
  ]);
});

test('FR10.2 in full games, a card waits for its batch while part of it is behind, and otherwise for someone to be free', () => {
  // How far a card has come: being worked on in a column, and then waiting after it.
  const COLUMNS = ['backlog', 'analysis', 'dev', 'test', 'done'];
  const progressOf = ({ column, part }) => COLUMNS.indexOf(column) * 2 + (part === 'ready' ? 1 : 0);
  const seen = { batch: 0, free: 0 };
  for (let seed = 1; seed <= 50; seed += 1) {
    // With nothing going wrong. Otherwise someone can be free and still not get a card, such as one they built.
    const { round } = engine.newGame(seed, { troubleIsOn: false });
    engine.startDay(round);
    while (!engine.isRoundOver(round)) {
      playDayInActions(round); // Everyone has played, and the cards are where the record will find them.
      const cards = structuredClone(round.cards);
      engine.endDay(round);
      const peopleWithCard = new Set(cards.filter(({ part }) => part === 'doing').map(({ ownerId }) => ownerId));
      for (const { cardId, reason, waitsFor } of round.days.at(-1).waiting) {
        const card = cards.find(({ id }) => id === cardId);
        const behind = cards.filter((other) => other.batch === card.batch && progressOf(other) < progressOf(card));
        assert.deepEqual([reason, waitsFor], [behind.length ? 'batch' : 'free', behind.map(({ id }) => id)]);
        if (reason === 'free') assert.equal(peopleWithCard.size, engine.TEAM.length);
        seen[reason] += 1;
      }
    }
  }
  assert.ok(seen.batch > 0 && seen.free > 0);
});

test('FR8.1 FR10.2 when people choose, a card waits because the next column is full, or to be pulled', () => {
  const reasonsWith = (policy) => {
    const round = makeRound(policy, Array(3).fill([2, 4, 2]));
    place(round, 1, 'analysis', 'ready');
    place(round, 2, 'dev', 'ready');
    return endIdleDay(round).waiting.map(({ reason, waitsFor }) => [reason, waitsFor]);
  };
  assert.deepEqual(reasonsWith(withLimits(2, 1, 2)), [['full', []], ['pull', []]]);
  assert.deepEqual(reasonsWith(withLimits(2, 2, 2)), [['pull', []], ['pull', []]]);
  assert.deepEqual(reasonsWith(PULL), [['pull', []], ['pull', []]]);
});

test('FR8.2 the worst pile-up is the most cards in one column, the first time that happened', () => {
  const days = [makeDay(3, 2, 0), makeDay(4, 5, 1), makeDay(5, 3, 5), makeDay(6, 5, 0)];
  const { day, column, cards } = engine.findWorstPileUp(days);
  assert.deepEqual([day, column], [4, 'analysis']);
  assert.deepEqual(cards, days[1].waiting.slice(0, 5)); // Not the one that waited after Dev.
});

test('FR8.2 when two columns tie on the same day, the worst pile-up is the one further left', () => {
  assert.equal(engine.findWorstPileUp([makeDay(1, 1, 0), makeDay(2, 3, 3)]).column, 'analysis');
  assert.equal(engine.findWorstPileUp([makeDay(1, 1, 0), makeDay(2, 3, 4)]).column, 'dev');
});

test('FR8.3 a round in which nothing waited has no worst pile-up', () => {
  assert.equal(engine.findWorstPileUp([makeDay(1, 0, 0), makeDay(2, 0, 0)]), null);
});

test('FR8.4 the average in progress counts the cards worked on and waiting at the end of each day', () => {
  const days = [8, 10, 12, 14, 15, 16, 16, 17, 17, 13].map((inProgress, index) => (
    { ...makeDay(index + 1, 3, 1), doing: inProgress - 4, backlog: 2, done: 5 }
  ));
  assert.equal(engine.averageInProgress(days), 13.8);
});

test('FR8.4 FR9.3 FR10.4 the game keeps a review of each finished round, once', () => {
  const game = engine.newGame(7);
  assert.deepEqual(game.reviews, []);
  for (let index = 0; index < 3; index += 1) {
    finishRound(game);
    engine.endDayOfGame(game); // Refused, because the round is over.
    const { days } = game.round;
    assert.equal(game.reviews.length, index + 1);
    assert.deepEqual(game.reviews[index], {
      days,
      worstPileUp: engine.findWorstPileUp(days),
      averageInProgress: engine.averageInProgress(days),
    });
    engine.startNextRound(game);
  }
});

// ---- One automatic action at a time (the simulation) ----

function playDayInActions(round) {
  const actions = [];
  for (let action = engine.nextAutomaticAction(round); action; action = engine.nextAutomaticAction(round)) {
    actions.push(action);
  }
  return actions;
}

test('FR3.11 playing action by action gives exactly the same round as ending each day', () => {
  for (const policy of engine.ROUND_POLICIES) {
    for (let seed = 1; seed <= 20; seed += 1) {
      const [inDays, inActions] = [0, 1].map(() => engine.createRound(policy, engine.drawSetup(seed)));
      for (const round of [inDays, inActions]) engine.startDay(round);
      while (!engine.isRoundOver(inDays)) {
        engine.endDay(inDays);
        playDayInActions(inActions);
        engine.endDay(inActions);
      }
      assert.deepEqual(inActions, inDays);
    }
  }
});

test('FR3.11 an action says who did what to which card, and how much work it took off', () => {
  const round = makeRound(PULL, [[2, 4, 2]]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  const [amir, priya] = playDayInActions(round);
  assert.deepEqual(
    [amir.personId, amir.type, amir.cardId, amir.result.workDone, amir.result.finished], ['amir', 'work', 1, 3, false],
  );
  assert.deepEqual(
    [priya.personId, priya.type, priya.cardId, priya.result.workDone, priya.result.finished], ['priya', 'work', 1, 1, true],
  );
  assert.equal(engine.nextAutomaticAction(round), null);
});

test('FR3.11 stopping halfway through a turn loses nothing: ending the day finishes it', () => {
  const [stopped, whole] = [0, 1].map(() => engine.createRound(engine.ROUND_POLICIES[1], engine.drawSetup(3)));
  for (const round of [stopped, whole]) engine.startDay(round);
  engine.nextAutomaticAction(stopped);
  assert.ok(stopped.personDays.amir.capacityLeft > 0);
  assert.deepEqual(engine.peopleWithUnusedPoints(stopped), []);
  engine.endDay(stopped);
  engine.endDay(whole);
  assert.deepEqual(stopped, whole);
});

test('FR3.11 FR3.9 a player who takes over a half-played turn keeps it', () => {
  const round = makeRound(PULL, Array(6).fill([2, 4, 2]));
  engine.nextAutomaticAction(round); // Amir takes card 1.
  engine.workOn(round, 'amir', 1);
  const pointsLeft = round.personDays.amir.capacityLeft;
  assert.deepEqual(engine.peopleWithUnusedPoints(round), ['amir']);
  assert.notEqual(engine.nextAutomaticAction(round).personId, 'amir');
  assert.equal(round.personDays.amir.capacityLeft, pointsLeft);
});
