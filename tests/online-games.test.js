'use strict';

// Whole games, played in both ways, and how long the service needs for a move.
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');
const { playWholeGame } = require('./helpers/online.js');
const { startService } = require('./helpers/stand-in-cloudflare.js');

// Plays the same moves as this online game with the rules alone, as a game on one computer does.
function replay({ told }) {
  const first = told.find(({ game }) => game !== null).game;
  const game = engine.newGame(first.seed, { team: structuredClone(first.team) });
  let before = { phase: 'introduction', latest: null, lastDayEnd: null };
  for (const online of told) {
    const { phase, latest, lastDayEnd, revision } = online;
    if (phase === 'board' && before.phase === 'introduction') {
      engine.startRound(game, { limits: online.game.round.policy.limits, guess: online.game.guesses[online.game.roundIndex] });
    }
    if (phase === 'introduction' && before.phase === 'review') engine.startNextRound(game);
    if (latest && latest.revision === revision) {
      const { personId, type, cardId, column } = latest;
      if (type === 'work') engine.workOn(game.round, personId, cardId);
      if (type === 'take') engine.takeCard(game.round, personId, cardId, column);
      if (type === 'pass') engine.pass(game.round, personId);
    }
    if (lastDayEnd && lastDayEnd.revision === revision) engine.endDayOfGame(game);
    before = online;
  }
  return game;
}

test('NFR89.1 20 games give the same figures online as on one computer', () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    const online = playWholeGame({ players: Array(2 + (seed % 11)).fill(''), seed });
    const local = replay(online);
    const { game } = online.game;
    assert.equal(game.results.length, 3);
    assert.deepEqual(game.results, local.results);
    assert.deepEqual(game.reviews, local.reviews);
  }
});

test('NFR81.2 95% of the moves are decided, stored and told to 33 pages within 50 milliseconds', async () => {
  const service = await startService();
  const { gameId, pass } = await service.newGame();
  const facilitator = await service.openPage({ gameId, pass });
  const players = [];
  for (let count = 0; count < 12; count += 1) {
    const page = await service.openPage({ gameId });
    await page.ask('join', { name: 'Maximiliane Jo', character: null });
    players.push(page);
  }
  for (let count = 0; count < 20; count += 1) await service.openPage({ gameId });
  await facilitator.ask('start-game');
  await facilitator.ask('start-round', { phase: 'introduction', round: 1 });
  const { instance } = await service.roomOf(gameId);
  const times = [];
  const game = () => instance.online.game;
  while (instance.online.phase === 'board') {
    const { round } = game();
    const index = round.team.findIndex(({ id }) => engine.hasPossibleMove(round, id));
    const card = round.cards.find(({ id }) => engine.canWorkOn(round, round.team[index].id, id));
    service.clock.now += 150; // So that nobody sends too much.
    const start = performance.now();
    const answer = await players[index].ask('work', { card: card.id, round: 1, day: round.day });
    times.push(performance.now() - start);
    assert.equal(answer.kind, 'changes');
  }
  times.sort((first, second) => first - second);
  const slow = times[Math.floor(times.length * 0.95)];
  assert.ok(times.length > 100);
  if (process.env.SHOW_TIMES) process.stdout.write(`${times.length} moves, 95% within ${slow.toFixed(2)} ms, slowest ${times.at(-1).toFixed(2)} ms\n`);
  assert.ok(slow <= 50, `95% within ${slow.toFixed(1)} ms`);
});
