'use strict';

// The words of an online game. What the page makes from the state it gets has to say the same as the local game.
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');
const view = require('../js/view.js');
const words = require('../js/online-words.js');
const disclosure = require('../service/disclosure.js');
const rooms = require('../service/online-room.js');
const { openRoom, playWholeGame } = require('./helpers/online.js');

const GAMES = [playWholeGame({ seed: 5 }), playWholeGame({ seed: 6, players: Array(9).fill('') })];

// What this place gets, as the page has it.
function show(online, place = null) {
  const sender = place === null ? { role: 'facilitator' } : { role: 'player', placeId: online.places[place].placeId };
  return { ...disclosure.showToAll(online), ...disclosure.showToOne(online, sender, 0) };
}

test('BR42.4 FR44.8 for every move in whole games the page says the same as the local game', () => {
  const kinds = new Set();
  for (const { told } of GAMES) {
    for (const online of told) {
      const { latest, revision, game } = online;
      if (!latest || latest.revision !== revision) continue;
      assert.equal(words.describeMove(show(online)), view.describeAction(game.round, latest));
      const { result } = latest;
      kinds.add([latest.type, result.kind, result.problemAppeared, result.defectFound].filter(Boolean).join(' '));
    }
  }
  for (const kind of ['take', 'pass', 'work work', 'work work true', 'work clear', 'work fix']) assert.ok(kinds.has(kind), kind);
});

test('FR44.1 FR44.8 the board, the cards, the people, the news and the losses are those of the local game', () => {
  for (const { told } of GAMES) {
    for (const online of told.filter(({ phase, revision }) => phase === 'board' && revision % 3 === 0)) {
      const { round, roundIndex } = online.game;
      const game = words.toGame(show(online));
      const describe = (each, index) => ({
        columns: view.describeColumns(each).map(({ parts, ...column }) => ({ ...column, parts: parts.map(({ cards, ...part }) => [part, cards.map(({ id }) => id)]) })),
        cards: each.cards.map((card) => each.team.slice(0, 3).map(({ id }) => view.describeCard(each, card, id))),
        people: each.team.map(({ id }) => view.describePerson(each, id)),
        able: each.team.map(({ id }) => [engine.hasPossibleMove(each, id), engine.canPass(each, id)]),
        losses: view.describeLosses(each),
        day: view.describeDay({ roundIndex: index, round: each }, online.lastDayEnd ? online.lastDayEnd.untouched : []),
        limits: view.describeLimitsButton(each),
      });
      assert.deepEqual(describe(game.round, game.roundIndex), describe(round, roundIndex));
    }
  }
});

test('BR37.6 BR42.4 a refusal gives the same reason as the local game, with "Clock out" for "Pass"', () => {
  const moments = GAMES[0].told.filter(({ phase, revision }) => phase === 'board' && revision % 7 === 0);
  let count = 0;
  for (const online of moments) count += compareRefusals(online);
  assert.ok(count > 100);
});

function compareRefusals(online) {
  const { round } = online.game;
  let count = 0;
  for (const [place, { personId }] of online.places.entries()) {
    for (const { id, column } of round.cards) {
      const refusal = engine.whyNotTake(round, personId, engine.findCard(round, id), engine.nextColumn(column) || 'done');
      if (!refusal || refusal.reason === 'day-ended') continue;
      const { ok, reason, ...details } = refusal;
      const shown = words.describeRefusal(show(online, place), { reason, details }, id);
      const local = view.describeRefusal(round, personId, id, refusal);
      assert.deepEqual(shown, { ...local, options: local.options.map((option) => (option === 'Pass' ? 'Clock out' : option)) });
      count += 1;
    }
  }
  return count;
}

test('FR44.3 BR37.3 BR37.4 the refusals that only an online game has', () => {
  const room = openRoom({ players: ['Jo', 'Priya'] }).startGame();
  const state = show(room.game, 0);
  const say = (reason, details = {}) => words.describeRefusal(state, { reason, details }, 7).text;
  assert.equal(say('taken-by', { personId: room.place(1).personId }), 'Priya took card 7 just before you.');
  assert.equal(say('too-late'), 'That day had just ended.');
  assert.equal(say('watching'), 'You are watching, so you cannot make moves.');
  assert.equal(say('went-wrong'), 'Something went wrong. Please try again.');
  assert.equal(say('day-ended'), 'You are finished for today.');
  for (const reason of ['names-locked', 'full', 'too-few', 'removed', 'facilitator-gone', 'not-allowed', 'no-such-player', 'results-first', 'limits-fixed']) assert.ok(say(reason));
});

