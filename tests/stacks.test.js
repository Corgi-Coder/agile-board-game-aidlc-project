'use strict';

// Which cards are stacked on the board of a big team, and what a stack says. How it opens is in page.test.js. (FR37)

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');
const view = require('../js/view.js');

const LIMITS = { analysis: 3, dev: 6, test: 3 };

// One of the rounds of a game, at the start of a day.
function roundOf(size, roundIndex, day = 1) {
  const policy = engine.ROUND_POLICIES[roundIndex];
  const round = engine.createRound(roundIndex === 2 ? { ...policy, limits: LIMITS } : policy, engine.drawSetup(3, { team: engine.createTeam(size) }));
  engine.startDay(round);
  while (round.day < day) engine.endDay(round);
  return round;
}

// Every list of the board: its column, its part, its cards and its piles.
function listsOf(round) {
  return view.describeColumns(round).flatMap(({ id: column, parts }) => parts.map(({ id: part, cards }) => (
    { column, part, cards, piles: view.describePiles(round, column, part, []) }
  )));
}

const pilesIn = (round, column, part = null, shownCardIds = []) => view.describePiles(round, column, part, shownCardIds);
const idsOf = (pile) => (pile.card ? [pile.card.id] : pile.stack.cards.map(({ id }) => id));
const stacksIn = (...place) => pilesIn(...place).filter(({ stack }) => stack).map(({ stack }) => stack);
const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);

test('FR37 on every day of every round each card is on the board exactly once, for every size', () => {
  for (const size of engine.TEAM_SIZES) {
    for (const roundIndex of [0, 1, 2]) {
      const round = roundOf(size, roundIndex);
      for (;;) {
        for (const { column, part, cards, piles } of listsOf(round)) {
          assert.deepEqual(piles.flatMap(idsOf).sort((a, b) => a - b), cards.map(({ id }) => id).sort((a, b) => a - b), `${size} people, ${column} ${part}`);
        }
        if (engine.isRoundOver(round)) break;
        engine.endDay(round);
      }
    }
  }
});

test('FR37 a team of up to 4 has no stacks, and one of 5 has them', () => {
  for (const size of [2, 3, 4]) {
    for (const roundIndex of [0, 1, 2]) {
      for (const { piles } of listsOf(roundOf(size, roundIndex, 8))) assert.ok(piles.every(({ card }) => card), `${size} people`);
    }
  }
  assert.ok(stacksIn(roundOf(5, 0), 'backlog').length > 0);
});

test('FR37.1 in Rounds 2 and 3 the backlog is stacked by starting coins, with the cards that need another one apart', () => {
  for (const roundIndex of [1, 2]) {
    const round = roundOf(12, roundIndex);
    const stacks = stacksIn(round, 'backlog');
    assert.deepEqual(stacks.map(({ id }) => id), ['backlog-worth-3', 'backlog-worth-2', 'backlog-worth-1', 'backlog-needs']);
    for (const { id, cards } of stacks) {
      for (const card of cards) {
        const needsAnother = engine.needsUnfinishedCard(round, card);
        assert.equal(id, needsAnother ? 'backlog-needs' : `backlog-worth-${card.worth}`);
      }
    }
  }
});

test('FR37.1 FR37.2 in Round 1 the backlog and the waiting cards are stacked by batch', () => {
  const round = roundOf(12, 0, 6);
  let waiting = 0;
  for (const [column, part] of [['backlog', null], ['analysis', 'ready'], ['dev', 'ready']]) {
    for (const { id, cards } of stacksIn(round, column, part)) {
      assert.equal(new Set(cards.map(({ batch }) => batch)).size, 1);
      assert.equal(id, `${column}-batch-${cards[0].batch}`);
      if (part) waiting += cards.length;
    }
  }
  assert.ok(waiting > 0);
});

test('FR37.2 Done is one stack, and waiting cards in Rounds 2 and 3 stay single', () => {
  for (const roundIndex of [0, 1, 2]) {
    const round = roundOf(12, roundIndex, 10);
    const done = stacksIn(round, 'done');
    assert.deepEqual(done.map(({ id }) => id), ['done'], `Round ${roundIndex + 1}`);
    if (roundIndex > 0) for (const column of ['analysis', 'dev']) assert.deepEqual(stacksIn(round, column, 'ready'), []);
    for (const column of engine.WORKING_COLUMNS) assert.deepEqual(stacksIn(round, column, 'doing'), []);
  }
});

