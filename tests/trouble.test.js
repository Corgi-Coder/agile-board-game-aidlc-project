'use strict';

// When work goes wrong: problems, dependencies, defects, and someone else who tests.
// Most tests use a small board made by hand, so that each figure can be worked out by hand.

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');

const [PUSH, PULL, PULL_WITH_LIMITS] = engine.ROUND_POLICIES;
const SEEDS = Array.from({ length: 200 }, (_, index) => index + 1);

// ---- What goes wrong, and where ----

const affected = (deck, measure) => deck.filter(measure).map(({ id }) => id);

test('FR13.1 FR16.1 NFR20 every deck has 5 problems and 5 defects, one in each fifth of the deck', () => {
  const groupOf = (id) => Math.ceil(id / 5);
  const seen = new Set();
  for (const seed of SEEDS) {
    const { deck } = engine.drawSetup(seed);
    assert.deepEqual(affected(deck, ({ problem }) => problem).map(groupOf), [1, 2, 3, 4, 5]);
    assert.deepEqual(affected(deck, ({ hasDefect }) => hasDefect).map(groupOf), [1, 2, 3, 4, 5]);
    for (const { problem } of deck) if (problem) seen.add(`${problem.column} ${problem.textNumber}`);
  }
  const all = engine.WORKING_COLUMNS.flatMap((column) => [1, 2, 3].map((number) => `${column} ${number}`));
  assert.deepEqual([...seen].sort(), all.sort());
});

test('FR14.1 FR14.2 every deck has 3 dependencies, each on a card from the batch just before', () => {
  for (const seed of SEEDS) {
    const { cards } = engine.createRound(PUSH, engine.drawSetup(seed));
    const waiting = cards.filter(({ neededCardId }) => neededCardId !== null);
    assert.deepEqual(waiting.map(({ batch }) => batch), [2, 3, 4]);
    for (const { batch, neededCardId } of waiting) {
      assert.equal(cards.find(({ id }) => id === neededCardId).batch, batch - 1);
    }
  }
});

test('FR13.1 FR14.1 FR16.1 NFR15 the same things are about to go wrong at the start of every round', () => {
  const setup = engine.drawSetup(7);
  const troubles = engine.ROUND_POLICIES.map((policy) => (
    engine.createRound(policy, setup).cards.map(({ problem, defect, neededCardId }) => ({ problem, defect, neededCardId }))
  ));
  assert.deepEqual(troubles[1], troubles[0]);
  assert.deepEqual(troubles[2], troubles[0]);
  const problems = troubles[0].map(({ problem }) => problem).filter(Boolean);
  assert.equal(problems.length, 5);
  assert.ok(problems.every(({ state, pointsLeft, isDue }) => state === 'hidden' && pointsLeft === 3 && !isDue));
  const defects = troubles[0].map(({ defect }) => defect).filter(Boolean);
  assert.equal(defects.length, 5);
  assert.ok(defects.every(({ state, cost, capacitySpent }) => state === 'hidden' && cost === null && capacitySpent === 0));
  assert.deepEqual(engine.drawSetup(7), setup);
});

test('NFR15 NFR16 one shared set of numbers holds how many cards are affected and what it costs', () => {
  const { problemCount, problemCost, defectCount, defectBaseCost, defectCostPerDay, defectMaxCost, dependencyCount } = engine.NUMBERS;
  assert.deepEqual([problemCount, defectCount, dependencyCount], [5, 5, 3]);
  assert.ok([problemCost, defectBaseCost, defectCostPerDay, defectMaxCost].every((cost) => cost > 0));
  const inPolicies = engine.ROUND_POLICIES.flatMap(Object.keys);
  assert.deepEqual([...new Set(inPolicies)].sort(), ['assignment', 'batchSize', 'helpingAllowed', 'limits']);
});

test('NFR18 with the new rules on, a seed keeps its cards, capacity and hops', () => {
  const withoutTrouble = ({ deck, dailyCapacity, hopRolls }) => (
    { deck: deck.map(({ id, work }) => ({ id, work })), dailyCapacity, hopRolls }
  );
  for (const seed of SEEDS) {
    // The saved results in unchanged-rules.test.js check that these are still the old ones.
    const off = withoutTrouble(engine.drawSetup(seed, { troubleIsOn: false }));
    assert.deepEqual(withoutTrouble(engine.drawSetup(seed)), off);
  }
});

test('NFR18 the switch turns off every problem, defect and dependency, in all three rounds', () => {
  const game = engine.newGame(7, { troubleIsOn: false });
  for (let index = 0; index < 3; index += 1) {
    assert.ok(game.round.cards.every(({ problem, defect, neededCardId }) => (
      problem === null && defect === null && neededCardId === null
    )));
    finishRound(game);
    engine.startNextRound(game);
  }
});

test('NFR19 extra days leave the first 10 days and all the cards of a seed as they were', () => {
  const [usual, longer] = [engine.drawSetup(7), engine.drawSetup(7, { dayCount: 30 })];
  assert.deepEqual(longer.deck, usual.deck);
  for (const { id } of engine.TEAM) {
    assert.equal(longer.dailyCapacity[id].length, 30);
    assert.deepEqual(longer.dailyCapacity[id].slice(0, 10), usual.dailyCapacity[id]);
    assert.deepEqual(longer.hopRolls[id].slice(0, 10), usual.hopRolls[id]);
    assert.ok(longer.dailyCapacity[id].every((points) => points >= 5 && points <= 7));
  }
});

test('NFR19 a game with extra days ends each of its rounds on its own last day', () => {
  const game = engine.newGame(7, { dayCount: 12 });
  for (let index = 0; index < 3; index += 1) {
    finishRound(game);
    assert.equal(game.round.days.length, 12);
    engine.startNextRound(game);
  }
});

function finishRound(game) {
  engine.startDay(game.round);
  while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
}

// ---- Boards made by hand ----

function forEachPerson(makeValue) {
  return Object.fromEntries(engine.TEAM.map(({ id }) => [id, makeValue(id)]));
}

// Each card is written as { work: [analysis, dev, test], problem: column, defect: true, needs: card number }.
function makeRound(policy, cards, { capacity = 6, hopping = [] } = {}) {
  return engine.createRound(policy, {
    deck: cards.map(({ work: [analysis, dev, testing] = [4, 8, 4], problem, defect = false, needs = null }, index) => ({
      id: index + 1,
      work: { analysis, dev, test: testing },
      problem: problem ? { column: problem, textNumber: 1 } : null,
      hasDefect: defect,
      neededCardId: needs,
    })),
    dailyCapacity: forEachPerson(() => Array(engine.ROUND_DAYS).fill(capacity)),
    hopRolls: forEachPerson((id) => Array(engine.ROUND_DAYS).fill(hopping.includes(id))),
  });
}

