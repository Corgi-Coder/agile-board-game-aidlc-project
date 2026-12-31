'use strict';

// What the pages get to know, searched in whole games. A test that only looks at one moment could miss a secret.
const test = require('node:test');
const assert = require('node:assert/strict');
const messages = { ...require('../js/messages.js'), ...require('../service/incoming.js') };
const disclosure = require('../service/disclosure.js');
const { openRoom, playWholeGame, START } = require('./helpers/online.js');

const GAMES = [1, 2, 3].map((seed) => playWholeGame({ seed }));
const show = (online) => disclosure.showToAll(online);

// Everything that anyone gets at that moment.
function showEverything(online) {
  const senders = [{ role: 'facilitator' }, { role: 'watcher' }, ...online.places.map(({ placeId }) => ({ role: 'player', placeId }))];
  return [show(online), ...senders.map((sender) => disclosure.showToOne(online, sender, 0))];
}

function forEachMoment(run) {
  for (const { told } of GAMES) for (const online of told) run(online);
}

test('NFR83.3 BR42.1 no pass and no part of the link is in anything that everyone gets', () => {
  forEachMoment((online) => {
    const text = JSON.stringify(showEverything(online));
    for (const secret of [online.gameId, online.facilitatorPass, online.logNumber, ...online.places.map(({ pass }) => pass)]) {
      assert.ok(!text.includes(secret));
    }
  });
});

test('NFR83.4 BR42.1 nothing that is hidden makes any difference to what is sent', () => {
  let changedThings = 0;
  forEachMoment((online) => {
    if (online.phase === 'lobby' || online.phase === 'comparison') return;
    const other = structuredClone(online);
    const { game } = other;
    const { round } = game;
    game.seed += 1;
    Object.assign(round, { unwantedIds: [1, 2], hopRolls: {}, urgentCard: null, capacitySpent: 1, capacityTotal: 2, stressedDays: 3, cardsHeldUp: 4, untouched: [{ cardId: 1 }] });
    for (const points of Object.values(round.dailyCapacity)) points.fill(9, Math.min(round.day, round.dayCount));
    for (const card of [...round.cards, ...round.droppedCards]) {
      Object.assign(card, { work: null, capacitySpent: 77, isSensitive: !card.isSensitive, gotStuck: !card.gotStuck, stuckDays: 66 });
      for (const trouble of ['problem', 'defect']) {
        if (card[trouble] !== null && card[trouble].state !== 'hidden') continue;
        card[trouble] = card[trouble] === null ? { state: 'hidden', column: 'dev', textNumber: 1, pointsLeft: 5, cost: 5, isFromStress: true } : null;
        changedThings += 1;
      }
      if (!card.defect || card.defect.state === 'hidden') card.stressedBuilders = ['amir'];
    }
    if (online.phase === 'review' && !online.isRevealed) {
      game.results.at(-1).value += 100;
      game.reviews.at(-1).averageInProgress += 1;
    }
    assert.deepEqual(show(other), show(online));
  });
  assert.ok(changedThings > 1000);
});

test('NFR83.4 BR42.1 a problem and a defect are complete once they have appeared', () => {
  let count = 0;
  forEachMoment(({ game, ...online }) => {
    if (!game || online.phase === 'introduction') return;
    const { cards } = show({ game, ...online }).game;
    for (const { id, problem, defect } of game.round.cards) {
      for (const [real, shown] of [[problem, cards[id].problem], [defect, cards[id].defect]]) {
        const isKnown = real !== null && real.state !== 'hidden';
        assert.equal(shown === null, !isKnown);
        if (!isKnown) continue;
        for (const [name, value] of Object.entries(shown)) assert.deepEqual(value, real[name]);
        count += 1;
      }
    }
  });
  assert.ok(count > 50);
});

test('NFR83.4 no name of a hidden field is in anything that is sent', () => {
  const names = new Set();
  const collect = (value) => {
    if (typeof value !== 'object' || value === null) return;
    for (const [name, part] of Object.entries(value)) {
      names.add(name);
      collect(part);
    }
  };
  forEachMoment((online) => { if (online.phase !== 'comparison') collect(showEverything(online)); });
  for (const hidden of ['seed', 'pass', 'facilitatorPass', 'gameId', 'logNumber', 'work', 'dailyCapacity', 'hopRolls', 'hopCardId', 'unwantedIds', 'urgentCard',
    'isSensitive', 'appearsAt', 'removedPasses', 'clockStartedAt', 'messagesToday', 'lastUsedAt', 'facilitatorLostAt', 'capacityTotal']) {
    assert.ok(!names.has(hidden), hidden);
  }
});

