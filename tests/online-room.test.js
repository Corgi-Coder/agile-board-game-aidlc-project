'use strict';

// What is decided about an online game, without a network and without waiting. (ADR-002)
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');
const themes = require('../js/themes.js');
const rooms = require('../service/online-room.js');
const { openRoom, WATCHER, createRandom } = require('./helpers/online.js');

// ---- A thin game through everything ----

test('FR43.1 BR36.1 a new game waits in the lobby, with nobody in it', () => {
  const { game } = openRoom();
  assert.deepEqual([game.phase, game.places, game.game, game.themeId], ['lobby', [], null, 'professional']);
});

test('FR43.2 FR43.6 people join with a name, and the start shares out the roles in the order of joining', () => {
  const room = openRoom({ players: [' Jo ', ''] });
  assert.deepEqual(room.game.places.map(({ name }) => name), ['Jo', 'Priya']); // An empty name gets that of the character.
  assert.equal(room.lead('start-game').ok, true);
  assert.equal(room.game.phase, 'introduction');
  assert.ok(room.game.places.every(({ isConnected }) => isConnected));
  assert.deepEqual(room.game.game.team.map(({ name, specialties }) => [name, specialties]), [['Jo', ['analysis', 'test']], ['Priya', ['dev']]]);
});

test('FR44.1 an accepted move changes the one game, and everyone is told once', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  const own = room.round().cards.find(({ ownerId }) => ownerId === room.game.places[0].personId);
  const { workLeft } = own;
  room.told.length = 0;
  assert.equal(room.play(0, 'work', { card: own.id }).ok, true);
  assert.ok(room.told[0].game.round.cards.find(({ id }) => id === own.id).workLeft < workLeft);
  assert.deepEqual([room.told[0].latest.personId, room.told[0].latest.cardId, room.told[0].latest.isComputer], ['amir', own.id, false]);
});

test('FR44.2 BR37.2 a refused move changes nothing, and gives the reason of the rules', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  const other = room.round().cards.find(({ ownerId }) => ownerId === room.game.places[1].personId);
  const before = structuredClone(room.game);
  room.told.length = 0;
  const answer = room.play(0, 'work', { card: other.id });
  assert.deepEqual([answer.ok, answer.reason], [false, 'not-your-card']);
  assert.deepEqual([room.game, room.told.length], [before, 0]);
  assert.deepEqual(engine.workOn(structuredClone(room.round()), 'amir', other.id), { ok: false, reason: 'not-your-card' });
});

test('FR43.8 someone without a place cannot move', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  assert.equal(room.act(WATCHER, 'work', { ...room.moment(), card: 1 }).ok, false);
});

// ---- What is remembered ----

test('NFR87.1 the record has the fields of entities.md and nothing else, in the lobby and in a game', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] });
  const fields = ['gameId', 'phase', 'themeId', 'facilitatorPass', 'isFacilitatorConnected', 'facilitatorLostAt', 'places', 'removedPasses', 'game',
    'limitsSoFar', 'guessSoFar', 'isRevealed', 'timer', 'isPausedByFacilitator', 'latest', 'lastDayEnd', 'lastUsedAt', 'revision', 'formVersion',
    'logNumber', 'messagesToday'];
  const placeFields = ['placeId', 'pass', 'name', 'isTyped', 'characterNumber', 'personId', 'isConnected', 'isAway', 'isRemoved', 'clockStartedAt'];
  for (const isInGame of [false, true]) {
    if (isInGame) room.startGame();
    assert.deepEqual(Object.keys(room.game), fields);
    for (const place of room.game.places) assert.deepEqual(Object.keys(place), placeFields);
    assert.deepEqual(JSON.parse(JSON.stringify(room.game)), room.game); // It can be stored as it is.
  }
});

test('NFR92.2 a stored game of this form goes on, and one of an older or unknown form is not opened', () => {
  const { game } = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  assert.equal(rooms.isReadable(game), true);
  for (const formVersion of [0, 99, undefined]) assert.equal(rooms.isReadable({ ...game, formVersion }), false);
});

