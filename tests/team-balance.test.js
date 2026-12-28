'use strict';

// The balance check for every size of team: 200 seeded games each, played automatically, as many as in balance.test.js.
// At least 60 are needed. With the first 60, a team of 3 has exactly the same median in round 2 as with bad limits.
// The seeds stay fixed. (NFR60, NFR61)

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');

const SEEDS = Array.from({ length: 200 }, (_, index) => index + 1);
const [PUSH, PULL, PULL_WITH_LIMITS] = engine.ROUND_POLICIES;

function valueOf(policy, seed, team) {
  const round = engine.createRound(policy, engine.drawSetup(seed, { team }));
  engine.startDay(round);
  while (!engine.isRoundOver(round)) engine.endDay(round);
  return engine.summariseRound(round).value;
}

// In hundredths of a coin, as the engine keeps it. There is an even number of games.
function medianValue(policy, team) {
  const values = SEEDS.map((seed) => valueOf(policy, seed, team)).sort((first, second) => first - second);
  return (values[SEEDS.length / 2 - 1] + values[SEEDS.length / 2]) / 2;
}

// So many cards for each specialist. The hint says 1 or 2.
function limitsOf(team, cardsEach) {
  return Object.fromEntries(engine.WORKING_COLUMNS.map((column) => (
    [column, Math.round(cardsEach * team.filter(({ specialties }) => specialties.includes(column)).length)]
  )));
}

const withLimits = (limits) => ({ ...PULL_WITH_LIMITS, limits });
const inCoins = (value) => (value / 100).toFixed(2);
const nameOf = (limits) => Object.values(limits).join('/');

for (const size of engine.TEAM_SIZES) {
  test(`NFR60 NFR61 with ${size} people, round 2 beats round 1, the limits of the hint beat round 2, and bad limits lose`, (t) => {
    const team = engine.createTeam(size);
    const { highestLimit } = engine.numbersFor(team);
    const [push, pull] = [PUSH, PULL].map((policy) => medianValue(policy, team));
    const badLimits = { analysis: highestLimit, dev: highestLimit, test: 1 };
    const suggested = [1, 1.5, 2].map((cardsEach) => limitsOf(team, cardsEach));
    const values = suggested.map((limits) => medianValue(withLimits(limits), team));
    const badValue = medianValue(withLimits(badLimits), team);
    t.diagnostic(`${size} people, median value over ${SEEDS.length} games: round 1 ${inCoins(push)}, round 2 ${inCoins(pull)}, `
      + `round 3 ${suggested.map((limits, index) => `${nameOf(limits)} ${inCoins(values[index])}`).join(', ')}, `
      + `bad limits ${nameOf(badLimits)} ${inCoins(badValue)}`);
    assert.ok(pull > push, 'Round 2 should beat round 1');
    suggested.forEach((limits, index) => assert.ok(values[index] > pull, `${nameOf(limits)} should beat round 2`));
    assert.ok(badValue < pull, 'Bad limits should lose from round 2');
  });
}
