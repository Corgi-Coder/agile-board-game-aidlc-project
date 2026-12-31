'use strict';

// The two additions to the rules, for people who play together from different computers.
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');

// Three rounds, begun as a game does.
function startGame(seed, size, options = {}) {
  const game = engine.newGame(seed, { team: engine.createTeam(size), ...options });
  engine.startRound(game);
  return game;
}

function goToRound(game, roundIndex) {
  while (game.roundIndex < roundIndex) {
    while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
    engine.startNextRound(game);
    engine.startRound(game, { limits: { analysis: 2, dev: 3, test: 2 }, guess: 'more' });
  }
  return game;
}

test('BR38.1 a possible move needs points, a day that is not finished, and a card to work on or take', () => {
  const { round } = startGame(5, 4);
  assert.equal(engine.hasPossibleMove(round, 'amir'), true);
  assert.equal(engine.hasPossibleMove(round, 'tess'), engine.cardsInProgress(round, 'tess').length > 0);
  round.personDays.amir.capacityLeft = 0;
  assert.equal(engine.hasPossibleMove(round, 'amir'), false);
  engine.pass(round, 'priya');
  assert.equal(engine.hasPossibleMove(round, 'priya'), false);
});

test('BR38.1 a card that can be taken is a possible move, but not without points', () => {
  const { round } = goToRound(startGame(5, 4), 1);
  assert.equal(engine.hasPossibleMove(round, 'amir'), true); // Nobody holds anything yet, but the backlog is full.
  round.personDays.amir.capacityLeft = 0;
  assert.equal(engine.canTake(round, 'amir', round.cards[0].id), true);
  assert.equal(engine.hasPossibleMove(round, 'amir'), false);
});

test('BR38.1 nobody has a possible move when the round is over', () => {
  const { round } = startGame(5, 4);
  while (!engine.isRoundOver(round)) engine.endDay(round);
  for (const { id } of round.team) assert.equal(engine.hasPossibleMove(round, id), false);
});

test('BR38.3 FR45.4 the computer makes one move at a time, the same as a simulated teammate who never hops', () => {
  for (const roundIndex of [0, 1, 2]) {
    const [online, local] = [0, 1].map(() => goToRound(startGame(77, 5), roundIndex).round);
    for (const days of Object.values(local.hopRolls)) days.fill(false);
    while (!engine.isRoundOver(local)) {
      // One whole turn after the other, as the simulation plays.
      const wanted = [];
      for (let action = engine.nextAutomaticAction(local); action; action = engine.nextAutomaticAction(local)) if (action.type !== 'pass') wanted.push(action);
      const made = online.team.flatMap(({ id }) => {
        const moves = [];
        for (let action = engine.makeComputerMove(online, id); action; action = engine.makeComputerMove(online, id)) moves.push(action);
        if (online.personDays[id].capacityLeft > 0) engine.pass(online, id); // The simulation never comes back to someone.
        return moves;
      });
      assert.deepEqual(made, wanted);
      engine.endDay(local);
      engine.endDay(online); // Finds nothing left to do, and nobody hops.
      assert.deepEqual(online.cards, local.cards);
    }
    assert.deepEqual(engine.summariseRound(online), engine.summariseRound(local));
  }
});

test('BR38.3 BR38.5 when a teammate would do nothing, the computer makes no move and does not end the day of that person', () => {
  const { round } = goToRound(startGame(5, 4), 2);
  const found = ['amir', 'priya', 'sam', 'tess'].map((id) => engine.makeComputerMove(round, id));
  assert.ok(found[0]);
  while (round.team.some(({ id }) => engine.makeComputerMove(round, id))); // A move can give someone else something to do.
  const before = structuredClone(round);
  for (const { id } of round.team) assert.equal(engine.makeComputerMove(round, id), null);
  assert.deepEqual(round, before);
  for (const { id } of round.team) assert.equal(round.personDays[id].passed, false);
});

test('BR38.3 the computer goes on after own moves of that person, and never for someone who clocked out', () => {
  const { round } = goToRound(startGame(5, 4), 1);
  engine.takeCard(round, 'amir', round.cards[0].id, 'analysis');
  const move = engine.makeComputerMove(round, 'amir');
  assert.deepEqual([move.personId, move.type, move.cardId, move.result.ok], ['amir', 'work', round.cards[0].id, true]);
  engine.pass(round, 'priya');
  assert.equal(engine.makeComputerMove(round, 'priya'), null);
});
