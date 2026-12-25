// Turns the game's state into the words, figures and highlights to show.
// It never touches the page and never changes the game. It needs engine.js.
(function () {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const engine = isNode ? require('./engine.js') : window.BoardGameEngine;

  const ROUND_NAMES = ['Push in batches', 'Pull', 'Pull with WIP limits'];
  const ROLES = { analysis: 'Analyst', dev: 'Developer', test: 'Tester' };
  const COLUMN_NAMES = { backlog: 'Backlog', analysis: 'Analysis', dev: 'Dev', test: 'Test', done: 'Done' };
  const PART_NAMES = { doing: 'Doing', ready: 'Waiting' };
  const COLUMN_PARTS = {
    backlog: [null],
    analysis: ['doing', 'ready'],
    dev: ['doing', 'ready'],
    test: ['doing'], // Finished Test work goes straight to Done. (FR2.1)
    done: [null],
  };

  // ---- Words and figures ----

  // At most one decimal, and none when it is a whole number.
  function formatNumber(value) {
    return String(Math.round(value * 10) / 10);
  }

  function formatCount(value, unit) {
    const text = formatNumber(value);
    return `${text} ${unit}${text === '1' ? '' : 's'}`;
  }

  function nameOf(personId) {
    return engine.findPerson(personId).name;
  }

  function titleOf(cardId) {
    return `Card ${cardId}`;
  }

  // ---- The round ----

  function describeRoundName(roundIndex) {
    return `Round ${roundIndex + 1} of ${engine.ROUND_POLICIES.length}: ${ROUND_NAMES[roundIndex]}`;
  }

  // One or two sentences on how this round works. (FR1.5)
  function describeIntroduction({ roundIndex, round: { policy } }) {
    const { batchSize, limits } = policy;
    const texts = [
      `Cards are handed out for you: whoever has no card is given one at once, in their own specialty if there is any. `
        + `Cards move in batches of ${batchSize}, so a finished card waits until the rest of its batch is finished too.`,
      'Now people choose their own work, one card at a time, and you can start as many as you like. '
        + 'Cards no longer move on by themselves: drag each waiting card into its next column, then click it to work on it.',
      limits && 'People still choose their own work, but each column has room for only a few cards: '
        + `Analysis ${limits.analysis}, Dev ${limits.dev} and Test ${limits.test}. `
        + 'When a column is full, finish a card, help someone or pass.',
    ];
    // True of the limits in engine.js, and checked by a test. (FR4.5)
    const reason = limits && 'Why these limits? Each is one card per specialist, plus one spare. '
      + 'Lower limits leave people without work, and higher ones let cards pile up.';
    return { title: describeRoundName(roundIndex), text: texts[roundIndex], reason };
  }

  function describeProgress({ roundIndex, round }) {
    const day = Math.min(round.day, engine.ROUND_DAYS);
    return { round: describeRoundName(roundIndex), day: `Day ${day} of ${engine.ROUND_DAYS}` };
  }

  // Announces the new day, or the end of the round. (FR1.2)
  function describeDay({ roundIndex, round, results }) {
    if (engine.isRoundOver(round)) {
      const { delivered, unfinished } = results[roundIndex];
      return `Round ${roundIndex + 1} is over: ${formatCount(delivered, 'card')} done, `
        + `${unfinished} started but not finished.`;
    }
    const start = `Day ${round.day} begins.`;
    if (round.day === 1) {
      return round.policy.assignment === 'push'
        ? `${start} Everyone has been given a card. Click a card to work on it.`
        : `${start} Drag a card from the backlog into Analysis, then click it to work on it.`;
    }
    const finished = round.cards.filter((card) => card.doneDay === round.day - 1).length;
    return `${start} ${formatCount(finished, 'card')} reached Done yesterday.`;
  }

  // ---- The board ----

  // Five columns, with the limit and its current count when there is one. (FR2.1, FR4.5)
  function describeColumns(round) {
    return engine.COLUMNS.map((column) => {
      const limit = round.policy.limits ? round.policy.limits[column] : undefined;
      const count = engine.countCards(round, column);
      return {
        id: column,
        name: COLUMN_NAMES[column],
        count,
        limit: limit === undefined ? null : `${count} of ${limit}`,
        isFull: limit !== undefined && count >= limit,
        parts: COLUMN_PARTS[column].map((part) => ({
          id: part,
          name: part && PART_NAMES[part],
          cards: round.cards.filter((card) => card.column === column && card.part === part),
        })),
      };
    });
  }

  function listCards(cards) {
    const ids = cards.map((card) => card.id);
    if (ids.length === 1) return `card ${ids[0]}`;
    return `cards ${ids.slice(0, -1).join(', ')} and ${ids[ids.length - 1]}`;
  }

  // Why a card in "ready" is not moving, and what to do about it. (FR2.2, FR2.5, FR4.3)
  function describeWaiting(round, card) {
    const next = COLUMN_NAMES[engine.nextColumn(card.column)];
    if (engine.isRoundOver(round)) return `Waiting for ${next}`;
    if (round.policy.assignment !== 'push') return `Drag to ${next}`;
    const holdingUp = engine.cardsHoldingUp(round, card);
    return `Waits for ${holdingUp.length ? listCards(holdingUp) : 'someone free'}`;
  }

  function describeWorkOnCard(round, card) {
    if (card.part === 'doing') return `${formatCount(card.workLeft, 'point')} left`;
    if (card.part === 'ready') return describeWaiting(round, card);
    return null;
  }

  function describePeopleOnCard(card) {
    if (card.ownerId === null) return null;
    const helpers = card.workedTodayBy.filter((personId) => personId !== card.ownerId).map(nameOf);
    return nameOf(card.ownerId) + (helpers.length ? `, helped by ${helpers.join(' and ')}` : '');
  }

  // What to show on a card, for the person now being played. (FR2.2, FR3.8, FR4.6)
  function describeCard(round, card, personId) {
    const ownOrHelp = card.ownerId === personId ? 'Work' : 'Help';
    return {
      title: titleOf(card.id),
      batch: card.batch === null ? null : `Batch ${card.batch}`,
      state: card.part || card.column,
      work: describeWorkOnCard(round, card),
      people: describePeopleOnCard(card),
      action: engine.canWorkOn(round, personId, card.id) ? ownOrHelp : null,
    };
  }

  // ---- People ----

  function describeTurn({ passed, played, capacityLeft }) {
    if (passed) return 'Day ended';
    if (!played) return 'Not played yet';
    return capacityLeft > 0 ? 'Can still work' : 'Turn used';
  }

  // Specialty, capacity left, switching time and turn. (FR3.1, FR3.5)
  function describePerson(round, personId) {
    const { name, specialty } = engine.findPerson(personId);
    const personDay = round.personDays[personId];
    const day = Math.min(round.day, engine.ROUND_DAYS);
    const capacity = round.dailyCapacity[personId][day - 1];
    const { mostExtraCards } = personDay;
    return {
      name,
      role: ROLES[specialty],
      capacity: `${personDay.capacityLeft} of ${formatCount(capacity, 'point')} left`,
      switching: mostExtraCards > 0 ? `Switching between ${mostExtraCards + 1} cards` : null,
      turn: describeTurn(personDay),
    };
  }

  // ---- Messages ----

  function describeWaitingCard(round, card) {
    if (card.column === 'done') return `${titleOf(card.id)} is already done.`;
    const next = COLUMN_NAMES[engine.nextColumn(card.column)];
    if (round.policy.assignment === 'push') {
      if (card.column === 'backlog') return `${titleOf(card.id)} is waiting to be handed out.`;
      const holdingUp = engine.cardsHoldingUp(round, card);
      return holdingUp.length
        ? `${titleOf(card.id)} is waiting for ${listCards(holdingUp)} to finish ${COLUMN_NAMES[card.column]}. `
          + 'A batch moves on together.'
        : `${titleOf(card.id)} is ready for ${next}. It is handed out as soon as someone is free.`;
    }
    return `${titleOf(card.id)} is waiting. Drag it to ${next} to take it.`;
  }

  function describeReason(round, personId, card, refusal) {
    const name = nameOf(personId);
    switch (refusal.reason) {
      case 'column-full': // (FR5.3)
        return `${COLUMN_NAMES[refusal.column]} is full (${refusal.count} of ${refusal.limit}). `
          + `Choose something else for ${name}.`;
      case 'cards-assigned':
        return `Cards are handed out in this round, so ${name} cannot take ${titleOf(card.id)}.`;
      case 'not-your-card':
        return `${titleOf(card.id)} was given to ${nameOf(card.ownerId)}. Nobody can help on it in this round.`;
      case 'not-in-doing':
        return describeWaitingCard(round, card);
      case 'wrong-column':
        return `${titleOf(card.id)} can only move to ${COLUMN_NAMES[engine.nextColumn(card.column)]} next.`;
      case 'work-not-finished':
        return `${titleOf(card.id)} still has work left in ${COLUMN_NAMES[card.column]}.`;
      case 'already-done':
        return `${titleOf(card.id)} is already done.`;
      case 'no-such-card':
        return 'That is not a card in this game.';
      case 'no-capacity':
        return `${name} has no capacity left today.`;
      case 'day-ended':
        return `${name}'s day has ended. Play someone else, or end the day.`;
      case 'round-over':
        return 'This round is over.';
      default:
        throw new Error(`Unknown reason: ${refusal.reason}`);
    }
  }

  // Why the move was refused, what this person can really do now, and which cards match. (FR5.3, FR5.4)
  function describeRefusal(round, personId, cardId, refusal) {
    const workable = round.cards.filter((card) => engine.canWorkOn(round, personId, card.id));
    const own = workable.filter((card) => card.ownerId === personId);
    const others = workable.filter((card) => card.ownerId !== personId);
    const options = [];
    if (own.length) options.push(`Finish a card: ${own.map((card) => titleOf(card.id)).join(', ')}`);
    if (others.length) {
      const cards = others.map((card) => `${titleOf(card.id)} (${nameOf(card.ownerId)})`);
      options.push(`Help someone: ${cards.join(', ')}`);
    }
    if (engine.canPass(round, personId)) options.push('Pass');
    return {
      text: describeReason(round, personId, engine.findCard(round, cardId), refusal),
      options,
      cardIds: workable.map((card) => card.id),
    };
  }

  function describeTake(personId, cardId, column, { switchingCost }) {
    const taken = `${nameOf(personId)} took ${titleOf(cardId)} into ${COLUMN_NAMES[column]}.`;
    return switchingCost > 0
      ? `${taken} Switching between cards cost ${formatCount(switchingCost, 'point')}.`
      : taken;
  }

  function describeProgressOfCard(round, card) {
    if (card.column === 'done') return 'It is done.';
    if (card.part === 'doing') return `It has ${formatCount(card.workLeft, 'point')} left.`;
    const next = COLUMN_NAMES[engine.nextColumn(card.column)];
    return round.policy.assignment === 'push' ? `It is ready for ${next}.` : `It is ready: drag it to ${next} to go on.`;
  }

  // Call this after the work is done. In a push round it also names the card given next. (FR4.2)
  function describeWork(round, personId, cardId, { spent, finished }) {
    const name = nameOf(personId);
    const card = engine.findCard(round, cardId);
    // The finished card itself may already have been handed to someone for its next column.
    const progress = finished && card.part === 'doing'
      ? `It moved on to ${COLUMN_NAMES[card.column]}, with ${nameOf(card.ownerId)}.`
      : describeProgressOfCard(round, card);
    const sentences = [`${name} spent ${formatCount(spent, 'point')} on ${titleOf(cardId)}.`, progress];
    if (finished && round.policy.assignment === 'push') {
      const [nextCard] = engine.cardsInProgress(round, personId);
      if (nextCard && nextCard.id !== cardId) sentences.push(`${name} was given ${titleOf(nextCard.id)}.`);
    }
    return sentences.join(' ');
  }

  function describePass(personId) {
    return `${nameOf(personId)}'s day has ended.`;
  }

  // The warning before a day ends with points unused, or null when there is nothing to warn about. (FR3.9)
  function describeUnusedPoints(round) {
    const people = engine.peopleWithUnusedPoints(round).map((personId) => (
      `${nameOf(personId)} still has ${formatCount(round.personDays[personId].capacityLeft, 'point')}`
    ));
    return people.length ? `${people.join(' and ')}. Unused points are lost when the day ends.` : null;
  }

  // The stops of the simulation slider, and how long each action is shown. (FR3.11)
  const SIMULATION_SPEEDS = [
    { name: 'Off', secondsPerAction: null },
    { name: 'Slow', secondsPerAction: 1.6 },
    { name: 'Steady', secondsPerAction: 0.8 },
    { name: 'Quick', secondsPerAction: 0.45 },
    { name: 'Fast', secondsPerAction: 0.2 },
  ];

  function describePersonName(personId, { isActing, isPlaying }) {
    if (isActing) return `${nameOf(personId)}'s turn`;
    return isPlaying ? `Playing as ${nameOf(personId)}` : nameOf(personId);
  }

  // What the automatic player just did. (FR3.12)
  function describeAction(round, { personId, type, cardId, column, result }) {
    if (type === 'take') return describeTake(personId, cardId, column, result);
    if (type === 'work') return describeWork(round, personId, cardId, result);
    return describePass(personId);
  }

  // The number that pops off a card when work is done on it, with a tick when that finished it. (FR3.12)
  function describeHit({ type, result }) {
    if (type !== 'work') return null;
    return `\u2212${formatNumber(result.workDone)}${result.finished ? ' \u2713' : ''}`;
  }

  // ---- The end screen ----

  // The three rounds side by side. A missing average is said in words, never as 0. (FR7.1, FR7.2, FR7.3)
  function describeResults(results) {
    const inDays = (value, words) => (value === null ? words : formatCount(value, 'day'));
    const row = (label, hint, coffeeShop, describe) => ({
      label, hint, explanation: `In a coffee shop: ${coffeeShop}`, values: results.map(describe),
    });
    return {
      rounds: results.map((_, index) => `Round ${index + 1}: ${ROUND_NAMES[index]}`),
      rows: [
        row('Cards delivered', 'More is better',
          'coffees handed to customers. Nobody benefits until then.',
          (result) => String(result.delivered)),
        row('Average cycle time', 'From start to done. Shorter is better',
          'how long a coffee takes, from starting it to handing it over.',
          (result) => inDays(result.averageCycleTime, 'No card finished')),
        row('Percent busy', 'Share of the team\'s capacity spent on cards',
          'how much of the shift the staff spent making drinks. Being busy does not mean customers get served.',
          (result) => `${Math.round(result.percentBusy)}%`),
        row('Started but not finished', 'Fewer is better',
          'half-made drinks on the counter. The effort is spent, but nobody has a coffee.',
          (result) => formatCount(result.unfinished, 'card')),
        row('Average age of unfinished cards', 'Days since they were started',
          'how long half-made drinks have been sitting on the counter.',
          (result) => inDays(result.averageAge, 'None left')),
      ],
    };
  }

  const view = {
    SIMULATION_SPEEDS,
    describeIntroduction,
    describeProgress,
    describeDay,
    describeColumns,
    describeCard,
    describePerson,
    describeRefusal,
    describeTake,
    describeWork,
    describePass,
    describeUnusedPoints,
    describePersonName,
    describeAction,
    describeHit,
    describeResults,
  };

  if (isNode) {
    module.exports = view;
  } else {
    window.BoardGameView = view;
  }
})();
