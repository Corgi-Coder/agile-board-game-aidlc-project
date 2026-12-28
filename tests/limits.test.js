'use strict';

// The team chooses its own limits, guesses what will happen, and tries other limits afterwards. (FR28 to FR32)

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');
const view = require('../js/view.js');

const [PUSH, PULL, PULL_WITH_LIMITS] = engine.ROUND_POLICIES;
const SEEDS = Array.from({ length: 200 }, (_, index) => index + 1);
const limitsOf = (analysis, dev, testing) => ({ analysis, dev, test: testing });
const LIMITS = limitsOf(1, 4, 2);

// A game that waits for the start of a round with this policy. Without results, no guess is needed.
function waitingGame(policy = PULL_WITH_LIMITS, { seed = 1, results = [], ...fields } = {}) {
  const round = engine.createRound(policy, engine.drawSetup(seed));
  return { ...engine.newGame(seed), roundIndex: engine.ROUND_POLICIES.indexOf(policy), results, round, ...fields };
}

const EARLIER_RESULT = { value: 2180, delivered: 10 };

function startedRound(limits = LIMITS) {
  const game = waitingGame();
  assert.deepEqual(engine.startRound(game, { limits }), { ok: true });
  return game.round;
}

function finishRound(game) {
  while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
}

// A whole game by itself. The team's choices are by round, starting with the first.
function playGame(seed, choices) {
  const game = engine.newGame(seed);
  choices.forEach((choice, index) => {
    if (index > 0) assert.deepEqual(engine.startNextRound(game), { ok: true });
    assert.deepEqual(engine.startRound(game, choice), { ok: true });
    finishRound(game);
  });
  return game;
}

// One finished game for many tests, played when the first of them needs it.
let finishedGame = null;

function playedGame() {
  finishedGame = finishedGame || playGame(3, [{}, { guess: 'more' }, { limits: LIMITS, guess: 'same' }]);
  return finishedGame;
}

// Nothing about the game or the round is different after a refusal.
function assertRefused(game, choice, refusal) {
  const before = structuredClone(game);
  assert.deepEqual(engine.startRound(game, choice), { ok: false, ...refusal });
  assert.deepEqual(game, before);
}

// ---- Starting a round ----

test('FR28.3 a round with limits does not start until all three are chosen, and says which are missing, in column order', () => {
  const game = waitingGame();
  for (const [limits, columns] of [
    [undefined, ['analysis', 'dev', 'test']],
    [null, ['analysis', 'dev', 'test']],
    [limitsOf(null, null, null), ['analysis', 'dev', 'test']],
    [limitsOf(2, null, null), ['dev', 'test']],
    [{ test: 2, dev: 3 }, ['analysis']],
  ]) assertRefused(game, { limits }, { reason: 'limits-missing', columns });
  assertRefused(game, undefined, { reason: 'limits-missing', columns: ['analysis', 'dev', 'test'] });
});

test('FR28.1 BR20.3 as the choice of the team, only whole numbers from 1 to 6 count', () => {
  const game = waitingGame();
  for (const wrong of [0, 7, -1, 2.5, 99, NaN, Infinity, '2', true]) {
    assertRefused(game, { limits: limitsOf(2, wrong, 2) }, { reason: 'limits-missing', columns: ['dev'] });
  }
  for (const right of [1, 2, 3, 4, 5, 6]) assert.equal(startedRound(limitsOf(right, right, right)).policy.limits.test, right);
});

test('FR30.2 a round after another one does not start without a guess, and the limits come first', () => {
  const second = waitingGame(PULL, { results: [EARLIER_RESULT] });
  for (const guess of [undefined, null, '', 'right', 0]) assertRefused(second, { guess }, { reason: 'guess-missing' });
  const third = waitingGame(PULL_WITH_LIMITS, { results: [EARLIER_RESULT, EARLIER_RESULT] });
  assertRefused(third, {}, { reason: 'limits-missing', columns: ['analysis', 'dev', 'test'] });
  assertRefused(third, { limits: LIMITS }, { reason: 'guess-missing' });
  for (const game of [second, third]) assert.deepEqual(engine.startRound(game, { limits: LIMITS, guess: 'less' }), { ok: true });
});