// ---- The lobby ----

test('FR43.2 BR36.2 NFR86.2 a name is tidied and made shorter, never refused, and an empty one is that of the character', () => {
  const room = openRoom({ players: ['  Jo   Ann ', 'A very very long name', ' \u202E ', '<b>Al</b>', 'Jo Ann'] });
  assert.deepEqual(room.game.places.map(({ name, isTyped }) => [name, isTyped]),
    [['Jo Ann', true], ['A very very lo', true], ['Sam', false], ['<b>Al</b>', true], ['Jo Ann', true]]);
});

test('FR43.3 BR36.4 the 13th player is refused, and can join when a place becomes free', () => {
  const room = openRoom({ players: Array(12).fill('') });
  assert.deepEqual(room.join('Late'), { ok: false, reason: 'full' });
  room.act(room.sender(3), 'leave');
  assert.equal(room.join('Late').ok, true);
  assert.equal(room.game.places.at(-1).characterNumber, 4); // The first that nobody has. (BR36.7)
});

test('FR43.3 BR36.5 one player is not enough to start', () => {
  const room = openRoom({ players: ['Jo'] });
  assert.deepEqual(room.lead('start-game'), { ok: false, reason: 'too-few' });
  assert.equal(room.game.phase, 'lobby');
});

test('FR43.4 BR36.6 joining, changing, leaving and losing a connection are each told at once', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] });
  const steps = [() => room.join('Bea'), () => room.act(room.sender(0), 'change-me', { name: 'Joe', character: 5 }), () => room.act(room.sender(2), 'leave'),
    () => room.disconnect(room.sender(1)), () => room.connect(room.sender(1))];
  const seen = steps.map((step) => {
    step();
    return room.told.at(-1).places.map(({ name, isConnected }) => `${name}${isConnected ? '' : ' (gone)'}`).join();
  });
  assert.deepEqual(seen, ['Jo,Kim,Bea', 'Joe,Kim,Bea', 'Joe,Kim', 'Joe,Kim (gone)', 'Joe,Kim']);
  assert.equal(room.told.length, 5);
});

test('FR43.5 BR36.7 a ready-made name goes along with the character and the theme, and a typed one stays', () => {
  const room = openRoom({ players: ['Jo', ''] });
  room.lead('theme', { theme: 'nature' });
  const [typed, readyMade] = room.game.places;
  assert.equal(typed.name, 'Jo');
  assert.equal(readyMade.name, themes.findTheme('nature').characters[1].name);
  room.act(room.sender(1), 'change-me', { name: '', character: 7 });
  assert.equal(room.place(1).name, themes.findTheme('nature').characters[6].name);
  room.act(room.sender(1), 'change-me', { name: 'Jo', character: 1 });
  assert.deepEqual(room.game.places.map(({ name, characterNumber }) => [name, characterNumber]), [['Jo', 1], ['Jo', 1]]); // Both may be the same.
});

test('FR43.6 BR36.8 after the start names, characters, the theme and the number of players are locked', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  const locked = { ok: false, reason: 'names-locked' };
  assert.deepEqual(room.join('Late'), locked);
  assert.deepEqual(room.act(room.sender(0), 'change-me', { name: 'X', character: 1 }), locked);
  assert.deepEqual(room.act(room.sender(0), 'leave'), locked);
  assert.deepEqual(room.lead('theme', { theme: 'nature' }), locked);
  assert.equal(room.lead('start-game').reason, 'too-late');
});

test('FR43.7 BR36.9 NFR83.5 someone removed in the lobby is gone, and their pass gives nothing any more', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea'] });
  const { pass, placeId } = room.place(1);
  assert.equal(room.lead('remove', { place: placeId }).removedPlaceId, placeId);
  assert.deepEqual(room.game.places.map(({ name }) => name), ['Jo', 'Bea']);
  const role = rooms.findRole(room.game, pass);
  assert.deepEqual(role, { role: 'watcher', isRemoved: true });
  assert.deepEqual(room.act(role, 'join', { name: 'Kim', character: null }), { ok: false, reason: 'removed' });
  assert.equal(room.lead('remove', { place: 99 }).ok, false);
});