function place(round, id, column, part, fields = {}) {
  const card = engine.findCard(round, id);
  const workLeft = part === 'doing' ? card.work[column] : 0;
  return Object.assign(card, { column, part, workLeft, startedDay: 1 }, fields);
}

// Puts a card in Doing with its problem already open.
function placeWithProblem(round, id, column, fields = {}) {
  const card = place(round, id, column, 'doing', fields);
  Object.assign(card.problem, { state: 'open', appearedDay: round.day });
  Object.assign(card, { workLeft: card.work[column] - card.problem.appearsAt, gotStuck: true });
  return card;
}

// Runs a move that must be refused, and checks that nothing at all changed.
function assertRefused(round, move, reason) {
  const before = structuredClone(round);
  const result = move();
  assert.deepEqual([result.ok, result.reason], [false, reason]);
  assert.deepEqual(round, before);
  return result;
}

const capacityOf = (round, personId) => round.personDays[personId].capacityLeft;
const heldBy = (round, personId) => engine.cardsInProgress(round, personId).map(({ id }) => id);

// ---- Problems ----

test('FR13.2 a problem appears when half the work is done, and the unused capacity stays', () => {
  for (const policy of engine.ROUND_POLICIES) {
    const round = makeRound(policy, [{ problem: 'dev' }]);
    const card = place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
    const result = engine.workOn(round, 'priya', 1);
    assert.deepEqual([result.spent, result.workDone, result.finished, result.problemAppeared], [4, 4, false, true]);
    assert.deepEqual([card.workLeft, card.problem.state, card.problem.appearedDay, card.gotStuck], [4, 'open', 1, true]);
    assert.deepEqual([card.column, card.part, card.ownerId], ['dev', 'doing', 'priya']);
    assert.equal(capacityOf(round, 'priya'), 2);
  }
});

test('FR13.2 an odd amount of work is rounded up, also at half speed over several days', () => {
  const round = makeRound(PULL, [{ work: [4, 5, 4], problem: 'dev' }], { capacity: 5 });
  const card = place(round, 1, 'dev', 'doing', { ownerId: 'tess' });
  assert.equal(engine.workOn(round, 'tess', 1).problemAppeared, false); // 2.5 of the 3 points before it appears.
  round.day = 2;
  engine.startDay(round);
  const result = engine.workOn(round, 'tess', 1);
  assert.deepEqual([result.spent, result.workDone, result.problemAppeared], [1, 0.5, true]); // A whole point, no more work.
  assert.deepEqual([card.workLeft, capacityOf(round, 'tess')], [2, 4]);
});

test('FR13.2 a problem appears only in its own column', () => {
  const round = makeRound(PULL, [{ problem: 'test' }], { capacity: 9 });
  const card = place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  assert.equal(engine.workOn(round, 'priya', 1).finished, true);
  assert.equal(card.problem.state, 'hidden');
  engine.takeCard(round, 'tess', 1, 'test');
  assert.equal(engine.workOn(round, 'tess', 1).problemAppeared, true);
});

test('FR13.3 until a problem is cleared no other work is done, and the work already done is kept', () => {
  const round = makeRound(PULL, [{ problem: 'dev' }], { capacity: 9 });
  const card = place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  engine.workOn(round, 'priya', 1);
  const result = engine.workOn(round, 'priya', 1); // Five points left: three to clear it, and no more in this click.
  assert.deepEqual([result.kind, result.spent, result.finished], ['clear', 3, true]);
  assert.deepEqual([card.problem.state, card.problem.pointsLeft, card.workLeft], ['cleared', 0, 4]);
  assert.equal(capacityOf(round, 'priya'), 2);
  assert.equal(engine.workOn(round, 'priya', 1).kind, 'work');
  assert.equal(card.workLeft, 2);
});

test('FR13.4 clearing takes the same 3 points for every person in every round, spread over days if need be', () => {
  for (const policy of engine.ROUND_POLICIES) {
    for (const { id } of engine.TEAM) {
      const round = makeRound(policy, [{ problem: 'dev' }], { capacity: 2 });
      const card = placeWithProblem(round, 1, 'dev', { ownerId: id });
      const result = engine.workOn(round, id, 1);
      assert.deepEqual([result.spent, result.workDone, result.finished], [2, 2, false]);
      assert.equal(card.problem.pointsLeft, 1);
      round.day = 2;
      engine.startDay(round);
      assert.deepEqual([engine.workOn(round, id, 1).spent, card.problem.state], [1, 'cleared']);
    }
  }
});

test('FR13.5 when helping is allowed, two people can share a problem', () => {
  for (const policy of [PULL, PULL_WITH_LIMITS]) {
    const round = makeRound(policy, [{ problem: 'test' }]);
    const card = placeWithProblem(round, 1, 'test', { ownerId: 'tess' });
    round.personDays.amir.capacityLeft = 1;
    engine.workOn(round, 'amir', 1);
    assert.deepEqual([card.problem.state, card.problem.pointsLeft], ['open', 2]);
    assert.equal(engine.workOn(round, 'sam', 1).spent, 2);
    assert.deepEqual([card.problem.state, card.ownerId], ['cleared', 'tess']);
  }
});

test('FR13.5 when helping is not allowed, only the person who holds the card can clear it', () => {
  const round = makeRound(PUSH, [{ problem: 'dev' }]);
  placeWithProblem(round, 1, 'dev', { ownerId: 'priya' });
  for (const id of ['amir', 'sam', 'tess']) {
    assertRefused(round, () => engine.workOn(round, id, 1), 'not-your-card');
  }
  assert.equal(engine.workOn(round, 'priya', 1).kind, 'clear');
});

// ---- Dependencies ----

test('FR14.4 a card is not started while the card it needs is still in the backlog', () => {
  for (const policy of [PULL, PULL_WITH_LIMITS]) {
    const round = makeRound(policy, [{}, { needs: 1 }]);
    assert.equal(engine.canTake(round, 'amir', 2), false);
    assertRefused(round, () => engine.takeCard(round, 'amir', 2, 'analysis'), 'needed-card-not-started');
    engine.takeCard(round, 'amir', 1, 'analysis');
    assert.equal(engine.takeCard(round, 'priya', 2, 'analysis').ok, true);
  }
});

test('FR14.5 FR14.6 a card that needs another gets its Analysis, and then waits there', () => {
  const round = makeRound(PULL, [{}, { needs: 1 }]);
  place(round, 1, 'dev', 'doing', { ownerId: 'sam' });
  const card = place(round, 2, 'analysis', 'doing', { ownerId: 'amir' });
  assert.equal(engine.workOn(round, 'amir', 2).finished, true);
  assert.deepEqual([card.part, card.gotStuck], ['ready', true]);
  assert.equal(engine.canTake(round, 'priya', 2), false);
  assertRefused(round, () => engine.takeCard(round, 'priya', 2, 'dev'), 'needed-card-not-done');
});