test('NFR79.3 every reason for which the service can refuse has words', () => {
  const source = require('node:fs').readFileSync(require.resolve('../service/online-room.js'), 'utf8');
  const state = show(openRoom({ players: ['Jo', 'Kim'] }).startGame().game, 0);
  const reasons = [...source.matchAll(/(?:refuse\(|otherwise: |otherwise = )'([a-z-]+)'/g)].map(([, reason]) => reason);
  assert.ok(reasons.length > 8);
  for (const reason of reasons) assert.doesNotThrow(() => words.describeRefusal(state, { reason, details: { personId: 'amir', columns: ['dev'] } }, 1), reason);
});

test('BR37.6 everyone sees for each person the first word that fits', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea', 'Al', 'Mo'] }).startGame();
  room.play(4, 'clock-out');
  room.lead('remove', { place: room.place(3).placeId });
  room.game.places[2].isAway = true;
  const state = show(room.game, 0);
  const doing = room.game.places.map(({ personId }) => words.describeDoing(state, personId));
  assert.deepEqual(doing[0], { turn: 'You', look: 'own', label: null });
  assert.equal(doing[1].turn, state.waitingFor.includes(room.place(1).placeId) ? 'Busy' : 'Waiting');
  assert.deepEqual(doing[2], { turn: '', look: 'away', label: 'Away' });
  assert.deepEqual(doing[3], { turn: '', look: 'away', label: 'Removed' });
  assert.deepEqual(doing[4], { turn: 'Finished', look: null, label: null });
});

test('FR44.7 BR37.7 the page says how many have finished, without names and without the latest move', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea', 'Al'] }).startGame();
  const say = () => words.describeStatus(show(room.game));
  assert.equal(say(), '0 of 4 players have finished today.');
  room.play(0, 'clock-out');
  assert.equal(say(), '1 of 4 players has finished today.');
  const other = [1, 2, 3].find((index) => room.findMove(index));
  room.play(other, ...room.findMove(other));
  assert.doesNotMatch(say(), /Latest|Waiting|Jo|Kim|Bea|Al/);
  room.lead('remove', { place: room.place(0).placeId });
  assert.match(say(), / of 3 players /); // The computer plays for whoever was removed.
  for (const index of [1, 2, 3]) room.lead('remove', { place: room.place(index).placeId });
  assert.equal(say(), 'The computer plays for everyone.');
});

test('FR44.5 each new day is announced with its number and what came of the day before', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  assert.deepEqual(words.describeNewDay(show(room.game)), { title: 'Day 1', text: 'Round 1 begins' });
  room.lead('end-day', room.moment());
  const state = show(room.game);
  assert.deepEqual(words.describeNewDay(state), { title: 'Day 2', text: '0 cards reached Done' });
  const [card] = Object.values(state.game.cards);
  const withOne = { ...state, game: { ...state.game, cards: { ...state.game.cards, [card.id]: { ...card, doneDay: 1 } } } };
  assert.equal(words.describeNewDay(withOne).text, '1 card reached Done');
});

test('BR37.6 FR45.7 the second line says how someone stands', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea', 'Al'] }).startGame();
  const state = show(room.game, 0);
  const own = (changes) => words.describeStatus({ ...state, ...changes });
  const personDays = (day) => ({ game: { ...state.game, personDays: { ...state.game.personDays, amir: { ...state.game.personDays.amir, ...day } } } });
  const kim = { waitingFor: [room.place(1).placeId] };
  assert.equal(own({ ...kim, ...personDays({ passed: true }) }), 'You are finished for today. 1 of 4 players has finished today.');
  assert.equal(own({ ...kim, ...personDays({ passed: false, capacityLeft: 2 }) }), 'There is nothing you can do right now, but you can clock out. 0 of 4 players have finished today.');
  assert.equal(own({ pausedBecause: 'facilitator' }), 'The clocks are paused. Take your time.');
});