test('FR43.7 BR36.9 NFR83.5 someone removed in a game loses their name and rights, also after starting over', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea'] }).startGame();
  const { pass, placeId, personId } = room.place(1);
  room.lead('remove', { place: placeId });
  assert.deepEqual([room.place(1).name, room.place(1).isRemoved, room.game.game.team[1].name], ['Priya', true, 'Priya']);
  assert.equal(room.round().team[1].id, personId);
  assert.ok(!JSON.stringify(room.game).includes('Kim'));
  assert.equal(rooms.findRole(room.game, pass).role, 'watcher');
  room.lead('start-over');
  assert.deepEqual(room.game.places.map(({ name }) => name), ['Jo', 'Bea']);
  assert.equal(rooms.findRole(room.game, pass).isRemoved, true);
});

test('BR36.9 at most 50 removed passes are kept, and the oldest goes', () => {
  const room = openRoom();
  for (let count = 0; count < 52; count += 1) {
    room.join('Jo');
    room.lead('remove', { place: room.place(0).placeId });
  }
  assert.equal(room.game.removedPasses.length, 50);
});

// ---- Rights: every kind of message, for everyone (NFR83.1, NFR83.2) ----

test('NFR83.2 BR45.1 every kind is accepted only from the role and in the phase of the table', () => {
  const lobby = () => openRoom({ players: ['Jo', 'Kim'] });
  const board = () => openRoom({ players: ['Jo', 'Kim'] }).startGame();
  const review = () => board().playRound();
  const introduction = () => {
    const room = lobby();
    room.lead('start-game');
    return room;
  };
  const cases = [
    [lobby, 'watcher', 'join', { name: '', character: null }], [lobby, 'player', 'change-me', { name: '', character: 2 }], [lobby, 'player', 'leave', {}],
    [board, 'player', 'here', {}], [board, 'player', 'work', { card: 1 }], [board, 'player', 'clock-out', {}],
    [lobby, 'facilitator', 'theme', { theme: 'nature' }], [lobby, 'facilitator', 'start-game', {}],
    [introduction, 'facilitator', 'start-round', { phase: 'introduction' }], [introduction, 'facilitator', 'limits', { limits: { analysis: 1, dev: null, test: null } }],
    [introduction, 'facilitator', 'guess', { guess: 'more' }],
    [board, 'facilitator', 'end-day', {}], [board, 'facilitator', 'pause', {}], [board, 'facilitator', 'start-clocks', {}],
    [review, 'facilitator', 'timer', { action: 'start' }], [review, 'facilitator', 'show-results', {}],
    [board, 'facilitator', 'remove', {}], [lobby, 'facilitator', 'remove', {}], [board, 'facilitator', 'start-over', {}], [review, 'facilitator', 'close', {}],
  ];
  for (const [open, right, kind, details] of cases) {
    for (const role of ['facilitator', 'player', 'watcher', 'removed']) {
      const room = open();
      const senders = { facilitator: { role: 'facilitator' }, player: room.sender(0), watcher: WATCHER, removed: { role: 'watcher', isRemoved: true } };
      const answer = room.act(senders[role], kind, { round: 1, day: 1, place: room.place(1).placeId, ...details });
      assert.equal(answer.ok, role === right, `${kind} by ${role}: ${answer.reason}`);
    }
  }
  for (const [open, kind] of [[lobby, 'work'], [lobby, 'end-day'], [lobby, 'pause'], [introduction, 'clock-out'], [review, 'work'], [board, 'timer'], [board, 'show-results']]) {
    const room = open();
    const sender = ['work', 'clock-out'].includes(kind) ? room.sender(0) : { role: 'facilitator' };
    assert.equal(room.act(sender, kind, { round: 1, day: 1, card: 1, action: 'start' }).ok, false, `${kind} in ${room.game.phase}`);
  }
});