test('FR30.1 FR30.2 the first round starts without limits and without a guess', () => {
  const game = engine.newGame(1);
  assert.deepEqual([engine.needsLimits(game), engine.needsGuess(game)], [false, false]);
  assert.deepEqual(engine.startRound(game), { ok: true });
  assert.ok(game.round.cards.some(({ ownerId }) => ownerId !== null)); // Day 1 has begun.
  assert.deepEqual([game.guesses, game.round.limitHistory, game.round.policy], [{}, [], PUSH]);
});

test('NFR48 whether limits and a guess are needed depends on the policy and on earlier results, never on the number of the round', () => {
  for (const roundIndex of [0, 1, 2]) {
    assert.equal(engine.needsLimits(waitingGame(PULL_WITH_LIMITS, { roundIndex })), true);
    assert.equal(engine.needsLimits(waitingGame(PULL, { roundIndex })), false);
    assert.equal(engine.needsGuess(waitingGame(PULL, { roundIndex })), false);
    assert.equal(engine.needsGuess(waitingGame(PULL, { roundIndex, results: [EARLIER_RESULT] })), true);
  }
});

test('FR28.5 FR30.4 the game remembers the guesses, and the round its limits with the day', () => {
  assert.deepEqual(playedGame().guesses, { 1: 'more', 2: 'same' });
  assert.deepEqual(playedGame().round.limitHistory, [{ day: 1, limits: LIMITS }]);
});

test('FR28.4 players and simulated teammates alike are held to the chosen limits', () => {
  const round = startedRound(limitsOf(1, 6, 6));
  assert.equal(engine.takeCard(round, 'amir', 1, 'analysis').ok, true);
  assert.deepEqual(engine.takeCard(round, 'priya', 2, 'analysis'), {
    ok: false, reason: 'column-full', column: 'analysis', count: 1, limit: 1,
  });
  // Someone outside their specialty would start a card, but there is no room for one.
  assert.deepEqual(engine.chooseAction(round, 'priya'), { type: 'work', cardId: 1 });
  let timesFull = 0;
  for (let day = 1; day <= 10; day += 1) {
    const action = () => engine.nextAutomaticAction(round);
    for (let next = action(); next; next = action()) {
      if (next.type === 'take' && next.column === 'analysis') assert.equal(engine.countCards(round, 'analysis'), 1);
    }
    timesFull += engine.countCards(round, 'analysis');
    engine.endDay(round);
  }
  assert.ok(timesFull > 0);
});

test('FR28.1 a choice reaches neither the shared policies nor the next game, and is a copy', () => {
  const before = structuredClone(engine.ROUND_POLICIES);
  const chosen = limitsOf(6, 5, 4);
  const round = startedRound(chosen);
  chosen.dev = 1;
  assert.deepEqual(round.policy.limits, limitsOf(6, 5, 4));
  assert.deepEqual(round.limitHistory, [{ day: 1, limits: limitsOf(6, 5, 4) }]);
  engine.changeLimits(round, limitsOf(1, 1, 1));
  assert.deepEqual(engine.ROUND_POLICIES, before);
  assert.deepEqual(waitingGame().round.policy, before[2]);
  assert.deepEqual([waitingGame().round.limitHistory, engine.newGame(1).guesses], [[], {}]);
});

test('FR28.4 with another choice the same game goes differently', () => {
  const values = [limitsOf(2, 3, 2), limitsOf(6, 6, 1)].map((limits) => {
    const game = waitingGame();
    engine.startRound(game, { limits });
    finishRound(game);
    return game.results[0].value;
  });
  assert.notEqual(values[0], values[1]);
});

// ---- Changing the limits ----