test('FR14.4 FR14.6 the card that is needed is the reason given, also when the column is full', () => {
  const round = makeRound({ ...PULL, limits: { analysis: 1, dev: 1, test: 1 } }, [{}, { needs: 1 }, {}, { needs: 3 }]);
  place(round, 1, 'dev', 'doing', { ownerId: 'sam' });
  place(round, 2, 'analysis', 'ready');
  assertRefused(round, () => engine.takeCard(round, 'priya', 2, 'dev'), 'needed-card-not-done');
  assertRefused(round, () => engine.takeCard(round, 'amir', 4, 'analysis'), 'needed-card-not-started');
  assertRefused(round, () => engine.takeCard(round, 'amir', 3, 'analysis'), 'column-full');
});

test('FR14.6 a waiting card is free on the same day that the card it needs is done', () => {
  const round = makeRound(PULL, [{}, { needs: 1 }]);
  place(round, 1, 'test', 'doing', { ownerId: 'tess' });
  place(round, 2, 'analysis', 'ready');
  engine.workOn(round, 'tess', 1);
  assert.equal(engine.takeCard(round, 'priya', 2, 'dev').ok, true);
  assert.equal(engine.workOn(round, 'priya', 2).ok, true);
});

test('FR14.5 FR14.7 the manager hands out a card that needs another, and nobody can work on it until that one is done', () => {
  const round = makeRound({ ...PUSH, batchSize: 1 }, [{}, { needs: 1 }]);
  place(round, 1, 'test', 'doing', { ownerId: 'tess' });
  const card = place(round, 2, 'analysis', 'ready');
  engine.handOutCards(round);
  assert.deepEqual([card.column, card.part, card.ownerId, card.workLeft], ['dev', 'doing', 'priya', 8]);
  assert.equal(engine.canWorkOn(round, 'priya', 2), false);
  assertRefused(round, () => engine.workOn(round, 'priya', 2), 'needed-card-not-done');
  assert.equal(engine.chooseAction(round, 'priya').type, 'pass');
  engine.workOn(round, 'tess', 1);
  assert.equal(engine.workOn(round, 'priya', 2).spent, 6);
});

test('FR14.7 a dependency makes no difference to which card the manager picks', () => {
  const ownersWith = (needs) => {
    const round = makeRound({ ...PUSH, batchSize: 2 }, [{}, {}, { needs }, {}]);
    place(round, 1, 'test', 'doing', { ownerId: 'amir' });
    place(round, 2, 'test', 'doing', { ownerId: 'tess' });
    place(round, 3, 'analysis', 'ready');
    place(round, 4, 'analysis', 'ready');
    engine.handOutCards(round);
    return round.cards.slice(2).map(({ ownerId, column }) => [ownerId, column]);
  };
  assert.deepEqual(ownersWith(null), [['priya', 'dev'], ['sam', 'dev']]);
  assert.deepEqual(ownersWith(1)[0], ['priya', 'dev']);
});

// ---- A different person tests the card ----

test('FR17.1 FR17.2 whoever took a card into Dev cannot take it into Test or test it', () => {
  const round = makeRound({ ...PULL, limits: { analysis: 9, dev: 9, test: 1 } }, [{ work: [4, 4, 4] }, {}]);
  const card = place(round, 1, 'analysis', 'ready');
  engine.takeCard(round, 'sam', 1, 'dev');
  assert.equal(card.builderId, 'sam');
  engine.workOn(round, 'sam', 1);
  assert.equal(engine.canTake(round, 'sam', 1), false);
  assertRefused(round, () => engine.takeCard(round, 'sam', 1, 'test'), 'built-it');
  place(round, 2, 'test', 'doing', { ownerId: 'tess' });
  assertRefused(round, () => engine.takeCard(round, 'sam', 1, 'test'), 'built-it'); // Test is full now, too.
  place(round, 1, 'test', 'doing', { ownerId: 'tess' });
  assert.equal(engine.canWorkOn(round, 'sam', 1), false);
  assertRefused(round, () => engine.workOn(round, 'sam', 1), 'built-it');
});

test('FR17.1 someone who only helped in Dev, or did the Analysis, can test the card', () => {
  const round = makeRound(PULL, [{ work: [4, 8, 4] }], { capacity: 20 });
  const card = engine.findCard(round, 1);
  engine.takeCard(round, 'amir', 1, 'analysis');
  engine.workOn(round, 'amir', 1);
  engine.takeCard(round, 'sam', 1, 'dev');
  round.personDays.sam.capacityLeft = 2;
  engine.workOn(round, 'sam', 1);
  engine.workOn(round, 'priya', 1); // Priya finishes it, but Sam took it.
  assert.deepEqual([card.part, card.builderId, card.devFinishedDay], ['ready', 'sam', 1]);
  assert.equal(engine.canTake(round, 'amir', 1), true);
  assert.equal(engine.takeCard(round, 'priya', 1, 'test').ok, true);
  assert.equal(engine.workOn(round, 'amir', 1).ok, true);
});

// Sam takes card 1 into Dev, and the others spend this many points on it, before the day ends.
function leaveUntouched(policy, helpers, fields = {}) {
  const round = makeRound(policy, [{ work: [4, 20, 4] }], { capacity: 6 });
  place(round, 1, 'analysis', 'ready');
  for (const { id } of engine.TEAM) if (id !== 'sam') round.personDays[id].played = true;
  assert.equal(engine.takeCard(round, 'sam', 1, 'dev').ok, true);
  for (const id of helpers) assert.equal(engine.workOn(round, id, 1).ok, true);
  Object.assign(round, fields);
  return { round, card: engine.findCard(round, 1), result: engine.endDay(round) };
}

test('FR17.5 a card that nobody worked on the day it was taken into Dev goes back at the end of that day', () => {
  const { round, card, result } = leaveUntouched(PULL, []);
  assert.deepEqual(
    [card.column, card.part, card.ownerId, card.builderId, card.workLeft],
    ['analysis', 'ready', null, null, 0],
  );
  assert.deepEqual(result.untouched, [{ cardId: 1, takerId: 'sam', helperId: null }]);
  assert.equal(round.days[0].waiting.length, 1); // It waits in that day's record too.
  assert.equal(engine.takeCard(round, 'sam', 1, 'dev').ok, true); // Sam may try again.
});

test('FR17.5 it goes back even when that puts Analysis over its limit', () => {
  const round = makeRound({ ...PULL, limits: { analysis: 1, dev: 3, test: 2 } }, [{}, {}]);
  place(round, 1, 'analysis', 'ready');
  for (const { id } of engine.TEAM) round.personDays[id].played = true;
  engine.takeCard(round, 'sam', 1, 'dev');
  engine.takeCard(round, 'amir', 2, 'analysis');
  engine.endDay(round);
  assert.equal(engine.countCards(round, 'analysis'), 2);
});

