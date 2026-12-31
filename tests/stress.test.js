'use strict';

// Mistakes that people make because they are stressed. (FR26, FR27)
// Most tests use a small board made by hand, so that each mistake can be worked out by hand.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engine = require('../js/engine.js');
const view = require('../js/view.js');

const [PUSH, PULL] = engine.ROUND_POLICIES;
const PUSH_ONE_BY_ONE = { ...PUSH, batchSize: 1 };
const URGENT = engine.URGENT_CARD_ID;
const SEEDS = Array.from({ length: 200 }, (_, index) => index + 1);

function finishRound(game) {
  engine.startDay(game.round);
  while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
}

// ---- Which cards are sensitive ----

const sensitiveIds = (cards) => cards.filter(({ isSensitive }) => isSensitive).map(({ id }) => id);

test('FR26.1 every deck has exactly 10 sensitive cards, two in each fifth, and none with a planned defect', () => {
  const seen = new Set();
  for (const seed of SEEDS) {
    const { deck } = engine.drawSetup(seed);
    const ids = sensitiveIds(deck);
    assert.deepEqual(ids.map((id) => Math.ceil(id / 5)), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5], `Seed ${seed}`);
    assert.ok(deck.every(({ isSensitive, hasDefect }) => !(isSensitive && hasDefect)), `Seed ${seed}`);
    for (const id of ids) seen.add(id);
  }
  assert.equal(seen.size, 24); // Any card can be one of them.
});

test('FR26.1 NFR40 the same seed gives the same sensitive cards, also in all three rounds', () => {
  assert.deepEqual(engine.drawSetup(7), engine.drawSetup(7));
  assert.notDeepEqual(sensitiveIds(engine.drawSetup(7).deck), sensitiveIds(engine.drawSetup(8).deck));
  const game = engine.newGame(7);
  const seen = [];
  do {
    seen.push(sensitiveIds([...game.round.cards, game.round.urgentCard]));
    finishRound(game);
  } while (engine.startNextRound(game).ok);
  assert.ok(seen[0].length >= 10);
  assert.deepEqual(seen, [seen[0], seen[0], seen[0]]);
});

test('FR26.1 the urgent card is sensitive in about half of the games in which it has no planned defect', () => {
  const urgentCards = SEEDS.map((seed) => engine.drawSetup(seed).urgentCard).filter(({ hasDefect }) => !hasDefect);
  const share = sensitiveIds(urgentCards).length / urgentCards.length;
  assert.ok(share >= 0.4 && share <= 0.6, `${share} of ${urgentCards.length} games`);
});

test('NFR43 with stress or all trouble switched off no card is sensitive, in any round, and nothing else in the setup changes', () => {
  for (const options of [{ stressIsOn: false }, { troubleIsOn: false }]) {
    const game = engine.newGame(7, options);
    do {
      assert.equal(game.round.stressIsOn, false);
      assert.deepEqual(sensitiveIds([...game.round.cards, game.round.urgentCard]), []);
      finishRound(game);
    } while (engine.startNextRound(game).ok);
    assert.deepEqual(game.results.map(({ stressDefectsMade }) => stressDefectsMade), [0, 0, 0]);
  }
  const withoutStress = ({ stressIsOn, deck, urgentCard, ...setup }) => (
    { ...setup, cards: [...deck, urgentCard].map(({ isSensitive, ...card }) => card) }
  );
  for (const seed of SEEDS) {
    const [on, off] = [true, false].map((stressIsOn) => engine.drawSetup(seed, { stressIsOn, dayCount: 12 }));
    assert.deepEqual(withoutStress(on), withoutStress(off));
  }
});

// ---- Boards made by hand ----

function forEveryDay(value) {
  return Object.fromEntries(engine.TEAM.map(({ id }) => [id, Array(engine.ROUND_DAYS).fill(value)]));
}