test('FR29.1 FR29.2 the limits of a round can change once, all three at the same time, and the day is remembered', () => {
  const round = startedRound();
  for (let day = 1; day < 5; day += 1) engine.endDay(round);
  assert.equal(engine.canChangeLimits(round), true);
  assert.deepEqual(engine.changeLimits(round, limitsOf(2, 3, 1)), { ok: true });
  assert.deepEqual(round.policy.limits, limitsOf(2, 3, 1));
  assert.deepEqual(round.limitHistory, [{ day: 1, limits: LIMITS }, { day: 5, limits: limitsOf(2, 3, 1) }]);
  assert.equal(engine.canChangeLimits(round), false);
  assert.deepEqual(engine.changeLimits(round, limitsOf(3, 3, 3)), { ok: false, reason: 'limits-fixed' });
  assert.equal(round.limitHistory.length, 2);
});

test('FR29.2 confirming the same limits, or a set that is not complete, changes nothing and does not use up the change', () => {
  const round = startedRound();
  const before = structuredClone(round);
  assert.deepEqual(engine.changeLimits(round, { ...LIMITS }), { ok: false, reason: 'same-limits' });
  assert.deepEqual(engine.changeLimits(round, limitsOf(2, 7, null)), { ok: false, reason: 'limits-missing', columns: ['dev', 'test'] });
  assert.deepEqual(round, before);
  assert.equal(engine.canChangeLimits(round), true);
});

test('FR29.1 BR21.1 no limits change in a round without them, before the start, or when the round is over', () => {
  const pull = waitingGame(PULL);
  engine.startRound(pull);
  const waiting = waitingGame();
  for (const { round } of [pull, waiting]) {
    assert.equal(engine.canChangeLimits(round), false);
    assert.deepEqual(engine.changeLimits(round, LIMITS), { ok: false, reason: 'limits-fixed' });
  }
  const round = startedRound();
  while (round.day < 10) engine.endDay(round);
  assert.equal(engine.canChangeLimits(round), true); // It still counts on the last day.
  engine.endDay(round);
  assert.equal(engine.canChangeLimits(round), false);
  assert.deepEqual(engine.changeLimits(round, limitsOf(2, 2, 2)), { ok: false, reason: 'round-over' });
});

test('FR29.3 a change is free, moves no card, and counts for the very next move', () => {
  const round = startedRound(limitsOf(1, 3, 2));
  assert.equal(engine.takeCard(round, 'amir', 1, 'analysis').ok, true);
  assert.equal(engine.takeCard(round, 'amir', 2, 'analysis').reason, 'column-full');
  const before = structuredClone(round);
  engine.changeLimits(round, limitsOf(2, 3, 2));
  const { policy, limitHistory, ...rest } = round;
  const { policy: oldPolicy, limitHistory: oldHistory, ...oldRest } = before;
  assert.deepEqual(rest, oldRest);
  assert.deepEqual({ ...policy, limits: null }, { ...oldPolicy, limits: null });
  assert.equal(engine.takeCard(round, 'amir', 2, 'analysis').ok, true);
});

test('FR29.4 cards over a lowered limit stay, and new ones are refused until the column holds fewer than the limit', () => {
  const round = startedRound(limitsOf(4, 6, 6));
  for (const id of [1, 2, 3, 4]) assert.equal(engine.takeCard(round, 'amir', id, 'analysis').ok, true);
  engine.changeLimits(round, limitsOf(2, 6, 6));
  assert.equal(engine.countCards(round, 'analysis'), 4);
  const leave = (id) => Object.assign(engine.findCard(round, id), { column: 'dev', part: 'ready', ownerId: null, workLeft: 0 });
  for (const count of [4, 3, 2]) {
    const refusal = engine.takeCard(round, 'tess', 5, 'analysis');
    assert.deepEqual([refusal.reason, refusal.count, refusal.limit], ['column-full', count, 2]);
    leave(count);
  }
  assert.equal(engine.takeCard(round, 'tess', 5, 'analysis').ok, true);
});

// ---- Comparing two rounds ----

