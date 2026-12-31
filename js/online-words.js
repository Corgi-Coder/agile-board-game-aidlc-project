// Turns the state of an online game into the words to show. The words about moves are those of view.js, so that both
// kinds of game say the same. It never touches the page and never changes the game.
(function () {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const engine = isNode ? require('./engine.js') : window.BoardGameEngine;
  const view = isNode ? require('./view.js') : window.BoardGameView;

  const COLUMN_NAMES = { analysis: 'Analysis', dev: 'Dev', test: 'Test', done: 'Done' };
  const MOST_PLAYERS = engine.TEAM_SIZES.at(-1);
  const ALERT_AFTER = 10; // In seconds. (BR39.2)
  const COUNTDOWN_AFTER = 20;
  const AWAY_AFTER = 30;
  const LONG_WITHOUT = 30; // Seconds without a connection, after which the limit of the day could be the reason.
  const DAY = 24 * 60 * 60 * 1000;

  // ---- The state as a game ----

  // The urgent card comes first, as in the game itself, and then the others by number.
  function listCards(cards) {
    return Object.values(cards).sort((first, second) => Number(second.isUrgent) - Number(first.isUrgent) || first.id - second.id);
  }

  // The game in the form that the shared screens know, made from what the service sent. What the service keeps to
  // itself is not in it.
  function toGame({ roundNumber, game, figures, guesses, seed }) {
    const { team, day, cards, droppedCards, news, limitHistory, personDays } = game;
    const roundIndex = roundNumber - 1;
    const policy = engine.ROUND_POLICIES[roundIndex];
    const today = Math.min(day, engine.ROUND_DAYS);
    const pointsOf = ({ id }) => [id, Array(today).fill(personDays[id] ? personDays[id].points : 0)];
    return {
      seed,
      team,
      roundIndex,
      results: figures.map(({ results }) => results),
      reviews: figures.map(({ review }) => review),
      guesses,
      round: {
        team,
        numbers: engine.numbersFor(team),
        policy: { ...policy, limits: limitHistory.length ? limitHistory.at(-1).limits : policy.limits },
        limitHistory,
        day,
        dayCount: engine.ROUND_DAYS,
        cards: listCards(cards),
        droppedCards,
        news,
        dailyCapacity: Object.fromEntries(team.map(pointsOf)),
        personDays,
      },
    };
  }

  // ---- Small helpers ----

  function joinWithAnd(names) {
    return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  }

  function count(number, one, more) {
    return `${number} ${number === 1 ? one : more}`;
  }

  function findPlaceOf({ people }, personId) {
    return people.find((person) => person.personId === personId);
  }

  function nameCard(isUrgent, cardId) {
    return isUrgent ? 'the urgent card' : `card ${cardId}`;
  }

  function isUrgentCard({ game }, cardId) {
    return Boolean(game && game.cards[cardId] && game.cards[cardId].isUrgent);
  }

  // In the time of the visitor, such as "7:00 PM". (NFR80.1)
  function describeTime(moment) {
    return new Date(moment).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, ' ');
  }

  // The daily limits start again at midnight UTC.
  function nextMidnight(now) {
    return (Math.floor(now / DAY) + 1) * DAY;
  }

  // ---- Moves and news ----

  // What came of the latest move, right after it. (BR42.4)
  function describeMove(state) {
    return view.describeAction(toGame(state).round, state.latest);
  }

  // A player hears what to do. After the last day this says only that the round is over.
  function describeDay(state) {
    const { you, lastDayEnd } = state;
    const game = toGame(state);
    const text = view.describeDay(game, lastDayEnd ? lastDayEnd.untouched : []);
    if (engine.isRoundOver(game.round)) return text;
    if (you.role !== 'player') {
      return text.replace(' Click a card to work on it.', '')
        .replace(/ Drag a card .*/, ' The players drag cards from the backlog into Analysis.');
    }
    if (game.round.day === 1) return text;
    return text.replace(/^Day \d+ begins\./, `Day ${game.round.day}. Work on your cards, or clock out when you are done.`);
  }

  // Whether what someone else did takes something from this person: a card that comes back, or a switch.
  function isCostFor({ game, latest: { type, cardId, result } }, personId) {
    if (type !== 'work' || personId === null) return false;
    return (result.defectFound && game.cards[cardId].builderId === personId) || result.urgentHolderId === personId;
  }

  // For everyone, with the ones before. (FR47.3, BR41.3)
  function describeLimitChange(state) {
    const { limits } = state.game.limitHistory.at(-2);
    const old = joinWithAnd(engine.WORKING_COLUMNS.map((column) => `${limits[column]} for ${COLUMN_NAMES[column]}`));
    return `${view.describeLimitChange(toGame(state).round)} Before that, they were ${old}.`;
  }

  const isNew = (part, before) => part !== null && part.revision > before.revision;

  function describeReturn({ game, you }) {
    const { passed, capacityLeft } = game.personDays[you.personId];
    return passed || capacityLeft === 0
      ? 'You are back. The computer finished your day, so you play again tomorrow.'
      : 'You are back. Carry on.';
  }

  // What to say after these changes, or null when the message that is there can stay: the answer to an own move, or
  // what someone else's move costs, and then the news of a new day. Moves of others are not read out one by one.
  // (BR37.6, BR42.4)
  function describeNews({ before, states }) {
    const last = states.at(-1);
    const { personId } = last.you;
    const isAwayIn = (state) => personId !== null && findPlaceOf(state, personId)?.isAway;
    const parts = isAwayIn(before) && isAwayIn(last) === false ? [describeReturn(last)] : [];
    for (const state of states) {
      const { latest, revision } = state;
      if (!latest || latest.revision !== revision || !isNew(latest, before)) continue;
      const isOwn = latest.personId === personId && !latest.isComputer;
      if (isOwn || isCostFor(state, personId)) parts.splice(0, parts.length, describeMove(state)); // Only the last one.
    }
    const dayEnd = states.findLast((state) => state.lastDayEnd && state.lastDayEnd.revision === state.revision && isNew(state.lastDayEnd, before));
    if (dayEnd) parts.push(describeDay(dayEnd));
    const changed = states.find((state) => state.game && before.game && state.game.limitHistory.length > before.game.limitHistory.length && before.phase === 'board');
    if (changed) parts.push(describeLimitChange(changed));
    if (last.phase === 'board' && before.phase !== 'board') parts.push(describeDay(last));
    return parts.length ? parts.join(' ') : null;
  }

  // ---- Refusals ----

  const ONLINE_REASONS = {
    watching: 'You are watching, so you cannot make moves.',
    'not-allowed': 'You cannot do that in this game.',
    'facilitator-gone': 'Waiting for the facilitator to come back.',
    'day-ended': 'You are finished for today.',
    'names-locked': 'The game has started, so this cannot be changed any more.',
    full: `All ${MOST_PLAYERS} places are taken. You can watch.`,
    'too-few': `At least ${engine.TEAM_SIZES[0]} players are needed.`,
    removed: 'The facilitator removed you from this game. You can still watch.',
    'no-such-player': 'That person is not in the game any more.',
    'results-first': 'Show the results first.',
    'limits-fixed': 'The limits were changed already.',
    'went-wrong': 'Something went wrong. Please try again.',
  };

  // What only an online game refuses. (BR37.3, BR37.4, BR36)
  function describeOnlineReason(state, { reason, details = {} }, cardId) {
    switch (reason) {
      case 'taken-by': {
        const card = nameCard(isUrgentCard(state, cardId), cardId);
        return `${findPlaceOf(state, details.personId).name} took ${card} just before you.`;
      }
      case 'too-late': return state.phase === 'board' ? 'That day had just ended.' : 'The game had just moved on.';
      case 'limits-missing':
      case 'guess-missing': return view.describeMissing({ reason, ...details });
      default: return ONLINE_REASONS[reason] || null;
    }
  }

  // The same form as in view.js: the reason, and what this person can do now. (FR44.3)
  function describeRefusal(state, refusal, cardId) {
    const text = describeOnlineReason(state, refusal, cardId);
    if (text) return { text, options: [], cardIds: [] };
    const { round } = toGame(state);
    const { options, ...message } = view.describeRefusal(round, state.you.personId, cardId, { ok: false, reason: refusal.reason, ...refusal.details });
    return { ...message, options: options.map((option) => (option === 'Pass' ? 'Clock out' : option)) };
  }

  // ---- What everyone is doing ----

  function isFinished({ game }, personId) {
    const { passed, capacityLeft } = game.personDays[personId];
    return passed || capacityLeft === 0;
  }

  // The first that fits. The look is a class of the box, and never the only sign. (BR37.6)
  function describeDoing(state, personId) {
    const { placeId, isRemoved, isAway } = findPlaceOf(state, personId);
    if (isRemoved) return { turn: '', look: 'away', label: 'Removed' };
    if (isAway) return { turn: '', look: 'away', label: 'Away' };
    if (personId === state.you.personId) {
      return isFinished(state, personId) ? { turn: '', look: 'own', label: 'Finished' } : { turn: 'You', look: 'own', label: null };
    }
    if (isFinished(state, personId)) return { turn: 'Finished', look: null, label: null };
    return { turn: state.waitingFor.includes(placeId) ? 'Busy' : 'Waiting', look: null, label: null };
  }

  // Calm on purpose: with twelve people anything more would change all the time. The boxes of the people say who is
  // still busy. (BR37.7)
  function describeProgress(state) {
    const playing = state.people.filter(({ isRemoved }) => !isRemoved);
    if (playing.length === 0) return 'The computer plays for everyone.';
    const finished = playing.filter(({ personId }) => isFinished(state, personId)).length;
    return `${finished} of ${count(playing.length, 'player', 'players')} ${finished === 1 ? 'has' : 'have'} finished today.`;
  }

  // Shown large for a moment when a day begins. (FR44.5)
  function describeNewDay({ roundNumber, game: { day, cards } }) {
    const finished = Object.values(cards).filter(({ doneDay }) => doneDay === day - 1).length;
    return { title: `Day ${day}`, text: day === 1 ? `Round ${roundNumber} begins` : `${count(finished, 'card', 'cards')} reached Done` };
  }

  // For a player who has just used their last point, or goes on after it. Null when they clocked out, which is a
  // choice, and when the computer played for them. "before" is null after a refusal. (BR37.10)
  function describeDayOver(before, state) {
    const { you: { personId }, latest, game } = state;
    if (!personId || !isFinished(state, personId) || findPlaceOf(state, personId).isAway) return null;
    if (before) {
      const isOwnMove = latest && latest.personId === personId && !latest.isComputer && latest.revision > before.revision;
      if (game.personDays[personId].passed || (isFinished(before, personId) && !isOwnMove)) return null;
    }
    return view.describeDayOver(toGame(state).round, personId, true);
  }

  // Between the last day and the review. (BR41.6)
  function describeRoundOver({ roundNumber }) {
    return { title: `Round ${roundNumber} complete`, text: 'Tabulating results' };
  }

  // The team does not wait for someone who is away, but they could still do something.
  function canDoSomething(state) {
    const { you: { placeId, personId }, waitingFor } = state;
    return waitingFor.includes(placeId) || (findPlaceOf(state, personId).isAway && engine.hasPossibleMove(toGame(state).round, personId));
  }

  // How this person stands, and how far the team is. (BR37.6, BR37.7)
  function describeStatus(state) {
    const { you: { personId }, pausedBecause } = state;
    const progress = describeProgress(state);
    if (pausedBecause === 'facilitator') return 'The clocks are paused. Take your time.';
    if (personId && isFinished(state, personId)) return `You are finished for today. ${progress}`;
    if (personId && !canDoSomething(state)) return `There is nothing you can do right now, but you can clock out. ${progress}`;
    return progress;
  }

  // Before the last points are given up, or null when nothing is lost. (BR37.5)
  function describeLoss(state) {
    if (!canDoSomething(state)) return null;
    const { capacityLeft } = state.game.personDays[state.you.personId];
    return `You can still do something today. Your ${count(capacityLeft, 'point is', 'points are')} lost when you clock out.`;
  }

  // For the facilitator only.
  function describeAway({ people }) {
    const playing = people.filter(({ isRemoved }) => !isRemoved);
    if (playing.length === 0) return 'No players are left. The computer plays on, one day every 30 seconds.';
    const names = playing.filter(({ isAway }) => isAway).map(({ name }) => name);
    if (names.length === 0) return null;
    if (names.length === playing.length) return 'Everyone is away. The computer plays on, one day every 30 seconds.';
    return `${joinWithAnd(names)} ${names.length === 1 ? 'has' : 'have'} been away for a while. The computer will finish their day.`;
  }

  // For a player whose clock runs, by the seconds since it started. (BR39.2)
  function describeAlert(name, seconds) {
    if (seconds < ALERT_AFTER) return null;
    if (seconds < COUNTDOWN_AFTER) return { text: `Your move, ${name}!`, isCountdown: false };
    const left = Math.ceil(AWAY_AFTER - seconds);
    return { text: `Your move, ${name}! The computer takes over ${left > 0 ? `in ${count(left, 'second', 'seconds')}` : 'now'}`, isCountdown: true };
  }

  // ---- The lobby, the introduction and the windows ----

  function describeCount({ people, watchers }) {
    const joined = `${people.length} of ${MOST_PLAYERS} players ${people.length === 1 ? 'has' : 'have'} joined`;
    return watchers.length === 0 ? joined : `${joined}, and ${count(watchers.length, 'person is', 'people are')} watching`;
  }

  // The names, and how many gave none. (FR43.4)
  function describeWatchers(watchers) {
    const names = watchers.filter(Boolean);
    const guests = watchers.length - names.length;
    const all = joinWithAnd(guests ? [...names, count(guests, 'guest', 'guests')] : names);
    return all && `Watching: ${all}`;
  }

  const NOT_CHOSEN = 'not chosen yet';

  // (BR41.2)
  function describeLimitsSoFar(limits) {
    return `Limits so far: ${engine.WORKING_COLUMNS.map((column) => `${COLUMN_NAMES[column]} ${limits[column] ?? NOT_CHOSEN}`).join(', ')}.`;
  }

  function describeGuessSoFar(guess) {
    return `Guess of the group: ${{ more: 'more', same: 'about the same', less: 'less' }[guess] || NOT_CHOSEN}.`;
  }

  // Before something that cannot be undone. After a finished round it says that the results go too. (BR43.3)
  function describeConfirmation(kind, { phase, figures }, name) {
    const lost = figures.length > 0 ? ' The results so far cannot be brought back.' : '';
    const canSave = phase === 'comparison';
    if (kind === 'start-over') {
      return { text: `Start over with the same link? Everyone goes back to the lobby, and the cards are new.${lost}`, yes: 'Start over', canSave };
    }
    if (kind === 'close') return { text: `Close the game for everyone? The game and all names are deleted.${lost}`, yes: 'Close the game', canSave };
    const after = phase === 'lobby' ? 'They cannot join again.' : 'The computer will play for them. They cannot come back as a player.';
    return { text: `Remove ${name} from the game? ${after}`, yes: `Remove ${name}`, canSave: false };
  }

  // ---- No connection ----

  const NEW_VERSION = 'There is a new version of the game. Reload the page to go on.';

  // On the first page, after a click that did not work. (BR35.4)
  function describeNoGame({ reason, backAt }, now) {
    const playHere = 'You can still play on this computer.';
    switch (reason) {
      case 'used-up': return `Online play is used up for today, and is back at ${describeTime(backAt)}. ${playHere}`;
      case 'too-many-games': return 'Too many games were started from your network. Try again in an hour.';
      case 'version': return NEW_VERSION;
      case 'no-game': return 'This game does not exist, or it was closed.';
      case 'from-disk': return 'An online game needs the public page. Open the link of the game in your browser instead.'; // (BR35.3)
      default:
        return `Online play is not available right now. If today's limit is used up, it is back at ${describeTime(nextMidnight(now))}. ${playHere}`;
    }
  }

  const TO_FIRST_PAGE = { text: 'To the first page', does: 'leave' };
  const RELOAD = { text: 'Reload', does: 'reload' };

  // The strip under the top bar, or null when all is well. The button does one of: take-over, reload, leave.
  function describeConnection({ kind, reason, backAt }, now, seconds) {
    if (kind === 'connected') return null;
    if (kind === 'lost') {
      const limit = seconds >= LONG_WITHOUT ? ` If today's limit is used up, online play is back at ${describeTime(nextMidnight(now))}.` : '';
      return { text: `No connection. Trying again... Your place is kept.${limit}`, button: null };
    }
    const [text, button = null] = {
      replaced: ['This game is open in another window.', { text: 'Use this window', does: 'take-over' }],
      version: [NEW_VERSION, RELOAD],
      'cannot-continue': ['This game was made with an older version, and cannot be continued.', TO_FIRST_PAGE],
      closed: ['The facilitator closed the game, and it was deleted.', TO_FIRST_PAGE],
      'no-game': [describeNoGame({ reason }, now), TO_FIRST_PAGE],
      full: ['This game is full.', TO_FIRST_PAGE],
      flood: ['Too many messages. Wait a moment.'],
      'game-limit': [`This game has reached its limit for today. It can go on at ${describeTime(backAt)}.`],
      'used-up': [`Online play is used up for today, and is back at ${describeTime(backAt)}.`],
      'watchers-off': ['Watching is not possible right now, so that the players can go on.'],
    }[reason] || ['Something went wrong. Reload the page to go on.', RELOAD];
    return { text, button };
  }

  const words = {
    toGame, describeTime, describeMove, describeDay, describeNews, describeRefusal, describeDoing, describeNewDay, describeDayOver, describeRoundOver, describeStatus, describeLoss,
    describeAway, describeAlert, describeCount, describeWatchers, describeLimitsSoFar, describeGuessSoFar, describeConfirmation, describeNoGame, describeConnection,
  };

  if (isNode) {
    module.exports = words;
  } else {
    window.BoardGameOnlineWords = words;
  }
})();
