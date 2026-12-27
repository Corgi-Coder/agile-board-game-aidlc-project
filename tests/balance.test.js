'use strict';

// The balance check: 200 seeded games, played automatically. The seeds stay fixed.

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');

const SEEDS = Array.from({ length: 200 }, (_, index) => index + 1);
const [PUSH, PULL, PULL_WITH_LIMITS] = engine.ROUND_POLICIES;
const LIMITS_OF_ONE = { ...PULL_WITH_LIMITS, limits: { analysis: 1, dev: 1, test: 1 } };
const LIMITS_NEVER_REACHED = { ...PULL_WITH_LIMITS, limits: { analysis: 99, dev: 99, test: 99 } };

// Used after every single person's turn, not only at the end of the day. (FR5.6)
// Only a card that went back untouched may put a column over its limit, and only while it waits there. (FR17.5)
function assertWithinLimits(round, wentBack) {
  if (!round.policy.limits) return;
  for (const column of engine.WORKING_COLUMNS) {
    const count = round.cards.filter((card) => card.column === column && !(card.part === 'ready' && wentBack.has(card.id))).length;
    assert.ok(count <= round.policy.limits[column], `${column} holds ${count} cards on day ${round.day}`);
  }
}

function playRound(policy, setup) {
  const round = engine.createRound(policy, setup);
  const wentBack = new Set();
  engine.startDay(round);
  while (!engine.isRoundOver(round)) {
    for (const person of engine.TEAM) {
      engine.playAutomatically(round, person.id);
      assertWithinLimits(round, wentBack);
    }
    for (const { cardId, helperId } of engine.endDay(round).untouched) if (helperId === null) wentBack.add(cardId);
    assertWithinLimits(round, wentBack);
  }
  return round;
}

function playAll(policy, options) {
  return SEEDS.map((seed) => engine.summariseRound(playRound(policy, engine.drawSetup(seed, options))));
}

function median(values) {
  const sorted = [...values].sort((first, second) => first - second);
  const middle = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(middle)] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function medianOf(summaries, measure) {
  return median(summaries.map((summary) => summary[measure]).filter((value) => value !== null));
}

function report(t, heading, namedSummaries) {
  t.diagnostic(heading);
  for (const [name, summaries] of namedSummaries) {
    const figure = (measure) => medianOf(summaries, measure).toFixed(2);
    t.diagnostic(`  ${name}: cycle time ${figure('averageCycleTime')} days, delivered ${figure('delivered')}, `
      + `unfinished ${figure('unfinished')}, average age ${figure('averageAge')} days, busy ${figure('percentBusy')}%`);
    // What went wrong, and what it cost. For the owner to see, and not a line to pass or fail. (NFR17)
    t.diagnostic(`    blocked ${figure('averageBlocked')} days, on defects ${figure('defectPoints')} points, ${figure('averageDefectCost')} each, `
      + `defects found ${figure('defectsFound')}, fixed ${figure('defectsFixed')}, held up by a dependency ${figure('cardsHeldUp')}`);
    // How the team coped when plans changed. The days are those of the games that finished the urgent card. (NFR27)
    const finished = summaries.filter(({ urgentDays }) => urgentDays !== null).length;
    t.diagnostic(`    value ${(medianOf(summaries, 'value') / 100).toFixed(2)} coins, urgent card done in ${figure('urgentDays')} days, `
      + `in ${finished} of ${summaries.length} games, wasted ${figure('wastedPoints')} points on ${figure('wastedCards')} cards`);
  }
}

const push = playAll(PUSH);
const pull = playAll(PULL);
const limited = playAll(PULL_WITH_LIMITS);
const limitsOfOne = playAll(LIMITS_OF_ONE);
const limitsNeverReached = playAll(LIMITS_NEVER_REACHED);

test('NFR2 the median cycle time falls from round 1 to 2 and from round 2 to 3', (t) => {
  report(t, 'Medians over 200 games, hopping on (1 in 4):', [
    ['Round 1, push', push],
    ['Round 2, pull', pull],
    ['Round 3, limits', limited],
    ['Limit of 1 everywhere', limitsOfOne],
  ]);
  const [first, second, third] = [push, pull, limited].map((games) => medianOf(games, 'averageCycleTime'));
  assert.ok(second < first, `round 2 (${second}) should be below round 1 (${first})`);
  assert.ok(third < second, `round 3 (${third}) should be below round 2 (${second})`);
});