test('FR30.3 up to 2 coins of difference, as shown, is about the same, and 2.1 is more or less', () => {
  for (const [value, valueBefore, expected] of [
    [2180, 780, 'more'],
    [440, 240, 'same'], [240, 440, 'same'], // 2.4 and 4.4 differ by a hair more than 2 when a computer subtracts them.
    [450, 240, 'more'], [240, 450, 'less'],
    [2290, 2180, 'same'], [1690, 2180, 'less'],
    [444, 235, 'same'], // 2.09 coins, but 4.4 and 2.4 are shown.
    [445, 244, 'more'], // 2.01 coins, but 4.5 and 2.4 are shown.
    [0, 0, 'same'], [200, 0, 'same'], [210, 0, 'more'],
  ]) assert.equal(engine.compareValues(value, valueBefore), expected, `${value} after ${valueBefore}`);
});

test('FR30.5 the same game goes the same way whatever the guess', () => {
  const [first, ...others] = engine.GUESSES.map((guess) => {
    const { guesses, ...rest } = playGame(5, [{}, { guess }, { limits: LIMITS, guess }]);
    assert.deepEqual(guesses, { 1: guess, 2: guess });
    return rest;
  });
  assert.equal(others.length, 2);
  for (const other of others) assert.deepEqual(other, first);
});

// ---- Tries ----

// One round in which everyone takes the automatic turn, played here step by step.
function playOneByOne(policy, setup) {
  const round = engine.createRound(policy, setup);
  engine.startDay(round);
  while (!engine.isRoundOver(round)) {
    for (const { id } of engine.TEAM) engine.playAutomatically(round, id);
    engine.endDay(round);
  }
  return engine.summariseRound(round);
}

const figuresOf = ({ value, delivered, averageCycleTime }) => ({ value, cardsDelivered: delivered, averageCycleTime });

function medianOf(values) {
  const sorted = [...values].sort((first, second) => first - second);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.ceil((sorted.length - 1) / 2)]) / 2;
}

test('FR31.2 a try with the cards of this game gives the figures of a round played one by one', () => {
  const setup = engine.drawSetup(3);
  for (const limits of [LIMITS, limitsOf(6, 6, 1)]) {
    assert.deepEqual(engine.playOneGame(playedGame(), limits), figuresOf(playOneByOne({ ...PULL_WITH_LIMITS, limits }, setup)));
  }
  assert.deepEqual(engine.playOneGame(playedGame(), LIMITS), figuresOf(playedGame().results[2])); // This game was automatic too.
});

test('FR31.4 a try without limits gives Round 2 with the same cards', () => {
  assert.deepEqual(engine.playOneGame(playedGame(), null), figuresOf(playedGame().results[1]));
});

test('FR31.2 a try keeps the switches with which the game was made', () => {
  const options = { troubleIsOn: false, plansChange: false, dayCount: 12 };
  const figures = engine.playOneGame(engine.newGame(3, options), LIMITS);
  assert.deepEqual(figures, figuresOf(playOneByOne({ ...PULL_WITH_LIMITS, limits: LIMITS }, engine.drawSetup(3, options))));
  assert.notDeepEqual(figures, engine.playOneGame(playedGame(), LIMITS));
});

test('FR31.2 FR31.6 every number of new cards is another set, the same for all limits, with the switches of the game', () => {
  const options = { troubleIsOn: false, plansChange: false, dayCount: 12 };
  for (const [game, made] of [[playedGame(), {}], [engine.newGame(3, options), options]]) {
    for (const limits of [LIMITS, limitsOf(6, 6, 1)]) {
      for (const newCards of [1, 2]) {
        const setup = engine.drawSetup(3 + newCards, made);
        assert.deepEqual(engine.playOneGame(game, limits, newCards), figuresOf(playOneByOne({ ...PULL_WITH_LIMITS, limits }, setup)));
      }
    }
  }
  const values = [0, 1, 2, 3, 4, 5].map((newCards) => engine.playOneGame(playedGame(), LIMITS, newCards).value);
  assert.ok(new Set(values).size > 3, values.join(', ')); // One game goes up and down.
  const last = engine.newGame(4294967295); // After the last seed comes the first.
  assert.deepEqual(engine.playOneGame(last, LIMITS, 1), figuresOf(playOneByOne({ ...PULL_WITH_LIMITS, limits: LIMITS }, engine.drawSetup(0))));
});