test('FR17.5 when only teammates worked on it, the first of them takes it over and counts as its builder', () => {
  const { round, card, result } = leaveUntouched(PULL, ['priya', 'amir']);
  assert.deepEqual([card.column, card.part, card.ownerId, card.builderId, card.isTakenOver], ['dev', 'doing', 'priya', 'priya', true]);
  assert.equal(card.workLeft, 11); // 6 points from Priya, and 3 from Amir at half speed. Nothing is lost.
  assert.deepEqual(result.untouched, [{ cardId: 1, takerId: 'sam', helperId: 'priya' }]);
  engine.endDay(round);
  assert.equal(card.builderId, 'priya');
});

test('FR17.5 a teammate who finishes it that same day counts as its builder at once', () => {
  const round = makeRound(PULL, [{ work: [4, 4, 4] }], { capacity: 6 });
  const card = place(round, 1, 'analysis', 'ready');
  engine.takeCard(round, 'sam', 1, 'dev');
  engine.workOn(round, 'priya', 1);
  assert.deepEqual([card.part, card.builderId, card.isTakenOver], ['ready', 'priya', true]);
  assertRefused(round, () => engine.takeCard(round, 'priya', 1, 'test'), 'built-it');
  assert.equal(engine.takeCard(round, 'sam', 1, 'test').ok, true);
  for (const { id } of engine.TEAM) round.personDays[id].played = true;
  assert.deepEqual(engine.endDay(round).untouched, [{ cardId: 1, takerId: 'sam', helperId: 'priya' }]);
  assert.deepEqual(engine.endDay(round).untouched, []); // It is said once.
});

test('FR17.5 a card stays with whoever worked on it, also on later days without work', () => {
  const { round, card, result } = leaveUntouched(PULL, ['priya', 'sam']);
  assert.deepEqual([card.ownerId, card.builderId, card.isTakenOver], ['sam', 'sam', false]);
  assert.deepEqual(result.untouched, []);
  for (const { id } of engine.TEAM) round.personDays[id].played = true;
  assert.deepEqual(engine.endDay(round).untouched, []);
  assert.deepEqual([card.column, card.ownerId], ['dev', 'sam']);
});

test('FR17.5 a card that is handed out stays with its owner, worked on or not', () => {
  const round = makeRound({ ...PUSH, batchSize: 1 }, [{ work: [4, 20, 4] }]);
  const card = place(round, 1, 'analysis', 'ready');
  engine.handOutCards(round);
  for (const { id } of engine.TEAM) round.personDays[id].played = true;
  assert.deepEqual(engine.endDay(round).untouched, []);
  assert.deepEqual([card.column, card.ownerId, card.builderId], ['dev', 'priya', 'priya']);
});

test('FR17.1 a card that is handed out for Dev is built by the person who gets it', () => {
  const round = makeRound({ ...PUSH, batchSize: 1 }, [{}]);
  place(round, 1, 'analysis', 'ready');
  engine.handOutCards(round);
  assert.equal(engine.findCard(round, 1).builderId, 'priya');
});

test('FR17.4 the builder can clear a problem in Test and fix the defect', () => {
  const round = makeRound(PULL, [{ problem: 'test' }, {}]);
  placeWithProblem(round, 1, 'test', { ownerId: 'tess', builderId: 'sam' });
  assert.equal(engine.workOn(round, 'sam', 1).kind, 'clear');
  assertRefused(round, () => engine.workOn(round, 'sam', 1), 'built-it');
  for (const policy of engine.ROUND_POLICIES) {
    const other = makeRound(policy, [{ defect: true }]);
    placeWithDefect(other, 1, { ownerId: 'sam', builderId: 'sam' });
    assert.equal(engine.workOn(other, 'sam', 1).kind, 'fix');
  }
});

test('FR17.1 NFR18 with the new rules off, anyone can test any card', () => {
  const round = engine.createRound(PULL, engine.drawSetup(7, { troubleIsOn: false }));
  place(round, 1, 'analysis', 'ready');
  engine.takeCard(round, 'sam', 1, 'dev');
  place(round, 1, 'dev', 'ready', { ownerId: null });
  assert.equal(engine.takeCard(round, 'sam', 1, 'test').ok, true);
});

// ---- Defects ----

// Puts a card in Test with its defect found, and this many points still to fix.
function placeWithDefect(round, id, fields = {}, points = 5) {
  const card = place(round, id, 'test', 'doing', { workLeft: 0, devFinishedDay: 1, ...fields });
  Object.assign(card.defect, { state: 'found', cost: points, pointsLeft: points });
  return card;
}

test('FR16.2 a defect is found when Test is finished, and the card stays in Test', () => {
  const round = makeRound(PULL_WITH_LIMITS, [{ defect: true }]);
  const card = place(round, 1, 'test', 'doing', { ownerId: 'tess', builderId: 'sam', devFinishedDay: 1, workLeft: 5 });
  round.personDays.amir.capacityLeft = 2;
  assert.equal(engine.workOn(round, 'amir', 1).defectFound, false);
  assert.equal(card.defect.state, 'hidden');
  const result = engine.workOn(round, 'tess', 1);
  assert.deepEqual([result.finished, result.defectFound], [true, true]);
  assert.deepEqual([card.defect.state, card.column, card.part, card.doneDay], ['found', 'test', 'doing', null]);
  assert.equal(engine.countCards(round, 'test'), 1);
});

test('FR16.3 the worked example: 2, 5 and 6 points, set when the defect is found', () => {
  for (const [devFinishedDay, day, cost] of [[4, 4, 2], [4, 7, 5], [2, 9, 6]]) {
    const round = makeRound(PULL, [{ defect: true }]);
    round.day = day;
    engine.startDay(round);
    const card = place(round, 1, 'test', 'doing', { ownerId: 'tess', builderId: 'sam', devFinishedDay });
    engine.workOn(round, 'tess', 1);
    assert.deepEqual([card.defect.cost, card.defect.pointsLeft], [cost, cost]);
    round.day += 1;
    engine.startDay(round);
    assert.equal(card.defect.pointsLeft, cost);
  }
});

test('FR16.4 fixing 5 points takes a developer 5 points of capacity, and anyone else 10', () => {
  for (const [id, spent] of [['amir', 10], ['priya', 5], ['sam', 5], ['tess', 10]]) {
    const round = makeRound(PULL, [{ defect: true }], { capacity: 12 });
    const card = placeWithDefect(round, 1);
    const result = engine.workOn(round, id, 1);
    assert.deepEqual([result.kind, result.spent, result.workDone, result.finished], ['fix', spent, 5, true]);
    assert.equal(card.defect.capacitySpent, spent);
  }
});