test('BR37.10 only who runs out of points hears it, also through a teammate, and not who clocked out, is away or only watches', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  const before = show(room.game, 0);
  const own = (day, changes = {}) => ({
    ...before, ...changes, game: { ...before.game, personDays: { ...before.game.personDays, amir: { ...before.game.personDays.amir, ...day } } },
  });
  const spent = own({ capacityLeft: 0 });
  const banner = { title: 'No points left', text: 'You are finished for today' };
  assert.equal(words.describeDayOver(before, before), null);
  assert.deepEqual(words.describeDayOver(before, spent), banner); // Whoever took the last point.
  assert.equal(words.describeDayOver(spent, spent), null); // The moves of others do not say it again.
  assert.deepEqual(words.describeDayOver(null, spent), banner); // A refusal does.
  const move = (isComputer) => ({ latest: { revision: before.revision + 1, personId: 'amir', isComputer, type: 'take' } });
  assert.deepEqual(words.describeDayOver(spent, { ...spent, ...move(false) }), banner);
  assert.equal(words.describeDayOver(spent, { ...spent, ...move(true) }), null);
  assert.equal(words.describeDayOver(before, own({ passed: true })), null);
  assert.equal(words.describeDayOver(null, own({ passed: true })).title, 'No more work today');
  const people = before.people.map((each) => (each.personId === 'amir' ? { ...each, isAway: true } : each));
  assert.equal(words.describeDayOver(before, own({ capacityLeft: 0 }, { people })), null);
  assert.equal(words.describeDayOver(before, show(room.game)), null);
});

test('FR45.2 BR39.2 the alert comes after 10 seconds, counts down in the last 10, and ends', () => {
  assert.deepEqual([0, 9.9].map((seconds) => words.describeAlert('Jo', seconds)), [null, null]);
  assert.deepEqual(words.describeAlert('Jo', 10), { text: 'Your move, Jo!', isCountdown: false });
  assert.equal(words.describeAlert('Jo', 19.9).text, 'Your move, Jo!');
  assert.deepEqual(words.describeAlert('Jo', 21), { text: 'Your move, Jo! The computer takes over in 9 seconds', isCountdown: true });
  assert.equal(words.describeAlert('Jo', 29.5).text, 'Your move, Jo! The computer takes over in 1 second');
  assert.equal(words.describeAlert('Jo', 31).text, 'Your move, Jo! The computer takes over now');
});

// Everything that came in after the state before, for this place.
function follow(room, place, run) {
  const before = show(room.game, place);
  room.told.length = 0;
  run();
  return { before, states: room.told.map((online) => show(online, place)) };
}

test('FR44.8 BR42.4 the news: an own move, an own move that ends the day, and a new day', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  const own = follow(room, 0, () => room.play(0, ...room.findMove(0)));
  assert.equal(words.describeNews(own), words.describeMove(own.states[0]));
  const others = follow(room, 0, () => room.play(1, ...room.findMove(1)));
  if (room.round().day === 1) assert.equal(words.describeNews(others), null); // What was there stays.
  room.play(1, 'clock-out');
  while (room.findMove(0) && room.round().day === 1) {
    const { day } = room.round();
    const last = follow(room, 0, () => room.play(0, 'clock-out'));
    if (room.round().day === day) continue;
    assert.match(words.describeNews(last), /^Jo's day has ended\. Day 2\. Work on your cards, or clock out when you are done\. \d+ cards? reached Done yesterday\./);
  }
  const ended = follow(room, 0, () => room.lead('end-day', room.moment()));
  assert.match(words.describeNews(ended), /^Day 3\. Work on your cards/);
  const facilitator = follow(room, null, () => room.lead('end-day', room.moment()));
  assert.match(words.describeNews(facilitator), /^Day 4 begins\./);
});

test('FR44.8 on the first day only players read how to work on a card', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).goToRound(1);
  assert.equal(words.describeDay(show(room.game, 0)), 'Day 1 begins. Everyone has been given a card. Click a card to work on it.');
  assert.equal(words.describeDay(show(room.game)), 'Day 1 begins. Everyone has been given a card.');
  const pull = openRoom({ players: ['Jo', 'Kim'] }).goToRound(2);
  assert.match(words.describeDay(show(pull.game, 0)), /^Day 1 begins\. Drag a card/);
  assert.equal(words.describeDay(show(pull.game)), 'Day 1 begins. The players drag cards from the backlog into Analysis.');
});

