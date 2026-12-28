'use strict';

// The game never locks up. (NFR19, NFR29) In 200 games, people make random allowed moves for 10 days, in every
// round. From where the board stands at the end of each of those days, every card on it can still be finished.
// Plans change here as in a real game: an urgent card comes on day 4, and unwanted cards leave on day 6.
// The same must hold for any limits the team may choose, before and after it changes them, (NFR54) and for a team
// of any size. (NFR62)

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

// People take turns in any order. Now and then someone ends their day early. Something else can happen before each move.
function playRandomDay(round, random, beforeMove = () => {}) {
  const pick = (values) => values[Math.floor(random() * values.length)];
  for (;;) {
    beforeMove();
    const people = round.team.filter(({ id }) => engine.canPass(round, id));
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

// The team begins with these limits, if there are any.
function startRandomRound(policy, seed, team, limits) {
  const round = engine.createRound(policy, engine.drawSetup(seed, { team, dayCount: DAY_COUNT }));
  if (limits) assert.equal(engine.startRound({ ...engine.newGame(seed), round }, { limits }).ok, true);
  else engine.startDay(round);
  return round;
}

function checkGames(policy, options = {}) {
  const { drawLimits = () => null, prepareChange = () => undefined, team = engine.TEAM, gameCount = 200 } = options;
  let cardsDropped = 0;
  for (let seed = 1; seed <= gameCount; seed += 1) {
    const random = createRandom(seed);
    const round = startRandomRound(policy, seed, team, drawLimits(random));
    const beforeMove = prepareChange(round, random);
    for (let day = 1; day <= RANDOM_DAYS; day += 1) {
      playRandomDay(round, random, beforeMove);
      assertCanFinish(structuredClone(round), `Seed ${seed} after day ${day}`);
    }
    assert.ok(round.cards.some(({ isUrgent }) => isUrgent)); // The plans did change.
    assert.equal(round.droppedCards.length + round.cards.length, 6 * team.length + 1);
    cardsDropped += round.droppedCards.length;
  }
  assert.ok(cardsDropped > 0);
}

engine.ROUND_POLICIES.forEach((policy, index) => {
  test(`NFR19 NFR29 from anywhere in 200 games of random moves, every card on the board can be finished: policy ${index + 1}`, () => {
    checkGames(policy);
  });
});

function drawRandomLimits(random, highest = 6) {
  const [analysis, dev, testing] = Array.from({ length: 3 }, () => 1 + Math.floor(random() * highest));
  return { analysis, dev, test: testing };
}

test('NFR54 from anywhere in 200 games of random moves with random limits, also after a change at a random moment, every card can be finished', () => {
  let timesTooFull = 0;
  const rounds = [];
  checkGames(engine.ROUND_POLICIES[2], {
    drawLimits: drawRandomLimits,
    prepareChange: (round, random) => {
      rounds.push(round);
      const changeDay = 1 + Math.floor(random() * RANDOM_DAYS);
      let movesLeft = Math.floor(random() * engine.TEAM.length); // Everyone ends the day, so it has at least that many.
      return () => {
        if (round.day !== changeDay || !engine.canChangeLimits(round)) return;
        movesLeft -= 1;
        if (movesLeft >= 0) return;
        while (!engine.changeLimits(round, drawRandomLimits(random)).ok); // Until they are not the same.
        timesTooFull += engine.WORKING_COLUMNS.filter((column) => engine.countCards(round, column) > round.policy.limits[column]).length;
      };
    },
  });
  assert.ok(rounds.every(({ limitHistory }) => limitHistory.length === 2));
  assert.ok(new Set(rounds.map(({ limitHistory }) => limitHistory[1].day)).size >= 8); // On all kinds of days.
  assert.ok(timesTooFull > 50, `${timesTooFull} columns held too many cards`);
});

// Fewer games for the biggest team, because each takes far longer.
for (const [size, gameCount] of [[2, 40], [3, 40], [7, 40], [12, 20]]) {
  test(`NFR62 with ${size} people, from anywhere in ${gameCount} games of random moves for each policy, every card can be finished`, () => {
    const team = engine.createTeam(size);
    const { highestLimit } = engine.numbersFor(team);
    const drawLimits = {
      any: (random) => drawRandomLimits(random, highestLimit),
      low: (random) => drawRandomLimits(random, 2), // Where a column is full most easily.
    };
    const [push, pull, withLimits] = engine.ROUND_POLICIES;
    checkGames(push, { team, gameCount });
    checkGames(pull, { team, gameCount });
    checkGames(withLimits, { team, gameCount, drawLimits: drawLimits.any });
    checkGames(withLimits, { team, gameCount, drawLimits: drawLimits.low });
  });
}