test('FR43.8 BR36.10 a watcher hears why their move is refused', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  assert.equal(room.act(WATCHER, 'work', { ...room.moment(), card: 1 }).reason, 'watching');
});

test('NFR83.1 BR37.1 a message that names another person counts for its sender', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  const kims = room.round().cards.find(({ ownerId }) => ownerId === room.place(1).personId);
  const answer = room.play(0, 'work', { card: kims.id, personId: room.place(1).personId, placeId: room.place(1).placeId });
  assert.equal(answer.reason, 'not-your-card');
});

// ---- The day ----

test('FR44.2 FR44.6 BR37.3 a late or double click never counts for the next day', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  const moment = room.moment();
  assert.equal(room.lead('end-day', moment).ok, true);
  assert.equal(room.round().day, 2);
  const before = structuredClone(room.game);
  assert.deepEqual(room.lead('end-day', moment), { ok: false, reason: 'too-late' });
  assert.deepEqual(room.act(room.sender(0), 'clock-out', moment), { ok: false, reason: 'too-late' });
  assert.deepEqual(room.game, before);
});

test('FR44.3 BR37.4 the first to take a card has it, and the other hears who, without losing points', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea'] }).goToRound(2);
  const card = room.round().cards.find(({ column }) => column === 'backlog').id;
  assert.equal(room.play(0, 'take', { card, column: 'analysis' }).ok, true);
  const points = room.round().personDays[room.place(1).personId].capacityLeft;
  assert.deepEqual(room.play(1, 'take', { card, column: 'analysis' }), { ok: false, reason: 'taken-by', personId: room.place(0).personId });
  assert.equal(room.round().personDays[room.place(1).personId].capacityLeft, points);
});

test('FR44.4 BR37.5 clocking out ends the day of that person, and a second time is refused', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  assert.equal(room.play(0, 'clock-out').ok, true);
  assert.deepEqual([room.round().personDays.amir.passed, room.round().day], [true, 1]);
  assert.equal(room.game.latest.type, 'pass');
  assert.equal(room.play(0, 'clock-out').reason, 'day-ended');
});

test('FR44.5 BR38.4 the day ends by itself when nobody has a possible move, and the next one starts', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea', 'Al'] }).startGame();
  room.playDay();
  assert.equal(room.round().day, 2);
  assert.deepEqual(room.game.lastDayEnd.untouched, []);
  assert.equal(room.game.lastDayEnd.revision, room.game.revision);
});

test('FR44.6 BR38.6 "End day" lets the computer finish everyone but those who clocked out, also while paused', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea', 'Al'] }).startGame();
  room.play(0, 'clock-out');
  room.lead('pause');
  room.told.length = 0;
  room.lead('end-day', room.moment());
  const movers = room.told.filter(({ round, latest }) => latest).map(({ latest }) => latest).filter(({ isComputer }) => isComputer);
  assert.ok(movers.length > 0);
  assert.ok(movers.every(({ personId }) => personId !== 'amir'));
  assert.equal(room.round().day, 2);
  assert.equal(room.told.at(-1).revision, room.told[0].revision + room.told.length - 1); // Each move has a number of its own. (BR42.4)
});

test('FR45.4 FR45.5 BR38.2 the computer only moves when nobody who is present can, one move at a time', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea', 'Al'] }).startGame();
  goAway(room, 1);
  while (room.round().day === 1) {
    const present = [0, 2, 3].find((index) => room.findMove(index));
    assert.notEqual(present, undefined); // After every change someone who is present can do something, or the day is over.
    const from = room.told.length;
    room.play(present, ...room.findMove(present));
    for (const { latest, game, places } of room.told.slice(from)) {
      if (latest.isComputer && game.round.day === 1) assert.equal(latest.personId, places[1].personId);
    }
  }
});