// Each card is written as { dev: points, sensitive: true, defect: true, problem: column }.
function makeRound(policy, cards, { capacity = 10, ...setup } = {}) {
  return engine.createRound(policy, {
    deck: cards.map(({ dev = 4, sensitive = false, defect = false, problem }, index) => ({
      id: index + 1,
      work: { analysis: 2, dev, test: 2 },
      problem: problem ? { column: problem, textNumber: 1 } : null,
      hasDefect: defect,
      isSensitive: sensitive,
    })),
    dailyCapacity: forEveryDay(capacity),
    hopRolls: forEveryDay(false),
    ...setup,
  });
}

function place(round, id, column, part, fields = {}) {
  const card = engine.findCard(round, id);
  const workLeft = part === 'doing' ? card.work[column] : 0;
  return Object.assign(card, { column, part, workLeft, startedDay: 1 }, fields);
}

// A round in which people choose, with every card waiting for Dev. Card 1 is the one that matters.
function makeDevRound(cards, options) {
  const round = makeRound(PULL, cards, options);
  for (const { id } of round.cards) place(round, id, 'analysis', 'ready');
  return round;
}

function take(round, personId, ...ids) {
  for (const id of ids) {
    const { column } = engine.findCard(round, id);
    assert.equal(engine.takeCard(round, personId, id, engine.nextColumn(column)).ok, true);
  }
}

function work(round, personId, id) {
  const result = engine.workOn(round, personId, id);
  assert.equal(result.ok, true, `${personId} works on card ${id}: ${result.reason}`);
  return result;
}

// Nobody does anything more today.
function endQuietly(round) {
  for (const { id } of engine.TEAM) if (engine.canPass(round, id)) engine.pass(round, id);
  engine.endDay(round);
}

const hiddenDefect = (isFromStress) => ({ state: 'hidden', cost: null, pointsLeft: null, capacitySpent: 0, isFromStress });

// Who the card remembers, and whether finishing Dev gave it a defect.
function assertBuilt(card, stressedBuilders, defect) {
  assert.deepEqual([card.column, card.part], ['dev', 'ready']);
  assert.deepEqual(card.stressedBuilders, stressedBuilders);
  assert.deepEqual(card.defect, defect);
}

// ---- When stress turns into a defect ----

test('FR26.2 someone who held only this card all day makes no mistake in it', () => {
  const round = makeDevRound([{ sensitive: true }]);
  take(round, 'sam', 1);
  work(round, 'sam', 1);
  assertBuilt(engine.findCard(round, 1), [], null);
});

test('FR26.2 FR26.3 someone who finished another card first the same day does make one, with only this card left', () => {
  const round = makeDevRound([{ sensitive: true }, {}]);
  take(round, 'sam', 1, 2);
  work(round, 'sam', 2);
  assert.deepEqual(engine.cardsInProgress(round, 'sam').map(({ id }) => id), [1]);
  work(round, 'sam', 1);
  assertBuilt(engine.findCard(round, 1), ['sam'], hiddenDefect(true));
});

test('FR26.2 yesterday\'s stressed face in the morning does not count', () => {
  const round = makeDevRound([{ sensitive: true }, {}, {}]);
  take(round, 'sam', 2, 3);
  for (const id of [2, 3]) work(round, 'sam', id);
  endQuietly(round);
  assert.equal(view.describeMood(round, 'sam').mood, 'stressed');
  take(round, 'sam', 1);
  work(round, 'sam', 1);
  assertBuilt(engine.findCard(round, 1), [], null);
});

test('FR26.2 half the work done calmly and the rest the next day while switching gives a mistake', () => {
  const round = makeDevRound([{ dev: 8, sensitive: true }, {}], { capacity: 5 });
  const card = engine.findCard(round, 1);
  take(round, 'sam', 1);
  work(round, 'sam', 1);
  endQuietly(round);
  assert.deepEqual([card.workLeft, card.stressedBuilders, card.defect], [3, [], null]);
  take(round, 'sam', 2);
  work(round, 'sam', 1);
  assertBuilt(card, ['sam'], hiddenDefect(true));
});

