'use strict';

// When plans change: worth that fades, one urgent card, and cards that the customer no longer wants.
// Most tests use a small board made by hand, so that each figure can be worked out by hand.

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');

const { NUMBERS } = engine;
const [PUSH, PULL, PULL_WITH_LIMITS] = engine.ROUND_POLICIES;
const SEEDS = Array.from({ length: 200 }, (_, index) => index + 1);

// ---- What is drawn before play ----

test('FR19.1 every deck has 8 cards of each worth, in an order that differs between games', () => {
  const orders = new Set();
  for (const seed of SEEDS) {
    const worths = engine.drawSetup(seed).deck.map(({ worth }) => worth);
    assert.deepEqual([...worths].sort(), [...Array(8).fill(1), ...Array(8).fill(2), ...Array(8).fill(3)]);
    orders.add(worths.join());
  }
  assert.equal(orders.size, 200);
  assert.deepEqual(engine.drawSetup(7), engine.drawSetup(7));
});

test('FR20.1 the urgent card is a 25th card of ordinary size, which waits outside the backlog', () => {
  const sizes = { analysis: new Set(), dev: new Set(), test: new Set() };
  for (const seed of SEEDS) {
    const setup = engine.drawSetup(seed);
    const round = engine.createRound(PUSH, setup);
    const { id, worth, isUrgent, batch, neededCardId, column, work } = round.urgentCard;
    assert.deepEqual([id, worth, isUrgent, batch, neededCardId, column], [25, 6, true, null, null, 'backlog']);
    assert.deepEqual([setup.deck.length, round.cards.length], [24, 24]);
    assert.ok(round.cards.every((card) => card.isUrgent === false && card.neededCardId !== 25));
    for (const phase of engine.WORKING_COLUMNS) sizes[phase].add(work[phase]);
  }
  assert.deepEqual([...sizes.analysis].sort(), [2, 3, 4]);
  assert.deepEqual([...sizes.dev].sort(), [4, 5, 6, 7, 8]);
  assert.deepEqual([...sizes.test].sort(), [2, 3, 4]);
});

test('FR20.3 the urgent card has a problem in about 1 game in 5, and separately a defect', () => {
  const urgentCards = SEEDS.map((seed) => engine.drawSetup(seed).urgentCard);
  const problems = urgentCards.map(({ problem }) => problem);
  const both = urgentCards.filter(({ problem, hasDefect }) => problem && hasDefect);
  for (const count of [problems.filter(Boolean).length, urgentCards.filter(({ hasDefect }) => hasDefect).length]) {
    assert.ok(count >= 24 && count <= 56, `${count} of 200`); // 40 is 1 in 5.
  }
  assert.ok(both.length > 0 && both.length < 24, `${both.length} have both`);
  assert.deepEqual([...new Set(problems.filter(Boolean).map(({ column }) => column))].sort(), ['analysis', 'dev', 'test']);
  assert.deepEqual([...new Set(problems.filter(Boolean).map(({ textNumber }) => textNumber))].sort(), [1, 2, 3]);
});

test('FR21.1 three cards become unwanted, one from each third of the deck, and never one that another card needs', () => {
  const seen = new Set();
  for (const seed of SEEDS) {
    const { deck, unwantedIds } = engine.drawSetup(seed);
    assert.deepEqual(unwantedIds.map((id) => Math.ceil(id / 8)), [1, 2, 3]);
    const needed = deck.map(({ neededCardId }) => neededCardId);
    for (const id of unwantedIds) {
      assert.equal(needed.includes(id), false, `Seed ${seed} drops card ${id}, which another card needs`);
      seen.add(id);
    }
  }
  assert.equal(seen.size, 24); // Any card can be one of them.
});

test('FR19.1 FR20.1 FR21.1 NFR25 the worths, the urgent card and the unwanted cards are the same in all three rounds', () => {
  const game = engine.newGame(7);
  const seen = [];
  do {
    const { cards, urgentCard, unwantedIds } = game.round;
    seen.push(structuredClone({ worths: cards.map(({ id, worth }) => [id, worth]), urgentCard, unwantedIds }));
    finishRound(game);
  } while (engine.startNextRound(game).ok);
  assert.equal(seen.length, 3);
  assert.equal(seen[0].unwantedIds.length, 3);
  assert.deepEqual(seen[1], seen[0]);
  assert.deepEqual(seen[2], seen[0]);
  assert.deepEqual([...new Set(engine.ROUND_POLICIES.flatMap(Object.keys))].sort(), ['assignment', 'batchSize', 'helpingAllowed', 'limits']);
});

test('NFR28 a seed keeps its cards, trouble, capacity and hops, also on extra days', () => {
  const withoutPlans = ({ deck, dailyCapacity, hopRolls }) => (
    { deck: deck.map(({ worth, ...card }) => card), dailyCapacity, hopRolls }
  );
  for (const seed of SEEDS) {
    // The saved results in unchanged-rules.test.js check that these are still the old ones.
    const [on, off] = [true, false].map((plansChange) => engine.drawSetup(seed, { plansChange, dayCount: 12 }));
    assert.deepEqual(withoutPlans(on), withoutPlans(off));
  }
});

// The generator of the game, to count how many numbers were drawn before the extra days.
function skipDraws(seed, count) {
  let state = (seed + count * 0x6d2b79f5) >>> 0;
  state = (state + 0x6d2b79f5) >>> 0;
  let mixed = Math.imul(state ^ (state >>> 15), state | 1);
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
}

test('NFR28 the number of draws is the same in every game, whatever they give', () => {
  const before = 24 * 3 + 2 * 4 * 10 + 5 * 3 + 5 + 3 * 2; // Cards, days, problems, defects and dependencies.
  const plans = 23 + 7 + 3; // The worths, the urgent card and the unwanted cards.
  for (const seed of SEEDS) {
    const { dailyCapacity } = engine.drawSetup(seed, { dayCount: 11 });
    assert.equal(dailyCapacity.amir[10], 5 + Math.floor(skipDraws(seed, before + plans) * 3), `Seed ${seed}`);
  }
});

