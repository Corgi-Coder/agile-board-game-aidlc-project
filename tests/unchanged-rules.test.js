'use strict';

// The rules must stay as they were before Increment 2. (NFR10)
// Increment 3 added what can go wrong. With that switched off, nothing else may have changed. (NFR18)
// saved-results.json was made once from the unchanged engine. It holds one line per game, for
// seeds 1 to 200, and per round the five figures and a fingerprint of what happened to every card.
// Never make it again to get this test to pass.

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const engine = require('../js/engine.js');
const savedGames = require('./saved-results.json');

const FIGURES = ['delivered', 'averageCycleTime', 'unfinished', 'averageAge', 'percentBusy'];

// When every card was started and finished, and where it ended up.
function fingerprint(cards) {
  const story = cards.map(({ id, startedDay, doneDay, column, part }) => [id, startedDay, doneDay, column, part]);
  return crypto.createHash('sha256').update(JSON.stringify(story)).digest('hex').slice(0, 16);
}

function playGame(seed) {
  const game = engine.newGame(seed, { troubleIsOn: false });
  return engine.ROUND_POLICIES.map((_, index) => {
    engine.startDay(game.round);
    while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
    const outcome = [...FIGURES.map((figure) => game.results[index][figure]), fingerprint(game.round.cards)];
    engine.startNextRound(game);
    return outcome;
  });
}

test('NFR10 NFR18 with the new rules off, all 200 games give exactly the saved results, in every round', () => {
  assert.equal(savedGames.length, 200);
  savedGames.forEach((savedRounds, index) => {
    assert.equal(savedRounds.length, 3);
    assert.deepEqual(playGame(index + 1), savedRounds, `The game with seed ${index + 1} is different`);
  });
});