test('FR26.2 someone stressed on the first day only is still remembered when Dev is finished the next day', () => {
  const round = makeDevRound([{ dev: 8, sensitive: true }, {}], { capacity: 6 });
  const card = engine.findCard(round, 1);
  take(round, 'sam', 1, 2);
  work(round, 'sam', 1);
  assert.deepEqual([card.workLeft, card.stressedBuilders, card.defect], [3, ['sam'], null]); // Nothing before Dev is finished.
  place(round, 2, 'done', null, { ownerId: null, doneDay: 1 });
  endQuietly(round);
  work(round, 'sam', 1);
  assertBuilt(card, ['sam'], hiddenDefect(true));
});

test('FR26.2 taking two more cards after this one is finished comes too late to spoil it', () => {
  const round = makeDevRound([{ sensitive: true }, {}, {}]);
  take(round, 'sam', 1);
  work(round, 'sam', 1);
  take(round, 'sam', 2, 3);
  work(round, 'sam', 2);
  assertBuilt(engine.findCard(round, 1), [], null);
});

test('FR26.2 a helper who is switching makes the mistake, and is the one who is remembered', () => {
  const round = makeDevRound([{ dev: 8, sensitive: true }, {}, {}], { capacity: 5 });
  take(round, 'sam', 1);
  work(round, 'sam', 1);
  take(round, 'priya', 2, 3);
  work(round, 'priya', 1);
  assertBuilt(engine.findCard(round, 1), ['priya'], hiddenDefect(true));
});

test('FR26.2 FR27.1 everyone who was stressed is remembered once, in the order in which they first worked on it', () => {
  const round = makeDevRound([{ dev: 20, sensitive: true }, {}, {}, {}], { capacity: 6 });
  take(round, 'sam', 1, 2);
  take(round, 'priya', 3, 4);
  for (const personId of ['sam', 'priya']) work(round, personId, 1);
  endQuietly(round);
  for (const personId of ['priya', 'sam']) work(round, personId, 1);
  assertBuilt(engine.findCard(round, 1), ['sam', 'priya'], hiddenDefect(true));
});

test('FR26.2 someone stressed who only clears a problem, or does the Analysis or the Test, makes no mistake', () => {
  const round = makeDevRound([{ sensitive: true, problem: 'dev' }, {}, {}, {}, {}], { capacity: 12 });
  const card = engine.findCard(round, 1);
  Object.assign(card, { column: 'backlog', part: null });
  for (const id of [4, 5]) place(round, id, 'backlog', null);
  take(round, 'amir', 1, 4);
  work(round, 'amir', 1); // Analysis, while switching.
  take(round, 'sam', 1);
  assert.equal(work(round, 'sam', 1).problemAppeared, true);
  take(round, 'priya', 2, 3);
  assert.equal(work(round, 'priya', 1).kind, 'clear');
  work(round, 'sam', 1);
  assertBuilt(card, [], null);
  take(round, 'tess', 5, 1);
  work(round, 'tess', 1); // Test, while switching.
  assert.deepEqual([card.column, card.defect, card.stressedBuilders], ['done', null, []]);
});

test('FR26.1 FR26.2 a card that is not sensitive gets no mistake, whoever works on it', () => {
  const round = makeDevRound([{}, {}]);
  take(round, 'sam', 1, 2);
  work(round, 'sam', 1);
  assertBuilt(engine.findCard(round, 1), ['sam'], null);
});

test('FR26.3 a planned defect stays the only one, and stays planned, also in a card that is sensitive', () => {
  const round = makeDevRound([{ defect: true, sensitive: true }, {}]);
  take(round, 'sam', 1, 2);
  work(round, 'sam', 1);
  assertBuilt(engine.findCard(round, 1), ['sam'], hiddenDefect(false));
  const { stressDefectsMade } = engine.summariseRound(round);
  assert.equal(stressDefectsMade, 0);
});