test('NFR28 the switch turns off the worths, the urgent card and the unwanted cards in all three rounds', () => {
  const game = engine.newGame(7, { plansChange: false });
  do {
    const { cards, urgentCard, unwantedIds } = game.round;
    assert.ok(cards.every(({ worth, isUrgent }) => worth === 1 && !isUrgent));
    assert.deepEqual([urgentCard, unwantedIds], [null, []]);
    finishRound(game);
    assert.deepEqual([game.round.cards.length, game.round.droppedCards, game.round.news], [24, [], null]);
  } while (engine.startNextRound(game).ok);
  assert.equal(game.results.length, 3);
});

test('FR20.3 NFR18 with nothing that can go wrong, the urgent card has no problem and no defect either', () => {
  for (const seed of SEEDS) {
    const { urgentCard } = engine.createRound(PULL, engine.drawSetup(seed, { troubleIsOn: false }));
    assert.deepEqual([urgentCard.problem, urgentCard.defect], [null, null]);
  }
});

test('NFR26 the numbers of this increment sit beside the older ones, and give whole hundredths of a coin', () => {
  const { worths, fadingPerDay, urgentDay, urgentWorth, urgentFadingPerDay, urgentTroubleChance, planChangeDay, unwantedCount } = NUMBERS;
  assert.equal(urgentTroubleChance, 0.2);
  assert.ok(worths.length === 3 && unwantedCount > 0);
  assert.ok(urgentDay > 1 && urgentDay < planChangeDay && planChangeDay < engine.ROUND_DAYS);
  // Percentages that are whole numbers, of whole coins: always whole hundredths.
  for (const number of [...worths, fadingPerDay, urgentWorth, urgentFadingPerDay]) assert.ok(Number.isInteger(number) && number > 0);
});

function finishRound(game) {
  engine.startDay(game.round);
  while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
}

// ---- Boards made by hand ----

function forEachPerson(makeValue) {
  return Object.fromEntries(engine.TEAM.map(({ id }) => [id, makeValue(id)]));
}

function makeSetupCard({ work: [analysis, dev, testing] = [4, 8, 4], problem, defect = false, needs = null, worth }, id) {
  return {
    id,
    work: { analysis, dev, test: testing },
    worth,
    problem: problem ? { column: problem, textNumber: 1 } : null,
    hasDefect: defect,
    neededCardId: needs,
  };
}

// Each card is written as { work: [analysis, dev, test], worth, problem: column, defect: true, needs: card number }.
// The urgent card is written the same way, and comes on day 4. The unwanted cards leave on day 6.
function makeRound(policy, cards, { capacity = 6, hopping = [], urgent = null, unwantedIds = [] } = {}) {
  return engine.createRound(policy, {
    deck: cards.map((card, index) => makeSetupCard(card, index + 1)),
    urgentCard: urgent && { ...makeSetupCard({ worth: 6, ...urgent }, engine.URGENT_CARD_ID), isUrgent: true },
    unwantedIds,
    dailyCapacity: forEachPerson(() => Array(engine.ROUND_DAYS).fill(capacity)),
    hopRolls: forEachPerson((id) => Array(engine.ROUND_DAYS).fill(hopping.includes(id))),
  });
}

function place(round, id, column, part, fields = {}) {
  const card = engine.findCard(round, id);
  const workLeft = part === 'doing' ? card.work[column] : 0;
  return Object.assign(card, { column, part, workLeft, startedDay: 1 }, fields);
}

const chosen = (round, personId) => engine.chooseAction(round, personId);

// ---- Worth ----

test('FR19.2 FR20.2 the worked example: what a card is worth on the day it is done', () => {
  const ordinary = (worth) => ({ worth, isUrgent: false });
  const urgent = { worth: 6, isUrgent: true };
  for (const [card, day, hundredths] of [
    [ordinary(3), 1, 300], [ordinary(3), 5, 240], [ordinary(2), 10, 110],
    [urgent, 4, 600], [urgent, 6, 360], [urgent, 9, 0], [urgent, 10, 0],
    [ordinary(1), 40, 0], // Never less than nothing, however long it takes.
  ]) assert.equal(engine.worthOn(card, day), hundredths, `${card.worth} coins on day ${day}`);
});

test('FR19.2 FR21.4 a card fades every day until it is done, and then keeps what it earned', () => {
  const round = makeRound(PULL, [{ worth: 3 }, { worth: 3 }]);
  place(round, 1, 'done', null, { doneDay: 3 });
  const worthsOnDay = (day) => {
    round.day = day;
    return round.cards.map((card) => engine.worthNow(round, card));
  };
  assert.deepEqual(worthsOnDay(3), [270, 270]);
  assert.deepEqual(worthsOnDay(4), [270, 255]);
  assert.deepEqual(worthsOnDay(10), [270, 165]);
  assert.deepEqual(worthsOnDay(11), [270, 165]); // The round is over, and nothing fades any more.
});

test('FR19.3 the value of a round is exactly what its done cards earned, in whole hundredths', () => {
  const round = makeRound(PULL, Array.from({ length: 24 }, (_, index) => ({ worth: (index % 3) + 1 })));
  let sum = 0;
  round.cards.forEach((card, index) => {
    const doneDay = (index % 10) + 1;
    if (index % 4 === 3) place(round, card.id, 'test', 'doing', { ownerId: 'tess' }); // Not done, so it earns nothing.
    else {
      place(round, card.id, 'done', null, { doneDay });
      sum += card.worth * (100 - 5 * (doneDay - 1));
    }
  });
  assert.equal(engine.valueDelivered(round), sum);
  for (const worth of NUMBERS.worths) {
    for (let day = 1; day <= 10; day += 1) assert.ok(Number.isInteger(engine.worthOn({ worth, isUrgent: false }, day)));
  }
  assert.equal(engine.valueDelivered(makeRound(PULL, [{}])), 0);
});

test('FR19.4 people start the most valuable card they may start, and of equal ones the first', () => {
  for (const policy of [PULL, PULL_WITH_LIMITS]) {
    // Card 3 is worth most, but needs card 5, which has not been started.
    const round = makeRound(policy, [{ worth: 1 }, { worth: 2 }, { worth: 3, needs: 5 }, { worth: 2 }, { worth: 1 }]);
    const started = [];
    for (let count = 0; count < 5; count += 1) {
      const { type, cardId } = chosen(round, 'priya');
      assert.equal(type, 'take');
      started.push(cardId);
      place(round, cardId, 'done', null, { doneDay: 1 });
    }
    assert.deepEqual(started, [2, 4, 1, 5, 3]);
  }
});

