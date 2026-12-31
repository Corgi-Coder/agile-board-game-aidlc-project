// Everything that is decided about an online game. It knows nothing about networks or storage: the time, random
// numbers and secrets are passed in as "tools", and so is "tell", which is called after every numbered change. The
// rules of the game itself are in engine.js. (ADR-002)
//
// Every function changes the game that it gets. After a refusal that copy is thrown away. (BR37.2)
(function () {
  'use strict';

  const engine = require('../js/engine.js');
  const incoming = require('./incoming.js');
  const themes = require('../js/themes.js');
  const timers = require('../js/timer.js');

  const FORM_VERSION = 1; // Of what is stored. It goes up when an older service could not read it. (NFR92.2)
  const KEPT_FOR = 24 * 60 * 60 * 1000; // After its last use. (FR49.3)
  const AWAY_AFTER = 30 * 1000; // (BR39.3)
  const GONE_AFTER = 10 * 1000; // For the facilitator. (BR40.6)
  const MOST_PLAYERS = engine.TEAM_SIZES.at(-1); // (BR36.4)
  const MOST_REMOVED_PASSES = 50;
  const NO_LIMITS = { analysis: null, dev: null, test: null };

  // One record for the whole game. (NFR87.1)
  function createGame({ gameId, facilitatorPass, logNumber, now }) {
    return {
      gameId,
      phase: 'lobby',
      themeId: themes.THEMES[0].id,
      facilitatorPass,
      // Someone who is lost still counts as connected until the 10 seconds are over. (BR40.6)
      isFacilitatorConnected: false,
      facilitatorLostAt: now,
      places: [],
      removedPasses: [],
      game: null,
      limitsSoFar: { ...NO_LIMITS },
      guessSoFar: null,
      isRevealed: false,
      timer: timers.createTimer(),
      isPausedByFacilitator: false,
      latest: null,
      lastDayEnd: null,
      lastUsedAt: now,
      revision: 0,
      formVersion: FORM_VERSION,
      logNumber,
      messagesToday: { count: 0, date: null },
    };
  }

  // Never a guess about a form that this service does not know. When the form changes, a game of the form before is
  // brought up to date here. (NFR92.2)
  function isReadable({ formVersion }) {
    return formVersion === FORM_VERSION;
  }

  function refuse(reason, details) {
    return { ok: false, reason, ...details };
  }

  // Every accepted change has the next number. (BR42.3)
  function changed(online, { tell }) {
    online.revision += 1;
    tell(online);
    return { ok: true };
  }

  const UNCHANGED = { ok: true, isUnchanged: true };

  // ---- Looking things up ----

  function findPlace(online, placeId) {
    return online.places.find((place) => place.placeId === placeId);
  }

  function isPresent({ isAway, isRemoved }) {
    return !isAway && !isRemoved;
  }

  // Of the reasons to pause that hold, the last one in the table of functional-spec.md, or null. (BR39.8)
  function whyPaused({ phase, isFacilitatorConnected, isPausedByFacilitator }) {
    if (phase !== 'lobby' && !isFacilitatorConnected) return 'facilitator-gone';
    if (phase !== 'board') return null;
    return isPausedByFacilitator ? 'facilitator' : null;
  }

  // The present people who could do something now. (BR37.7, BR38.1)
  function findWaitedFor({ phase, places, game }) {
    if (phase !== 'board') return [];
    return places.filter((place) => isPresent(place) && engine.hasPossibleMove(game.round, place.personId));
  }

  // ---- The check after a change (BR38.2, BR38.4) ----

  // The computer moves for those who are away or removed, and days end, for as long as nobody who is present has
  // something to do. Then the clocks are set.
  function settle(online, tools) {
    while (online.phase === 'board' && whyPaused(online) !== 'facilitator-gone' && online.places.some(isPresent)) {
      if (findWaitedFor(online).length > 0) break;
      const absent = online.places.filter((place) => !isPresent(place));
      if (online.isPausedByFacilitator && hasComputerMove(online.game.round, absent)) break;
      if (!makeComputerMove(online, absent, tools)) endDay(online, tools);
    }
    setClocks(online, tools);
  }

  // Tried on a copy, because only moving shows whether there is a move that a teammate would make. (BR38.5)
  function hasComputerMove(round, places) {
    const copy = structuredClone(round);
    return places.some(({ personId }) => engine.makeComputerMove(copy, personId));
  }

  // One move, for the first of these people in the order of the team who has one. (BR38.3)
  function makeComputerMove(online, places, tools) {
    for (const { personId } of places) {
      const action = engine.makeComputerMove(online.game.round, personId);
      if (action) {
        noteMove(online, tools, { ...action, isComputer: true });
        return true;
      }
    }
    return false;
  }

  // Each move is a change of its own, with what came of it. (BR42.4)
  function noteMove(online, tools, { personId, isComputer, type, cardId = null, column = null, result }) {
    online.latest = { revision: online.revision + 1, personId, isComputer, type, cardId, column, result };
    changed(online, tools);
  }

  // By the rules. After the last day comes the review, and with it goes the pause of the facilitator. (BR38.4, BR39.6)
  function endDay(online, tools) {
    const { untouched } = engine.endDayOfGame(online.game);
    online.lastDayEnd = { revision: online.revision + 1, untouched };
    for (const place of online.places) place.clockStartedAt = null;
    if (engine.isRoundOver(online.game.round)) {
      Object.assign(online, { phase: 'review', isRevealed: false, isPausedByFacilitator: false, timer: timers.reset(online.timer) });
    }
    changed(online, tools);
  }

  // The computer makes the moves of everyone who is not finished, whether they are there or not. (BR38.6, BR39.7)
  function finishDay(online, tools) {
    while (makeComputerMove(online, online.places, tools));
    endDay(online, tools);
  }

  // A clock runs only for someone who can do something. When everyone is away or removed, it runs for all of them, until
  // the computer plays the day. One that runs already is not touched. (BR39.1, BR39.7, BR39.8)
  function setClocks(online, { now }) {
    const { places, phase } = online;
    const able = phase === 'board' && !places.some(isPresent) ? places : findWaitedFor(online);
    const running = whyPaused(online) === null ? able : [];
    for (const place of online.places) {
      if (!running.includes(place)) place.clockStartedAt = null;
      else if (place.clockStartedAt === null) place.clockStartedAt = now;
    }
  }

  // ---- The time ----

  // What has to happen by now, however late it is. It does no harm to look too early or twice.
  function wake(online, tools) {
    const { now } = tools;
    const { revision } = online;
    if (online.isFacilitatorConnected && online.facilitatorLostAt !== null && now >= online.facilitatorLostAt + GONE_AFTER) {
      online.isFacilitatorConnected = false;
      changed(online, tools);
    }
    setClocks(online, tools); // Nobody becomes away in a pause. (BR40.6)
    const late = online.places.filter(({ clockStartedAt }) => clockStartedAt !== null && now >= clockStartedAt + AWAY_AFTER);
    if (late.length > 0) {
      const newlyAway = late.filter(isPresent);
      for (const place of newlyAway) place.isAway = true;
      if (newlyAway.length > 0) changed(online, tools);
      if (!online.places.some(isPresent)) finishDay(online, tools); // (BR39.7)
    }
    settle(online, tools);
    return { ok: true, isUnchanged: online.revision === revision };
  }

  // The earliest moment at which one of these has to be looked at.
  function nextWakeUp({ places, isFacilitatorConnected, facilitatorLostAt, lastUsedAt }) {
    const clocks = places.filter(({ clockStartedAt }) => clockStartedAt !== null).map(({ clockStartedAt }) => clockStartedAt + AWAY_AFTER);
    const gone = isFacilitatorConnected && facilitatorLostAt !== null ? [facilitatorLostAt + GONE_AFTER] : [];
    return Math.min(lastUsedAt + KEPT_FOR, ...clocks, ...gone);
  }

  // ---- Connections (BR40) ----

  // Says who has this pass. Someone who was removed only watches from then on. (BR36.9, BR40.4)
  function findRole(online, pass) {
    if (pass === online.facilitatorPass) return { role: 'facilitator' };
    if (online.removedPasses.includes(pass)) return { role: 'watcher', isRemoved: true };
    const place = online.places.find((each) => each.pass === pass);
    return place ? { role: 'player', placeId: place.placeId } : { role: 'watcher' };
  }

  // Someone who was away stays so until they do something. (BR39.5)
  function connect(online, { role, placeId }, tools) {
    if (role === 'facilitator') {
      if (online.isFacilitatorConnected && online.facilitatorLostAt === null) return UNCHANGED;
      Object.assign(online, { isFacilitatorConnected: true, facilitatorLostAt: null });
    } else {
      const place = findPlace(online, placeId);
      if (place.isConnected) return UNCHANGED; // After a restart of the service nobody was lost yet. (BR40.8)
      place.isConnected = true;
    }
    changed(online, tools);
    settle(online, tools);
    return { ok: true };
  }

  // A player keeps their place and their clock. Silence took the 10 seconds of the facilitator already. (BR40.5, BR40.6)
  function disconnect(online, { role, placeId }, tools, { isSilent = false } = {}) {
    if (role === 'facilitator') {
      online.facilitatorLostAt = isSilent ? tools.now - GONE_AFTER : tools.now;
      wake(online, tools);
      return { ok: true };
    }
    findPlace(online, placeId).isConnected = false;
    return changed(online, tools);
  }

  // ---- The lobby (BR36) ----

  function countFreePlaces({ phase, places }) {
    return phase === 'lobby' ? MOST_PLAYERS - places.length : 0;
  }

  // Someone who opened the link and can still join is not watching, until they choose that. (BR36.4)
  function isWatching(online, { role, isRemoved, isWatching: hasChosen }) {
    return role === 'watcher' && Boolean(hasChosen || isRemoved || countFreePlaces(online) === 0);
  }

  // The name of someone who only watches, tidied like that of a player, or '' without one. (NFR86.2)
  function nameWatcher(name) {
    return incoming.cleanName(engine.tidyName(incoming.cleanName(name), 0, ''));
  }

  function characterOf({ themeId }, { characterNumber }) {
    return themes.findTheme(themeId).characters[characterNumber - 1];
  }

  function firstFreeCharacter({ places, themeId }) {
    const taken = places.map(({ characterNumber }) => characterNumber);
    return themes.findTheme(themeId).characters.findIndex((_, index) => !taken.includes(index + 1)) + 1;
  }

  // Tidied, and never refused. An empty name becomes the ready-made one of the character. (BR36.2, NFR86.2)
  function giveName(online, place, name) {
    const readyMade = characterOf(online, place).name;
    const tidied = engine.tidyName(incoming.cleanName(name), 0, readyMade);
    place.name = incoming.cleanName(tidied) || readyMade; // Making it shorter can cut a character in half.
    place.isTyped = place.name !== readyMade;
  }

  function join(online, { isRemoved }, { name, character }, tools) {
    if (isRemoved) return refuse('removed');
    if (online.places.length >= MOST_PLAYERS) return refuse('full');
    const pass = tools.makeSecret();
    const place = {
      placeId: online.revision + 1, // Never used again, because the number of the change only goes up.
      pass,
      name: '',
      isTyped: false,
      characterNumber: character || firstFreeCharacter(online),
      personId: null,
      isConnected: true,
      isAway: false,
      isRemoved: false,
      clockStartedAt: null,
    };
    giveName(online, place, name);
    online.places.push(place);
    changed(online, tools);
    return { ok: true, pass, placeId: place.placeId };
  }

  function changeMe(online, { placeId }, { name, character }, tools) {
    const place = findPlace(online, placeId);
    place.characterNumber = character;
    giveName(online, place, name);
    return changed(online, tools);
  }

  // The browser becomes a visitor again, who can join as someone new.
  function leave(online, { placeId }, message, tools) {
    online.places = online.places.filter((place) => place.placeId !== placeId);
    changed(online, tools);
    return { ok: true, freedPlaceId: placeId };
  }

  function chooseTheme(online, sender, { theme }, tools) {
    online.themeId = theme;
    for (const place of online.places) if (!place.isTyped) place.name = characterOf(online, place).name;
    return changed(online, tools);
  }

  // The names lock, and the roles go by the order of joining. (BR36.8)
  function startGame(online, sender, message, tools) {
    if (online.places.length < engine.TEAM_SIZES[0]) return refuse('too-few');
    const team = engine.createTeam(online.places.length, online.places.map(({ name }) => name));
    online.places.forEach((place, index) => { place.personId = team[index].id; });
    online.game = engine.newGame(Math.floor(tools.random() * engine.SEED_COUNT), { team });
    online.phase = 'introduction';
    return changed(online, tools);
  }

  // ---- What the facilitator can always do ----

  // In the lobby the place becomes free. In a game the person stays, without the name, and the computer plays for
  // them. The pass is refused from then on. (BR36.9)
  function remove(online, sender, { place: placeId }, tools) {
    const place = findPlace(online, placeId);
    if (!place || place.isRemoved) return refuse('no-such-player');
    online.removedPasses = [...online.removedPasses, place.pass].slice(-MOST_REMOVED_PASSES);
    if (online.phase === 'lobby') {
      online.places = online.places.filter((each) => each !== place);
    } else {
      Object.assign(place, { isRemoved: true, isAway: false, isConnected: false, isTyped: false, name: characterOf(online, place).name });
      engine.correctNames(online.game.team, online.places.map(({ name }) => name));
    }
    changed(online, tools);
    settle(online, tools);
    return { ok: true, removedPlaceId: placeId };
  }

  // Back to the lobby of the same link, with the people who are still in it. (BR44.1)
  function startOver(online, sender, message, tools) {
    if (online.phase === 'lobby') return UNCHANGED;
    const places = online.places.filter(({ isRemoved }) => !isRemoved)
      .map((place) => ({ ...place, personId: null, isAway: false, clockStartedAt: null }));
    Object.assign(online, {
      phase: 'lobby', places, game: null, limitsSoFar: { ...NO_LIMITS }, guessSoFar: null, isRevealed: false, timer: timers.createTimer(),
      isPausedByFacilitator: false, latest: null, lastDayEnd: null,
    });
    return changed(online, tools);
  }

  // The service deletes the record. (BR44.2)
  function close() {
    return { ...UNCHANGED, isClosed: true };
  }

  // ---- Rounds and reviews (BR41) ----

  // Only what the team may choose. What is still empty is asked for at the start. (BR41.2)
  function fillInLimits(online, sender, { limits }, tools) {
    const refusal = engine.whyNotLimits(limits, online.game.round.numbers);
    const columns = refusal ? refusal.columns.filter((column) => limits[column] !== null) : [];
    if (columns.length > 0) return refuse('limits-missing', { columns });
    online.limitsSoFar = limits;
    return changed(online, tools);
  }

  function fillInGuess(online, sender, { guess }, tools) {
    online.guessSoFar = guess;
    return changed(online, tools);
  }

  function startRound(online, sender, message, tools) {
    const result = engine.startRound(online.game, { limits: online.limitsSoFar, guess: online.guessSoFar });
    if (!result.ok) return result;
    Object.assign(online, { phase: 'board', latest: null, lastDayEnd: null });
    changed(online, tools);
    settle(online, tools); // The start of a day is a change too. (BR38.2)
    return { ok: true };
  }

  function showResults(online, sender, message, tools) {
    if (online.isRevealed) return UNCHANGED;
    online.isRevealed = true;
    return changed(online, tools);
  }

  // On to the next introduction, or after the last round to the comparison. (BR41.1)
  function goOn(online, sender, message, tools) {
    if (!online.isRevealed) return refuse('results-first');
    const { ok } = engine.startNextRound(online.game);
    Object.assign(online, {
      phase: ok ? 'introduction' : 'comparison', limitsSoFar: { ...NO_LIMITS }, guessSoFar: null, isRevealed: false, timer: timers.reset(online.timer),
    });
    return changed(online, tools);
  }

  // (BR41.4)
  function useTimer(online, sender, { action }, tools) {
    if (typeof action === 'number') online.timer = timers.chooseMinutes(online.timer, action);
    else online.timer = { start: timers.start, pause: timers.pause, reset: timers.reset }[action](online.timer, tools.now);
    return changed(online, tools);
  }

  // ---- The board, for the facilitator ----

  function endDayForAll(online, sender, message, tools) {
    finishDay(online, tools);
    settle(online, tools);
    return { ok: true };
  }

  function pause(online, sender, message, tools) {
    if (online.isPausedByFacilitator) return UNCHANGED;
    online.isPausedByFacilitator = true;
    changed(online, tools);
    settle(online, tools);
    return { ok: true };
  }

  // (BR39.6)
  function startClocks(online, sender, message, tools) {
    if (!online.isPausedByFacilitator) return UNCHANGED;
    online.isPausedByFacilitator = false;
    changed(online, tools);
    settle(online, tools);
    return { ok: true };
  }

  // (BR41.3)
  function changeLimits(online, sender, { limits }, tools) {
    const result = engine.changeLimits(online.game.round, limits);
    if (!result.ok) return result;
    changed(online, tools);
    settle(online, tools);
    return { ok: true };
  }

  // ---- The board, for a player ----

  function comeBack(online, { placeId }, message, tools) {
    const place = findPlace(online, placeId);
    if (!place.isAway) return UNCHANGED;
    Object.assign(place, { isAway: false, clockStartedAt: null }); // With the full time. (BR39.5)
    changed(online, tools);
    settle(online, tools);
    return { ok: true };
  }

  // The person comes from the connection, and never from the message. (BR37.1)
  function move(online, { placeId }, { kind, card, column }, tools) {
    const place = findPlace(online, placeId);
    const { personId } = place;
    const { round } = online.game;
    const type = kind === 'clock-out' ? 'pass' : kind;
    const result = {
      work: () => engine.workOn(round, personId, card),
      take: () => engine.takeCard(round, personId, card, column),
      pass: () => engine.pass(round, personId),
    }[type]();
    if (!result.ok) return whoTookIt(round, personId, card, column) || result;
    Object.assign(place, { isAway: false, clockStartedAt: null }); // (BR39.1, BR39.5)
    noteMove(online, tools, { personId, isComputer: false, type, cardId: card, column, result });
    settle(online, tools);
    return { ok: true };
  }

  // When someone else just took the card into the column that was wanted. (BR37.4)
  function whoTookIt(round, personId, cardId, column) {
    const card = column && engine.findCard(round, cardId);
    if (!card || card.column !== column || card.part !== 'doing' || card.ownerId === null || card.ownerId === personId) return null;
    return refuse('taken-by', { personId: card.ownerId });
  }

  // ---- What people ask for (BR45.1) ----

  const isToday = ({ game: { roundIndex, round } }, message) => message.round === roundIndex + 1 && message.day === round.day;
  const isThisRound = ({ game: { roundIndex } }, message) => message.round === roundIndex + 1;

  // Who may ask for what, in which phase, and what has to be so as they saw it: the table "What people can ask for" of
  // functional-spec.md. (NFR83.2)
  const ACTIONS = {
    join: { role: 'watcher', phase: 'lobby', otherwise: 'names-locked', run: join },
    'change-me': { role: 'player', phase: 'lobby', otherwise: 'names-locked', run: changeMe },
    leave: { role: 'player', phase: 'lobby', otherwise: 'names-locked', run: leave },
    here: { role: 'player', run: comeBack },
    take: { role: 'player', phase: 'board', isStillTrue: isToday, run: move },
    work: { role: 'player', phase: 'board', isStillTrue: isToday, run: move },
    'clock-out': { role: 'player', phase: 'board', isStillTrue: isToday, run: move },
    theme: { role: 'facilitator', phase: 'lobby', otherwise: 'names-locked', run: chooseTheme },
    'start-game': { role: 'facilitator', phase: 'lobby', run: startGame },
    remove: { role: 'facilitator', run: remove },
    limits: { role: 'facilitator', phase: 'introduction', run: fillInLimits },
    guess: { role: 'facilitator', phase: 'introduction', run: fillInGuess },
    'start-round': { role: 'facilitator', phase: 'introduction', isStillTrue: isThisRound, run: startRound },
    'go-on': { role: 'facilitator', phase: 'review', isStillTrue: isThisRound, run: goOn },
    'end-day': { role: 'facilitator', phase: 'board', isStillTrue: isToday, run: endDayForAll },
    pause: { role: 'facilitator', phase: 'board', run: pause },
    'start-clocks': { role: 'facilitator', phase: 'board', run: startClocks },
    'change-limits': { role: 'facilitator', phase: 'board', isStillTrue: isToday, run: changeLimits },
    timer: { role: 'facilitator', phase: 'review', run: useTimer },
    'show-results': { role: 'facilitator', phase: 'review', isStillTrue: isThisRound, run: showResults },
    'start-over': { role: 'facilitator', run: startOver },
    close: { role: 'facilitator', run: close },
  };

  function whyNot(online, sender, message) {
    const { role, phase, otherwise = 'too-late', isStillTrue } = ACTIONS[message.kind];
    if (role !== sender.role) return role === 'player' && sender.role === 'watcher' ? 'watching' : 'not-allowed';
    if (phase && phase !== online.phase) return otherwise;
    if (role === 'player' && phase === 'board' && whyPaused(online) === 'facilitator-gone') return 'facilitator-gone';
    return isStillTrue && !isStillTrue(online, message) ? 'too-late' : null; // (BR37.3)
  }

  // Does it, or says why not. What is due by now comes first, also when the wake-up is late. (BR37.2)
  function act(online, sender, message, tools) {
    if (!Object.hasOwn(ACTIONS, message.kind)) return refuse('not-allowed');
    const { isUnchanged } = wake(online, tools);
    const reason = whyNot(online, sender, message);
    if (reason) return refuse(reason);
    const answer = ACTIONS[message.kind].run(online, sender, message, tools);
    if (!answer.ok) return answer;
    online.lastUsedAt = tools.now; // (BR44.3)
    return { ...answer, isUnchanged: Boolean(answer.isUnchanged) && isUnchanged };
  }

  module.exports = { FORM_VERSION, KEPT_FOR, createGame, isReadable, countFreePlaces, isWatching, nameWatcher, whyPaused, findWaitedFor, findRole, connect, disconnect, wake, nextWakeUp, act };
})();
