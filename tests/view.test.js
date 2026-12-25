'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');
const view = require('../js/view.js');

const [PUSH, PULL, PULL_WITH_LIMITS] = engine.ROUND_POLICIES;

// A round where every card needs 2 Analysis, 8 Dev and 2 Test, and everyone has 6 capacity.
function makeRound(policy, cardCount) {
  const everyDay = (value) => Object.fromEntries(engine.TEAM.map((person) => (
    [person.id, Array(engine.ROUND_DAYS).fill(value)]
  )));
  return engine.createRound(policy, {
    deck: Array.from({ length: cardCount }, (_, index) => ({ id: index + 1, work: { analysis: 2, dev: 8, test: 2 } })),
    dailyCapacity: everyDay(6),
    hopRolls: everyDay(false),
  });
}

function place(round, id, column, part, ownerId = null) {
  const card = round.cards[id - 1];
  const workLeft = part === 'doing' ? card.work[column] : 0;
  return Object.assign(card, { column, part, workLeft, ownerId, startedDay: 1 });
}

function describeRefusedTake(round, personId, cardId, column) {
  const refusal = engine.takeCard(round, personId, cardId, column);
  assert.equal(refusal.ok, false);
  return view.describeRefusal(round, personId, cardId, refusal);
}

function describeRefusedWork(round, personId, cardId) {
  const refusal = engine.workOn(round, personId, cardId);
  assert.equal(refusal.ok, false);
  return view.describeRefusal(round, personId, cardId, refusal);
}

test('FR1.5 each round is introduced in one or two sentences of its own', () => {
  const game = engine.newGame(1);
  const introductions = engine.ROUND_POLICIES.map((policy, roundIndex) => (
    view.describeIntroduction({ ...game, roundIndex, round: { ...game.round, policy } })
  ));
  assert.deepEqual(introductions.map(({ title }) => title), [
    'Round 1 of 3: Push in batches',
    'Round 2 of 3: Pull',
    'Round 3 of 3: Pull with WIP limits',
  ]);
  for (const { text } of introductions) {
    const sentences = text.match(/[.!?](\s|$)/g).length;
    assert.ok(sentences >= 1 && sentences <= 2, text);
  }
  assert.match(introductions[0].text, /batches of 4/);
  assert.match(introductions[1].text, /no longer move on by themselves/);
  assert.match(introductions[2].text, /Analysis 2, Dev 3 and Test 2/);
});

test('FR4.5 round 3 explains its limits, and the explanation is true of the team', () => {
  const game = engine.newGame(1);
  const reasons = engine.ROUND_POLICIES.map((policy, roundIndex) => (
    view.describeIntroduction({ ...game, roundIndex, round: { ...game.round, policy } }).reason
  ));
  assert.deepEqual(reasons.slice(0, 2), [null, null]);
  assert.match(reasons[2], /one card per specialist, plus one spare/);
  for (const [column, limit] of Object.entries(engine.ROUND_POLICIES[2].limits)) {
    assert.equal(limit, engine.TEAM.filter(({ specialty }) => specialty === column).length + 1);
  }
});

test('FR7.1 every figure on the end screen is explained with the coffee shop', () => {
  const { rows } = view.describeResults([]);
  assert.equal(rows.length, 5);
  for (const { label, explanation } of rows) assert.match(explanation, /^In a coffee shop: /, label);
  assert.equal(new Set(rows.map(({ explanation }) => explanation)).size, 5);
});

test('FR1.2 the screen names the round, and the day out of 10, also when the round is over', () => {
  const game = engine.newGame(1);
  assert.deepEqual(view.describeProgress(game), { round: 'Round 1 of 3: Push in batches', day: 'Day 1 of 10' });
  game.round.day = 11;
  assert.equal(view.describeProgress(game).day, 'Day 10 of 10');
});

