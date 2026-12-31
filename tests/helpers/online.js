'use strict';

// Plays an online game in a test without a network. The time, the random numbers and the secrets come from here.
const engine = require('../../js/engine.js');
const rooms = require('../../service/online-room.js');

const START = Date.UTC(2026, 11, 28, 9, 0, 0);
const FACILITATOR = { role: 'facilitator' };
const WATCHER = { role: 'watcher' };

// A game with these players in the lobby. Everything that is told is kept in "told", as it was at that moment.
function openRoom({ players = [], random = () => 0.5 } = {}) {
  let secrets = 0;
  const makeSecret = () => { secrets += 1; return `secret-${secrets}`.padEnd(22, 'x'); };
  const room = {
    now: START,
    told: [],
    game: rooms.createGame({ gameId: makeSecret(), facilitatorPass: makeSecret(), logNumber: 'k3v9', now: START }),
    // As the service does: on a copy, which only counts when the answer is yes.
    act: (sender, kind, details = {}) => room.change((game) => rooms.act(game, sender, { kind, number: 1, ...details }, room.tools())),
    change(run) {
      const copy = structuredClone(room.game);
      const told = room.told.length;
      const answer = run(copy);
      if (answer.ok) room.game = copy;
      else room.told.length = told;
      return answer;
    },
    tools: () => ({ now: room.now, random, makeSecret, tell: (game) => room.told.push(structuredClone(game)) }),
    // Lets the time pass, and wakes up whenever the game asked for that.
    pass(seconds) {
      const end = room.now + 1000 * seconds;
      for (let next = rooms.nextWakeUp(room.game); next <= end; next = rooms.nextWakeUp(room.game)) {
        room.now = Math.max(room.now, next);
        room.change((game) => rooms.wake(game, room.tools()));
      }
      room.now = end;
    },
    connect: (sender) => room.change((game) => rooms.connect(game, sender, room.tools())),
    disconnect: (sender, details) => room.change((game) => rooms.disconnect(game, sender, room.tools(), details)),
    lead: (kind, details) => room.act(FACILITATOR, kind, details),
    // Makes a move as the player with this place in the team, counted from 0.
    play: (place, kind, details) => room.act(room.sender(place), kind, { ...room.moment(), ...details }),
    sender: (place) => ({ role: 'player', placeId: room.game.places[place].placeId }),
    moment: () => ({ round: room.game.game.roundIndex + 1, day: room.game.game.round.day }),
    round: () => room.game.game.round,
    join: (name, character = null) => room.act(WATCHER, 'join', { name, character }),
    // What this person could do now: work on a card, or take one into its next column.
    findMove(place) {
      const round = room.round();
      const { personId } = room.game.places[place];
      if (!engine.hasPossibleMove(round, personId)) return null;
      const work = round.cards.find(({ id }) => engine.canWorkOn(round, personId, id));
      if (work) return ['work', { card: work.id }];
      const take = round.cards.find(({ id }) => engine.canTake(round, personId, id));
      return take ? ['take', { card: take.id, column: engine.nextColumn(take.column) }] : null;
    },
    startGame() {
      room.lead('start-game');
      room.startRound();
      return room;
    },
    // Everyone with a possible move makes one, until that day is over.
    playDay(canPlay = () => true, random = () => 0) {
      const { day } = room.round();
      while (room.game.phase === 'board' && room.round().day === day) {
        const able = room.game.places.map((_, index) => index).filter((index) => canPlay(room.place(index)) && room.findMove(index));
        const place = able.length ? able[Math.floor(random() * able.length)] : -1;
        if (place === -1) return;
        const { ok, reason } = room.play(place, ...(random() > 0.95 ? ['clock-out', {}] : room.findMove(place)));
        if (!ok) throw new Error(`No move: ${reason}`);
      }
    },
    playRound() {
      while (room.game.phase === 'board') {
        const { ok, reason } = room.lead('end-day', room.moment());
        if (!ok) throw new Error(`The day cannot end: ${reason}`);
      }
      return room;
    },
    // To the board of this round.
    goToRound(round) {
      room.startGame();
      for (let before = 1; before < round; before += 1) {
        room.playRound();
        room.lead('show-results', { round: before });
        room.lead('go-on', { phase: 'review', round: before });
        room.startRound();
      }
      return room;
    },
    place: (index) => room.game.places[index],
    startRound() {
      const round = room.game.game.roundIndex + 1;
      if (round > 1) room.lead('guess', { guess: 'more' });
      if (round > 2) room.lead('limits', { limits: { analysis: 2, dev: 3, test: 2 } });
      return room.lead('start-round', { phase: 'introduction', round });
    },
  };
  room.connect(FACILITATOR);
  for (const name of players) room.join(name);
  room.told.length = 0;
  return room;
}


// Whole games, with everything that was told in them. The players clock out now and then, one of them goes away, and
// the facilitator ends some days.
function playWholeGame({ players = ['Jo', 'Kim', 'Bea', 'Al'], seed = 1 } = {}) {
  const random = createRandom(seed);
  const room = openRoom({ players, random });
  room.startGame();
  for (let round = 1; round <= 3; round += 1) {
    while (room.game.phase === 'board') {
      const { day } = room.round();
      if (day === 4) Object.assign(room.place(0), { isAway: true, clockStartedAt: null });
      if (day === 6) room.act(room.sender(0), 'here');
      if (day % 5 === 0) room.lead('end-day', room.moment());
      else room.playDay(({ isAway }) => !isAway, random);
    }
    room.lead('show-results', { round });
    room.lead('go-on', { phase: 'review', round });
    if (round < 3) room.startRound();
  }
  return room;
}

// Random numbers that are the same every time.
function createRandom(seed) {
  let state = seed * 7919;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

module.exports = { openRoom, START, FACILITATOR, WATCHER, playWholeGame, createRandom };