test('FR44.5 BR38.5 days always end, also with people who are away, in whole games of every size', () => {
  for (const size of [2, 4, 7, 12]) {
    const room = openRoom({ players: Array(size).fill('') });
    room.startGame();
    const random = createRandom(size);
    for (let round = 1; round <= 3; round += 1) {
      while (room.game.phase === 'board') {
        const { day } = room.round();
        if (random() < 0.4) goAway(room, Math.floor(random() * size));
        let steps = 0;
        while (room.game.phase === 'board' && room.round().day === day) {
          const able = room.game.places.map((_, index) => index).filter((index) => !room.place(index).isAway && room.findMove(index));
          if (able.length === 0) room.act(room.sender(0), 'here'); // Everyone is away.
          else {
            const place = able[Math.floor(random() * able.length)];
            assert.equal(room.play(place, ...(random() < 0.1 ? ['clock-out', {}] : room.findMove(place))).ok, true);
          }
          steps += 1;
          assert.ok(steps < 500, `day ${day} of round ${round} with ${size} people never ends`);
        }
      }
      room.lead('show-results', { round });
      room.lead('go-on', { phase: 'review', round });
      if (round < 3) room.startRound();
    }
    assert.equal(room.game.phase, 'comparison');
  }
});

// Someone who does nothing for 30 seconds, while the others move.
function goAway(room, index) {
  Object.assign(room.game.places[index], { isAway: true, clockStartedAt: null });
  room.change((game) => rooms.wake(game, room.tools()));
}

// ---- Clocks, away and pausing ----

test('FR45.1 BR39.1 a clock starts with the day and again after each own move, and not after a refused one or that of someone else', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  const start = room.now;
  assert.deepEqual(room.game.places.map(({ clockStartedAt }) => clockStartedAt), [start, start]);
  room.pass(5);
  room.play(0, 'work', { card: 99 });
  assert.equal(room.place(0).clockStartedAt, start);
  room.play(0, ...room.findMove(0));
  assert.deepEqual(room.game.places.map(({ clockStartedAt }) => clockStartedAt), [room.now, start]);
});

test('FR45.1 BR39.1 no clock runs for someone who can do nothing, and it starts at zero when they can', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea', 'Al'] }).startGame();
  const waiting = room.game.places.findIndex((_, index) => !room.findMove(index));
  room.play(0, 'clock-out');
  assert.equal(room.place(0).clockStartedAt, null);
  if (waiting >= 0) assert.equal(room.place(waiting).clockStartedAt, null);
  room.pass(5);
  room.lead('end-day', room.moment());
  assert.equal(room.place(0).clockStartedAt, room.now);
});

test('FR45.3 BR39.3 after 29.9 seconds a player is present, and after 30 seconds away', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  room.pass(20);
  room.play(0, ...room.findMove(0));
  room.pass(9.9);
  assert.equal(room.place(1).isAway, false);
  room.pass(0.1);
  assert.deepEqual([room.place(1).isAway, room.place(0).isAway], [true, false]);
  assert.equal(room.told.at(-1).places[1].isAway, true);
});

test('FR45.5 BR39.4 someone who is away stays so on later days, and gets no new clock', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea'] }).startGame();
  goAway(room, 1);
  room.lead('end-day', room.moment());
  assert.deepEqual([room.place(1).isAway, room.place(1).clockStartedAt], [true, null]);
});

test('FR45.6 BR39.5 doing anything brings a player back with a clock at zero, and connecting does not', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea'] }).startGame();
  goAway(room, 1);
  room.disconnect(room.sender(1));
  room.connect(room.sender(1));
  assert.equal(room.place(1).isAway, true);
  room.act(room.sender(1), 'here');
  assert.equal(room.place(1).isAway, false);
  if (room.findMove(1)) assert.equal(room.place(1).clockStartedAt, room.now);
  goAway(room, 2);
  const move = room.findMove(2);
  if (move) assert.equal(room.play(2, ...move).ok, true); // The move itself also says that they are there.
  assert.equal(room.place(2).isAway, !move);
});