test('FR26.2 a card that a helper takes over keeps everyone it remembers', () => {
  const round = makeDevRound([{ dev: 8, sensitive: true }, {}, {}], { capacity: 6 });
  const card = engine.findCard(round, 1);
  take(round, 'sam', 1);
  take(round, 'priya', 2, 3);
  work(round, 'priya', 1);
  endQuietly(round);
  assert.deepEqual([card.isTakenOver, card.ownerId, card.stressedBuilders], [true, 'priya', ['priya']]);
  work(round, 'sam', 1); // Sam is calm today.
  assertBuilt(card, ['priya'], hiddenDefect(true));
});

test('FR26.2 a card that goes back untouched remembers nobody', () => {
  const round = makeDevRound([{ sensitive: true }, {}]);
  const card = engine.findCard(round, 1);
  take(round, 'sam', 1, 2);
  work(round, 'sam', 2);
  endQuietly(round);
  assert.deepEqual([card.column, card.part, card.stressedBuilders], ['analysis', 'ready', []]);
  take(round, 'priya', 1);
  work(round, 'priya', 1);
  assertBuilt(card, [], null);
});

test('FR26.2 in Round 1 an urgent request can spoil itself and the other card of whoever has to take it', () => {
  const urgentCard = { id: URGENT, isUrgent: true, worth: 6, work: { analysis: 2, dev: 4, test: 2 }, isSensitive: true };
  const round = makeRound(PUSH_ONE_BY_ONE, [{ sensitive: true }, {}], { capacity: 20, urgentCard });
  place(round, 1, 'dev', 'doing', { ownerId: 'priya', builderId: 'priya' });
  place(round, 2, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam' });
  round.day = engine.NUMBERS.urgentDay;
  engine.startDay(round);
  assert.equal(work(round, 'amir', URGENT).urgentHolderId, 'priya');
  for (const id of [URGENT, 1]) {
    work(round, 'priya', id);
    const { stressedBuilders, defect } = engine.findCard(round, id);
    assert.deepEqual([stressedBuilders, defect], [['priya'], hiddenDefect(true)]);
  }
});

// Sam works on card 1 while switching, Tess tests it the next day, and Sam fixes it. Says how it went at every step.
function playDefect(policy, card) {
  const round = makeRound(policy, [card, {}], { capacity: 20 });
  for (const id of [1, 2]) place(round, id, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam' });
  const describe = (result) => {
    const { column, part, ownerId, doneDay, defect: { isFromStress, ...defect } } = engine.findCard(round, 1);
    return structuredClone({ result, column, part, ownerId, doneDay, defect, wasFromStress: isFromStress });
  };
  round.day = 2;
  engine.startDay(round); // Sam pays for the second card.
  const steps = [describe(work(round, 'sam', 1)), describe(work(round, 'sam', 2))];
  endQuietly(round);
  if (policy.assignment !== 'push') take(round, 'tess', 1);
  steps.push(describe(work(round, 'tess', 1)), describe(work(round, 'sam', 1)));
  return steps.map(({ wasFromStress, ...step }) => {
    assert.equal(wasFromStress, Boolean(card.sensitive));
    return step;
  });
}

test('FR26.4 FR26.5 a mistake from stress is found, costs and is fixed exactly like a planned one, under every policy', () => {
  for (const policy of [PUSH_ONE_BY_ONE, ...engine.ROUND_POLICIES.slice(1)]) {
    const [stress, planned] = [{ sensitive: true }, { defect: true }].map((card) => playDefect(policy, card));
    assert.deepEqual(stress, planned);
    assert.deepEqual(stress.map(({ defect: { state, cost } }) => [state, cost]), [['hidden', null], ['hidden', null], ['found', 3], ['fixed', 3]]);
    assert.equal(stress[3].column, 'done');
  }
});

// ---- One point left in the morning ----

// Priya holds eight cards that are all blocked, and a ninth is waiting for a developer.
function makeFullHands(options) {
  const round = makeRound(PUSH_ONE_BY_ONE, [...Array(8).fill({ problem: 'dev' }), { dev: 1 }, {}], { capacity: 6, ...options });
  for (let id = 1; id <= 8; id += 1) {
    const card = place(round, id, 'dev', 'doing', { ownerId: 'priya', builderId: 'priya', workLeft: 2 });
    Object.assign(card.problem, { state: 'open', appearedDay: 1 });
  }
  place(round, 9, 'analysis', 'ready');
  place(round, 10, 'dev', 'doing', { ownerId: 'sam', builderId: 'sam' });
  round.day = 2;
  engine.startDay(round);
  assert.equal(engine.cardsInProgress(round, 'priya').length, 9);
  return round;
}

test('NFR44 someone who holds 8 cards and is handed a ninth in the morning starts with 1 point, and can finish something', () => {
  const round = makeFullHands();
  assert.deepEqual(engine.TEAM.map(({ id }) => round.personDays[id].capacityLeft), [6, 1, 6, 6]); // Nobody else gets a point.
  assert.equal(work(round, 'priya', 9).finished, true);
  assert.equal(round.personDays.priya.capacityLeft, 0);
});

test('NFR40 NFR44 in every round someone who holds 8 cards starts the day with 1 point', () => {
  for (const policy of engine.ROUND_POLICIES) {
    const round = makeRound(policy, Array(8).fill({}), { capacity: 6 });
    for (let id = 1; id <= 8; id += 1) place(round, id, 'dev', 'doing', { ownerId: 'priya', builderId: 'priya' });
    engine.startDay(round);
    assert.equal(round.personDays.priya.capacityLeft, 1);
  }
});

test('NFR43 NFR44 with stress switched off that point is not given', () => {
  const round = makeFullHands({ stressIsOn: false });
  assert.equal(round.personDays.priya.capacityLeft, 0);
  assert.equal(engine.workOn(round, 'priya', 9).reason, 'no-capacity');
});

// ---- The counts of a round ----

// Gives a card a defect that testing has found, fixed or not yet seen.
function giveDefect(round, id, state, isFromStress = true) {
  engine.findCard(round, id).defect = { ...hiddenDefect(isFromStress), state, cost: state === 'hidden' ? null : 3 };
}

const countsOf = (round) => {
  const { stressDefectsMade, stressDefectsFound, defectsFound } = engine.summariseRound(round);
  return [stressDefectsMade, stressDefectsFound, defectsFound];
};

test('FR27.2 the counts of a round are the mistakes made under stress, and those that testing found, fixed or not', () => {
  const round = makeRound(PULL, Array(6).fill({}));
  assert.deepEqual(countsOf(round), [0, 0, 0]);
  giveDefect(round, 1, 'hidden');
  assert.deepEqual(countsOf(round), [1, 0, 0]);
  giveDefect(round, 2, 'found');
  giveDefect(round, 3, 'fixed');
  giveDefect(round, 4, 'found', false); // Planned ones are only among all that were found.
  giveDefect(round, 5, 'hidden', false);
  assert.deepEqual(countsOf(round), [3, 2, 3]);
});

test('FR27.3 a card that left the board still counts, as found only if testing had found it, and not at all before Dev is finished', () => {
  const round = makeRound(PULL, [{}, {}, { sensitive: true }], { unwantedIds: [1, 2, 3] });
  place(round, 1, 'dev', 'ready');
  giveDefect(round, 1, 'hidden');
  place(round, 2, 'test', 'doing');
  giveDefect(round, 2, 'found');
  place(round, 3, 'dev', 'doing', { workLeft: 1, stressedBuilders: ['sam'] });
  assert.deepEqual(countsOf(round), [2, 1, 1]);
  round.day = engine.NUMBERS.planChangeDay;
  engine.startDay(round);
  assert.deepEqual([round.cards.length, round.droppedCards.length], [0, 3]);
  assert.deepEqual(countsOf(round), [2, 1, 1]);
});

// The rule worked out again from what the board shows: each time someone does Dev work, how did they look just before?
function predictMistakes(round) {
  const stressedOn = new Set();
  const made = new Set();
  const found = new Set();
  engine.startDay(round);
  while (!engine.isRoundOver(round)) {
    const inDev = new Set(round.cards.filter(({ column }) => column === 'dev').map(({ id }) => id));
    const isStressed = Object.fromEntries(engine.TEAM.map(({ id }) => [id, /^Switching/.test(view.describeMood(round, id).words)]));
    const action = engine.nextAutomaticAction(round);
    if (!action) {
      engine.endDay(round);
    } else if (action.type === 'work' && action.result.kind === 'work') {
      const card = engine.findCard(round, action.cardId);
      if (inDev.has(card.id) && isStressed[action.personId]) stressedOn.add(card.id);
      if (inDev.has(card.id) && action.result.finished && card.isSensitive && stressedOn.has(card.id)) made.add(card.id);
      if (action.result.defectFound && made.has(card.id)) found.add(card.id);
    }
  }
  return { made, found };
}

test('FR26.2 FR26.5 FR27.2 in 40 whole games every mistake follows from who looked stressed, in every round', () => {
  for (const policy of engine.ROUND_POLICIES) {
    let total = 0;
    for (const seed of SEEDS.slice(0, 40)) {
      const setup = engine.drawSetup(seed);
      // The urgent card can have a planned defect too, and then its being sensitive means nothing.
      if (setup.urgentCard.hasDefect) setup.urgentCard.isSensitive = false;
      const round = engine.createRound(policy, setup);
      const { made, found } = predictMistakes(round);
      assert.deepEqual(countsOf(round).slice(0, 2), [made.size, found.size], `Seed ${seed}`);
      total += made.size;
    }
    assert.ok(total > 0);
  }
});

// ---- What the screens say ----

// Tess tests card 1 on day 4. Sam took it into Dev, and Dev was finished on day 1.
function describeFinding(stressedBuilders, { policy = PULL, isFromStress = true } = {}) {
  const round = makeRound(policy, [{}]);
  place(round, 1, 'test', 'doing', { ownerId: 'tess', builderId: 'sam', devFinishedDay: 1, stressedBuilders });
  giveDefect(round, 1, 'hidden', isFromStress);
  round.day = 4;
  engine.startDay(round);
  return view.describeWork(round, 'tess', 1, work(round, 'tess', 1));
}

test('FR27.1 when testing finds a mistake from stress, the message names everyone who was stressed, and a helper alone', () => {
  const messageWith = (sentence) => 'Tess found a defect in Card 1. Sam took it into Dev. '
    + `${sentence}Dev was finished 3 days ago. Fixing it takes 5 points.`;
  for (const [stressed, sentence] of [
    [['sam'], 'Sam was stressed while working on it. '],
    [['priya'], 'Priya was stressed while working on it. '],
    [['sam', 'priya'], 'Sam and Priya were stressed while working on it. '],
    [['sam', 'priya', 'amir'], 'Sam, Priya and Amir were stressed while working on it. '],
    [['sam', 'priya', 'amir', 'tess'], 'Sam, Priya, Amir and Tess were stressed while working on it. '],
  ]) {
    assert.equal(describeFinding(stressed), messageWith(sentence));
  }
});

test('FR27.1 the message for a planned defect does not mention stress, also when someone stressed worked on the card', () => {
  assert.equal(
    describeFinding(['sam', 'priya'], { isFromStress: false }),
    'Tess found a defect in Card 1. Sam took it into Dev. Dev was finished 3 days ago. Fixing it takes 5 points.',
  );
});

test('FR27.1 in Round 1 the sentence comes before who gets the card back', () => {
  assert.equal(
    describeFinding(['sam'], { policy: PUSH }),
    'Tess found a defect in Card 1. Sam did the Dev work on it. Sam was stressed while working on it. '
      + 'Dev was finished 3 days ago. Fixing it takes 5 points. Card 1 is back with Sam.',
  );
});

test('FR27.2 the new row comes just below the stressed days, with its own words and one kind of value for each case', () => {
  const results = [[3, 1], [1, 1], [2, 0], [0, 0]].map(([stressDefectsMade, stressDefectsFound]) => (
    { ...engine.summariseRound(makeRound(PULL, [])), stressDefectsMade, stressDefectsFound }
  ));
  const { rows } = view.describeResults(results, engine.newGame(1).round);
  const index = rows.findIndex(({ label }) => label === 'Mistakes made under stress');
  assert.deepEqual([rows.length, rows[index - 1] && rows[index - 1].label], [11, 'Stressed days']);
  assert.deepEqual(rows[index], {
    label: 'Mistakes made under stress',
    hint: 'Found means that testing saw it. Fewer is better',
    explanation: 'In a coffee shop: wrong drinks made in a rush. The ones nobody tasted are still on their way to a customer.',
    values: ['3 cards (1 found)', '1 card (1 found)', '2 cards (none found)', 'None'],
  });
});

// Everything the board says about the cards and the people, for each of them as the one being played.
function describeBoard(round) {
  return structuredClone({
    columns: view.describeColumns(round).map(({ parts, ...column }) => ({ ...column, parts: parts.map(({ cards }) => cards.map(({ id }) => id)) })),
    cards: engine.TEAM.map(({ id }) => round.cards.map((card) => view.describeCard(round, card, id))),
    people: engine.TEAM.map(({ id }) => view.describePerson(round, id)),
    losses: view.describeLosses(round),
    unusedPoints: view.describeUnusedPoints(round),
  });
}

test('FR27.4 a sensitive card, and one with a hidden mistake, look exactly like an ordinary card at every step', () => {
  const playThrough = (card) => {
    const round = makeDevRound([{ dev: 8, ...card }, {}], { capacity: 9 });
    const seen = [describeBoard(round)];
    const see = (text) => seen.push([text, describeBoard(round)]);
    take(round, 'sam', 1, 2);
    see('taken');
    for (const [personId, id] of [['sam', 1], ['sam', 2]]) {
      const result = engine.workOn(round, personId, id);
      see([result.ok && view.describeWork(round, personId, id, result), view.describeHit({ type: 'work', result })]);
    }
    see(view.describeRefusal(round, 'sam', 1, engine.takeCard(round, 'sam', 1, 'test')));
    engine.takeCard(round, 'amir', 1, 'test');
    see('in Test');
    engine.workOn(round, 'priya', 2);
    endQuietly(round);
    see(view.describeDay({ roundIndex: 1, round, results: [] }));
    return { seen, defect: engine.findCard(round, 1).defect };
  };
  const [ordinary, spoiled] = [{}, { sensitive: true }].map(playThrough);
  assert.deepEqual([ordinary.defect, spoiled.defect], [null, hiddenDefect(true)]);
  assert.deepEqual(spoiled.seen, ordinary.seen);
});

test('FR27.4 in 20 whole games every screen is the same as without mistakes from stress, until testing finds the first', () => {
  let timesFound = 0;
  for (const seed of SEEDS.slice(0, 20)) {
    const rounds = [true, false].map((stressIsOn) => (
      engine.createRound(engine.ROUND_POLICIES[seed % 3], engine.drawSetup(seed, { stressIsOn }))
    ));
    for (const round of rounds) engine.startDay(round);
    while (!engine.isRoundOver(rounds[0])) {
      const actions = rounds.map((round) => engine.nextAutomaticAction(round));
      if (engine.summariseRound(rounds[0]).stressDefectsFound > 0) {
        timesFound += 1;
        break;
      }
      const [seen, expected] = rounds.map((round, index) => {
        if (!actions[index]) engine.endDay(round);
        return [actions[index] && view.describeAction(round, actions[index]), describeBoard(round)];
      });
      assert.deepEqual(seen, expected, `Seed ${seed}`);
    }
  }
  assert.ok(timesFound > 5, `${timesFound} times`);
});

test('FR27.4 the page never reads what the game knows about stress, and the words never ask whether a card is sensitive', () => {
  const read = (file) => fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
  assert.doesNotMatch(read('page.js') + read('screens.js'), /isSensitive|stressedBuilders|isFromStress|stressDefects/);
  assert.doesNotMatch(read('view.js'), /isSensitive/);
});