test('FR2.1 the board has five columns, and only Analysis and Dev have a ready part', () => {
  const columns = view.describeColumns(makeRound(PULL, 1));
  assert.deepEqual(columns.map(({ name }) => name), ['Backlog', 'Analysis', 'Dev', 'Test', 'Done']);
  assert.deepEqual(
    columns.map(({ parts }) => parts.map((part) => part.id)),
    [[null], ['doing', 'ready'], ['doing', 'ready'], ['doing'], [null]],
  );
});

test('FR2.2 a card shows its work left and who is on it, and both change with work', () => {
  const round = makeRound(PULL, 1);
  const card = place(round, 1, 'dev', 'doing', 'priya');
  const before = view.describeCard(round, card, 'priya');
  assert.deepEqual([before.title, before.work, before.people], ['Card 1', '8 points left', 'Priya']);
  engine.workOn(round, 'tess', 1);
  const after = view.describeCard(round, card, 'priya');
  assert.deepEqual([after.work, after.people], ['5 points left', 'Priya, helped by Tess']);
  card.workLeft = 0.5;
  assert.equal(view.describeCard(round, card, 'priya').work, '0.5 points left');
});

test('FR2.2 a waiting card says what it waits for, and has nobody on it', () => {
  const round = makeRound(PULL, 1);
  const waiting = view.describeCard(round, place(round, 1, 'analysis', 'ready'), 'priya');
  assert.deepEqual([waiting.state, waiting.work, waiting.people], ['ready', 'Drag to Dev', null]);
});

test('FR2.2 FR4.3 in round 1 a waiting card names the cards it waits for, or says nobody is free', () => {
  const round = makeRound({ ...PUSH, batchSize: 4 }, 5);
  const card = place(round, 1, 'analysis', 'ready');
  const waitsFor = () => view.describeCard(round, card, 'amir').work;
  place(round, 5, 'analysis', 'doing', 'tess'); // Another batch does not matter.
  assert.equal(waitsFor(), 'Waits for cards 2, 3 and 4');
  place(round, 2, 'analysis', 'ready');
  place(round, 3, 'analysis', 'doing', 'amir');
  assert.equal(waitsFor(), 'Waits for cards 3 and 4');
  assert.equal(
    describeRefusedWork(round, 'amir', 1).text,
    'Card 1 is waiting for cards 3 and 4 to finish Analysis. A batch moves on together.',
  );
  place(round, 4, 'dev', 'doing', 'sam');
  assert.equal(waitsFor(), 'Waits for card 3');
  place(round, 3, 'analysis', 'ready');
  assert.equal(waitsFor(), 'Waits for someone free');
  assert.equal(
    describeRefusedWork(round, 'amir', 1).text,
    'Card 1 is ready for Dev. It is handed out as soon as someone is free.',
  );
});

test('FR3.1 a person shows their specialty, capacity left, switching time and turn', () => {
  const round = makeRound(PULL, 3);
  assert.deepEqual(view.describePerson(round, 'amir'), {
    name: 'Amir', role: 'Analyst', capacity: '6 of 6 points left', switching: null, turn: 'Not played yet',
  });
  engine.takeCard(round, 'amir', 1, 'analysis');
  engine.takeCard(round, 'amir', 2, 'analysis');
  assert.deepEqual(view.describePerson(round, 'amir'), {
    name: 'Amir', role: 'Analyst', capacity: '5 of 6 points left', switching: 'Switching between 2 cards', turn: 'Can still work',
  });
  round.personDays.amir.capacityLeft = 0;
  assert.equal(view.describePerson(round, 'amir').turn, 'Turn used');
  engine.pass(round, 'amir');
  assert.equal(view.describePerson(round, 'amir').turn, 'Day ended');
});