test('FR37.3 the urgent card and a card with trouble or a holder are never in a stack, and stand first', () => {
  const round = roundOf(12, 1, 4);
  const urgent = round.cards.find(({ isUrgent }) => isUrgent);
  Object.assign(urgent, { column: 'backlog', part: null, ownerId: null });
  const [blocked, faulty, held] = round.cards.filter(({ column, isUrgent }) => column === 'backlog' && !isUrgent);
  blocked.problem = { state: 'open', column: 'analysis', textNumber: 1, pointsLeft: 3 };
  faulty.defect = { state: 'found', cost: 2, pointsLeft: 2 };
  held.ownerId = round.team[0].id;
  const alone = [urgent, blocked, faulty, held].map(({ id }) => id).sort((a, b) => a - b);
  const piles = pilesIn(round, 'backlog');
  assert.deepEqual(piles.slice(0, alone.length).map(({ card }) => card && card.id).sort((a, b) => a - b), alone);
  for (const { cards } of stacksIn(round, 'backlog')) for (const { id } of cards) assert.ok(!alone.includes(id));
});

test('FR37.3 the card that the simulation shows stands beside its stack, and a stack never has one card', () => {
  const round = roundOf(12, 1);
  const [stack] = stacksIn(round, 'backlog');
  const shown = stack.cards[1].id;
  const piles = pilesIn(round, 'backlog', null, [shown]);
  assert.equal(piles[0].card.id, shown);
  assert.deepEqual(piles.find((pile) => pile.stack && pile.stack.id === stack.id).stack.cards.map(({ id }) => id), stack.cards.map(({ id }) => id).filter((id) => id !== shown));
  for (const roundIndex of [0, 1, 2]) {
    for (const day of [1, 5, 10]) {
      for (const { piles: each } of listsOf(roundOf(12, roundIndex, day))) for (const pile of each) if (pile.stack) assert.ok(pile.stack.cards.length >= 2);
    }
  }
});

test('FR37.4 a stack says its cards, what they share, their coins and its first card', () => {
  const round = roundOf(12, 1, 5);
  for (const stack of stacksIn(round, 'backlog')) {
    const { cards } = stack;
    const left = (Math.round(sum(cards.map((card) => engine.worthNow(round, card))) / 10) / 10).toString();
    const started = sum(cards.map(({ worth }) => worth));
    const expected = { 'backlog-worth-3': '3 coins each at first', 'backlog-worth-2': '2 coins each at first', 'backlog-worth-1': '1 coin each at first', 'backlog-needs': 'Need another card first' };
    const { name, ...said } = view.describeStack(round, stack);
    assert.equal(name, `Backlog, ${said.title}, ${said.common}`);
    assert.deepEqual(said, {
      title: `${cards.length} cards`, common: expected[stack.id], coins: `${left} of ${started} left`, coinsInFull: `${left} of ${started} coins left`, top: `Top: Card ${cards[0].id}`,
    });
  }
});

test('FR37.4 a batch has its number and no first card, and Done says what was earned', () => {
  const batch = stacksIn(roundOf(12, 0), 'backlog').at(-1);
  const { name, ...said } = view.describeStack(roundOf(12, 0), batch);
  assert.equal(name, `Backlog, ${said.title}, ${said.common}`);
  assert.deepEqual(said, {
    title: `Batch ${batch.cards[0].batch}`, common: `${batch.cards.length} cards`,
    coins: `${sum(batch.cards.map(({ worth }) => worth))} of ${sum(batch.cards.map(({ worth }) => worth))}`,
    coinsInFull: `${sum(batch.cards.map(({ worth }) => worth))} of ${sum(batch.cards.map(({ worth }) => worth))} coins left`, top: null,
  });
  const round = roundOf(12, 2, 10);
  const [done] = stacksIn(round, 'done');
  const { title, common, coins, coinsInFull, top } = view.describeStack(round, done);
  assert.deepEqual([title, common, top], [`${done.cards.length} cards`, null, null]);
  assert.match(coins, /^[\d.]+ earned$/);
  assert.equal(coinsInFull, coins.replace(' earned', ' coins earned'));
});

test('NFR67 no two stacks on a board sound the same', () => {
  for (const size of [5, 7, 12]) {
    for (const roundIndex of [0, 1, 2]) {
      const round = roundOf(size, roundIndex);
      while (!engine.isRoundOver(round)) {
        const names = listsOf(round).flatMap(({ piles }) => piles).filter(({ stack }) => stack).map(({ stack }) => view.describeStack(round, stack).name);
        assert.deepEqual([...new Set(names)], names);
        engine.endDay(round);
      }
    }
  }
  const waiting = stacksIn(roundOf(12, 0, 6), 'dev', 'ready')[0];
  assert.match(view.describeStack(roundOf(12, 0, 6), waiting).name, /^Dev, Waiting, Batch \d+, \d+ cards$/);
});

test('FR37.6 describing the board changes nothing in the round', () => {
  const round = roundOf(12, 0, 5);
  const before = JSON.stringify(round);
  for (const { piles } of listsOf(round)) for (const { stack } of piles) if (stack) view.describeStack(round, stack);
  assert.equal(JSON.stringify(round), before);
});