test('FR31.3 the typical figures are the medians of the 200 games with seeds 1 to 200', () => {
  const played = SEEDS.map((seed) => playOneByOne({ ...PULL_WITH_LIMITS, limits: LIMITS }, engine.drawSetup(seed)));
  assert.deepEqual(engine.playTypicalGames(LIMITS), {
    value: medianOf(played.map(({ value }) => value)),
    cardsDelivered: medianOf(played.map(({ delivered }) => delivered)),
    averageCycleTime: medianOf(played.map(({ averageCycleTime }) => averageCycleTime).filter((days) => days !== null)),
  });
});

test('FR31.3 a median is the average of the middle two, and leaves out rounds without a finished card', () => {
  const round = (value, cardsDelivered, averageCycleTime) => ({ value, cardsDelivered, averageCycleTime });
  assert.deepEqual(
    engine.medianFigures([round(900, 3, 5), round(0, 0, null), round(100, 1, 2), round(400, 2, 3)]),
    round(250, 1.5, 3),
  );
  assert.deepEqual(engine.medianFigures([round(0, 0, null), round(0, 0, null)]), round(0, 0, null));
});

test('FR31.6 a try leaves the game and the shared policies as they were', () => {
  const [game, policies] = [structuredClone(playedGame()), structuredClone(engine.ROUND_POLICIES)];
  engine.playOneGame(playedGame(), limitsOf(6, 6, 6));
  engine.playOneGame(playedGame(), null);
  assert.deepEqual(playedGame(), game);
  assert.deepEqual(engine.ROUND_POLICIES, policies);
});

test('FR31.6 two sets are the same only when all three limits are, and no limits are a set of their own', () => {
  assert.equal(engine.areSameLimits(LIMITS, { test: 2, dev: 4, analysis: 1 }), true);
  assert.equal(engine.areSameLimits(LIMITS, limitsOf(1, 4, 3)), false);
  assert.equal(engine.areSameLimits(null, null), true);
  assert.equal(engine.areSameLimits(LIMITS, null), false);
  assert.equal(engine.areSameLimits(null, LIMITS), false);
});

// ---- The words before a round ----

test('FR28.2 the introduction to the round with limits says that the team decides, and names no limits', () => {
  const { title, text, hint } = view.describeIntroduction(waitingGame());
  assert.equal(title, 'Round 3 of 3: Pull with WIP limits');
  assert.equal(text, 'People still choose their own work, but each column has room for only a few cards, and your team decides how many. '
    + 'When a column is full, finish a card, help someone or pass.');
  assert.equal(hint, 'You have 1 analyst, 2 developers and 1 tester. Many teams start with 1 or 2 cards per specialist.');
  assert.doesNotMatch(text, /\d/);
});

test('FR28.1 FR30.1 only a round with limits asks for them, and only a round after another one for a guess', () => {
  const asksFor = (game) => {
    const { hint, asksForGuess } = view.describeIntroduction(game);
    return [hint !== null, asksForGuess];
  };
  assert.deepEqual(asksFor(engine.newGame(1)), [false, false]);
  assert.deepEqual(asksFor(waitingGame(PULL, { results: [EARLIER_RESULT] })), [false, true]);
  assert.deepEqual(asksFor(waitingGame(PULL_WITH_LIMITS, { results: [EARLIER_RESULT, EARLIER_RESULT] })), [true, true]);
});

test('FR28.1 each list starts with "Choose", and has 1 to 6', () => {
  assert.deepEqual(view.describeLimitLists(engine.newGame(1).round), {
    empty: 'Choose',
    numbers: [1, 2, 3, 4, 5, 6],
    columns: [{ id: 'analysis', name: 'Analysis' }, { id: 'dev', name: 'Dev' }, { id: 'test', name: 'Test' }],
  });
});

