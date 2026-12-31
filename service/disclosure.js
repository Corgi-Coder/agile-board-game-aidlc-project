// Decides what each page may know. Only what is written out here is sent, so something new in the rules stays secret
// until it is added here on purpose. The list is "What a page may know" in functional-spec.md. (BR42.1)
(function () {
  'use strict';

  const rooms = require('./online-room.js');

  // Nothing about a problem before it appears, not even that there is one. (NFR83.4)
  function showProblem(problem) {
    if (problem === null || problem.state === 'hidden') return null;
    const { column, textNumber, state, pointsLeft } = problem;
    return { column, textNumber, state, pointsLeft };
  }

  function showDefect(defect) {
    if (defect === null || defect.state === 'hidden') return null;
    const { state, cost, pointsLeft, isFromStress } = defect;
    return { state, cost, pointsLeft, isFromStress };
  }

  function showCard(card) {
    const {
      id, batch, worth, isUrgent, column, part, workLeft, ownerId, workedTodayBy, builderId, startedDay, devFinishedDay, doneDay,
      neededCardId, isUntouched, isTakenOver,
    } = card;
    const defect = showDefect(card.defect);
    return {
      id, batch, worth, isUrgent, column, part, workLeft, ownerId, workedTodayBy: [...workedTodayBy], builderId, startedDay, devFinishedDay, doneDay,
      neededCardId, isUntouched, isTakenOver, problem: showProblem(card.problem), defect,
      stressedBuilders: defect && defect.isFromStress ? [...card.stressedBuilders] : [],
    };
  }

  // The points of today only, and what this person did with them. (BR42.1)
  function showPersonDay({ day, dayCount, dailyCapacity, personDays }, id) {
    const { capacityLeft, mostExtraCards, played, passed, automatic, hadTimeToSpare, yesterday } = personDays[id];
    return { points: dailyCapacity[id][Math.min(day, dayCount) - 1], capacityLeft, mostExtraCards, played, passed, automatic, hadTimeToSpare, yesterday };
  }

  function showGame({ phase, game: { team, round } }) {
    const hasBegun = phase !== 'introduction'; // Before that, the new cards and points are not shown yet.
    return {
      team: team.map(({ id, name, specialties }) => ({ id, name, specialties: [...specialties] })),
      day: round.day,
      cards: hasBegun ? Object.fromEntries(round.cards.map((card) => [card.id, showCard(card)])) : {},
      droppedCards: round.droppedCards.map(showCard),
      news: round.news && { ...round.news },
      limitHistory: round.limitHistory.map(({ day, limits }) => ({ day, limits: { ...limits } })),
      personDays: hasBegun ? Object.fromEntries(team.map(({ id }) => [id, showPersonDay(round, id)])) : {},
    };
  }

  // Written out as well, so that a result can never bring along something that is still hidden. (BR42.4)
  const SHOWN_RESULT = [
    'ok', 'kind', 'spent', 'workDone', 'finished', 'problemAppeared', 'defectFound', 'switchingCost', 'builderSwitchingCost', 'mayGoBack',
    'urgentHolderId', 'urgentSwitchingCost', 'givenCardIds',
  ];

  function showMove(latest) {
    if (latest === null) return null;
    const { revision, personId, isComputer, type, cardId, column } = latest;
    const result = Object.fromEntries(SHOWN_RESULT.filter((name) => name in latest.result).map((name) => [name, latest.result[name]]));
    return { revision, personId, isComputer, type, cardId, column, result };
  }

  // Of the rounds that are revealed. The rules already have those of the round just played. (BR42.2)
  function showFigures({ phase, isRevealed, game }) {
    if (!game) return [];
    const isLastSecret = phase === 'review' && !isRevealed;
    return game.results.slice(0, isLastSecret ? -1 : undefined).map((results, index) => ({ results, review: game.reviews[index] }));
  }

  // The part that is the same for everyone. Every number of a change goes with one such state.
  function showToAll(online) {
    const { revision, phase, themeId, places, game, guessSoFar, limitsSoFar, latest, lastDayEnd, isRevealed, timer } = online;
    return {
      revision,
      phase,
      themeId,
      people: places.map(({ placeId, name, isTyped, characterNumber, personId, isConnected, isAway, isRemoved }) => (
        { placeId, name, isTyped, characterNumber, personId, isConnected, isAway, isRemoved }
      )),
      pausedBecause: rooms.whyPaused(online),
      waitingFor: rooms.findWaitedFor(online).map(({ placeId }) => placeId),
      roundNumber: game && game.roundIndex + 1,
      game: game && showGame(online),
      figures: showFigures(online),
      guesses: game ? Object.fromEntries(Object.entries(game.guesses)) : {},
      latest: showMove(latest),
      lastDayEnd,
      ...(phase === 'introduction' && { limitsAndGuess: { limits: limitsSoFar, guess: guessSoFar } }),
      ...(phase === 'review' && { isRevealed, timer }),
      ...(phase === 'comparison' && { seed: game.seed }), // For "What if?". (BR42.2)
    };
  }

  // The part that only this person gets, and what is not in the record. It is always sent whole.
  // watchers: the names of those who watch, '' for each without one.
  function showToOne(online, connection, watchers) {
    const { role, placeId = null, isRemoved = false } = connection;
    const place = online.places.find((each) => each.placeId === placeId);
    return {
      you: { role, placeId, personId: place ? place.personId : null, isRemoved, isWatching: rooms.isWatching(online, connection) },
      yourClock: place ? place.clockStartedAt : null, // (BR39.2)
      watchers,
    };
  }

  module.exports = { showToAll, showToOne };
})();