test('NFR3 round 3 delivers at least as many cards as round 2', () => {
  assert.ok(medianOf(limited, 'delivered') >= medianOf(pull, 'delivered'));
});

test('NFR4 a limit of 1 in every column delivers fewer cards than sensible limits', () => {
  assert.ok(medianOf(limitsOfOne, 'delivered') < medianOf(limited, 'delivered'));
});

test('NFR5 limits that are never reached give a longer cycle time than sensible limits', () => {
  assert.ok(medianOf(limitsNeverReached, 'averageCycleTime') > medianOf(limited, 'averageCycleTime'));
});

// 1 or 2 cards per specialist, as the hint before Round 3 says.
const LIMITS_OF_THE_HINT = [1, 2].flatMap((analysis) => [2, 3, 4].flatMap((dev) => [1, 2].map((testing) => ({ analysis, dev, test: testing }))));

const inCoins = (value) => (value / 100).toFixed(2);

test('NFR50 every set of limits that the hint suggests typically delivers more value than round 2', (t) => {
  const pullValue = medianOf(pull, 'value');
  assert.equal(LIMITS_OF_THE_HINT.length, 12);
  t.diagnostic(`Median value over 200 games. Round 2: ${inCoins(pullValue)} coins`);
  for (const limits of LIMITS_OF_THE_HINT) {
    const { value } = engine.playTypicalGames(limits);
    const name = Object.values(limits).join(' / ');
    t.diagnostic(`  ${name}: ${inCoins(value)} coins`);
    assert.ok(value > pullValue, `${name} delivers ${inCoins(value)} coins, and round 2 ${inCoins(pullValue)}`);
  }
});

test('NFR51 the choice matters: 6, 6 and 1 typically deliver less value than round 2', (t) => {
  const { value } = engine.playTypicalGames({ analysis: 6, dev: 6, test: 1 });
  t.diagnostic(`6 / 6 / 1: ${inCoins(value)} coins`);
  assert.ok(value < medianOf(pull, 'value'));
});

// When cards are handed out, a round can get stuck so badly that nothing is finished. The owner accepts
// that in at most 5 of the 200 games (2026-12-25). When people choose their work, it never happens.
test('NFR7 every game delivers at least one card, but for a few where cards are handed out', (t) => {
  const [handedOut, chosen, chosenWithLimits] = [push, pull, limited].map((games) => {
    assert.equal(games.length, 200);
    return games.filter(({ delivered }) => delivered === 0).length;
  });
  t.diagnostic(`Games in which nothing was delivered: ${handedOut}, ${chosen} and ${chosenWithLimits}`);
  assert.ok(handedOut <= 5, `${handedOut} games delivered nothing`);
  assert.deepEqual([chosen, chosenWithLimits], [0, 0]);
});

test('FR6.3 FR15.5 limits that are never reached give exactly round 2, card for card', () => {
  for (const seed of SEEDS) {
    const setup = engine.drawSetup(seed);
    const { policy: pullPolicy, ...pullOutcome } = playRound(PULL, setup);
    const { policy: limitPolicy, ...limitOutcome } = playRound(LIMITS_NEVER_REACHED, setup);
    assert.deepEqual(limitOutcome, pullOutcome);
  }
});

test('FR5.6 automatic players never put a column over its limit, and do reach the limits', () => {
  let timesFull = 0;
  for (const seed of SEEDS) {
    const round = playRound(PULL_WITH_LIMITS, engine.drawSetup(seed)); // checks after every turn
    timesFull += engine.WORKING_COLUMNS
      .filter((column) => engine.countCards(round, column) === round.policy.limits[column]).length;
  }
  assert.ok(timesFull > 0);
});

// When plans change, a round can miss everything that goes wrong: people start the most valuable cards first,
// and the urgent card takes the place of another. The owner allows that in up to 5 of the 200 games
// (2026-12-25). With plans that never change, it may not happen at all.
const MAX_GAMES_WITH_NOTHING_STUCK = 5;