test('FR28.3 FR30.2 what is missing is named, for one, two and three empty lists, and for the guess', () => {
  const missing = (...limits) => view.describeMissing(engine.whyNotLimits(limitsOf(...limits)));
  assert.equal(missing(1, null, 2), 'Choose a limit for Dev first.');
  assert.equal(missing(1, null, null), 'Choose a limit for Dev and Test first.');
  assert.equal(missing(null, null, null), 'Choose a limit for Analysis, Dev and Test first.');
  const refusal = engine.startRound(waitingGame(PULL, { results: [EARLIER_RESULT] }));
  assert.equal(view.describeMissing(refusal), 'Make a guess first.');
});

// ---- The words during and after a round ----

// A round in which this many cards wait in each column, and that began with these limits.
function roundWithCards(limits, counts) {
  const round = startedRound(limits);
  const waiting = [...round.cards];
  engine.WORKING_COLUMNS.forEach((column, index) => {
    for (const card of waiting.splice(0, counts[index])) Object.assign(card, { column, part: 'ready' });
  });
  return round;
}

test('FR29.4 the message after a change gives the new limits, and says which columns hold too many cards', () => {
  const messageAfter = (limits, counts) => {
    const round = roundWithCards(limitsOf(6, 6, 6), counts);
    assert.equal(engine.changeLimits(round, limits).ok, true);
    return view.describeLimitChange(round);
  };
  assert.equal(messageAfter(limitsOf(2, 2, 2), [0, 1, 2]), 'Limits changed: Analysis 2, Dev 2 and Test 2.');
  assert.equal(messageAfter(limitsOf(2, 2, 2), [0, 4, 0]),
    'Limits changed: Analysis 2, Dev 2 and Test 2. Dev holds 4 cards, so nothing new fits until it holds fewer than 2.');
  assert.equal(messageAfter(limitsOf(3, 6, 1), [4, 0, 2]), 'Limits changed: Analysis 3, Dev 6 and Test 1. '
    + 'Too many cards now: Analysis 4 and Test 2. Nothing new fits there until they are below the limit.');
  assert.equal(messageAfter(limitsOf(1, 6, 6), [2, 0, 0]),
    'Limits changed: Analysis 1, Dev 6 and Test 6. Analysis holds 2 cards, so nothing new fits until it is empty.');
});

test('FR29.4 a column over its limit says how many it holds, and is full until it holds fewer than the limit', () => {
  const round = roundWithCards(limitsOf(6, 6, 6), [2, 4, 1]);
  engine.changeLimits(round, limitsOf(2, 2, 2));
  const columns = view.describeColumns(round).slice(1, 4);
  assert.deepEqual(columns.map(({ limit, isFull }) => [limit, isFull]), [['2 of 2', true], ['4 of 2', true], ['1 of 2', false]]);
  const refusal = engine.takeCard(round, 'amir', 1, 'dev');
  assert.match(view.describeRefusal(round, 'amir', 1, refusal).text, /^Dev is full \(4 of 2\)\. /);
});

test('FR29.1 FR29.2 the button for the limits is there only while a round with limits is being played, and is off after the change', () => {
  assert.equal(view.describeLimitsButton(waitingGame().round), null);
  const pull = waitingGame(PULL);
  engine.startRound(pull);
  assert.equal(view.describeLimitsButton(pull.round), null);
  const round = startedRound();
  assert.deepEqual(view.describeLimitsButton(round), { text: 'Change limits', isOff: false });
  engine.changeLimits(round, limitsOf(2, 2, 2));
  assert.deepEqual(view.describeLimitsButton(round), { text: 'Limits changed', isOff: true });
  while (!engine.isRoundOver(round)) engine.endDay(round);
  assert.equal(view.describeLimitsButton(round), null);
});