test('BR42.4 a move of someone else that costs this person something is told to them', () => {
  let count = 0;
  for (const { told } of GAMES) {
    for (const [index, online] of told.entries()) {
      const { latest, revision, game } = online;
      if (!latest || latest.revision !== revision || latest.type !== 'work' || !latest.result.defectFound) continue;
      const { builderId } = engine.findCard(game.round, latest.cardId);
      if (builderId === latest.personId) continue;
      const place = online.places.findIndex(({ personId }) => personId === builderId);
      const news = words.describeNews({ before: show(told[index - 1], place), states: [show(online, place)] });
      assert.equal(news, view.describeAction(game.round, latest));
      count += 1;
    }
  }
  assert.ok(count > 0);
});

test('FR45.6 BR39.5 the words for coming back, also when the day is finished', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  room.game.places[0].isAway = true;
  const back = follow(room, 0, () => room.act(room.sender(0), 'here'));
  assert.equal(words.describeNews(back), 'You are back. Carry on.');
  room.game.places[0].isAway = true;
  room.round().personDays.amir.capacityLeft = 0;
  const late = follow(room, 0, () => room.act(room.sender(0), 'here'));
  assert.equal(words.describeNews(late), 'You are back. The computer finished your day, so you play again tomorrow.');
});

test('FR44.4 BR37.5 the words about clocking out say what is lost, only while there is something to do', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  const state = show(room.game, 0);
  assert.equal(words.describeLoss({ ...state, waitingFor: [] }), null);
  const { capacityLeft } = room.round().personDays.amir;
  assert.equal(words.describeLoss(state), `You can still do something today. Your ${capacityLeft} points are lost when you clock out.`);
  // Nobody waits for someone who is away, but their cards are still there.
  const away = { ...state, waitingFor: [], people: state.people.map((person, index) => ({ ...person, isAway: index === 0 })) };
  assert.equal(words.describeLoss(away), words.describeLoss(state));
  assert.equal(words.describeStatus(away), '0 of 2 players have finished today.');
});

test('FR45.4 BR39.7 the facilitator hears who is away', () => {
  const people = ['Sam', 'Kim', 'Bea'].map((name) => ({ name, isAway: false }));
  const say = (...away) => words.describeAway({ pausedBecause: null, people: people.map((each) => ({ ...each, isAway: away.includes(each.name) })) });
  assert.equal(say(), null);
  assert.equal(say('Sam'), 'Sam has been away for a while. The computer will finish their day.');
  assert.equal(say('Sam', 'Kim'), 'Sam and Kim have been away for a while. The computer will finish their day.');
  assert.equal(say('Sam', 'Kim', 'Bea'), 'Everyone is away. The computer plays on, one day every 30 seconds.');
  const removed = people.map((each) => ({ ...each, isRemoved: true }));
  assert.equal(words.describeAway({ people: removed }), 'No players are left. The computer plays on, one day every 30 seconds.');
});

test('FR43.4 BR36.6 the lobby counts players and people who are watching', () => {
  const count = (players, watching) => words.describeCount({ people: Array(players).fill({}), watchers: Array(watching).fill('Guest') });
  assert.equal(count(5, 1), '5 of 12 players have joined, and 1 person is watching');
  assert.equal(count(1, 0), '1 of 12 players has joined');
  assert.equal(count(12, 3), '12 of 12 players have joined, and 3 people are watching');
});

test('FR43.4 the names of those who watch are listed, and guests without a name are counted', () => {
  assert.equal(words.describeWatchers(['Ana', 'Ben']), 'Watching: Ana and Ben');
  assert.equal(words.describeWatchers(['', 'Ana', '']), 'Watching: Ana and 2 guests');
  assert.equal(words.describeWatchers(['']), 'Watching: 1 guest');
  assert.equal(words.describeWatchers([]), '');
});

test('NFR80.1 BR35.4 the time at which a limit starts again is that of the visitor', () => {
  const now = Date.UTC(2026, 11, 28, 15, 0, 0);
  const midnight = Date.UTC(2026, 11, 29);
  const expected = new Date(midnight).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, ' ');
  assert.equal(words.describeTime(midnight), expected);
  assert.equal(words.describeNoGame({ reason: 'no-answer' }, now),
    `Online play is not available right now. If today's limit is used up, it is back at ${expected}. You can still play on this computer.`);
  assert.equal(words.describeNoGame({ reason: 'used-up', backAt: midnight }, now),
    `Online play is used up for today, and is back at ${expected}. You can still play on this computer.`);
  assert.equal(words.describeNoGame({ reason: 'too-many-games' }, now), 'Too many games were started from your network. Try again in an hour.');
  assert.equal(words.describeNoGame({ reason: 'version' }, now), 'There is a new version of the game. Reload the page to go on.');
});