test('FR19.4 work already on the board still goes oldest first, whatever it is worth, and before a new card', () => {
  const round = makeRound(PULL, [{ worth: 1 }, { worth: 3 }, { worth: 3 }]);
  place(round, 1, 'analysis', 'ready', { startedDay: 1 });
  place(round, 2, 'analysis', 'ready', { startedDay: 2 });
  assert.deepEqual(chosen(round, 'sam'), { type: 'take', cardId: 1, column: 'dev' });
});

test('FR19.5 when cards are handed out, what they are worth changes nothing about who does what', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const storyWith = (changeWorth) => {
      const setup = engine.drawSetup(seed);
      const round = engine.createRound(PUSH, { ...setup, deck: setup.deck.map((card) => ({ ...card, worth: changeWorth(card) })) });
      engine.startDay(round);
      while (!engine.isRoundOver(round)) engine.endDay(round);
      return { ...round, cards: round.cards.map(({ worth, ...card }) => card), droppedCards: round.droppedCards.map(({ worth, ...card }) => card) };
    };
    assert.deepEqual(storyWith(({ worth }) => 4 - worth), storyWith(({ worth }) => worth));
  }
});

// ---- The urgent card, in every round ----

const URGENT = engine.URGENT_CARD_ID;
const urgentCardOf = (round) => engine.findCard(round, URGENT);
const capacityOf = (round, personId) => round.personDays[personId].capacityLeft;
const heldBy = (round, personId) => engine.cardsInProgress(round, personId).map(({ id }) => id);

function startDayOn(round, day) {
  round.day = day;
  engine.startDay(round);
  return round;
}

// Runs a move that must be refused, and checks that nothing at all changed.
function assertRefused(round, move, reason) {
  const before = structuredClone(round);
  const result = move();
  assert.deepEqual([result.ok, result.reason], [false, reason]);
  assert.deepEqual(round, before);
  return result;
}

test('FR20.1 the urgent card is not there on day 3, and is on the board on day 4 in every round, with the same work', () => {
  for (const seed of [1, 2, 3]) {
    const works = engine.ROUND_POLICIES.map((policy) => {
      const round = engine.createRound(policy, engine.drawSetup(seed));
      engine.startDay(round);
      for (let day = 1; day < 4; day += 1) {
        assert.deepEqual([round.cards.length, urgentCardOf(round), round.news], [24, undefined, null]);
        engine.endDay(round);
      }
      assert.deepEqual([round.day, round.cards.length, round.urgentCard], [4, 25, null]);
      assert.equal(round.cards[0].id, URGENT); // Before all others, also in the backlog on the screen.
      assert.equal(round.news.urgentArrived, true);
      assert.equal(urgentCardOf(round).column, policy.assignment === 'push' ? 'analysis' : 'backlog');
      return urgentCardOf(round).work;
    });
    assert.deepEqual(works[1], works[0]);
    assert.deepEqual(works[2], works[0]);
  }
});

test('FR20.1 FR22.3 the news belongs to the day it happened on', () => {
  const round = startDayOn(makeRound(PULL, [{}, {}], { urgent: {} }), 4);
  assert.deepEqual(round.news, { urgentArrived: true, holderId: null, droppedIds: [], keptIds: [], wastedPoints: 0 });
  engine.endDay(round);
  assert.equal(round.news, null);
});

// ---- The urgent card in a round where cards are handed out ----

const PUSH_ONE_BY_ONE = { ...PUSH, batchSize: 1 };