// The finished game, with other values in coins and other limits. Nothing else is different.
function playedWith({ coins, limitHistory = playedGame().round.limitHistory, ...fields }) {
  const game = playedGame();
  const results = game.results.map((result, index) => ({ ...result, value: Math.round(coins[index] * 100) }));
  return { ...game, results, round: { ...game.round, limitHistory }, ...fields };
}

const CHANGED = [{ day: 1, limits: limitsOf(2, 3, 2) }, { day: 5, limits: limitsOf(2, 4, 2) }];

test('FR28.5 the review and the results name the limits that were used, and after a change both sets with the day', () => {
  const linesOf = (game) => [view.describeReview(game).limits, view.describeComparison(game).limits];
  const coins = [8, 21.8, 26];
  assert.deepEqual(linesOf(playedWith({ coins, limitHistory: CHANGED.slice(0, 1) })), [
    'Limits: Analysis 2, Dev 3, Test 2.', 'Limits in Round 3: Analysis 2, Dev 3, Test 2.',
  ]);
  assert.deepEqual(linesOf(playedWith({ coins, limitHistory: CHANGED })), [
    'Limits: Analysis 2, Dev 3, Test 2. From day 5: Analysis 2, Dev 4, Test 2.',
    'Limits in Round 3: Analysis 2, Dev 3, Test 2. From day 5: Analysis 2, Dev 4, Test 2.',
  ]);
});

test('FR30.4 FR30.5 all nine combinations of guess and result read well, and none says right or wrong', () => {
  const guessed = { more: 'You guessed: more.', same: 'You guessed: about the same.', less: 'You guessed: less.' };
  for (const [coins, happened] of [
    [23.9, 'It was more: 23.9 coins, against 21.8 in Round 2.'],
    [22.9, 'It was about the same: 22.9 coins, against 21.8 in Round 2.'],
    [16.9, 'It was less: 16.9 coins, against 21.8 in Round 2.'],
  ]) {
    for (const guess of engine.GUESSES) {
      const review = view.describeReview(playedWith({ coins: [8, 21.8, coins], guesses: { 2: guess } }));
      assert.equal(review.guess, `${guessed[guess]} ${happened}`);
      assert.doesNotMatch(review.guess, /right|wrong|correct|point|score/i);
    }
  }
});

test('FR30.4 FR28.5 the review of Round 2 compares with Round 1 and has no limits, and the one of Round 1 has neither', () => {
  const game = playedWith({ coins: [7.8, 21.8, 26] });
  const reviewOf = (roundIndex, round) => {
    const { guess, limits } = view.describeReview({ ...game, roundIndex, round, results: game.results.slice(0, roundIndex + 1) });
    return [guess, limits];
  };
  const withoutLimits = { ...game.round, limitHistory: [] };
  assert.deepEqual(reviewOf(1, withoutLimits), ['You guessed: more. It was more: 21.8 coins, against 7.8 in Round 1.', null]);
  assert.deepEqual(reviewOf(0, withoutLimits), [null, null]);
});

test('FR32.1 a loss to Round 2 is said beside every kind of headline, and only then', () => {
  const describe = (...coins) => view.describeComparison(playedWith({ coins }));
  const loss = (third, second) => `Round 3 delivered less than Round 2 this time: ${third} instead of ${second}. `
    + 'Would other limits do better? Try some below.';
  const won = describe(7.8, 21.8, 16.9);
  assert.match(won.headline, /^Same team, same cards\. Round 3 delivered 16\.9 coins/);
  assert.equal(won.loss, loss('16.9 coins', '21.8'));
  const tied = describe(16.9, 21.8, 16.9);
  assert.match(tied.headline, /delivered the same value/);
  assert.equal(tied.loss, loss('16.9 coins', '21.8'));
  const lost = describe(20, 21.8, 1);
  assert.match(lost.headline, /Round 3 delivered less value than Round 1/);
  assert.equal(lost.loss, loss('1 coin', '21.8'));
  assert.equal(describe(7.8, 4.4, 2.3).loss, loss('2.3 coins', '4.4')); // 2.1 less.
  for (const coins of [[7.8, 4.4, 2.4], [7.8, 21.8, 21.8], [7.8, 21.8, 26], [30, 21.8, 26]]) assert.equal(describe(...coins).loss, null, coins);
});