test('FR47.5 BR42.2 the figures of a round come with the reveal, and the seed with the comparison', () => {
  const seen = new Set();
  forEachMoment((online) => {
    const { figures, seed } = show(online);
    const revealed = online.game ? online.game.results.length - Number(online.phase === 'review' && !online.isRevealed) : 0;
    assert.equal(figures.length, revealed);
    assert.equal(seed, online.phase === 'comparison' ? online.game.seed : undefined);
    figures.forEach(({ results, review }, index) => assert.deepEqual([results, review], [online.game.results[index], online.game.reviews[index]]));
    seen.add(`${online.phase} ${figures.length}`);
  });
  for (const moment of ['review 0', 'review 1', 'review 2', 'review 3', 'comparison 3']) assert.ok(seen.has(moment), moment);
});

test('BR42.4 every move and every end of a day is a change of its own, with what came of it', () => {
  const kinds = new Set();
  forEachMoment((online) => {
    const { latest, lastDayEnd, revision } = show(online);
    if (latest && latest.revision === revision) {
      assert.deepEqual(latest.result, { ...online.latest.result }); // Nothing that the sentence needs is missing.
      kinds.add(`${latest.type} ${latest.isComputer}`);
    }
    if (lastDayEnd && lastDayEnd.revision === revision) kinds.add(`day ${lastDayEnd.untouched.length > 0}`);
  });
  assert.deepEqual([...kinds].sort(), ['day false', 'day true', 'pass false', 'take false', 'take true', 'work false', 'work true']);
});

test('FR45.2 BR39.2 only the owner of a clock gets it, and only while it runs', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  const clockFor = (sender) => disclosure.showToOne(room.game, sender, 0).yourClock;
  assert.equal(clockFor(room.sender(0)), START);
  assert.deepEqual([clockFor({ role: 'facilitator' }), clockFor({ role: 'watcher' })], [null, null]);
  assert.ok(!JSON.stringify(show(room.game)).includes(String(START)));
  room.lead('pause');
  assert.equal(clockFor(room.sender(0)), null);
});

test('FR44.7 FR45.7 BR37.7 the state says who the game waits for, why it is paused, and what is filled in', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] });
  assert.deepEqual([show(room.game).waitingFor, show(room.game).pausedBecause, show(room.game).game], [[], null, null]);
  room.goToRound(1);
  assert.deepEqual(show(room.game).waitingFor, room.game.places.filter((_, index) => room.findMove(index)).map(({ placeId }) => placeId));
  room.lead('pause');
  assert.equal(show(room.game).pausedBecause, 'facilitator');
  room.playRound();
  assert.equal(show(room.game).timer.state, 'ready');
  room.lead('show-results', { round: 1 });
  room.lead('go-on', { phase: 'review', round: 1 });
  room.lead('guess', { guess: 'more' });
  assert.deepEqual(show(room.game).limitsAndGuess, { limits: { analysis: null, dev: null, test: null }, guess: 'more' });
  room.lead('start-round', { phase: 'introduction', round: 2 });
  assert.deepEqual(show(room.game).guesses, { 1: 'more' });
});

test('NFR81.4 with 12 people a move is at most 5 kB and the whole state at most 100 kB', () => {
  const { told } = playWholeGame({ players: Array(12).fill('Maximiliane Jo'), seed: 4 });
  const sizes = { move: 0, whole: 0 };
  const sizeOf = (value) => Buffer.byteLength(JSON.stringify(value));
  let before = show(told[0]);
  for (const online of told.slice(1)) {
    const after = show(online);
    const isMove = online.latest && online.latest.revision === online.revision;
    if (isMove) sizes.move = Math.max(sizes.move, sizeOf({ revision: online.revision, changes: messages.compare(before, after) }));
    sizes.whole = Math.max(sizes.whole, sizeOf({ ...after, ...disclosure.showToOne(online, { role: 'player', placeId: online.places[0].placeId }, 40) }));
    before = after;
  }
  assert.ok(sizes.move > 100 && sizes.move <= 5000, `a move of ${sizes.move} bytes`);
  assert.ok(sizes.whole > 5000 && sizes.whole <= 100000, `a whole state of ${sizes.whole} bytes`);
});