// The example in functional-spec.md, with card 1 for its card 17, card 4 for its card 10 and card 5 for its card 5.
function makeDayFour(urgent = { work: [3, 6, 2], problem: 'dev' }, options = {}) {
  const round = makeRound(PUSH_ONE_BY_ONE, [{ work: [9, 8, 4] }, {}, {}, { work: [4, 20, 4] }, { work: [4, 8, 20] }, {}, {}], { urgent, ...options });
  place(round, 1, 'analysis', 'doing', { ownerId: 'amir' });
  for (const id of [2, 3]) place(round, id, 'dev', 'doing', { ownerId: 'priya', builderId: 'priya' });
  place(round, 4, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam' });
  place(round, 5, 'test', 'doing', { ownerId: 'tess', builderId: 'priya' });
  return startDayOn(round, 4);
}

test('FR20.4 FR20.5 FR20.6 the example: from Amir to Sam to Tess, who each drop everything for it', () => {
  const round = makeDayFour();
  assert.deepEqual([heldBy(round, 'amir'), capacityOf(round, 'amir'), round.news.holderId], [[URGENT, 1], 5, 'amir']);
  const analysis = engine.workOn(round, 'amir', URGENT);
  assert.deepEqual([analysis.spent, analysis.urgentHolderId, analysis.urgentSwitchingCost], [3, 'sam', 1]); // Priya holds two cards.
  assert.deepEqual([heldBy(round, 'sam'), capacityOf(round, 'sam'), urgentCardOf(round).builderId], [[URGENT, 4], 5, 'sam']);
  assert.deepEqual(chosen(round, 'sam'), { type: 'work', cardId: URGENT });
  const dev = engine.workOn(round, 'sam', URGENT);
  assert.deepEqual([dev.problemAppeared, dev.givenCardIds, dev.urgentHolderId], [true, [], null]);
  engine.workOn(round, 'sam', URGENT); // Sam has two points left, and clears the problem at once.
  assert.equal(engine.findCard(round, 4).workLeft, 20);
  startDayOn(round, 5);
  engine.workOn(round, 'sam', URGENT);
  const lastWork = engine.workOn(round, 'sam', URGENT);
  assert.deepEqual([lastWork.finished, lastWork.urgentHolderId, lastWork.urgentSwitchingCost], [true, 'tess', 1]);
  assert.deepEqual([urgentCardOf(round).column, heldBy(round, 'tess'), capacityOf(round, 'tess')], ['test', [URGENT, 5], 5]);
  const tested = engine.workOn(round, 'tess', URGENT);
  assert.deepEqual([tested.finished, tested.urgentHolderId, urgentCardOf(round).column], [true, null, 'done']);
});

test('FR20.4 of two developers with equally many cards, the first in team order gets it', () => {
  const round = makeRound(PUSH_ONE_BY_ONE, [{}, {}], { urgent: { work: [2, 8, 4] } });
  for (const [id, ownerId] of [[1, 'priya'], [2, 'sam']]) place(round, id, 'dev', 'doing', { ownerId, builderId: ownerId });
  startDayOn(round, 4);
  assert.equal(capacityOf(round, 'amir'), 6); // Amir holds nothing else, so it costs nothing.
  assert.equal(engine.workOn(round, 'amir', URGENT).urgentHolderId, 'priya');
});

test('FR20.4 FR20.5 someone whose day has ended still gets it, and pays with what they have left', () => {
  for (const [capacityLeft, cost] of [[4, 1], [0, 0]]) {
    const round = makeDayFour();
    round.personDays.sam.capacityLeft = capacityLeft;
    engine.pass(round, 'sam');
    const result = engine.workOn(round, 'amir', URGENT);
    assert.deepEqual([result.urgentHolderId, result.urgentSwitchingCost], ['sam', cost]);
    assert.deepEqual([urgentCardOf(round).part, urgentCardOf(round).ownerId, capacityOf(round, 'sam')], ['doing', 'sam', capacityLeft - cost]);
  }
});

test('FR20.5 in 200 games it never waits, no card waits for it, and only specialists hold it', () => {
  let timesDone = 0;
  for (const seed of SEEDS) {
    const round = engine.createRound(PUSH, engine.drawSetup(seed));
    engine.startDay(round);
    while (!engine.isRoundOver(round)) {
      const card = urgentCardOf(round);
      if (card && card.column !== 'done') {
        assert.equal(card.part, 'doing', `Seed ${seed}, day ${round.day}`);
        const { specialties } = engine.findPerson(round, card.ownerId);
        assert.ok(specialties.includes(engine.hasFoundDefect(card) ? 'dev' : card.column));
        for (const other of round.cards.filter(({ id }) => id !== URGENT)) {
          assert.ok(engine.cardsHoldingUp(round, other).every(({ id }) => id !== URGENT));
        }
      }
      if (!engine.nextAutomaticAction(round)) engine.endDay(round);
    }
    assert.ok(round.days.every(({ waiting }) => waiting.every(({ cardId }) => cardId !== URGENT)));
    timesDone += urgentCardOf(round).column === 'done' ? 1 : 0;
  }
  assert.ok(timesDone > 0);
});

test('FR20.6 the player is refused every other card, also one that needs the same kind of work', () => {
  const round = makeDayFour({ work: [8, 6, 2], problem: 'analysis' });
  assert.equal(engine.canWorkOn(round, 'amir', 1), false);
  assert.equal(assertRefused(round, () => engine.workOn(round, 'amir', 1), 'urgent-card-first').firstCardId, URGENT);
  assertRefused(round, () => engine.workOn(round, 'sam', 1), 'not-your-card');
  engine.workOn(round, 'amir', URGENT); // Four points of work, and then its problem appears.
  assert.equal(capacityOf(round, 'amir'), 1);
  assertRefused(round, () => engine.workOn(round, 'amir', 1), 'urgent-card-first');
  assert.equal(engine.workOn(round, 'amir', URGENT).kind, 'clear');
});

test('FR20.6 whoever holds it is given no other card, also when it has a problem', () => {
  const round = makeRound(PUSH_ONE_BY_ONE, [{}, {}, {}, {}, {}, {}], { urgent: { work: [4, 8, 4], problem: 'analysis' } });
  startDayOn(round, 4);
  assert.deepEqual(heldBy(round, 'amir'), [URGENT]); // The others were given a card each.
  assert.deepEqual(['priya', 'sam', 'tess'].map((id) => heldBy(round, id).length), [1, 1, 1]);
  const result = engine.workOn(round, 'amir', URGENT);
  assert.deepEqual([result.problemAppeared, result.givenCardIds, heldBy(round, 'amir')], [true, [], [URGENT]]);
  assert.deepEqual(chosen(round, 'amir'), { type: 'work', cardId: URGENT });
});

test('FR20.6 its defect goes back to the builder at once, who fixes it before anything else', () => {
  const round = makeDayFour({ work: [2, 4, 2], defect: true });
  engine.workOn(round, 'amir', URGENT);
  engine.workOn(round, 'sam', URGENT);
  const found = engine.workOn(round, 'tess', URGENT);
  assert.deepEqual([found.defectFound, found.urgentHolderId, urgentCardOf(round).ownerId], [true, null, 'sam']);
  assert.equal(found.builderSwitchingCost, 0); // Sam already paid for a second card today.
  assertRefused(round, () => engine.workOn(round, 'sam', 4), 'urgent-card-first');
  startDayOn(round, 5);
  assert.deepEqual(chosen(round, 'sam'), { type: 'work', cardId: URGENT });
  assert.equal(engine.workOn(round, 'sam', URGENT).kind, 'fix');
  assert.equal(urgentCardOf(round).column, 'done');
  assert.deepEqual(chosen(round, 'sam'), { type: 'work', cardId: 4 }); // And then back to their own card.
});

test('FR20.6 in 200 games, someone who holds it spends nothing on another card and is given no other card', () => {
  let timesWorkedOn = 0;
  for (const seed of SEEDS) {
    const round = engine.createRound(PUSH, engine.drawSetup(seed));
    engine.startDay(round);
    while (!engine.isRoundOver(round)) {
      const card = urgentCardOf(round);
      const holderId = card && card.ownerId;
      const cardsBefore = holderId && heldBy(round, holderId).length;
      const action = engine.nextAutomaticAction(round);
      if (!action) engine.endDay(round);
      else if (action.personId === holderId && action.type === 'work') {
        assert.equal(action.cardId, URGENT);
        timesWorkedOn += 1;
      }
      // Only a defect in their own work may come back to them. (FR16.7)
      if (action && !action.result.defectFound && holderId && card.ownerId === holderId) {
        assert.ok(heldBy(round, holderId).length <= cardsBefore);
      }
    }
  }
  assert.ok(timesWorkedOn > 0);
});

// ---- The urgent card when people choose their own work ----

const NO_ROOM = { ...PULL, limits: { analysis: 0, dev: 0, test: 0 } };

// The urgent card on the board on day 4, in this column. Without one, it is still in the backlog.
function makeRoundWithUrgent(policy, cards, { column = 'backlog', part = null, fields = {}, ...options } = {}) {
  const round = startDayOn(makeRound(policy, cards, { urgent: {}, ...options }), 4);
  if (column !== 'backlog') place(round, URGENT, column, part, { startedDay: 4, ...fields });
  return round;
}

// Its defect is found, and this many points are left to fix.
function giveUrgentDefect(round, fields = {}, points = 5) {
  const card = place(round, URGENT, 'test', 'doing', { startedDay: 4, workLeft: 0, builderId: 'sam', devFinishedDay: 4, ...fields });
  Object.assign(card.defect, { state: 'found', cost: points, pointsLeft: points });
  return card;
}

test('FR20.7 people first finish what they hold, and then take the urgent card before any other work', () => {
  for (const policy of [PULL, PULL_WITH_LIMITS]) {
    const round = makeRound(policy, [{ problem: 'dev' }, {}, { worth: 3 }, { worth: 3 }], { urgent: {} });
    const blocked = place(round, 1, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam', workLeft: 4, startedDay: 2 });
    Object.assign(blocked.problem, { state: 'open', appearedDay: 3 });
    place(round, 2, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam' });
    place(round, 3, 'analysis', 'ready');
    startDayOn(round, 4);
    assert.deepEqual(chosen(round, 'sam'), { type: 'work', cardId: 1 }); // Step 1: an older problem.
    Object.assign(blocked, { column: 'done', part: null, ownerId: null, doneDay: 4 });
    assert.deepEqual(chosen(round, 'sam'), { type: 'work', cardId: 2 }); // Step 2: a card they hold.
    Object.assign(engine.findCard(round, 2), { column: 'done', part: null, ownerId: null, doneDay: 4 });
    assert.deepEqual(chosen(round, 'sam'), { type: 'take', cardId: URGENT, column: 'analysis' }); // Card 3 waits for a developer.
  }
});

test('FR20.7 anyone free takes it from wherever it waits, whatever their specialty', () => {
  for (const [column, part, next] of [['backlog', null, 'analysis'], ['analysis', 'ready', 'dev'], ['dev', 'ready', 'test']]) {
    for (const { id } of engine.TEAM) {
      const round = makeRoundWithUrgent(PULL, [{}, {}, {}, { worth: 3 }], { column, part });
      for (const [cardId, place1] of [[1, 'analysis'], [2, 'dev']]) place(round, cardId, place1, 'ready');
      assert.deepEqual(chosen(round, id), { type: 'take', cardId: URGENT, column: next }, `${id} ${column}`);
    }
  }
});

test('FR20.7 it comes before clearing a problem of today on a card they hold', () => {
  const round = makeRoundWithUrgent(PULL, [{ problem: 'dev' }]);
  const blocked = place(round, 1, 'dev', 'doing', { ownerId: 'sam', workLeft: 4 });
  Object.assign(blocked.problem, { state: 'open', appearedDay: 4 });
  assert.deepEqual(chosen(round, 'sam'), { type: 'take', cardId: URGENT, column: 'analysis' });
});

test('FR20.7 someone who hops takes it first, before what they hold', () => {
  const round = makeRound(PULL, [{ work: [4, 20, 4] }, {}, { worth: 3 }], { urgent: {}, hopping: ['priya'] });
  place(round, 1, 'dev', 'doing', { ownerId: 'priya' });
  place(round, 2, 'analysis', 'ready');
  startDayOn(round, 4);
  engine.playAutomatically(round, 'priya');
  assert.deepEqual([urgentCardOf(round).ownerId, urgentCardOf(round).workLeft], ['priya', 1.5]); // A point for switching, 5 at half speed.
  assert.equal(engine.findCard(round, 1).workLeft, 20);
});

test('FR20.7 only a developer goes to its defect at that point, and only when nobody holds it', () => {
  const makeBoard = (fields) => {
    const round = makeRoundWithUrgent(PULL, [{}, { worth: 3 }], { urgent: { defect: true } });
    giveUrgentDefect(round, { ownerId: null, ...fields });
    place(round, 1, 'analysis', 'ready');
    return round;
  };
  for (const id of ['priya', 'sam']) assert.deepEqual(chosen(makeBoard(), id), { type: 'work', cardId: URGENT });
  for (const id of ['amir', 'tess']) assert.deepEqual(chosen(makeBoard(), id), { type: 'take', cardId: 2, column: 'analysis' });
  assert.deepEqual(chosen(makeBoard({ ownerId: 'sam' }), 'priya'), { type: 'take', cardId: 1, column: 'dev' });
});

test('FR20.8 when people help, they help on the urgent card first', () => {
  const makeBoard = (makeUrgent) => {
    const round = makeRoundWithUrgent(NO_ROOM, [{ problem: 'dev' }, { defect: true }, {}], { urgent: { defect: true, problem: 'dev' } });
    const blocked = place(round, 1, 'dev', 'doing', { ownerId: 'priya', workLeft: 4 });
    Object.assign(blocked.problem, { state: 'open', appearedDay: 3 });
    const rework = place(round, 2, 'test', 'doing', { workLeft: 0, ownerId: 'priya', builderId: 'priya' });
    Object.assign(rework.defect, { state: 'found', cost: 3, pointsLeft: 3 });
    place(round, 3, 'test', 'doing', { ownerId: 'priya', builderId: 'sam' });
    makeUrgent(round);
    return round;
  };
  const inDev = makeBoard((round) => place(round, URGENT, 'dev', 'doing', { ownerId: 'sam', startedDay: 4 }));
  assert.deepEqual(chosen(inDev, 'tess'), { type: 'work', cardId: URGENT });
  const inRework = makeBoard((round) => giveUrgentDefect(round, { ownerId: 'sam' }));
  assert.deepEqual(chosen(inRework, 'tess'), { type: 'work', cardId: URGENT });
  const builtBySam = makeBoard((round) => place(round, URGENT, 'test', 'doing', { ownerId: 'tess', builderId: 'sam', startedDay: 4 }));
  assert.deepEqual(chosen(builtBySam, 'sam'), { type: 'work', cardId: 1 }); // Sam may not test it, so the usual order holds.
});

test('FR20.9 a full column refuses the urgent card, and people go on to the next thing', () => {
  const round = makeRoundWithUrgent(PULL_WITH_LIMITS, [{}, {}, { worth: 3 }]);
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'analysis', 'doing', { ownerId: 'amir' });
  assert.equal(engine.canTake(round, 'tess', URGENT), false);
  assertRefused(round, () => engine.takeCard(round, 'tess', URGENT, 'analysis'), 'column-full');
  assert.deepEqual(chosen(round, 'sam'), { type: 'take', cardId: 1, column: 'dev' });
  assert.equal(engine.takeCard(round, 'sam', 1, 'dev').ok, true);
  assert.equal(engine.takeCard(round, 'tess', URGENT, 'analysis').ok, true);
  assertRefused(round, () => engine.takeCard(round, 'priya', 3, 'analysis'), 'column-full'); // It counts, too.
});

test('FR20.9 whoever took it into Dev cannot test it, and goes on to the next thing', () => {
  const round = makeRoundWithUrgent(PULL, [{ worth: 2 }], { column: 'dev', part: 'ready', fields: { builderId: 'sam' } });
  assertRefused(round, () => engine.takeCard(round, 'sam', URGENT, 'test'), 'built-it');
  assert.deepEqual(chosen(round, 'sam'), { type: 'take', cardId: 1, column: 'analysis' });
  assert.deepEqual(chosen(round, 'priya'), { type: 'take', cardId: URGENT, column: 'test' });
});

test('FR20.9 like any card, it goes back when nobody works on it the day it was taken into Dev', () => {
  const round = makeRoundWithUrgent(PULL, [{}], { column: 'analysis', part: 'ready' });
  for (const { id } of engine.TEAM) round.personDays[id].played = true;
  engine.takeCard(round, 'sam', URGENT, 'dev');
  assert.deepEqual(engine.endDay(round).untouched, [{ cardId: URGENT, takerId: 'sam', helperId: null }]);
  assert.deepEqual([urgentCardOf(round).column, urgentCardOf(round).part], ['analysis', 'ready']);
});

test('FR20.2 at 0 coins the urgent card still comes first', () => {
  for (const [policy, action] of [
    [PULL, { type: 'take', cardId: URGENT, column: 'analysis' }],
    [PUSH_ONE_BY_ONE, { type: 'work', cardId: URGENT }],
  ]) {
    const round = makeRoundWithUrgent(policy, [{ worth: 3 }, { worth: 3 }]);
    startDayOn(round, 10);
    assert.equal(engine.worthNow(round, urgentCardOf(round)), 0);
    assert.deepEqual(chosen(round, 'amir'), action);
  }
});

// ---- The change of plan ----

const idsOf = (cards) => cards.map(({ id }) => id);

// Ends a day on which nobody does anything more.
function endIdleDay(round) {
  for (const { id } of engine.TEAM) round.personDays[id].played = true;
  return engine.endDay(round);
}

test('FR21.3 on day 6 the unwanted cards leave from every column, and nobody holds them any more', () => {
  for (const policy of [PUSH_ONE_BY_ONE, PULL, PULL_WITH_LIMITS]) {
    const round = makeRound(policy, [{}, {}, {}, {}, {}, {}, { defect: true }, {}], { unwantedIds: [1, 2, 3, 4, 5, 6, 7] });
    place(round, 2, 'analysis', 'doing', { ownerId: 'amir' });
    place(round, 3, 'analysis', 'ready');
    place(round, 4, 'dev', 'doing', { ownerId: 'priya', builderId: 'priya', workLeft: 2.5 });
    place(round, 5, 'dev', 'ready', { builderId: 'sam' });
    place(round, 6, 'test', 'doing', { ownerId: 'tess', builderId: 'sam' });
    const rework = place(round, 7, 'test', 'doing', { ownerId: 'sam', builderId: 'sam', workLeft: 0 });
    Object.assign(rework.defect, { state: 'found', cost: 3, pointsLeft: 3 });
    place(round, 8, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam' });
    startDayOn(round, 6);
    assert.deepEqual([idsOf(round.cards), idsOf(round.droppedCards), round.unwantedIds], [[8], [1, 2, 3, 4, 5, 6, 7], []]);
    assert.ok(round.droppedCards.every(({ ownerId }) => ownerId === null));
    const { column, part, workLeft } = round.droppedCards[3];
    assert.deepEqual([column, part, workLeft], ['dev', 'doing', 2.5]); // Otherwise just as it was.
    assert.deepEqual(engine.COLUMNS.map((name) => engine.countCards(round, name)), [0, 0, 1, 0, 0]);
    for (const id of [1, 2, 4]) {
      assert.equal(engine.canTake(round, 'amir', id), false);
      assertRefused(round, () => engine.workOn(round, 'amir', id), 'no-such-card');
      assertRefused(round, () => engine.takeCard(round, 'amir', id, 'analysis'), 'no-such-card');
    }
  }
});

test('FR21.1 FR21.3 they are all there on day 5, and gone on day 6 unless done, in every round', () => {
  let timesKept = 0;
  for (const policy of engine.ROUND_POLICIES) {
    for (let seed = 1; seed <= 50; seed += 1) {
      const setup = engine.drawSetup(seed);
      const round = engine.createRound(policy, setup);
      engine.startDay(round);
      while (round.day < 5) engine.endDay(round);
      assert.deepEqual([round.cards.length, round.news, round.droppedCards], [25, null, []]);
      engine.endDay(round);
      const { news } = round;
      assert.deepEqual([...news.droppedIds, ...news.keptIds].sort((first, second) => first - second), setup.unwantedIds);
      assert.deepEqual([news.urgentArrived, news.holderId], [false, null]);
      assert.deepEqual(idsOf(round.droppedCards), news.droppedIds);
      assert.equal(round.cards.length, 25 - news.droppedIds.length);
      assert.ok(news.keptIds.every((id) => engine.findCard(round, id).column === 'done'));
      timesKept += news.keptIds.length;
      while (!engine.isRoundOver(round)) engine.endDay(round);
      assert.deepEqual([idsOf(round.droppedCards), round.news], [news.droppedIds, null]);
    }
  }
  assert.ok(timesKept > 0);
});

test('FR21.3 nobody pays for a card that left', () => {
  for (const policy of [PUSH_ONE_BY_ONE, PULL]) {
    const makeBoard = (unwantedIds) => {
      const round = makeRound(policy, [{}, {}, {}], { unwantedIds });
      for (const id of [1, 2, 3]) place(round, id, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam' });
      return startDayOn(round, 6);
    };
    assert.equal(capacityOf(makeBoard([]), 'sam'), 4);
    assert.equal(capacityOf(makeBoard([1]), 'sam'), 5);
    assert.equal(capacityOf(makeBoard([1, 3]), 'sam'), 6);
  }
});

test('FR21.4 a card that is already done stays done, and keeps what it earned', () => {
  const round = makeRound(PULL, [{ worth: 2 }, { worth: 3 }], { unwantedIds: [1, 2] });
  place(round, 1, 'done', null, { doneDay: 5, capacitySpent: 16 });
  const before = structuredClone(engine.findCard(round, 1));
  startDayOn(round, 6);
  assert.deepEqual(engine.findCard(round, 1), before);
  assert.deepEqual([round.news.keptIds, round.news.droppedIds, round.news.wastedPoints], [[1], [2], 0]);
  assert.equal(engine.valueDelivered(round), 160);
});

test('FR21.5 someone left without a card is given another one at once', () => {
  const round = makeRound(PUSH_ONE_BY_ONE, [{}, {}, {}, {}, {}], { unwantedIds: [1] });
  place(round, 1, 'dev', 'doing', { ownerId: 'priya', builderId: 'priya' });
  place(round, 2, 'analysis', 'ready');
  place(round, 3, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam' });
  place(round, 4, 'analysis', 'doing', { ownerId: 'amir' });
  place(round, 5, 'test', 'doing', { ownerId: 'tess', builderId: 'sam' });
  startDayOn(round, 6);
  assert.deepEqual([heldBy(round, 'priya'), capacityOf(round, 'priya')], [[2], 6]);
});

test('FR21.5 a group goes on without the cards that left', () => {
  const makeBoard = (unwantedIds) => {
    const round = makeRound({ ...PUSH, batchSize: 3 }, [{}, {}, {}], { unwantedIds });
    place(round, 1, 'analysis', 'ready');
    place(round, 2, 'analysis', 'ready');
    place(round, 3, 'analysis', 'doing', { ownerId: 'amir' });
    return round;
  };
  const waiting = makeBoard([3]);
  assert.deepEqual(idsOf(engine.cardsHoldingUp(waiting, engine.findCard(waiting, 1))), [3]);
  startDayOn(waiting, 6);
  assert.deepEqual([heldBy(waiting, 'priya'), heldBy(waiting, 'sam')], [[1], [2]]);
  const unchanged = startDayOn(makeBoard([]), 6);
  assert.deepEqual([heldBy(unchanged, 'priya'), heldBy(unchanged, 'sam')], [[], []]);
});

test('FR21.3 a card that left makes room under the limit', () => {
  const round = makeRound(PULL_WITH_LIMITS, [{}, {}, {}], { unwantedIds: [1] });
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'analysis', 'ready');
  assertRefused(round, () => engine.takeCard(round, 'amir', 3, 'analysis'), 'column-full');
  startDayOn(round, 6);
  assert.equal(engine.takeCard(round, 'amir', 3, 'analysis').ok, true);
});

test('FR21.6 work, clearing and fixing count as spent on a card, at half speed in full, and switching does not', () => {
  const round = makeRound(PULL, [{ problem: 'dev' }, { defect: true }, {}], { unwantedIds: [1, 2, 3], capacity: 9 });
  const [problem, rework, untouched] = round.cards;
  place(round, 1, 'dev', 'doing', { ownerId: 'tess', workLeft: 6 });
  Object.assign(place(round, 2, 'test', 'doing', { workLeft: 0, builderId: 'priya' }).defect, { state: 'found', cost: 6, pointsLeft: 6 });
  engine.workOn(round, 'tess', 1); // 4 points for the 2 of Dev work before the problem.
  engine.workOn(round, 'amir', 1); // 3 points to clear it.
  engine.workOn(round, 'sam', 2); // 6 points to fix it: done.
  engine.takeCard(round, 'priya', 3, 'analysis');
  assert.deepEqual([problem.capacitySpent, rework.capacitySpent, untouched.capacitySpent], [7, 6, 0]);
  startDayOn(round, 6);
  assert.deepEqual([round.news.droppedIds, round.news.keptIds, round.news.wastedPoints], [[1, 3], [2], 7]);
});

test('FR21.6 in whole games, what was spent on the cards adds up to all that was spent', () => {
  for (const policy of engine.ROUND_POLICIES) {
    for (let seed = 1; seed <= 20; seed += 1) {
      const round = engine.createRound(policy, engine.drawSetup(seed));
      engine.startDay(round);
      while (!engine.isRoundOver(round)) engine.endDay(round);
      const spent = [...round.cards, ...round.droppedCards].reduce((sum, { capacitySpent }) => sum + capacitySpent, 0);
      assert.equal(spent, round.capacitySpent);
    }
  }
});

test('FR21.3 FR17.5 a card left untouched on day 5 can leave on day 6, and is still named as untouched', () => {
  const round = makeRound(PULL, [{}, {}], { unwantedIds: [1] });
  place(round, 1, 'analysis', 'ready');
  startDayOn(round, 5);
  engine.takeCard(round, 'sam', 1, 'dev');
  assert.deepEqual(endIdleDay(round).untouched, [{ cardId: 1, takerId: 'sam', helperId: null }]);
  assert.deepEqual([idsOf(round.droppedCards), round.droppedCards[0].column], [[1], 'analysis']);
});

// ---- Figures ----

const done = (round, id, doneDay, fields = {}) => place(round, id, 'done', null, { doneDay, ...fields });

test('FR19.3 FR22.6 the worked example: four done cards earn 7.25 coins, and the urgent card took 4 days', () => {
  const cards = Array.from({ length: 12 }, (_, index) => ({ worth: { 2: 3, 7: 1, 12: 2 }[index + 1] }));
  const round = makeRound(PULL, cards, { urgent: {}, unwantedIds: [12] });
  done(round, 12, 4);
  startDayOn(round, 4);
  done(round, 2, 5);
  startDayOn(round, 6);
  done(round, 7, 6);
  done(round, URGENT, 7, { startedDay: 4 });
  const { value, urgentDays, delivered, wastedPoints, wastedCards } = engine.summariseRound(round);
  assert.deepEqual([value, urgentDays, delivered, wastedPoints, wastedCards], [725, 4, 4, 0, 0]);
});

test('FR22.6 the days of the urgent card count the day it came and the day it was done, and there are none when it is not done', () => {
  const round = startDayOn(makeRound(PULL, [{}], { urgent: {} }), 4);
  assert.equal(engine.summariseRound(round).urgentDays, null);
  for (const [doneDay, days] of [[4, 1], [6, 3], [10, 7]]) {
    done(round, URGENT, doneDay);
    assert.equal(engine.summariseRound(round).urgentDays, days);
  }
  assert.equal(engine.summariseRound(makeRound(PULL, [{}])).urgentDays, null); // A game without one.
});

test('FR21.6 FR22.7 the result has the points that were wasted, and on how many cards', () => {
  const round = makeRound(PULL, [{}, {}, {}, {}], { unwantedIds: [1, 2, 3] });
  place(round, 1, 'dev', 'doing', { ownerId: 'sam', capacitySpent: 9 });
  place(round, 2, 'analysis', 'ready', { capacitySpent: 5 });
  place(round, 4, 'dev', 'doing', { ownerId: 'priya', capacitySpent: 7 });
  startDayOn(round, 6);
  const { wastedPoints, wastedCards } = engine.summariseRound(round);
  assert.deepEqual([wastedPoints, wastedCards, round.droppedCards.length], [14, 2, 3]);
});

test('FR22.12 a card that left still counts in the time blocked and the defects found, but not as unfinished', () => {
  const round = makeRound(PULL, [{ problem: 'dev' }, { defect: true }, {}], { unwantedIds: [1, 2] });
  const blocked = place(round, 1, 'dev', 'doing', { ownerId: 'sam', gotStuck: true, workLeft: 4 });
  Object.assign(blocked.problem, { state: 'open', appearedDay: 4 });
  const rework = place(round, 2, 'test', 'doing', { ownerId: 'sam', workLeft: 0, builderId: 'sam' });
  Object.assign(rework.defect, { state: 'found', cost: 6, pointsLeft: 2, capacitySpent: 4 });
  place(round, 3, 'dev', 'doing', { ownerId: 'priya' });
  Object.assign(round, { day: 4, capacitySpent: 60 });
  while (!engine.isRoundOver(round)) endIdleDay(round);
  const result = engine.summariseRound(round);
  assert.deepEqual([result.unfinished, result.averageAge, result.delivered], [1, 10, 0]);
  assert.equal(result.averageBlocked, 2); // Days 4 and 5.
  assert.deepEqual([result.defectsFound, result.defectsFixed, result.averageDefectCost, result.defectPoints], [1, 0, 6, 4]);
  assert.equal(result.cardsTested, 1);
  assert.equal(result.percentBusy, 25); // 60 of 240, also what was spent on cards that left.
});

test('FR22.12 the urgent card counts as delivered, and in the cycle time', () => {
  const round = startDayOn(makeRound(PULL, [{}, {}], { urgent: {} }), 4);
  done(round, 1, 2, { startedDay: 1 });
  done(round, URGENT, 7, { startedDay: 4 });
  const { delivered, averageCycleTime } = engine.summariseRound(round);
  assert.deepEqual([delivered, averageCycleTime], [2, 3]);
});

test('FR22.12 each day\'s record counts the cards that are on the board: 24, then 25, and then fewer', () => {
  for (const policy of engine.ROUND_POLICIES) {
    for (let seed = 1; seed <= 20; seed += 1) {
      const round = engine.createRound(policy, engine.drawSetup(seed));
      engine.startDay(round);
      while (!engine.isRoundOver(round)) engine.endDay(round);
      const afterDrop = 25 - round.droppedCards.length;
      const counts = round.days.map(({ backlog, doing, done: finished, waiting }) => backlog + doing + finished + waiting.length);
      assert.deepEqual(counts, [24, 24, 24, 25, 25, ...Array(5).fill(afterDrop)]);
      assert.equal(round.days[9].done, engine.summariseRound(round).delivered);
      const { value } = engine.summariseRound(round);
      assert.ok(Number.isInteger(value) && value >= 0);
    }
  }
});

test('FR22.13 what was lost overnight adds up to what the unfinished cards, and those that left, are worth less', () => {
  for (const seed of SEEDS.slice(0, 20)) {
    const game = engine.newGame(seed);
    for (const [index] of engine.ROUND_POLICIES.entries()) {
      const { round } = game;
      engine.startDay(round);
      assert.deepEqual(engine.lossesOvernight(round), []);
      while (!engine.isRoundOver(round)) {
        const worthOfAll = () => round.cards.reduce((sum, card) => sum + engine.worthNow(round, card), 0);
        for (const { id } of engine.TEAM) engine.playAutomatically(round, id);
        const before = worthOfAll();
        engine.endDayOfGame(game);
        const losses = engine.lossesOvernight(round);
        assert.ok(losses.every(({ lost }) => lost > 0));
        const arrived = round.news && round.news.urgentArrived ? 100 * NUMBERS.urgentWorth : 0;
        if (!engine.isRoundOver(round)) assert.equal(losses.reduce((sum, { lost }) => sum + lost, 0), before + arrived - worthOfAll());
        else assert.deepEqual(losses, []);
      }
      if (index < 2) engine.startNextRound(game);
    }
  }
});