test('FR16.5 when cards are handed out, only the builder can fix the defect', () => {
  const round = makeRound(PUSH, [{ defect: true }]);
  placeWithDefect(round, 1, { ownerId: 'sam', builderId: 'sam' });
  assertRefused(round, () => engine.workOn(round, 'priya', 1), 'not-your-card');
  assert.equal(engine.workOn(round, 'sam', 1).kind, 'fix');
});

test('FR16.6 a fixed card is done that same day, without more testing', () => {
  const round = makeRound(PULL, [{ defect: true }]);
  const card = placeWithDefect(round, 1, {}, 8);
  engine.workOn(round, 'sam', 1);
  assert.deepEqual([card.defect.state, card.defect.pointsLeft, card.column], ['found', 2, 'test']);
  round.day = 4;
  engine.startDay(round);
  engine.workOn(round, 'sam', 1);
  assert.deepEqual([card.defect.state, card.column, card.part, card.doneDay, card.ownerId], ['fixed', 'done', null, 4, null]);
});

test('FR16.7 when cards are handed out, the builder holds the defect at once and pays for an extra card', () => {
  const round = makeRound(PUSH, [{ defect: true }, {}]);
  const card = place(round, 1, 'test', 'doing', { ownerId: 'tess', builderId: 'sam', devFinishedDay: 1 });
  place(round, 2, 'dev', 'doing', { ownerId: 'sam' });
  const result = engine.workOn(round, 'tess', 1);
  assert.deepEqual([card.ownerId, result.builderSwitchingCost, capacityOf(round, 'sam')], ['sam', 1, 5]);
});

test('FR16.7 when people choose, nobody holds or pays for a defect until someone starts to fix it', () => {
  const round = makeRound({ ...PULL, limits: { analysis: 1, dev: 1, test: 1 } }, [{ defect: true }, {}]);
  const card = place(round, 1, 'test', 'doing', { ownerId: 'tess', builderId: 'sam', devFinishedDay: 1 });
  place(round, 2, 'dev', 'doing', { ownerId: 'sam' });
  engine.workOn(round, 'tess', 1);
  assert.deepEqual([card.ownerId, capacityOf(round, 'sam')], [null, 6]);
  round.day = 5;
  engine.startDay(round);
  assert.deepEqual(engine.TEAM.map(({ id }) => capacityOf(round, id)), [6, 6, 6, 6]);
  card.defect.pointsLeft = 6;
  const result = engine.workOn(round, 'sam', 1); // Dev and Test are full, and that does not matter.
  assert.deepEqual([card.ownerId, result.switchingCost, result.spent, card.defect.pointsLeft], ['sam', 1, 5, 1]);
  assert.equal(engine.workOn(round, 'priya', 1).switchingCost, 0); // Helping does not make the card Priya's.
  assert.equal(card.column, 'done');
});

test('FR16.7 someone whose last point goes on picking up a defect holds it, and spends nothing on it', () => {
  const round = makeRound(PULL, [{ defect: true }, {}]);
  const card = placeWithDefect(round, 1);
  place(round, 2, 'dev', 'doing', { ownerId: 'sam' });
  round.personDays.sam.capacityLeft = 1;
  const result = engine.workOn(round, 'sam', 1);
  assert.deepEqual([result.switchingCost, result.spent, result.finished], [1, 0, false]);
  assert.deepEqual([card.ownerId, card.defect.pointsLeft, card.workedTodayBy], ['sam', 5, []]);
});

// ---- What people do when cards are handed out ----

const PUSH_ONE_BY_ONE = { ...PUSH, batchSize: 1 };

