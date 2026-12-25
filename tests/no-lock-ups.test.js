'use strict';

// The game never locks up. (NFR19) In 200 games, people make random allowed moves for 10 days, in every
// round. From where the board stands at the end of each of those days, every card can still be finished.

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');

const RANDOM_DAYS = 10;
const DAY_COUNT = 150; // Far more than any game needs.

// The same moves every time: another small repeatable generator, apart from the one in the game.
function createRandom(seed) {
  let state = (seed * 48271) % 2147483647;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

function allowedMoves(round, personId) {
  return round.cards.flatMap(({ id, column }) => [
    ...(engine.canTake(round, personId, id) ? [() => engine.takeCard(round, personId, id, engine.nextColumn(column))] : []),
    ...(engine.canWorkOn(round, personId, id) ? [() => engine.workOn(round, personId, id)] : []),
  ]);
}

// People take turns in any order. Now and then someone ends their day early.
function playRandomDay(round, random) {
  const pick = (values) => values[Math.floor(random() * values.length)];
  for (;;) {
    const people = engine.TEAM.filter(({ id }) => engine.canPass(round, id));
    if (people.length === 0) break;
    const { id } = pick(people);
    const moves = allowedMoves(round, id);
    if (moves.length === 0 || random() < 0.05) engine.pass(round, id);
    else assert.equal(pick(moves)().ok, true); // A move that is offered is never refused.
  }
  engine.endDay(round);
}

function assertCanFinish(round, name) {
  while (!engine.isRoundOver(round) && round.cards.some(({ column }) => column !== 'done')) {
    engine.endDay(round);
  }
  const left = round.cards.filter(({ column }) => column !== 'done').map(({ id, column, part }) => `${id} ${column} ${part}`);
  assert.deepEqual(left, [], `${name} locked up`);
}

function checkGames(policy) {
  for (let seed = 1; seed <= 200; seed += 1) {
    const random = createRandom(seed);
    const round = engine.createRound(policy, engine.drawSetup(seed, { dayCount: DAY_COUNT }));
    engine.startDay(round);
    for (let day = 1; day <= RANDOM_DAYS; day += 1) {
      playRandomDay(round, random);
      assertCanFinish(structuredClone(round), `Seed ${seed} after day ${day}`);
    }
  }
}

engine.ROUND_POLICIES.forEach((policy, index) => {
  test(`NFR19 from anywhere in 200 games of random moves, every card can be finished: policy ${index + 1}`, () => {
    checkGames(policy);
  });
});