test('FR45.7 BR39.6 while the facilitator has paused, nobody becomes away and the computer waits, but players can move', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea'] }).startGame();
  goAway(room, 2);
  room.lead('pause');
  assert.ok(room.game.places.every(({ clockStartedAt }) => clockStartedAt === null));
  room.pass(600);
  assert.deepEqual(room.game.places.map(({ isAway }) => isAway), [false, false, true]);
  room.told.length = 0;
  for (const index of [0, 1]) while (room.findMove(index) && room.round().day === 1) assert.equal(room.play(index, ...room.findMove(index)).ok, true);
  assert.ok(room.told.every(({ latest }) => !latest.isComputer));
  room.lead('start-clocks');
  assert.equal(room.place(2).isAway, true); // Away before the pause, and still. (BR39.8)
  assert.ok(room.told.some(({ latest }) => latest.isComputer) || room.round().day === 2 || room.findMove(0) || room.findMove(1));
});

test('BR39.6 the pause of the facilitator ends with the board it began on', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  room.lead('pause');
  room.playRound();
  assert.deepEqual([room.game.phase, room.game.isPausedByFacilitator], ['review', false]);
});

test('FR45.8 BR39.7 when everyone is away the computer finishes the day, and each next one after 30 seconds', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  room.pass(29);
  assert.equal(room.round().day, 1);
  room.pass(1);
  assert.deepEqual([rooms.whyPaused(room.game), room.round().day, room.game.latest.isComputer], [null, 2, true]);
  assert.deepEqual(room.game.places.map(({ isAway, clockStartedAt }) => [isAway, clockStartedAt]), [[true, room.now], [true, room.now]]);
  room.pass(29);
  assert.equal(room.round().day, 2);
  room.pass(1);
  assert.equal(room.round().day, 3);
  room.pass(3600);
  assert.equal(room.game.phase, 'review'); // Not further than the round.
});

test('FR43.7 FR45.8 BR39.7 when everyone was removed, the computer plays on to the end of the round', () => {
  for (const others of [['Jo', 'Kim'], ['Jo', 'Kim', 'Bea']]) { // With three, the last one is away.
    const room = openRoom({ players: others }).startGame();
    for (const index of [0, 1]) room.lead('remove', { place: room.place(index).placeId });
    if (others.length === 3) room.pass(30);
    const { day } = room.round();
    room.pass(29);
    assert.equal(room.round().day, day);
    room.pass(1);
    assert.deepEqual([room.round().day, room.game.latest.isComputer], [day + 1, true]);
    assert.deepEqual(room.game.places.slice(0, 2).map(({ isAway, isRemoved }) => [isAway, isRemoved]), [[false, true], [false, true]]);
    room.pass(300);
    assert.equal(room.game.phase, 'review');
  }
});

test('FR45.6 BR39.7 whoever comes back while everyone is away has the full time, and the others stay away', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  room.pass(50);
  room.act(room.sender(1), 'here');
  assert.deepEqual(room.game.places.map(({ isAway, clockStartedAt }) => [isAway, clockStartedAt]), [[true, null], [false, room.now]]);
  assert.equal(room.round().day, 2);
  room.pass(29);
  assert.equal(room.place(1).isAway, false);
});

test('FR45.7 FR45.8 BR39.7 with everyone away no day ends in a pause, or without the facilitator', () => {
  for (const [stop, goOn] of [
    [(room) => room.lead('pause'), (room) => room.lead('start-clocks')],
    [(room) => room.disconnect({ role: 'facilitator' }, { isSilent: true }), (room) => room.connect({ role: 'facilitator' })],
  ]) {
    const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
    room.pass(31);
    stop(room);
    room.pass(600);
    assert.equal(room.round().day, 2);
    goOn(room);
    room.pass(29);
    assert.equal(room.round().day, 2);
    room.pass(1);
    assert.equal(room.round().day, 3);
  }
});