// Sam's day in functional-spec.md, with card 2 for its card 7, card 3 for 13, and card 1 for 2.
// The others are busy, except when Tess has tested card 1.
function makeSamsDay() {
  const round = makeRound(PUSH_ONE_BY_ONE, [{ defect: true }, { problem: 'dev' }, {}, {}, {}, {}, {}], { capacity: 30 });
  place(round, 1, 'test', 'doing', { ownerId: 'tess', builderId: 'sam', devFinishedDay: 1 });
  place(round, 2, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam' });
  for (const id of [3, 4, 7]) place(round, id, 'analysis', 'ready');
  place(round, 5, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 6, 'analysis', 'doing', { ownerId: 'amir' });
  return round;
}

test('FR15.1 FR15.2 Sam\'s day: another card, finish it, clear the problem, fix the defect, and only then a new card', () => {
  const round = makeSamsDay();
  assert.deepEqual(engine.workOn(round, 'sam', 2).givenCardIds, [3]);
  assert.deepEqual([heldBy(round, 'sam'), capacityOf(round, 'sam')], [[2, 3], 25]); // 4 for the work, 1 for switching.
  engine.workOn(round, 'tess', 1);
  assert.deepEqual([heldBy(round, 'sam'), capacityOf(round, 'sam')], [[1, 2, 3], 24]);
  assert.deepEqual(engine.workOn(round, 'sam', 3).givenCardIds, []);
  assert.deepEqual([heldBy(round, 'sam'), engine.findCard(round, 2).problem.isDue], [[1, 2], true]);
  assert.equal(engine.workOn(round, 'sam', 2).kind, 'clear');
  assert.deepEqual(engine.workOn(round, 'sam', 2).givenCardIds, []);
  assert.deepEqual(heldBy(round, 'sam'), [1]);
  assert.deepEqual(engine.workOn(round, 'sam', 1).givenCardIds, [7]);
  assert.equal(engine.findCard(round, 1).column, 'done');
});

test('FR15.2 an automatic player does the same things in the same order', () => {
  const round = makeSamsDay();
  engine.workOn(round, 'sam', 2);
  engine.workOn(round, 'tess', 1);
  const seen = [];
  for (let action = engine.chooseAction(round, 'sam'); seen.length < 5; action = engine.chooseAction(round, 'sam')) {
    seen.push([action.cardId, engine.workOn(round, 'sam', action.cardId).kind]);
  }
  assert.deepEqual(seen, [[3, 'work'], [2, 'clear'], [2, 'work'], [1, 'fix'], [7, 'work']]);
});

test('FR15.2 the player is refused a kind of work that is not first, and it costs nothing', () => {
  const round = makeSamsDay();
  engine.workOn(round, 'sam', 2);
  engine.workOn(round, 'tess', 1);
  for (const id of [1, 2]) {
    assert.equal(engine.canWorkOn(round, 'sam', id), false);
    assert.equal(assertRefused(round, () => engine.workOn(round, 'sam', id), 'other-work-first').firstCardId, 3);
  }
  engine.workOn(round, 'sam', 3);
  assert.equal(assertRefused(round, () => engine.workOn(round, 'sam', 1), 'other-work-first').firstCardId, 2);
});

test('FR15.2 of two problems, or of two defects, the player may pick any', () => {
  const problems = makeRound(PUSH_ONE_BY_ONE, [{ problem: 'dev' }, { problem: 'dev' }]);
  for (const id of [1, 2]) placeWithProblem(problems, id, 'dev', { ownerId: 'sam', builderId: 'sam' });
  assert.equal(engine.chooseAction(problems, 'sam').cardId, 1);
  assert.equal(engine.workOn(problems, 'sam', 2).kind, 'clear');
  const defects = makeRound(PUSH_ONE_BY_ONE, [{ defect: true }, { defect: true }]);
  for (const id of [1, 2]) placeWithDefect(defects, id, { ownerId: 'sam', builderId: 'sam' });
  assert.equal(engine.chooseAction(defects, 'sam').cardId, 1);
  assert.equal(engine.workOn(defects, 'sam', 2).kind, 'fix');
});

test('FR15.2 someone who holds a defect gets no new card when a problem appears, and clears it first', () => {
  const round = makeRound(PUSH_ONE_BY_ONE, [{ defect: true }, { problem: 'dev' }, {}], { capacity: 20 });
  placeWithDefect(round, 1, { ownerId: 'sam', builderId: 'sam' });
  place(round, 2, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam' });
  place(round, 3, 'analysis', 'ready');
  for (const id of ['amir', 'priya', 'tess']) engine.pass(round, id);
  engine.workOn(round, 'sam', 2);
  assert.deepEqual(heldBy(round, 'sam'), [1, 2]);
  assert.deepEqual(engine.chooseAction(round, 'sam'), { type: 'work', cardId: 2 });
});

test('FR15.2 with no card to hand out, they clear the problem, and one they have begun comes before a new card', () => {
  const round = makeRound(PUSH_ONE_BY_ONE, [{ problem: 'dev' }, {}, {}, {}, {}]);
  const card = place(round, 1, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam' });
  place(round, 2, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 3, 'analysis', 'doing', { ownerId: 'amir' });
  place(round, 4, 'test', 'doing', { ownerId: 'tess' });
  place(round, 5, 'done', null);
  engine.playAutomatically(round, 'sam'); // Four points of work, and the last two on the problem.
  assert.deepEqual([card.problem.pointsLeft, card.problem.isDue], [1, true]);
  engine.workOn(round, 'amir', 3); // Now there is a card for Dev, but not for Sam.
  assert.deepEqual(heldBy(round, 'sam'), [1]);
});

test('FR15.1 someone whose card is stuck gets a new card as soon as there is one', () => {
  const round = makeRound(PUSH_ONE_BY_ONE, [{ problem: 'dev' }, {}, {}, {}]);
  place(round, 1, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam' });
  place(round, 2, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 3, 'analysis', 'doing', { ownerId: 'amir' });
  place(round, 4, 'test', 'doing', { ownerId: 'tess' });
  assert.deepEqual(engine.workOn(round, 'sam', 1).givenCardIds, []);
  engine.workOn(round, 'amir', 3);
  assert.deepEqual([heldBy(round, 'sam'), capacityOf(round, 'sam')], [[1, 3], 1]);
});

test('FR14.7 FR15.1 a card that waits for another counts as stuck: its owner gets one more, and both may become workable', () => {
  const round = makeRound(PUSH_ONE_BY_ONE, [{}, { needs: 1 }, {}]);
  place(round, 1, 'test', 'doing', { ownerId: 'tess' });
  for (const id of [2, 3]) place(round, id, 'analysis', 'ready');
  engine.handOutCards(round);
  assert.deepEqual([heldBy(round, 'priya'), capacityOf(round, 'priya')], [[2, 3], 5]);
  assert.deepEqual(engine.chooseAction(round, 'priya'), { type: 'work', cardId: 3 });
  engine.workOn(round, 'tess', 1);
  assert.deepEqual(engine.chooseAction(round, 'priya'), { type: 'work', cardId: 2 }); // The oldest first.
});

test('FR15.3 FR17.3 a teammate takes a card into Test when Tess built it, after their own waiting work and before the backlog', () => {
  const round = makeRound(PULL, [{}, {}, {}, {}]);
  place(round, 1, 'dev', 'ready', { builderId: 'tess' });
  place(round, 2, 'analysis', 'ready');
  assert.deepEqual(engine.chooseAction(round, 'sam'), { type: 'take', cardId: 2, column: 'dev' });
  assert.deepEqual(engine.chooseAction(round, 'amir'), { type: 'take', cardId: 1, column: 'test' });
  assert.deepEqual(engine.chooseAction(round, 'tess'), { type: 'take', cardId: 3, column: 'analysis' });
  engine.findCard(round, 1).builderId = 'priya'; // Tess can test this one, so the others leave it.
  assert.deepEqual(engine.chooseAction(round, 'amir'), { type: 'take', cardId: 3, column: 'analysis' });
});

test('FR17.5 taking a card into Dev says that it may go back, when no points are left to work on it', () => {
  const round = makeRound(PULL, [{}, {}, {}], { capacity: 6 });
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'analysis', 'ready');
  assert.equal(engine.takeCard(round, 'sam', 1, 'dev').mayGoBack, false);
  round.personDays.priya.capacityLeft = 0;
  assert.equal(engine.takeCard(round, 'priya', 2, 'dev').mayGoBack, true);
  assert.equal(engine.takeCard(round, 'priya', 3, 'analysis').mayGoBack, false);
});

test('FR18.6 a card counts as tested when it is done, or when testing found its defect', () => {
  const round = makeRound(PULL, [{ defect: true }, {}, {}, {}]);
  placeWithDefect(round, 1);
  place(round, 2, 'done', null);
  place(round, 3, 'test', 'doing', { ownerId: 'tess' });
  assert.equal(engine.summariseRound(round).cardsTested, 2);
});

test('FR17.3 the manager gives someone who may not test a card the next one they may have, or nothing', () => {
  const cards = [{}, {}, {}, {}, {}];
  const makeBoard = () => {
    const round = makeRound(PUSH_ONE_BY_ONE, cards);
    place(round, 1, 'dev', 'ready', { builderId: 'tess' });
    place(round, 2, 'analysis', 'doing', { ownerId: 'amir' });
    place(round, 3, 'dev', 'doing', { ownerId: 'priya' });
    place(round, 4, 'dev', 'doing', { ownerId: 'sam' });
    return round;
  };
  const lookingFurther = makeBoard();
  engine.handOutCards(lookingFurther);
  assert.deepEqual([heldBy(lookingFurther, 'tess'), engine.findCard(lookingFurther, 1).part], [[5], 'ready']);
  const nothingElse = makeBoard();
  place(nothingElse, 5, 'done', null);
  engine.handOutCards(nothingElse);
  assert.deepEqual(heldBy(nothingElse, 'tess'), []);
  place(nothingElse, 4, 'done', null, { ownerId: null }); // Sam is free now, and can test it.
  engine.handOutCards(nothingElse);
  assert.deepEqual(heldBy(nothingElse, 'sam'), [1]);
});

// ---- What people do when they choose their own work ----

const FULL = { ...PULL, limits: { analysis: 0, dev: 0, test: 0 } }; // No room anywhere.
const chosen = (round, personId) => engine.chooseAction(round, personId);

test('FR15.3 habit 1: first clear their own problem from an earlier day', () => {
  const round = makeRound(PULL, [{}, { problem: 'dev' }]);
  place(round, 1, 'dev', 'doing', { ownerId: 'sam' });
  placeWithProblem(round, 2, 'dev', { ownerId: 'sam' });
  assert.deepEqual(chosen(round, 'sam'), { type: 'work', cardId: 1 });
  round.day = 2;
  engine.startDay(round);
  assert.deepEqual(chosen(round, 'sam'), { type: 'work', cardId: 2 });
});

test('FR15.3 habit 2: then their own card or defect, the oldest first', () => {
  const round = makeRound(PULL, [{}, { defect: true }, {}]);
  place(round, 1, 'dev', 'doing', { ownerId: 'sam', startedDay: 3 });
  placeWithDefect(round, 2, { ownerId: 'sam', startedDay: 2 });
  place(round, 3, 'analysis', 'ready');
  assert.deepEqual(chosen(round, 'sam'), { type: 'work', cardId: 2 });
});

test('FR15.3 habit 3: a developer takes the oldest waiting work, and a defect that nobody holds is waiting work', () => {
  const round = makeRound(PULL, [{ defect: true }, {}, {}]);
  placeWithDefect(round, 1, { startedDay: 2 });
  const waiting = place(round, 2, 'analysis', 'ready', { startedDay: 1 });
  assert.deepEqual(chosen(round, 'sam'), { type: 'take', cardId: 2, column: 'dev' });
  waiting.startedDay = 3;
  assert.deepEqual(chosen(round, 'sam'), { type: 'work', cardId: 1 });
  assert.deepEqual(chosen(round, 'amir'), { type: 'take', cardId: 3, column: 'analysis' }); // Not an analyst's work.
});

test('FR14.4 FR14.6 FR17.3 waiting work and new cards that someone may not take yet are passed over', () => {
  const round = makeRound(PULL, [{}, { needs: 5 }, {}, { needs: 5 }, {}, {}]);
  place(round, 1, 'dev', 'ready', { builderId: 'tess' });
  place(round, 2, 'analysis', 'ready');
  place(round, 3, 'analysis', 'ready', { startedDay: 2 });
  assert.deepEqual(chosen(round, 'sam'), { type: 'take', cardId: 3, column: 'dev' });
  assert.deepEqual(chosen(round, 'tess'), { type: 'take', cardId: 5, column: 'analysis' });
});

test('FR15.3 habits 4 and 5: start a new card before clearing today\'s problem, unless there is no room', () => {
  const makeBoard = (policy) => {
    const round = makeRound(policy, [{ problem: 'dev' }, {}]);
    placeWithProblem(round, 1, 'dev', { ownerId: 'sam' });
    return round;
  };
  assert.deepEqual(chosen(makeBoard(PULL), 'sam'), { type: 'take', cardId: 2, column: 'analysis' });
  assert.deepEqual(chosen(makeBoard(PULL_WITH_LIMITS), 'sam'), { type: 'take', cardId: 2, column: 'analysis' });
  assert.deepEqual(chosen(makeBoard(FULL), 'sam'), { type: 'work', cardId: 1 });
});

test('FR15.4 helping: a teammate\'s problem, then a defect, then a teammate\'s card in their own specialty', () => {
  const round = makeRound(FULL, [{}, {}, { defect: true }, { problem: 'dev' }, { problem: 'test' }]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 2, 'test', 'doing', { ownerId: 'priya' });
  placeWithDefect(round, 3, { ownerId: 'sam' });
  placeWithProblem(round, 4, 'dev', { ownerId: 'priya', startedDay: 3 });
  placeWithProblem(round, 5, 'test', { ownerId: 'priya', startedDay: 2 });
  for (const cardId of [5, 4, 3, 2, 1]) {
    assert.deepEqual(chosen(round, 'tess'), { type: 'work', cardId });
    place(round, cardId, 'done', null, { ownerId: null });
    Object.assign(engine.findCard(round, cardId), { problem: null, defect: null });
  }
  assert.deepEqual(chosen(round, 'tess'), { type: 'pass' });
});

test('FR15.4 nobody helps to test a card they built, or to build a card that must wait', () => {
  const round = makeRound(FULL, [{}, {}, { needs: 2 }]);
  place(round, 1, 'test', 'doing', { ownerId: 'tess', builderId: 'sam' });
  place(round, 3, 'dev', 'doing', { ownerId: 'priya' });
  assert.deepEqual(chosen(round, 'sam'), { type: 'pass' });
  assert.deepEqual(chosen(round, 'amir'), { type: 'work', cardId: 1 });
});

test('FR15.3 someone who hops takes new work before anything else, also before an older problem', () => {
  const round = makeRound(PULL, [{ problem: 'dev' }, { defect: true }, {}], { capacity: 9, hopping: ['sam'] });
  placeWithProblem(round, 1, 'dev', { ownerId: 'sam' });
  placeWithDefect(round, 2);
  round.day = 2;
  engine.startDay(round);
  engine.playAutomatically(round, 'sam'); // 1 point for switching, 5 on the defect, and then 3 on the problem.
  assert.deepEqual([engine.findCard(round, 2).column, engine.findCard(round, 1).problem.state], ['done', 'cleared']);
  assert.equal(engine.findCard(round, 3).column, 'backlog');
});

test('FR15.6 the player can clear a problem or fix a defect at any time, for anyone', () => {
  const round = makeRound(PULL, [{ problem: 'dev' }, { defect: true }, {}], { capacity: 20 });
  placeWithProblem(round, 1, 'dev', { ownerId: 'priya' });
  placeWithDefect(round, 2, { ownerId: 'priya' });
  place(round, 3, 'analysis', 'doing', { ownerId: 'amir' });
  assert.deepEqual([engine.workOn(round, 'amir', 2).spent, engine.workOn(round, 'amir', 1).spent], [10, 3]);
});

test('FR15.7 stuck cards and rework take up room', () => {
  const round = makeRound({ ...PULL, limits: { analysis: 1, dev: 1, test: 1 } }, [{ problem: 'dev' }, { defect: true }, {}, {}, { needs: 1 }, {}]);
  placeWithProblem(round, 1, 'dev', { ownerId: 'sam' });
  placeWithDefect(round, 2);
  place(round, 3, 'analysis', 'ready');
  assertRefused(round, () => engine.takeCard(round, 'priya', 3, 'dev'), 'column-full');
  place(round, 3, 'dev', 'ready');
  assertRefused(round, () => engine.takeCard(round, 'tess', 3, 'test'), 'column-full');
  place(round, 5, 'analysis', 'ready');
  assertRefused(round, () => engine.takeCard(round, 'amir', 6, 'analysis'), 'column-full');
});

test('FR3.9 only people who can still do something allowed are warned about unused points', () => {
  const round = makeRound(FULL, [{ needs: 2 }, {}, {}, { problem: 'dev' }]);
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 3, 'test', 'doing', { ownerId: 'tess', builderId: 'sam' });
  Object.assign(round.personDays.sam, { played: true });
  assert.deepEqual(engine.peopleWithUnusedPoints(round), []);
  placeWithProblem(round, 4, 'dev', { ownerId: 'priya' });
  assert.deepEqual(engine.peopleWithUnusedPoints(round), ['sam']);
});

// ---- Figures ----

// Ends days on which nobody does anything more, until this day begins.
function idleUntil(round, day) {
  while (round.day < day) {
    for (const { id } of engine.TEAM) engine.pass(round, id);
    engine.endDay(round);
  }
}

test('FR18.5 the worked example: 4, 0 and 2 days blocked give an average of 2 days', () => {
  const round = makeRound(PULL, [{ problem: 'dev' }, { problem: 'dev' }, { problem: 'dev' }, {}]);
  for (const id of [1, 2, 3]) place(round, id, 'dev', 'doing', { ownerId: 'priya' });
  idleUntil(round, 3);
  engine.workOn(round, 'sam', 1);
  idleUntil(round, 5);
  engine.workOn(round, 'sam', 2);
  engine.workOn(round, 'amir', 2); // Cleared on the day it appeared.
  idleUntil(round, 7);
  engine.workOn(round, 'sam', 1);
  idleUntil(round, 9);
  engine.workOn(round, 'sam', 3);
  idleUntil(round, 11);
  assert.deepEqual(round.cards.map(({ gotStuck, stuckDays }) => [gotStuck, stuckDays]), [[true, 4], [true, 0], [true, 2], [false, 0]]);
  assert.equal(engine.summariseRound(round).averageBlocked, 2);
});

test('FR18.5 a card is blocked by a dependency only after its Analysis, and not on the day the other card is done', () => {
  const round = makeRound(PULL, [{ work: [4, 8, 20] }, { needs: 1 }]);
  place(round, 1, 'test', 'doing', { ownerId: 'tess' });
  place(round, 2, 'analysis', 'doing', { ownerId: 'amir', workLeft: 6 });
  idleUntil(round, 2);
  engine.workOn(round, 'amir', 2);
  idleUntil(round, 4);
  engine.findCard(round, 1).workLeft = 1;
  engine.workOn(round, 'tess', 1);
  idleUntil(round, 5);
  assert.equal(engine.findCard(round, 2).stuckDays, 2); // Days 2 and 3.
  const { averageBlocked, cardsHeldUp } = engine.summariseRound(round);
  assert.deepEqual([averageBlocked, cardsHeldUp], [2, 1]);
});

test('FR18.5 a card with a problem that also needs another card adds one day a day, not two', () => {
  const round = makeRound(PUSH, [{}, { problem: 'dev', needs: 1 }]);
  placeWithProblem(round, 2, 'dev', { ownerId: 'sam' });
  idleUntil(round, 3);
  assert.equal(engine.findCard(round, 2).stuckDays, 2);
});

test('FR18.5 when nothing got stuck there is no average, not 0', () => {
  assert.equal(engine.summariseRound(makeRound(PULL, [{ problem: 'dev', defect: true }])).averageBlocked, null);
});

test('FR18.6 the points spent on defects count in full at half speed, with how many were found and fixed', () => {
  const round = makeRound(PULL, [{ defect: true }, { defect: true }, { defect: true }, {}]);
  placeWithDefect(round, 1, {}, 2);
  placeWithDefect(round, 2);
  engine.workOn(round, 'amir', 1); // 4 points for 2 of Dev work.
  engine.workOn(round, 'sam', 2);
  const { defectPoints, defectsFound, defectsFixed } = engine.summariseRound(round);
  assert.deepEqual([defectPoints, defectsFound, defectsFixed], [9, 2, 2]);
  const untouched = engine.summariseRound(makeRound(PULL, [{ defect: true }]));
  assert.deepEqual([untouched.defectPoints, untouched.defectsFound, untouched.defectsFixed], [0, 0, 0]);
  assert.equal(untouched.averageDefectCost, null); // Never 0, because none was found.
});

test('FR18.6 the points for each defect are those it took when found, fixed or not', () => {
  const round = makeRound(PULL, [{ defect: true }, { defect: true }, { defect: true }]);
  Object.assign(placeWithDefect(round, 1).defect, { cost: 6, pointsLeft: 6 });
  Object.assign(placeWithDefect(round, 2).defect, { cost: 3, pointsLeft: 0, state: 'fixed' });
  assert.equal(engine.summariseRound(round).averageDefectCost, 4.5);
});

test('FR18.7 when people choose, a card that needs another waits for that reason, also when the column is full', () => {
  const waitingWith = (policy) => {
    const round = makeRound(policy, [{}, { needs: 1 }, {}]);
    place(round, 1, 'dev', 'doing', { ownerId: 'sam' });
    for (const id of [2, 3]) place(round, id, 'analysis', 'ready');
    idleUntil(round, 2);
    return round.days[0].waiting.map(({ reason, waitsFor }) => [reason, waitsFor]);
  };
  assert.deepEqual(waitingWith(PULL), [['needs', [1]], ['pull', []]]);
  assert.deepEqual(waitingWith(FULL), [['needs', [1]], ['full', []]]);
  assert.deepEqual(waitingWith(PUSH_ONE_BY_ONE).map(([reason]) => reason), ['free', 'free']);
});

test('FR13.3 FR16.4 clearing a problem and fixing a defect count as busy', () => {
  const round = makeRound(PULL, [{ problem: 'dev' }, { defect: true }]);
  placeWithProblem(round, 1, 'dev', { ownerId: 'priya' });
  placeWithDefect(round, 2);
  engine.workOn(round, 'priya', 1);
  engine.workOn(round, 'sam', 2);
  assert.equal(engine.summariseRound(round).percentBusy, (100 * 8) / 240);
});

test('FR18.10 a stuck card and a card in rework count as being worked on', () => {
  const round = makeRound(PULL, [{ problem: 'dev' }, { defect: true }, {}]);
  placeWithProblem(round, 1, 'dev', { ownerId: 'priya' });
  placeWithDefect(round, 2);
  idleUntil(round, 2);
  const [{ backlog, doing, waiting, done }] = round.days;
  assert.deepEqual([backlog, doing, waiting.length, done], [1, 2, 0, 0]);
});