test('FR3.8 a card the person can work on is marked as their own or as help', () => {
  const round = makeRound(PULL, 2);
  const card = place(round, 1, 'dev', 'doing', 'priya');
  assert.equal(view.describeCard(round, card, 'priya').action, 'Work');
  assert.equal(view.describeCard(round, card, 'sam').action, 'Help');
  assert.equal(view.describeCard(round, round.cards[1], 'sam').action, null);
  engine.pass(round, 'sam');
  assert.equal(view.describeCard(round, card, 'sam').action, null);
  round.policy = PUSH;
  assert.equal(view.describeCard(round, card, 'tess').action, null);
});

test('FR4.5 limits show as a count in round 3 only', () => {
  const round = makeRound(PULL_WITH_LIMITS, 3);
  place(round, 1, 'dev', 'ready');
  place(round, 2, 'dev', 'doing', 'priya');
  assert.deepEqual(
    view.describeColumns(round).map(({ limit }) => limit),
    [null, '0 of 2', '2 of 3', '0 of 2', null],
  );
  place(round, 3, 'dev', 'doing', 'sam');
  assert.deepEqual(view.describeColumns(round).map(({ isFull }) => isFull), [false, false, true, false, false]);
  for (const policy of [PUSH, PULL]) {
    assert.ok(view.describeColumns(makeRound(policy, 3)).every(({ limit, isFull }) => limit === null && !isFull));
  }
});

test('FR4.6 cards show their batch number in round 1 only', () => {
  const batchesIn = (policy) => {
    const round = makeRound(policy, 5);
    return round.cards.map((card) => view.describeCard(round, card, 'amir').batch);
  };
  assert.deepEqual(batchesIn(PUSH), ['Batch 1', 'Batch 1', 'Batch 1', 'Batch 1', 'Batch 2']);
  assert.deepEqual(batchesIn(PULL), [null, null, null, null, null]);
});

test('FR5.3 FR5.4 a full column gives the exact message, the allowed actions and the matching cards', () => {
  const round = makeRound(PULL_WITH_LIMITS, 5);
  place(round, 1, 'dev', 'doing', 'priya');
  place(round, 2, 'dev', 'doing', 'sam');
  place(round, 3, 'dev', 'ready');
  place(round, 4, 'analysis', 'ready');
  const message = describeRefusedTake(round, 'priya', 4, 'dev');
  assert.equal(message.text, 'Dev is full (3 of 3). Choose something else for Priya.');
  assert.deepEqual(message.options, ['Finish a card: Card 1', 'Help someone: Card 2 (Sam)', 'Pass']);
  assert.deepEqual(message.cardIds, [1, 2]);
  for (const cardId of message.cardIds) {
    assert.equal(engine.workOn(structuredClone(round), 'priya', cardId).ok, true);
  }
});

test('FR5.4 with no capacity left, passing is the only thing offered', () => {
  const round = makeRound(PULL_WITH_LIMITS, 5);
  place(round, 1, 'dev', 'doing', 'priya');
  place(round, 2, 'dev', 'doing', 'sam');
  place(round, 3, 'dev', 'ready');
  place(round, 4, 'analysis', 'ready');
  engine.workOn(round, 'priya', 1);
  const message = describeRefusedTake(round, 'priya', 4, 'dev');
  assert.deepEqual([message.options, message.cardIds], [['Pass'], []]);
});