test('FR46.3 BR40.5 a player without a connection is like one who is idle', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  room.disconnect(room.sender(1));
  room.pass(29.9);
  assert.deepEqual([room.place(1).isAway, room.place(1).isConnected], [false, false]);
  room.pass(0.1);
  assert.equal(room.place(1).isAway, true);
});

test('FR46.4 BR40.6 a facilitator who is gone for 9 seconds pauses nothing, and for 11 seconds everything', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  const { clockStartedAt } = room.place(0);
  room.disconnect({ role: 'facilitator' });
  room.pass(9);
  assert.deepEqual([rooms.whyPaused(room.game), room.play(0, ...room.findMove(0)).ok], [null, true]);
  room.connect({ role: 'facilitator' });
  assert.equal(room.place(1).clockStartedAt, clockStartedAt); // Nothing was touched.
  room.disconnect({ role: 'facilitator' });
  room.pass(11);
  assert.equal(rooms.whyPaused(room.told.at(-1)), 'facilitator-gone'); // Everyone was told.
  const moves = room.game.places.map((_, index) => room.play(index, 'clock-out').reason);
  assert.deepEqual(moves, ['facilitator-gone', 'facilitator-gone']);
  room.pass(60);
  assert.ok(room.game.places.every(({ isAway }) => !isAway));
  room.connect({ role: 'facilitator' });
  assert.equal(rooms.whyPaused(room.game), null);
  assert.equal(room.place(1).clockStartedAt, room.now); // From zero. (BR39.8)
});

test('BR40.2 BR40.6 a facilitator who is lost by silence is gone at once, and in the lobby people can still join', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] });
  room.disconnect({ role: 'facilitator' }, { isSilent: true });
  assert.equal(room.join('Bea').ok, true);
  room.connect({ role: 'facilitator' });
  room.startGame();
  room.disconnect({ role: 'facilitator' }, { isSilent: true });
  assert.equal(rooms.whyPaused(room.game), 'facilitator-gone');
});

test('BR39.8 a pause ends when all its reasons are gone, and the last one in the table is shown', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame();
  room.lead('pause');
  room.disconnect({ role: 'facilitator' }, { isSilent: true });
  assert.equal(rooms.whyPaused(room.game), 'facilitator-gone');
  room.connect({ role: 'facilitator' });
  assert.equal(rooms.whyPaused(room.game), 'facilitator');
  assert.equal(room.place(0).clockStartedAt, null);
});

// ---- Rounds and reviews ----

test('FR47.1 BR41.1 only the facilitator moves everyone on, once for each click', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame().playRound();
  assert.equal(room.lead('go-on', { phase: 'review', round: 1 }).ok, false); // The results are not shown yet.
  room.lead('show-results', { round: 1 });
  assert.equal(room.lead('go-on', { phase: 'review', round: 1 }).ok, true);
  assert.deepEqual([room.game.phase, room.game.game.roundIndex], ['introduction', 1]);
  assert.deepEqual(room.lead('go-on', { phase: 'review', round: 1 }), { ok: false, reason: 'too-late' });
  assert.equal(room.lead('start-round', { phase: 'introduction', round: 1 }).reason, 'too-late');
});

test('FR47.2 FR47.4 BR41.2 the limits and the guess are shown while they are filled in, and are needed to start', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).goToRound(2).playRound();
  room.lead('show-results', { round: 2 });
  room.lead('go-on', { phase: 'review', round: 2 });
  assert.deepEqual([room.game.limitsSoFar, room.game.guessSoFar], [{ analysis: null, dev: null, test: null }, null]);
  const start = () => room.lead('start-round', { phase: 'introduction', round: 3 });
  assert.deepEqual(start(), { ok: false, reason: 'limits-missing', columns: ['analysis', 'dev', 'test'] });
  room.lead('limits', { limits: { analysis: 2, dev: 3, test: null } });
  assert.deepEqual(room.told.at(-1).limitsSoFar, { analysis: 2, dev: 3, test: null });
  assert.equal(start().reason, 'limits-missing');
  room.lead('limits', { limits: { analysis: 2, dev: 3, test: 1 } });
  assert.equal(start().reason, 'guess-missing');
  room.lead('guess', { guess: 'less' });
  assert.equal(start().ok, true);
  assert.deepEqual([room.round().policy.limits, room.game.game.guesses[2]], [{ analysis: 2, dev: 3, test: 1 }, 'less']);
});