// ---- The words of "What if?" ----

const figures = (value, cardsDelivered, averageCycleTime) => ({ value, cardsDelivered, averageCycleTime });

const TRIES = [
  { limits: limitsOf(2, 3, 2), oneGame: figures(2635, 12, 3.25), typical: figures(2597.5, 12.5, 3.42) },
  { limits: null, oneGame: figures(100, 1, 1), typical: figures(2175, 10, 4.8) },
  { limits: limitsOf(2, 4, 2), oneGame: figures(0, 0, null), typical: figures(2505, 12, 3.6) },
].map((each) => ({ ...each, newCards: 0 }));

test('FR31.3 the table has two groups of the same three figures, with the names and explanations of the table above', () => {
  const { groups, order, columns } = view.describeTries(TRIES, { latest: null, limitHistory: CHANGED.slice(0, 1) });
  assert.deepEqual(groups, ['Limits', 'One game', 'Typical of 200 games']);
  assert.equal(order, 'Analysis / Dev / Test'); // Which number of "2 / 3 / 2" is which.
  const above = new Map(view.describeResults([], engine.newGame(1).round).rows.map(({ label, explanation }) => [label, explanation]));
  assert.deepEqual(columns.map(({ label }) => label), ['Value delivered', 'Cards delivered', 'Average cycle time']);
  for (const { label, explanation } of columns) assert.equal(explanation, above.get(label));
});

test('FR31.3 FR31.4 every try is a row with its limits and six figures, and a round without a finished card says so', () => {
  const { rows } = view.describeTries(TRIES, { latest: null, limitHistory: CHANGED.slice(0, 1) });
  assert.deepEqual(rows, [
    { name: 'Your limits: 2 / 3 / 2', isLatest: false, values: ['26.4 coins', '12', '3.3 days', '26 coins', '12.5', '3.4 days'] },
    { name: 'No limits', isLatest: false, values: ['1 coin', '1', '1 day', '21.8 coins', '10', '4.8 days'] },
    { name: '2 / 4 / 2', isLatest: false, values: ['0 coins', '0', 'No card finished', '25.1 coins', '12', '3.6 days'] },
  ]);
});

test('FR31.4 FR31.6 after a change the row with the last limits says so, and the latest try is marked', () => {
  const { rows } = view.describeTries(TRIES, { latest: TRIES[2], limitHistory: CHANGED });
  assert.deepEqual(rows.map(({ name, isLatest }) => [name, isLatest]), [
    ['2 / 3 / 2', false], ['No limits', false], ['Your limits after the change: 2 / 4 / 2', true],
  ]);
});

test('FR31.6 a try with new cards says so and has a number, also with the limits of the team', () => {
  const again = [{ ...TRIES[0], newCards: 1 }, { ...TRIES[2], newCards: 12 }];
  const { rows } = view.describeTries(again, { latest: again[1], limitHistory: CHANGED.slice(0, 1) });
  assert.deepEqual(rows.map(({ name, isLatest }) => [name, isLatest]), [
    ['2 / 3 / 2, new cards 1', false], ['2 / 4 / 2, new cards 12', true],
  ]);
});

test('FR31.7 screen readers hear the limits and both values in one sentence', () => {
  const game = { limits: limitsOf(2, 4, 2), newCards: 0, oneGame: figures(2410, 12, 3), typical: figures(2510, 12, 3) };
  assert.equal(view.describeTryResult(game), 'Analysis 2, Dev 4, Test 2: 24.1 coins with your cards, typically 25.1 coins.');
  assert.equal(view.describeTryResult({ ...game, newCards: 3 }),
    'Analysis 2, Dev 4, Test 2: 24.1 coins with new cards 3, typically 25.1 coins.');
});