test('FR5.4 nothing is offered to someone whose day has ended', () => {
  const round = makeRound(PULL, 1);
  place(round, 1, 'dev', 'doing', 'priya');
  engine.pass(round, 'priya');
  const message = describeRefusedWork(round, 'priya', 1);
  assert.match(message.text, /^Priya's day has ended/);
  assert.deepEqual([message.options, message.cardIds], [[], []]);
});

test('FR4.1 FR5.4 in round 1 a refused drag or click explains why, and never offers helping', () => {
  const round = makeRound(PUSH, 6);
  engine.startDay(round);
  const drag = describeRefusedTake(round, 'priya', 5, 'analysis');
  assert.equal(drag.text, 'Cards are handed out in this round, so Priya cannot take Card 5.');
  assert.deepEqual([drag.options, drag.cardIds], [['Finish a card: Card 2', 'Pass'], [2]]);
  const click = describeRefusedWork(round, 'priya', 1);
  assert.equal(click.text, 'Card 1 was given to Amir. Nobody can help on it in this round.');
});

test('FR2.3 FR2.4 every other refused move has a message that names the card or the person', () => {
  const round = makeRound(PULL, 4);
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'dev', 'doing', 'sam');
  place(round, 3, 'done', null);
  assert.equal(describeRefusedTake(round, 'priya', 1, 'test').text, 'Card 1 can only move to Dev next.');
  assert.equal(describeRefusedTake(round, 'priya', 2, 'test').text, 'Card 2 still has work left in Dev.');
  assert.equal(describeRefusedTake(round, 'priya', 3, 'test').text, 'Card 3 is already done.');
  assert.equal(describeRefusedTake(round, 'priya', 99, 'test').text, 'That is not a card in this game.');
  assert.equal(describeRefusedWork(round, 'priya', 1).text, 'Card 1 is waiting. Drag it to Dev to take it.');
  assert.equal(describeRefusedWork(round, 'priya', 3).text, 'Card 3 is already done.');
  engine.workOn(round, 'priya', 2);
  assert.equal(describeRefusedWork(round, 'priya', 2).text, 'Priya has no capacity left today.');
  round.day = 11;
  assert.equal(describeRefusedWork(round, 'priya', 2).text, 'This round is over.');
});

test('FR3.8 FR3.5 an allowed move says what happened and what it cost', () => {
  const round = makeRound(PULL, 3);
  const take = (cardId) => view.describeTake('amir', cardId, 'analysis', engine.takeCard(round, 'amir', cardId, 'analysis'));
  assert.equal(take(1), 'Amir took Card 1 into Analysis.');
  assert.equal(take(2), 'Amir took Card 2 into Analysis. Switching between cards cost 1 point.');
  const work = (personId, cardId) => view.describeWork(round, personId, cardId, engine.workOn(round, personId, cardId));
  assert.equal(work('amir', 1), 'Amir spent 2 points on Card 1. It is ready: drag it to Dev to go on.');
  place(round, 3, 'dev', 'doing', 'priya');
  assert.equal(work('priya', 3), 'Priya spent 6 points on Card 3. It has 2 points left.');
  place(round, 3, 'test', 'doing', 'tess');
  assert.equal(work('tess', 3), 'Tess spent 2 points on Card 3. It is done.');
});

test('FR4.2 in round 1 the message says which card a person was given next', () => {
  const round = makeRound(PUSH, 6);
  engine.startDay(round);
  const result = engine.workOn(round, 'amir', 1);
  assert.equal(
    view.describeWork(round, 'amir', 1, result),
    'Amir spent 2 points on Card 1. It is ready for Dev. Amir was given Card 5.',
  );
});

test('FR4.3 in round 1 the message says when finishing a card moved its whole batch on', () => {
  const round = makeRound(PUSH, 2);
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'analysis', 'doing', 'amir');
  assert.equal(describeRefusedWork(round, 'priya', 1).text, 'Card 1 is waiting for card 2 to finish Analysis. A batch moves on together.');
  const result = engine.workOn(round, 'amir', 2);
  assert.equal(
    view.describeWork(round, 'amir', 2, result),
    'Amir spent 2 points on Card 2. It moved on to Dev, with Sam.',
  );
});