test('FR47.3 BR41.3 the limits can be changed once, in Round 3, and everyone sees the old and the new ones', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).goToRound(3);
  const change = (limits) => room.lead('change-limits', { ...room.moment(), limits });
  assert.equal(change({ analysis: 2, dev: 3, test: 2 }).reason, 'same-limits');
  assert.equal(change({ analysis: 1, dev: 3, test: 2 }).ok, true);
  assert.deepEqual(room.told.at(-1).game.round.limitHistory.map(({ limits }) => limits.analysis), [2, 1]);
  assert.equal(change({ analysis: 3, dev: 3, test: 2 }).reason, 'limits-fixed');
});

test('FR47.5 BR41.4 the timer of the review is for everyone and only the facilitator has its buttons', () => {
  const room = openRoom({ players: ['Jo', 'Kim'] }).startGame().playRound();
  assert.equal(room.game.isRevealed, false);
  room.lead('timer', { action: 2 });
  room.lead('timer', { action: 'start' });
  assert.deepEqual([room.game.timer.state, room.game.timer.endsAt], ['running', room.now + 120000]);
  room.pass(20);
  room.lead('timer', { action: 'pause' });
  assert.equal(room.game.timer.timeLeft, 100);
  room.lead('timer', { action: 'reset' });
  assert.equal(room.game.timer.state, 'ready');
  room.lead('show-results', { round: 1 });
  assert.equal(room.told.at(-1).isRevealed, true);
});

test('FR49.1 BR44.1 starting over keeps the link, the names and the characters, and draws new cards', () => {
  let draw = 0;
  const room = openRoom({ players: ['Jo', 'Kim'], random: () => { draw += 0.1; return draw; } }).goToRound(3);
  const { seed } = room.game.game;
  const { gameId } = room.game;
  goAway(room, 0);
  room.lead('start-over');
  const { phase, game, places, limitsSoFar, guessSoFar, latest, lastDayEnd } = room.game;
  assert.deepEqual([phase, game, limitsSoFar, guessSoFar, latest, lastDayEnd], ['lobby', null, { analysis: null, dev: null, test: null }, null, null, null]);
  assert.deepEqual(places.map(({ name, isAway, personId, clockStartedAt }) => [name, isAway, personId, clockStartedAt]), [['Jo', false, null, null], ['Kim', false, null, null]]);
  assert.equal(room.join('Bea').ok, true);
  room.lead('start-game');
  assert.notEqual(room.game.game.seed, seed);
  assert.equal(room.game.gameId, gameId);
});

test('FR49.3 BR44.3 moves, clicks of the facilitator and joining count as use, and nothing else does', () => {
  const room = openRoom({ players: ['Jo', 'Kim', 'Bea'] }).startGame();
  const isUse = (run) => {
    room.now += 1000;
    run();
    return room.game.lastUsedAt === room.now;
  };
  assert.equal(isUse(() => room.play(0, ...room.findMove(0))), true);
  assert.equal(isUse(() => room.lead('pause')), true);
  assert.equal(isUse(() => room.disconnect(room.sender(1))), false);
  assert.equal(isUse(() => room.connect(room.sender(1))), false);
  assert.equal(isUse(() => room.play(0, 'work', { card: 99 })), false);
  room.lead('start-clocks');
  room.pass(40);
  assert.ok(room.game.lastUsedAt < room.now); // What the computer does is no use.
});
