'use strict';

// The rules must stay as they were before Increment 2. (NFR10)
// Increment 3 added what can go wrong. With that switched off, nothing else may have changed. (NFR18)
// Increment 4 let plans change. With that switched off too, the results of Increment 3 must come back. (NFR28)
// Increment 5 changed only how the game looks. The results of Increment 4 must come back. (NFR34)
// Increment 6 added mistakes made under stress. With that switched off, the results of Increment 5, and of those before
// it, must come back. (NFR43)
// Increment 7 lets the team choose the limits. With those that were built in, the results of Increment 6 must come
// back. (NFR48, NFR53)
// The files with saved results were made once, each from the unchanged engine of its time, and hold one
// line per game, for seeds 1 to 200. Never make them again to get a test to pass.
// - saved-results.json: per round five figures, and a fingerprint of what happened to every card.
// - saved-results-3.json: per round all twelve figures of Increment 3, and a fingerprint of everything it
//   knew about the cards, and of its daily records.
// - saved-results-4.json: per round all sixteen figures of Increment 4, and a fingerprint of the cards on the
//   board, of the cards that left it, and of the daily records.
// - saved-results-5.json: the same as in Increment 4, with the stressed days as the seventeenth figure.
// - saved-results-6.json: all rules on, with the two counts of mistakes made under stress as the last figures, and
//   in the fingerprints also which cards are sensitive and who was stressed while building them.

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const engine = require('../js/engine.js');
const savedGames = require('./saved-results.json');
const savedGames3 = require('./saved-results-3.json');
const savedGames4 = require('./saved-results-4.json');
const savedGames5 = require('./saved-results-5.json');
const savedGames6 = require('./saved-results-6.json');

const FIGURES = ['delivered', 'averageCycleTime', 'unfinished', 'averageAge', 'percentBusy'];

// Only what existed in Increment 3, by name. A field that was added later is not compared. (NFR28)
const FIGURES_3 = [...FIGURES, 'averageBlocked', 'defectPoints', 'defectsFound', 'defectsFixed', 'averageDefectCost', 'cardsTested', 'cardsHeldUp'];
const CARD_FIELDS = ['id', 'batch', 'column', 'part', 'workLeft', 'ownerId', 'startedDay', 'doneDay', 'neededCardId', 'builderId',
  'isUntouched', 'isTakenOver', 'devFinishedDay', 'gotStuck', 'stuckDays'];
const PROBLEM_FIELDS = ['column', 'textNumber', 'state', 'appearsAt', 'pointsLeft', 'appearedDay', 'isDue'];
const DEFECT_FIELDS = ['state', 'cost', 'pointsLeft', 'capacitySpent'];
const WAITING_FIELDS = ['cardId', 'column', 'reason', 'waitsFor'];

// What Increment 4 added to those. (NFR34)
const FIGURES_4 = [...FIGURES_3, 'value', 'urgentDays', 'wastedPoints', 'wastedCards'];
const CARD_FIELDS_4 = [...CARD_FIELDS, 'worth', 'isUrgent', 'capacitySpent'];

// What Increment 5 added to those. (NFR43)
const FIGURES_5 = [...FIGURES_4, 'stressedDays'];

// What Increment 6 added to those. (NFR48, NFR53)
const FIGURES_6 = [...FIGURES_5, 'stressDefectsMade', 'stressDefectsFound'];
const CARD_FIELDS_6 = [...CARD_FIELDS_4, 'isSensitive', 'stressedBuilders'];

const pick = (names, object) => object && names.map((name) => object[name]);
const hash = (value) => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);

// When every card was started and finished, and where it ended up.
function fingerprint(cards) {
  return hash(cards.map(({ id, startedDay, doneDay, column, part }) => [id, startedDay, doneDay, column, part]));
}

// The whole story of every card, with its trouble and who built it.
function fingerprintOfCards(cards, fields = CARD_FIELDS) {
  return hash(cards.map((card) => [
    ...pick(fields, card), pick(engine.WORKING_COLUMNS, card.work), pick(PROBLEM_FIELDS, card.problem), pick(DEFECT_FIELDS, card.defect),
  ]));
}

function fingerprintOfDays(days) {
  return hash(days.map((day) => [
    ...pick(['day', 'backlog', 'doing', 'done'], day), day.waiting.map((card) => pick(WAITING_FIELDS, card)),
  ]));
}

function playGame(seed, options, describeOutcome, start = ({ round }) => engine.startDay(round)) {
  const game = engine.newGame(seed, options);
  return engine.ROUND_POLICIES.map((_, index) => {
    start(game);
    while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
    const outcome = describeOutcome(game.results[index], game.round);
    engine.startNextRound(game);
    return outcome;
  });
}

// These figures, with every card on the board, every card that left it, and every day.
function describeWithCards(figures, cardFields = CARD_FIELDS_4) {
  return (result, { cards, droppedCards, days }) => [
    ...pick(figures, result),
    fingerprintOfCards(cards, cardFields),
    fingerprintOfCards(droppedCards, cardFields),
    fingerprintOfDays(days),
  ];
}

function assertSameGames(saved, options, describeOutcome, start) {
  assert.equal(saved.length, 200);
  saved.forEach((savedRounds, index) => {
    assert.equal(savedRounds.length, 3);
    assert.deepEqual(playGame(index + 1, options, describeOutcome, start), savedRounds, `The game with seed ${index + 1} is different`);
  });
}

test('NFR10 NFR18 with the new rules off, all 200 games give exactly the saved results, in every round', () => {
  assertSameGames(savedGames, { troubleIsOn: false, plansChange: false }, (result, { cards }) => (
    [...pick(FIGURES, result), fingerprint(cards)]
  ));
});

test('NFR28 with plans that never change, all 200 games give exactly the results saved from Increment 3, with every card and every day', () => {
  assertSameGames(savedGames3, { plansChange: false, stressIsOn: false }, (result, { cards, days }) => (
    [...pick(FIGURES_3, result), fingerprintOfCards(cards), fingerprintOfDays(days)]
  ));
});

test('NFR34 without mistakes from stress, all 200 games give exactly the results saved from Increment 4, with every card and every day', () => {
  assertSameGames(savedGames4, { stressIsOn: false }, describeWithCards(FIGURES_4));
});

test('NFR43 without mistakes from stress, all 200 games give exactly the results saved from Increment 5, with the stressed days', () => {
  assertSameGames(savedGames5, { stressIsOn: false }, describeWithCards(FIGURES_5));
});

test('NFR53 with every rule on, all 200 games give exactly the results saved from Increment 6, with every card and every day', () => {
  assertSameGames(savedGames6, {}, describeWithCards(FIGURES_6, CARD_FIELDS_6));
});

test('NFR48 with 2, 3 and 2 as the choice of the team, all 200 games give exactly the results saved from Increment 6', () => {
  assertSameGames(savedGames6, {}, describeWithCards(FIGURES_6, CARD_FIELDS_6), (game) => {
    const start = engine.startRound(game, { limits: { analysis: 2, dev: 3, test: 2 }, guess: 'more' });
    assert.deepEqual(start, { ok: true });
  });
});