test('FR7.1 FR7.2 FR7.3 the end screen compares the three rounds, in words where there is no figure', () => {
  const { rounds, rows } = view.describeResults([
    { delivered: 8, averageCycleTime: 6.375, unfinished: 7, averageAge: 1, percentBusy: 100 },
    { delivered: 1, averageCycleTime: 1, unfinished: 0, averageAge: null, percentBusy: 96.4 },
    { delivered: 0, averageCycleTime: null, unfinished: 3, averageAge: 1.5, percentBusy: 95.5 },
  ]);
  assert.deepEqual(rounds, ['Round 1: Push in batches', 'Round 2: Pull', 'Round 3: Pull with WIP limits']);
  assert.deepEqual(rows.map(({ label, values }) => [label, ...values]), [
    ['Cards delivered', '8', '1', '0'],
    ['Average cycle time', '6.4 days', '1 day', 'No card finished'],
    ['Percent busy', '100%', '96%', '96%'],
    ['Started but not finished', '7 cards', '0 cards', '3 cards'],
    ['Average age of unfinished cards', '1 day', 'None left', '1.5 days'],
  ]);
});

test('FR1.2 the end of a day and of a round are announced', () => {
  const game = engine.newGame(1);
  engine.startDay(game.round);
  assert.match(view.describeDay(game), /^Day 1 begins\./);
  while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
  const { delivered, unfinished } = game.results[0];
  assert.equal(
    view.describeDay(game),
    `Round 1 is over: ${delivered} cards done, ${unfinished} started but not finished.`,
  );
});

test('FR3.9 ending the day warns about points that people already played could still use', () => {
  const round = makeRound(PULL, 3);
  assert.equal(view.describeUnusedPoints(round), null); // Nobody is played, so everyone plays automatically.
  engine.takeCard(round, 'amir', 1, 'analysis');
  engine.takeCard(round, 'sam', 2, 'analysis');
  engine.workOn(round, 'sam', 2);
  assert.equal(
    view.describeUnusedPoints(round),
    'Amir still has 6 points and Sam still has 2 points. Unused points are lost when the day ends.',
  );
  engine.pass(round, 'sam');
  assert.equal(
    view.describeUnusedPoints(round),
    'Amir still has 6 points. Unused points are lost when the day ends.',
  );
  engine.pass(round, 'amir');
  assert.equal(view.describeUnusedPoints(round), null);
});

test('FR2.2 once the round is over, a waiting card no longer asks to be dragged', () => {
  const round = makeRound(PULL, 1);
  const card = place(round, 1, 'dev', 'ready');
  round.day = engine.ROUND_DAYS + 1;
  assert.equal(view.describeCard(round, card, 'priya').work, 'Waiting for Test');
});

test('FR3.11 the simulation goes from off to fast in four speeds, each quicker than the last', () => {
  const [off, ...speeds] = view.SIMULATION_SPEEDS;
  assert.deepEqual(off, { name: 'Off', secondsPerAction: null });
  assert.deepEqual(speeds.map(({ name }) => name), ['Slow', 'Steady', 'Quick', 'Fast']);
  const pauses = speeds.map(({ secondsPerAction }) => secondsPerAction);
  assert.ok(pauses.every((seconds, index) => seconds > 0 && (index === 0 || seconds < pauses[index - 1])));
});

test('FR3.12 the simulation shows whose turn it is, and the work taken off a card', () => {
  assert.equal(view.describePersonName('amir', { isActing: true }), 'Amir\'s turn');
  assert.equal(view.describePersonName('amir', { isPlaying: true }), 'Playing as Amir');
  assert.equal(view.describePersonName('amir', {}), 'Amir');
  assert.equal(view.describeHit({ type: 'work', result: { workDone: 2.5, finished: false } }), '\u22122.5');
  assert.equal(view.describeHit({ type: 'work', result: { workDone: 3, finished: true } }), '\u22123 \u2713');
  assert.equal(view.describeHit({ type: 'take', result: {} }), null);
});

test('FR3.12 every kind of automatic action has its own message', () => {
  const round = makeRound(PULL, 2);
  assert.equal(view.describeAction(round, engine.nextAutomaticAction(round)), 'Amir took Card 1 into Analysis.');
  assert.match(view.describeAction(round, engine.nextAutomaticAction(round)), /^Amir spent 2 points on Card 1\./);
  assert.equal(view.describeAction(round, { personId: 'tess', type: 'pass' }), 'Tess\'s day has ended.');
});