test('FR46.5 FR46.6 NFR80.1 BR45.2 BR45.3 every end of a connection has its words and its button', () => {
  const now = Date.UTC(2026, 11, 28, 15, 0, 0);
  const say = (connection, seconds = 0) => words.describeConnection(connection, now, seconds);
  assert.deepEqual(say({ kind: 'connected' }), null);
  assert.deepEqual(say({ kind: 'lost' }), { text: 'No connection. Trying again... Your place is kept.', button: null });
  assert.match(say({ kind: 'lost' }, 30).text, /Your place is kept\. If today's limit is used up, online play is back at \d+:\d\d [AP]M\.$/);
  assert.deepEqual(say({ kind: 'over', reason: 'replaced' }), { text: 'This game is open in another window.', button: { text: 'Use this window', does: 'take-over' } });
  assert.deepEqual(say({ kind: 'over', reason: 'version' }), { text: 'There is a new version of the game. Reload the page to go on.', button: { text: 'Reload', does: 'reload' } });
  assert.deepEqual(say({ kind: 'over', reason: 'closed' }), { text: 'The facilitator closed the game, and it was deleted.', button: { text: 'To the first page', does: 'leave' } });
  assert.equal(say({ kind: 'over', reason: 'full' }).text, 'This game is full.');
  assert.equal(say({ kind: 'waiting', reason: 'flood', backAt: now }).text, 'Too many messages. Wait a moment.');
  assert.match(say({ kind: 'waiting', reason: 'game-limit', backAt: now }).text, /^This game has reached its limit for today\. It can go on at \d/);
  assert.match(say({ kind: 'waiting', reason: 'used-up', backAt: now }).text, /^Online play is used up for today, and is back at \d.*\.$/);
  assert.equal(say({ kind: 'waiting', reason: 'watchers-off', backAt: now }).text, 'Watching is not possible right now, so that the players can go on.');
  assert.match(say({ kind: 'over', reason: 'cannot-continue' }).text, /cannot be continued/);
});

test('FR43.7 FR49.1 FR49.2 FR48.3 BR43.3 the confirmations, also after a finished round', () => {
  const ask = (kind, phase, figures) => words.describeConfirmation(kind, { phase, figures }, 'Sam');
  assert.deepEqual(ask('remove', 'lobby', []), { text: 'Remove Sam from the game? They cannot join again.', yes: 'Remove Sam', canSave: false });
  assert.equal(ask('remove', 'board', []).text, 'Remove Sam from the game? The computer will play for them. They cannot come back as a player.');
  assert.deepEqual(ask('start-over', 'board', []), { text: 'Start over with the same link? Everyone goes back to the lobby, and the cards are new.', yes: 'Start over', canSave: false });
  assert.deepEqual(ask('close', 'comparison', [{}]), {
    text: 'Close the game for everyone? The game and all names are deleted. The results so far cannot be brought back.', yes: 'Close the game', canSave: true,
  });
});

test('FR47.2 BR41.2 everyone else reads the limits and the guess that are filled in so far', () => {
  assert.equal(words.describeLimitsSoFar({ analysis: 2, dev: null, test: 3 }), 'Limits so far: Analysis 2, Dev not chosen yet, Test 3.');
  assert.deepEqual(['more', 'same', null].map(words.describeGuessSoFar), ['Guess of the group: more.', 'Guess of the group: about the same.', 'Guess of the group: not chosen yet.']);
});

test('FR47.6 FR47.7 the review and the comparison are those of the local game', () => {
  const [{ told }] = GAMES;
  for (const online of told.filter(({ phase, isRevealed }) => phase === 'comparison' || (phase === 'review' && isRevealed))) {
    const game = words.toGame(show(online));
    if (online.phase === 'review') assert.deepEqual(view.describeReview(game), view.describeReview(online.game));
    else {
      assert.deepEqual(view.describeComparison(game), view.describeComparison(online.game));
      const limits = { analysis: 2, dev: 3, test: 1 };
      assert.deepEqual(engine.playOneGame(game, limits), engine.playOneGame(online.game, limits)); // "What if?"
    }
  }
  const hidden = told.find(({ phase, isRevealed }) => phase === 'review' && !isRevealed);
  assert.deepEqual(view.describeReviewStart(words.toGame(show(hidden))), view.describeReviewStart(hidden.game));
  assert.equal(rooms.whyPaused(hidden), null);
});