test('NFR20 at least one card gets stuck in every round of every game, but for a few where plans change', (t) => {
  const seedsWithNothingStuck = (policy, options) => SEEDS.filter((seed) => {
    const { cards, droppedCards } = playRound(policy, engine.drawSetup(seed, options));
    return ![...cards, ...droppedCards].some(({ gotStuck }) => gotStuck);
  });
  for (const policy of engine.ROUND_POLICIES) {
    assert.deepEqual(seedsWithNothingStuck(policy, { plansChange: false }), [], 'Nothing got stuck with these seeds');
  }
  const seedsPerRound = engine.ROUND_POLICIES.map((policy) => seedsWithNothingStuck(policy));
  const counts = seedsPerRound.map((seeds) => seeds.length);
  t.diagnostic(`Games in which nothing got stuck, with plans that change: ${counts[0]}, ${counts[1]} and ${counts[2]}`);
  const games = new Set(seedsPerRound.flat()); // A game counts once, whichever rounds it happens in.
  assert.ok(games.size <= MAX_GAMES_WITH_NOTHING_STUCK, `Nothing got stuck in a round of ${games.size} games`);
});

test('FR17.3 no builder does Test work on their own card, in any round', () => {
  for (const policy of engine.ROUND_POLICIES) {
    let timesTested = 0;
    for (const seed of SEEDS) {
      const round = engine.createRound(policy, engine.drawSetup(seed));
      engine.startDay(round);
      while (!engine.isRoundOver(round)) {
        const inTest = new Set(round.cards.filter(({ column }) => column === 'test').map(({ id }) => id));
        const action = engine.nextAutomaticAction(round);
        if (!action) engine.endDay(round);
        else if (action.type === 'work' && action.result.kind === 'work' && inTest.has(action.cardId)) {
          assert.notEqual(engine.findCard(round, action.cardId).builderId, action.personId);
          timesTested += 1;
        }
      }
    }
    assert.ok(timesTested > 0);
  }
});

// What stress costs the team. For the owner to see, and not a line to pass or fail. (NFR42)
test('NFR42 for each round, the mistakes made under stress are reported, and the value with and without them', (t) => {
  t.diagnostic('Medians over 200 games, with and without mistakes from stress:');
  [push, pull, limited].forEach((withStress, index) => {
    const withoutStress = playAll(engine.ROUND_POLICIES[index], { stressIsOn: false });
    const [value, valueWithout] = [withStress, withoutStress].map((games) => (medianOf(games, 'value') / 100).toFixed(2));
    const gamesWithout = (measure) => withStress.filter((summary) => summary[measure] === 0).length;
    t.diagnostic(`  Round ${index + 1}: value ${value} coins with, ${valueWithout} without, mistakes made ${medianOf(withStress, 'stressDefectsMade')}, `
      + `found ${medianOf(withStress, 'stressDefectsFound')}, no mistake in ${gamesWithout('stressDefectsMade')} games, `
      + `none found in ${gamesWithout('stressDefectsFound')}`);
    assert.ok(withStress.some(({ stressDefectsMade }) => stressDefectsMade > 0));
    assert.ok(withStress.every(({ stressDefectsMade, stressDefectsFound }) => stressDefectsFound <= stressDefectsMade && stressDefectsMade <= 11));
    assert.ok(withoutStress.every(({ stressDefectsMade }) => stressDefectsMade === 0));
  });
});

test('NFR8 the games are also run with hopping turned off, for the owner to see', (t) => {
  const setup = engine.drawSetup(1, { hoppingChance: 0 });
  assert.ok(Object.values(setup.hopRolls).flat().every((hops) => hops === false));
  assert.deepEqual(setup.deck, engine.drawSetup(1).deck);
  assert.deepEqual(setup.dailyCapacity, engine.drawSetup(1).dailyCapacity);
  report(t, 'Medians over 200 games, hopping off:', [
    ['Round 1, push', playAll(PUSH, { hoppingChance: 0 })],
    ['Round 2, pull', playAll(PULL, { hoppingChance: 0 })],
    ['Round 3, limits', playAll(PULL_WITH_LIMITS, { hoppingChance: 0 })],
  ]);
});
