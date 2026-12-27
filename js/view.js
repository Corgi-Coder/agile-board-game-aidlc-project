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
  // What each problem is, three for every column. (FR13.1)
  const PROBLEM_TEXTS = {
    analysis: ['The customer hasn\'t answered yet', 'Two managers want different things', 'Nobody knows who decides'],
    dev: ['The build is broken', 'An outside service is down', 'A password has expired'],
    test: ['Test server is down', 'The test data is missing', 'The test accounts are locked'],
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

  // From whole hundredths of a coin, so that no small error creeps in. (FR19.3, FR22.1)
  function formatCoins(hundredths) {
    return String(engine.toTenths(hundredths) / 10);
  }

  function countCoins(hundredths) {
    const text = formatCoins(hundredths);
    return `${text} coin${text === '1' ? '' : 's'}`;
  }

  // The urgent card has a number only inside the game. (FR22.2)
  function titleOf(cardId) {
    return cardId === engine.URGENT_CARD_ID ? 'Urgent card' : `Card ${cardId}`;
  }

  // The same card inside a sentence, and at the start of one.
  function nameCard(cardId) {
    return cardId === engine.URGENT_CARD_ID ? 'the urgent card' : titleOf(cardId);
  }

  function startWithCard(cardId) {
    return cardId === engine.URGENT_CARD_ID ? 'The urgent card' : titleOf(cardId);
  }

  // ---- The round ----

  function describeRoundName(roundIndex) {
    return `Round ${roundIndex + 1} of ${engine.ROUND_POLICIES.length}: ${ROUND_NAMES[roundIndex]}`;
  }

  // What can go wrong, before Round 1, and in every round who deals with it. (FR18.9)
  const TROUBLE_NEWS = [
    'Work can go wrong: problems block a card, some cards need another card first, and testing can find defects. '
      + 'Whoever does the Dev work on a card can\'t test it. In this round only the person holding a card can clear its problem, '
      + 'and defects go back to whoever did the Dev work.',
    'Anyone can clear a problem or fix a defect. Whoever takes a card into Dev can\'t test it. '
      + 'If nobody works on it that day, it goes back.',
    'Anyone can clear a problem or fix a defect. Blocked cards take up room too.',
  ];

  // How plans can change, before Round 1, and in every round who deals with an urgent request. It gives no
  // days and no cards. (FR22.11)
  const PLANS_NEWS = [
    'New: plans can change. Each card is worth coins, and loses some every day until it is done. '
      + 'Something urgent may come in, and the customer may change their mind. '
      + 'In this round the manager makes people drop everything for an urgent request.',
    'Anyone can take an urgent request.',
    'Anyone can take an urgent request, but it needs room like any other card.',
  ];

  // One or two sentences on how this round works, then what can go wrong in it, and then how plans can
  // change. A round with limits also has a hint for choosing them. (FR1.5, FR18.9, FR22.11, FR28.2, FR30.1)
  function describeIntroduction(game) {
    const { roundIndex, round: { policy: { batchSize } } } = game;
    const texts = [
      `Cards are handed out for you: whoever has no card is given one at once, in their own specialty if there is any. `
        + `Cards move in batches of ${batchSize}, so a finished card waits until the rest of its batch is finished too.`,
      'Now people choose their own work, one card at a time, and you can start as many as you like. '
        + 'Cards no longer move on by themselves: drag each waiting card into its next column, then click it to work on it.',
      'People still choose their own work, but each column has room for only a few cards, and your team decides how many. '
        + 'When a column is full, finish a card, help someone or pass.',
    ];
    return {
      title: describeRoundName(roundIndex),
      text: texts[roundIndex],
      news: TROUBLE_NEWS[roundIndex],
      plans: PLANS_NEWS[roundIndex],
      hint: engine.needsLimits(game) ? describeHint() : null,
      asksForGuess: engine.needsGuess(game),
    };
  }

  // Who is in the team, and where many teams start. It does not say which limits are best. (FR28.2)
  function describeHint() {
    const counts = engine.WORKING_COLUMNS.map((column) => (
      formatCount(engine.TEAM.filter(({ specialty }) => specialty === column).length, ROLES[column].toLowerCase())
    ));
    return `You have ${joinWithAnd(counts)}. Many teams start with 1 or 2 cards per specialist.`;
  }

  // ---- Choosing limits ----

  // What is in the three lists. (FR28.1)
  function describeLimitLists() {
    const [lowest, highest] = engine.LIMIT_RANGE;
    return {
      empty: 'Choose',
      numbers: Array.from({ length: highest - lowest + 1 }, (_, index) => lowest + index),
      columns: engine.WORKING_COLUMNS.map((id) => ({ id, name: COLUMN_NAMES[id] })),
    };
  }

  // What the player still has to choose. (FR28.3, FR30.2, FR31.1)
  function describeMissing({ reason, columns }) {
    if (reason === 'guess-missing') return 'Make a guess first.';
    return `Choose a limit for ${joinWithAnd(columns.map((column) => COLUMN_NAMES[column]))} first.`;
  }

  // "Analysis 2", "Dev 3" and "Test 2".
  function listLimits(limits) {
    return engine.WORKING_COLUMNS.map((column) => `${COLUMN_NAMES[column]} ${limits[column]}`);
  }

  // The new limits, and every column in which more cards are than now fit. (FR29.4)
  function describeLimitChange(round) {
    const { limits } = round.policy;
    const tooFull = engine.WORKING_COLUMNS
      .map((column) => ({ name: COLUMN_NAMES[column], count: engine.countCards(round, column), limit: limits[column] }))
      .filter(({ count, limit }) => count > limit);
    const changed = `Limits changed: ${joinWithAnd(listLimits(limits))}.`;
    return tooFull.length ? `${changed} ${describeTooFull(tooFull)}` : changed;
  }

  // Several columns share one short sentence, so that the message never pushes the board down.
  function describeTooFull(columns) {
    if (columns.length > 1) {
      const counts = joinWithAnd(columns.map(({ name, count }) => `${name} ${count}`));
      return `Too many cards now: ${counts}. Nothing new fits there until they are below the limit.`;
    }
    const [{ name, count, limit }] = columns;
    const hasRoom = limit === 1 ? 'is empty' : `holds fewer than ${limit}`;
    return `${name} holds ${formatCount(count, 'card')}, so nothing new fits until it ${hasRoom}.`;
  }

  // Null while there are no limits to change, or nobody can play any more. (FR29.1, FR29.2)
  function describeLimitsButton(round) {
    if (round.limitHistory.length === 0 || engine.isRoundOver(round)) return null;
    return engine.canChangeLimits(round) ? { text: 'Change limits', isOff: false } : { text: 'Limits changed', isOff: true };
  }

  // Null for a round without limits. After a change on day 1, the first limits did not hold for a whole day. (FR28.5)
  function describeLimitsUsed({ limitHistory }, name) {
    if (limitHistory.length === 0) return null;
    const changeOn = (day) => (day === 1 ? 'Changed on day 1' : `From day ${day}`);
    return limitHistory.map(({ day, limits }, index) => (
      `${index === 0 ? name : changeOn(day)}: ${listLimits(limits).join(', ')}.`
    )).join(' ');
  }

  function describeProgress({ roundIndex, round }) {
    const day = Math.min(round.day, round.dayCount);
    return { round: describeRoundName(roundIndex), day: `Day ${day} of ${round.dayCount}` };
  }

  // (FR17.5)
  function describeUntouched({ cardId, takerId, helperId }) {
    return helperId === null
      ? `Nobody worked on ${nameCard(cardId)}, so it went back to Analysis.`
      : `${nameOf(takerId)} did no work on ${nameCard(cardId)}, so ${nameOf(helperId)} took it over.`;
  }

  // (FR22.3)
  function describeUrgentRequest({ policy, news: { holderId } }) {
    const arrival = `An urgent request came in, worth ${formatCount(engine.NUMBERS.urgentWorth, 'coin')} and fading fast.`;
    if (holderId !== null) return `${arrival} ${nameOf(holderId)} has to drop everything for it.`;
    return `${arrival} Anyone can take it${policy.limits ? ', if there is room' : ''}.`;
  }

  // "Card 3", or "Cards 3, 12 and 20".
  function listTitles(ids) {
    return `${ids.length === 1 ? 'Card' : 'Cards'} ${joinWithAnd(ids)}`;
  }

  // Which cards left the board, the work that was wasted, and which cards were done in time. (FR22.4)
  function describeUnwantedCards({ droppedIds, keptIds, wastedPoints }) {
    const wereDone = keptIds.length === 1 ? 'it was done already, so' : 'they were done already, so';
    if (droppedIds.length === 0) {
      return `The customer no longer wants ${listTitles(keptIds)}, but ${wereDone} nothing was wasted.`;
    }
    const [they, them] = droppedIds.length === 1 ? ['It', 'it'] : ['They', 'them'];
    const points = formatCount(wastedPoints, 'point');
    return [
      `The customer no longer wants ${listTitles(droppedIds)}.`,
      wastedPoints > 0
        ? `${they} left the board, and ${points} of work ${points === '1 point' ? 'was' : 'were'} wasted.`
        : `${they} left the board. Nobody had worked on ${them}.`,
      ...(keptIds.length ? [`They don't want ${listTitles(keptIds)} either, but ${wereDone} `
        + `${keptIds.length === 1 ? 'it keeps its' : 'they keep their'} coins.`] : []),
    ].join(' ');
  }

  // What changed at the start of today, on the days that something did.
  function describeNews(round) {
    const { news } = round;
    if (!news) return [];
    return [
      ...(news.urgentArrived ? [describeUrgentRequest(round)] : []),
      ...(news.droppedIds.length + news.keptIds.length > 0 ? [describeUnwantedCards(news)] : []),
    ];
  }

  // Announces the new day, with the cards left untouched the day before and then the news of today, or the
  // end of the round. (FR1.2, FR17.5, FR22.3, FR22.4)
  function describeDay({ roundIndex, round, results }, untouched = []) {
    const withUntouched = (text) => [text, ...untouched.map(describeUntouched)].join(' ');
    if (engine.isRoundOver(round)) {
      const { delivered, unfinished } = results[roundIndex];
      return withUntouched(`Round ${roundIndex + 1} is over: ${formatCount(delivered, 'card')} done, `
        + `${unfinished} started but not finished.`);
    }
    const start = `Day ${round.day} begins.`;
    if (round.day === 1) {
      return round.policy.assignment === 'push'
        ? `${start} Everyone has been given a card. Click a card to work on it.`
        : `${start} Drag a card from the backlog into Analysis, then click it to work on it.`;
    }
    const finished = round.cards.filter((card) => card.doneDay === round.day - 1).length;
    return [withUntouched(`${start} ${formatCount(finished, 'card')} reached Done yesterday.`), ...describeNews(round)].join(' ');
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

  // "3", "3 and 12", or "3, 12 and 20". The same for names.
  function joinWithAnd(items) {
    return items.length === 1 ? String(items[0]) : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
  }

  function listCards(ids) {
    return `${ids.length === 1 ? 'card' : 'cards'} ${joinWithAnd(ids)}`;
  }

  // Why a card in "ready" is not moving, and what to do about it. (FR2.2, FR2.5, FR4.3)
  function describeWaiting(round, card) {
    const next = COLUMN_NAMES[engine.nextColumn(card.column)];
    if (engine.isRoundOver(round)) return `Waiting for ${next}`;
    if (round.policy.assignment !== 'push') return `Drag to ${next}`;
    const holdingUp = engine.cardsHoldingUp(round, card);
    return `Waits for ${holdingUp.length ? listCards(holdingUp.map(({ id }) => id)) : 'someone free'}`;
  }

  // Whether that this card needs another one goes on its second line. Where that line has something
  // else to say, it goes on a tag. (FR14.3, FR18.1, FR24.7)
  function isNeedOnSecondLine(round, card) {
    return card.part === 'ready' && round.policy.assignment !== 'push' && engine.needsUnfinishedCard(round, card);
  }

  // The second line of a card, with a way to write its points: in short to see, and in full to hear. (FR24.7)
  function describeWorkOnCard(round, card, formatPoints) {
    if (engine.hasOpenProblem(card)) return `Blocked: ${formatPoints(card.problem.pointsLeft)}`;
    if (engine.hasFoundDefect(card)) return `Defect: ${formatPoints(card.defect.pointsLeft)}`;
    if (isNeedOnSecondLine(round, card)) return `Needs card ${card.neededCardId}`;
    if (card.part === 'doing') return `${formatPoints(card.workLeft)} left`;
    if (card.part === 'ready') return describeWaiting(round, card);
    return null;
  }

  // A few more words for the top edge of the card, or null. Only one thing that is wrong shows at a time. (FR18.1)
  function describeTag(round, card) {
    if (engine.hasFoundDefect(card)) return 'Rework';
    const needsTag = engine.needsUnfinishedCard(round, card)
      && !engine.hasOpenProblem(card) && !isNeedOnSecondLine(round, card);
    return needsTag ? `Needs card ${card.neededCardId}` : null;
  }

  // The kind of trouble that changes the look of a card, or null. (NFR23)
  function describeTrouble(card) {
    if (engine.hasOpenProblem(card)) return 'problem';
    return engine.hasFoundDefect(card) ? 'rework' : null;
  }

  // Whoever holds the card first, and then who helped today, each with their mood. Null when nobody holds
  // it. (FR25.5)
  function listPeopleOnCard(round, { ownerId, workedTodayBy }) {
    if (ownerId === null) return null;
    return [ownerId, ...workedTodayBy.filter((id) => id !== ownerId)]
      .map((id) => ({ id, name: nameOf(id), mood: describeMood(round, id).mood }));
  }

  function describePeopleInFull([owner, ...helpers]) {
    return owner.name + (helpers.length ? `, helped by ${helpers.map(({ name }) => name).join(' and ')}` : '');
  }

  // The coins to draw, each as the part of it that is left, the number beside them if there is one, and the
  // same in words. An ordinary card keeps a place for every coin it started with, and they empty one after
  // the other, so that the loss can be seen. (FR22.1, FR22.2)
  function describeCoins(round, card) {
    const worth = engine.worthNow(round, card);
    if (card.column === 'done') return { parts: [1], amount: formatCoins(worth), words: `Earned ${countCoins(worth)}` };
    if (card.isUrgent) return { parts: [1], amount: formatCoins(worth), words: `Worth ${countCoins(worth)} today` };
    const parts = Array.from({ length: card.worth }, (_, index) => {
      const inOthers = 100 * (card.worth - 1 - index); // The last coins are the last to empty.
      return Math.min(100, Math.max(0, worth - inOthers)) / 100;
    });
    return { parts, amount: null, words: `Worth ${countCoins(worth)} today` };
  }

  // What the team lost since yesterday because cards were not done, and how many coins fall off each card:
  // one small one, two big ones from the urgent card, and all of them from a card nobody wants any more. (FR22.13)
  function describeLosses(round) {
    const losses = engine.lossesOvernight(round);
    if (losses.length === 0) return { total: null, falling: [] };
    const falling = losses.map(({ cardId }) => {
      if (cardId === engine.URGENT_CARD_ID) return { cardId, count: 2, isBig: true };
      const dropped = round.droppedCards.find(({ id }) => id === cardId);
      return dropped ? { cardId, count: dropped.worth, isBig: true } : { cardId, count: 1, isBig: false };
    });
    return { total: `\u2212${countCoins(losses.reduce((sum, { lost }) => sum + lost, 0))} today`, falling };
  }

  // What to show on a card, for the person now being played. What ends in "InFull" is for screen readers.
  // (FR2.2, FR3.8, FR4.6, FR24.7)
  function describeCard(round, card, personId) {
    const people = listPeopleOnCard(round, card);
    const actions = { clear: 'Clear', fix: 'Fix', work: card.ownerId === personId ? 'Work' : 'Help' };
    return {
      title: titleOf(card.id),
      isUrgent: card.isUrgent,
      coins: describeCoins(round, card),
      batch: card.batch === null ? null : `Batch ${card.batch}`,
      state: card.part || card.column,
      work: describeWorkOnCard(round, card, formatNumber),
      workInFull: describeWorkOnCard(round, card, (points) => formatCount(points, 'point')),
      people,
      peopleInFull: people && describePeopleInFull(people),
      tag: describeTag(round, card),
      trouble: describeTrouble(card),
      action: engine.canWorkOn(round, personId, card.id) ? actions[engine.kindOfWork(card)] : null,
    };
  }

  // ---- People ----

  function describeTurn({ passed, played, capacityLeft }) {
    if (passed) return 'Day ended';
    if (!played) return 'Not played yet';
    return capacityLeft > 0 ? 'Can still work' : 'Turn used';
  }

  // How someone is doing, with the words that say the same, or null when there is nothing to say. The first
  // line that fits counts: today, then yesterday for someone who has done nothing yet. (FR25.1, FR25.4, FR25.7)
  function describeMood(round, personId) {
    const { mostExtraCards, hadTimeToSpare, played, automatic, yesterday } = round.personDays[personId];
    if (mostExtraCards > 0) return { mood: 'stressed', words: `Switching between ${mostExtraCards + 1} cards` };
    if (hadTimeToSpare) return { mood: 'relaxed', words: 'Time to spare' };
    if (yesterday && !played && !automatic) {
      if (yesterday.extraCards > 0) return { mood: 'stressed', words: `Yesterday: ${yesterday.extraCards + 1} cards at once` };
      if (yesterday.hadTimeToSpare) return { mood: 'relaxed', words: 'Yesterday: time to spare' };
    }
    return { mood: 'happy', words: null };
  }

  // Specialty, capacity left, mood and turn. (FR3.1, FR3.5, FR25.4)
  function describePerson(round, personId) {
    const { name, specialty } = engine.findPerson(personId);
    const personDay = round.personDays[personId];
    const day = Math.min(round.day, round.dayCount);
    const capacity = round.dailyCapacity[personId][day - 1];
    const { mood, words } = describeMood(round, personId);
    return {
      name,
      role: ROLES[specialty],
      capacity: `${personDay.capacityLeft} of ${formatCount(capacity, 'point')} left`,
      mood,
      moodWords: words,
      turn: describeTurn(personDay),
    };
  }

  // ---- Messages ----

  function describeWaitingCard(round, card) {
    if (card.column === 'done') return `${startWithCard(card.id)} is already done.`;
    const next = COLUMN_NAMES[engine.nextColumn(card.column)];
    if (round.policy.assignment === 'push') {
      if (card.column === 'backlog') return `${startWithCard(card.id)} is waiting to be handed out.`;
      const holdingUp = engine.cardsHoldingUp(round, card);
      return holdingUp.length
        ? `${startWithCard(card.id)} is waiting for ${listCards(holdingUp.map(({ id }) => id))} to finish ${COLUMN_NAMES[card.column]}. `
          + 'A batch moves on together.'
        : `${startWithCard(card.id)} is ready for ${next}. It is handed out as soon as someone is free.`;
    }
    return `${startWithCard(card.id)} is waiting. Drag it to ${next} to take it.`;
  }

  const NOT_YET = ['needed-card-not-started', 'needed-card-not-done', 'built-it'];

  // A click on a waiting card asks for a drag, unless this person could not make it. (FR14.6, FR17.2)
  function describeClickOnWaiting(round, personId, card) {
    const refusal = card.column !== 'done' && engine.whyNotTake(round, personId, card, engine.nextColumn(card.column));
    return refusal && NOT_YET.includes(refusal.reason)
      ? describeReason(round, personId, card, refusal)
      : describeWaitingCard(round, card);
  }

  // In a round where cards are handed out. (FR15.2)
  function describeOtherWorkFirst(name, card, firstCard) {
    const first = engine.kindOfWork(firstCard) === 'clear' ? 'clear' : 'finish';
    const second = engine.kindOfWork(card) === 'clear' ? 'clearing' : 'fixing';
    return `${name} has to ${first} ${nameCard(firstCard.id)} before ${second} ${nameCard(card.id)}.`;
  }

  // Someone who was given the urgent card. (FR20.6)
  function describeUrgentCardFirst(card, urgentCard) {
    const first = { clear: 'Clear its problem', fix: 'Fix its defect', work: 'Work on that' }[engine.kindOfWork(urgentCard)];
    return `${startWithCard(urgentCard.id)} comes first. ${first} before ${nameCard(card.id)}.`;
  }

  // Why this person counts as the builder. Someone who was given the card, or took it over, never took it
  // into Dev. (FR17.1, FR17.5)
  function describeBuilding(round, card, what) {
    return round.policy.assignment === 'push' || card.isTakenOver ? `did the Dev work on ${what}` : `took ${what} into Dev`;
  }

  function describeReason(round, personId, card, refusal) {
    const name = nameOf(personId);
    switch (refusal.reason) {
      case 'needed-card-not-started': // (FR14.4)
        return `${startWithCard(card.id)} needs card ${card.neededCardId}, which hasn't been started. `
          + `Start card ${card.neededCardId} first.`;
      case 'needed-card-not-done': // (FR14.6)
        return `${startWithCard(card.id)} needs card ${card.neededCardId}, which isn't done yet. Choose something else for ${name}.`;
      case 'built-it': // (FR17.2)
        return `${name} ${describeBuilding(round, card, nameCard(card.id))}, so someone else has to test it. Choose something else for ${name}.`;
      case 'other-work-first':
        return describeOtherWorkFirst(name, card, engine.findCard(round, refusal.firstCardId));
      case 'urgent-card-first':
        return describeUrgentCardFirst(card, engine.findCard(round, refusal.firstCardId));
      case 'column-full': // (FR5.3)
        return `${COLUMN_NAMES[refusal.column]} is full (${refusal.count} of ${refusal.limit}). `
          + `Choose something else for ${name}.`;
      case 'cards-assigned':
        return `Cards are handed out in this round, so ${name} cannot take ${nameCard(card.id)}.`;
      case 'not-your-card':
        return `${startWithCard(card.id)} was given to ${nameOf(card.ownerId)}. Nobody can help on it in this round.`;
      case 'not-in-doing':
        return describeClickOnWaiting(round, personId, card);
      case 'wrong-column':
        return `${startWithCard(card.id)} can only move to ${COLUMN_NAMES[engine.nextColumn(card.column)]} next.`;
      case 'work-not-finished':
        return `${startWithCard(card.id)} still has work left in ${COLUMN_NAMES[card.column]}.`;
      case 'already-done':
        return `${startWithCard(card.id)} is already done.`;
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

  function nameWithOwner({ id, ownerId }) {
    return ownerId === null ? titleOf(id) : `${titleOf(id)} (${nameOf(ownerId)})`;
  }

  // Why the move was refused, what this person can really do now, and which cards match. (FR5.3, FR5.4, FR18.3)
  function describeRefusal(round, personId, cardId, refusal) {
    const workable = round.cards.filter((card) => engine.canWorkOn(round, personId, card.id));
    const normalWork = workable.filter((card) => engine.kindOfWork(card) === 'work');
    const options = [
      ['Clear a problem', workable.filter(engine.hasOpenProblem).map(nameWithOwner)],
      ['Fix a defect', workable.filter(engine.hasFoundDefect).map(nameWithOwner)],
      ['Finish a card', normalWork.filter(({ ownerId }) => ownerId === personId).map(({ id }) => titleOf(id))],
      ['Help someone', normalWork.filter(({ ownerId }) => ownerId !== personId).map(nameWithOwner)],
    ].filter(([, cards]) => cards.length > 0).map(([option, cards]) => `${option}: ${cards.join(', ')}`);
    if (engine.canPass(round, personId)) options.push('Pass');
    return {
      text: describeReason(round, personId, engine.findCard(round, cardId), refusal),
      options,
      cardIds: workable.map((card) => card.id),
    };
  }

  function describeTake(personId, cardId, column, { switchingCost, mayGoBack }) {
    const taken = `${nameOf(personId)} took ${nameCard(cardId)} into ${COLUMN_NAMES[column]}.`;
    const cost = switchingCost > 0 ? [`Switching between cards cost ${formatCount(switchingCost, 'point')}.`] : [];
    const warning = mayGoBack // (FR17.5)
      ? [`${nameOf(personId)} has no points left, so it goes back at the end of the day unless a teammate works on it.`] : [];
    return [taken, ...cost, ...warning].join(' ');
  }

  function describeProgressOfCard(round, card) {
    if (card.column === 'done') return 'It is done.';
    if (card.part === 'doing') return `It has ${formatCount(card.workLeft, 'point')} left.`;
    if (isNeedOnSecondLine(round, card)) return `It needs card ${card.neededCardId} before it can go on.`; // (FR14.6)
    const next = COLUMN_NAMES[engine.nextColumn(card.column)];
    return round.policy.assignment === 'push' ? `It is ready for ${next}.` : `It is ready: drag it to ${next} to go on.`;
  }

  function describeSpent(personId, cardId, spent) {
    return `${nameOf(personId)} spent ${formatCount(spent, 'point')} on ${nameCard(cardId)}.`;
  }

  function describeClearing(round, personId, card, { spent, finished }) {
    return [describeSpent(personId, card.id, spent), ...(finished
      ? ['The problem is cleared.', describeProgressOfCard(round, card)]
      : [`The problem has ${formatCount(card.problem.pointsLeft, 'point')} left.`])];
  }

  // Someone who held another card paid for this one first, perhaps with their last point. (FR16.7)
  function describeFixing(round, personId, card, { spent, finished, switchingCost }) {
    const pickedUp = switchingCost > 0 ? [`Switching between cards cost ${formatCount(switchingCost, 'point')}.`] : [];
    if (spent === 0) {
      return [...pickedUp, `${nameOf(personId)} now holds ${nameCard(card.id)}, but has no capacity left to fix it today.`];
    }
    return [...pickedUp, describeSpent(personId, card.id, spent), ...(finished
      ? ['The defect is fixed.', describeProgressOfCard(round, card)]
      : [`The defect has ${formatCount(card.defect.pointsLeft, 'point')} left.`])];
  }

  function describeDaysAgo(days) {
    return days === 0 ? 'earlier today' : `${formatCount(days, 'day')} ago`;
  }

  // Who was stressed while building the card, if that is where its defect came from. This is said only once
  // testing has found it, so that nothing gives it away before. (FR27.1, FR27.4)
  function describeStressedBuilders({ defect, stressedBuilders }) {
    if (!defect.isFromStress) return [];
    return [`${joinWithAnd(stressedBuilders.map(nameOf))} ${stressedBuilders.length === 1 ? 'was' : 'were'} stressed while working on it.`];
  }

  // Who found it, whose card it was in Dev, who was stressed then, and what follows. (FR18.2, FR27.1)
  function describeFoundDefect(round, personId, card, { builderSwitchingCost }) {
    const builder = nameOf(card.builderId);
    const sentences = [
      `${nameOf(personId)} found a defect in ${nameCard(card.id)}.`,
      `${builder} ${describeBuilding(round, card, 'it')}.`,
      ...describeStressedBuilders(card),
      `Dev was finished ${describeDaysAgo(round.day - card.devFinishedDay)}.`,
      `Fixing it takes ${formatCount(card.defect.cost, 'point')}.`,
    ];
    if (card.ownerId !== null) sentences.push(`${startWithCard(card.id)} is back with ${builder}.`);
    return [...sentences, ...describeSwitchingFor(card.builderId, builderSwitchingCost)];
  }

  // What it cost someone to be given one more card by a teammate's work.
  function describeSwitchingFor(personId, cost) {
    return cost > 0 ? [`Switching between cards cost ${nameOf(personId)} ${formatCount(cost, 'point')}.`] : [];
  }

  function describeNormalWork(round, personId, card, result) {
    if (result.defectFound) return describeFoundDefect(round, personId, card, result);
    const spent = describeSpent(personId, card.id, result.spent);
    if (result.problemAppeared) {
      const { column, textNumber } = card.problem;
      return [spent, `${PROBLEM_TEXTS[column][textNumber - 1]}.`, `${startWithCard(card.id)} is blocked.`];
    }
    if (result.urgentHolderId !== null) return [spent, ...describeHandingOn(card, result)];
    // The finished card itself may already have been handed to someone for its next column.
    return [spent, result.finished && card.part === 'doing'
      ? `It moved on to ${COLUMN_NAMES[card.column]}, with ${nameOf(card.ownerId)}.`
      : describeProgressOfCard(round, card)];
  }

  // Where cards are handed out, the urgent card never waits for the next specialist. (FR20.4, FR20.5)
  function describeHandingOn({ column }, { urgentHolderId, urgentSwitchingCost }) {
    return [
      `It moved on to ${COLUMN_NAMES[column]}, with ${nameOf(urgentHolderId)}, who has to drop everything for it.`,
      ...describeSwitchingFor(urgentHolderId, urgentSwitchingCost),
    ];
  }

  // Call this after the work is done. In a push round it also names the cards given next. (FR4.2, FR15.1, FR18.2)
  function describeWork(round, personId, cardId, result) {
    const describe = { clear: describeClearing, fix: describeFixing, work: describeNormalWork }[result.kind];
    const sentences = describe(round, personId, engine.findCard(round, cardId), result);
    const given = result.givenCardIds.filter((id) => id !== cardId).map(titleOf);
    if (given.length) sentences.push(`${nameOf(personId)} was given ${given.join(' and ')}.`);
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
    { name: 'Fast', secondsPerAction: 0.2, skipsNewsBreak: true }, // To see a round play out without a stop. (FR22.3)
  ];

  // How long the message of a day with news stays before anyone acts, while the simulation is on,
  // at every speed but Fast. (FR22.3, FR22.4)
  const NEWS_SECONDS = 4;
  const NEWS_BREAK = 'News break'; // In place of the speed, so that the wait does not look like a fault.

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

  // The number that pops off a card when work is done on it, with a tick when that finished it. It is
  // the same for clearing and fixing. Someone may have spent nothing after picking up a defect. (FR3.12, FR16.7)
  function describeHit({ type, result }) {
    if (type !== 'work' || result.workDone === 0) return null;
    return `\u2212${formatNumber(result.workDone)}${result.finished ? ' \u2713' : ''}`;
  }

  // ---- The end screen ----

  // What a defect took to fix on average, and how many are fixed. No defect found is not the same as none made. (FR18.6)
  function describeDefects({ averageDefectCost, defectsFound, defectsFixed, cardsTested }) {
    if (defectsFound === 0) return cardsTested < engine.NUMBERS.deckSize / 2 ? 'None found yet: few cards tested' : 'None found';
    return `${formatCount(averageDefectCost, 'point')} (${defectsFixed} of ${defectsFound} fixed)`;
  }

  // Also those that nobody has found, because after the round they may be known. (FR27.2)
  function describeStressDefects({ stressDefectsMade, stressDefectsFound }) {
    return stressDefectsMade === 0 ? 'None' : `${formatCount(stressDefectsMade, 'card')} (${stressDefectsFound || 'none'} found)`;
  }

  const NO_CARD_FINISHED = 'No card finished'; // In place of a cycle time.

  // With the number of cards behind it, because one quick card can make a slow round look fast. (FR22.12)
  function describeCycleTime({ averageCycleTime, delivered }) {
    if (averageCycleTime === null) return NO_CARD_FINISHED;
    return `${formatCount(averageCycleTime, 'day')} (${formatCount(delivered, 'card')})`;
  }

  // (FR22.7)
  function describeWastedWork({ wastedPoints, wastedCards }) {
    return wastedCards === 0 ? 'No work wasted' : `${formatCount(wastedPoints, 'point')} (${formatCount(wastedCards, 'card')})`;
  }

  // The rounds side by side. What is missing is said in words, never as 0. (FR7.1, FR7.2, FR7.3, FR22.5)
  function describeResults(results) {
    const inDays = (value, words) => (value === null ? words : formatCount(value, 'day'));
    const row = (label, hint, coffeeShop, describe) => ({
      label, hint, explanation: `In a coffee shop: ${coffeeShop}`, values: results.map(describe),
    });
    return {
      rounds: results.map((_, index) => `Round ${index + 1}: ${ROUND_NAMES[index]}`),
      rows: [
        row('Value delivered', 'A card earns more when it is done sooner. More is better',
          'what customers pay. A coffee that comes late is worth less to them.',
          (result) => countCoins(result.value)),
        row('Cards delivered', 'More is better',
          'coffees handed to customers. Nobody benefits until then.',
          (result) => String(result.delivered)),
        row('Urgent request cycle time', 'From arriving to done. Shorter is better', // (FR22.6)
          'how long someone waits who has a train to catch.',
          (result) => inDays(result.urgentDays, 'Not done')),
        row('Average cycle time', 'From start to done. Shorter is better',
          'how long a coffee takes, from starting it to handing it over.',
          describeCycleTime),
        row('Percent busy', 'Share of the team\'s capacity spent on cards',
          'how much of the shift the staff spent making drinks. Being busy does not mean customers get served.',
          (result) => `${Math.round(result.percentBusy)}%`),
        row('Stressed days', `Someone switching between cards for a day, out of ${engine.TEAM.length * engine.ROUND_DAYS}. Fewer is better`, // (FR25.8)
          'how often someone makes several drinks at once. That is when milk boils over and orders get mixed up.',
          (result) => formatCount(result.stressedDays, 'day')),
        row('Mistakes made under stress', 'Found means that testing saw it. Fewer is better', // (FR27.2)
          'wrong drinks made in a rush. The ones nobody tasted are still on their way to a customer.',
          describeStressDefects),
        row('Started but not finished', 'Fewer is better',
          'half-made drinks that nobody has paid you for. The beans and the work are gone, and the till is empty.',
          (result) => formatCount(result.unfinished, 'card')),
        row('Work wasted on unwanted cards', 'Points spent before the customer changed their mind. Fewer is better',
          'half-made drinks for someone who has left.',
          describeWastedWork),
        row('Average time blocked', 'Days a stuck card waited. Shorter is better', // (FR18.4, FR18.5)
          'how long an order waits because the milk ran out.',
          (result) => inDays(result.averageBlocked, 'Nothing got stuck')),
        row('Points to fix each defect', 'Found sooner costs less. Fewer is better', // (FR18.4, FR18.6)
          'how much work it is to put a wrong drink right. A mistake is only found in a drink that somebody checked.',
          describeDefects),
      ],
    };
  }

  // ---- Pile-ups ----

  // Why a card waited, short enough to read at a glance. (FR10.1, FR10.2)
  function describeWaitReason(reason, next) {
    switch (reason) {
      case 'free': return 'nobody free';
      case 'batch': return 'batch';
      case 'full': return `${next} full`;
      case 'pull': return 'nobody pulled';
      case 'needs': return 'needs a card'; // (FR18.7)
      default: throw new Error(`Unknown reason for waiting: ${reason}`);
    }
  }

  // The same words on a card, with the cards that it waited for. (FR10.2, FR18.7)
  function describeCardReason({ reason, waitsFor }, next) {
    if (reason === 'needs') return `Needs card ${waitsFor[0]}`;
    const words = describeWaitReason(reason, next);
    const label = words[0].toUpperCase() + words.slice(1);
    return reason === 'batch' ? `${label}: ${waitsFor.join(', ')}` : label;
  }

  // The day, then how many cards waited for each reason. (FR10.1)
  function describePileDetails({ day, cards }, next) {
    const counts = ['free', 'batch', 'needs', 'full', 'pull']
      .map((reason) => ({ reason, count: cards.filter((card) => card.reason === reason).length }))
      .filter(({ count }) => count > 0)
      .map(({ reason, count }) => `${count} ${describeWaitReason(reason, next)}`);
    return [`Day ${day}`, ...counts].join(' \u00b7 ');
  }

  // A round's worst pile-up in words, also when nothing waited. (FR10.1, FR10.2, FR10.3)
  function describePileUp(worstPileUp) {
    if (!worstPileUp) return { summary: 'No card was waiting at the end of any day.', details: null, cards: [] };
    const { column, cards } = worstPileUp;
    const next = COLUMN_NAMES[engine.nextColumn(column)];
    return {
      summary: `${formatCount(cards.length, 'card')} stuck before ${next}`,
      details: describePileDetails(worstPileUp, next),
      cards: cards.map((card) => ({ title: titleOf(card.cardId), reason: describeCardReason(card, next) })),
    };
  }

  // ---- The flow chart ----

  // The words on the mark stay inside the chart: near a side, they go the other way. (FR11.2)
  function describeMark({ day }) {
    let align = 'middle';
    if (day <= 3) align = 'start';
    if (day > engine.ROUND_DAYS - 3) align = 'end';
    return { day, text: `Worst pile-up: day ${day}`, align };
  }

  // Three bands from the bottom up, each from one number of cards to another on every day, on a
  // scale that is the same for every round. The counts are there as text too. (FR11.1, FR11.3, FR11.5)
  function describeChart({ days, worstPileUp }, roundIndex) {
    const counts = days.map(({ day, done, doing, waiting }) => ({ day, done, doing, waiting: waiting.length }));
    const doneTops = counts.map(({ done }) => done);
    const doingTops = counts.map(({ done, doing }) => done + doing);
    const waitingTops = counts.map(({ done, doing, waiting }) => done + doing + waiting);
    const cardCount = engine.NUMBERS.deckSize + 1; // With the urgent card. (FR22.12)
    return {
      dayCount: engine.ROUND_DAYS,
      cardCount,
      gridLines: Array.from({ length: cardCount / 5 + 1 }, (_, index) => index * 5),
      bands: [
        { id: 'done', name: 'Done (bottom)', from: counts.map(() => 0), to: doneTops },
        { id: 'doing', name: 'Being worked on (middle)', from: doneTops, to: doingTops },
        { id: 'waiting', name: 'Waiting (top)', from: doingTops, to: waitingTops },
      ],
      mark: worstPileUp && describeMark(worstPileUp),
      days: counts.map(({ day, done, doing, waiting }) => (
        `Day ${day}: ${waiting} waiting, ${doing} being worked on, ${done} done`
      )),
      numbers: {
        title: 'Show the numbers',
        titleForScreenReaders: ` for Round ${roundIndex + 1}`,
        columns: ['Day', 'Waiting', 'Being worked on', 'Done'],
        rows: counts.map(({ day, done, doing, waiting }) => [day, waiting, doing, done].map(String)),
      },
    };
  }

  // ---- The review after each round ----

  // For the group to discuss, as agreed in docs/increments.md. (FR9.4, FR18.8, FR22.10, FR25.9)
  const ROUND_QUESTIONS = [
    [
      'Everyone was busy. So why did so little get finished?',
      'When the plan changed, how much work was wasted, and why?',
      'Where have you seen this at work?',
    ],
    [
      'How did the team decide what to do first?',
      'When a card got stuck, who helped, and how soon?',
      'If you could change one rule for the next round, what would it be?',
    ],
    [
      'What made it easier or harder to react to the urgent request?',
      'The team was less stressed in this round. Did that help them deliver more, or did both have the same cause?',
      'What limit could your own team try next week, and what might get in the way?',
    ],
  ];

  // Asked instead when the game just played does not show it. (FR25.9)
  const OPEN_STRESS_QUESTION = 'In which round was the team most stressed, and what did that do to the work?';

  function findQuestions(roundIndex, results) {
    const questions = ROUND_QUESTIONS[roundIndex];
    if (roundIndex !== engine.ROUND_POLICIES.length - 1) return questions;
    const last = results[roundIndex];
    const showsIt = results.slice(0, roundIndex).every(({ stressedDays, value }) => last.stressedDays < stressedDays && last.value > value);
    return showsIt ? questions : [questions[0], OPEN_STRESS_QUESTION, questions[2]];
  }

  const COMPARED = { more: 'more', same: 'about the same', less: 'less' };

  // What the players guessed, and what happened. It never says who was right. Null without a guess. (FR30.4, FR30.5)
  function describeGuess({ roundIndex, results, guesses }) {
    const guess = guesses[roundIndex];
    if (!guess) return null;
    const [before, { value }] = results.slice(roundIndex - 1);
    return `You guessed: ${COMPARED[guess]}. It was ${COMPARED[engine.compareValues(value, before.value)]}: `
      + `${countCoins(value)}, against ${formatCoins(before.value)} in Round ${roundIndex}.`;
  }

  // The round just played, with the figures of the earlier rounds beside it. (FR9.1, FR9.2, FR9.3)
  function describeReview(game) {
    const { roundIndex, round, results, reviews } = game;
    const isLastRound = roundIndex === engine.ROUND_POLICIES.length - 1;
    return {
      title: `Round ${roundIndex + 1} review: ${ROUND_NAMES[roundIndex]}`,
      guess: describeGuess(game),
      limits: describeLimitsUsed(round, 'Limits'),
      figures: describeResults(results),
      pileUp: describePileUp(reviews[roundIndex].worstPileUp),
      chart: describeChart(reviews[roundIndex], roundIndex),
      questions: findQuestions(roundIndex, results),
      leaveText: isLastRound ? 'See how the rounds compare' : `Go to Round ${roundIndex + 2}`,
    };
  }

  // ---- The headline of the results screen ----

  const sizeOf = (worstPileUp) => (worstPileUp ? worstPileUp.cards.length : 0);

  // Each half appears only when Round 3's number, as shown, is lower than Round 1's. (FR12.2)
  function describeWinReason(first, third) {
    const [firstInProgress, thirdInProgress] = [first, third].map((review) => Math.round(review.averageInProgress));
    const [firstSize, thirdSize] = [first, third].map((review) => sizeOf(review.worstPileUp));
    const thirdShown = thirdInProgress > 0 ? `about ${formatCount(thirdInProgress, 'card')}` : 'less than 1 card';
    const lessStarted = thirdInProgress < firstInProgress
      && `The team had ${thirdShown} in progress at once instead of ${firstInProgress}`;
    const smallerPile = thirdSize < firstSize && (thirdSize > 0
      ? `worst pile-up was ${formatCount(thirdSize, 'card')}, down from ${firstSize}.`
      : `worst pile-up in Round 1 was ${formatCount(firstSize, 'card')}. In Round 3, nothing piled up.`);
    if (lessStarted && smallerPile) return `${lessStarted}, so less sat waiting. The ${smallerPile}`;
    if (lessStarted) return `${lessStarted}.`;
    if (smallerPile) return `Less sat waiting: the ${smallerPile}`;
    return 'This time, no fewer cards were in progress and the worst pile-up was no smaller.';
  }

  // Round 3 against Round 1, by the value delivered. It claims a win only when the numbers on the screen
  // show one. (FR22.8, FR22.9)
  function describeHeadline({ results, reviews }) {
    const [first, , third] = results;
    const withoutWin = (headline) => ({
      headline,
      reason: null,
      note: 'The cards, the people and their daily capacity were the same in every round. '
        + 'Only the way of working changed.',
    });
    if (first.delivered === 0 && third.delivered === 0) {
      return withoutWin('Nothing was delivered in Round 1 or Round 3, so there is no value to compare.');
    }
    const [firstShown, thirdShown] = [first, third].map(({ value }) => formatCoins(value));
    if (firstShown === thirdShown) {
      return withoutWin(`In this game, Rounds 1 and 3 delivered the same value: ${countCoins(third.value)}.`);
    }
    if (third.value < first.value) {
      return withoutWin('In this game, Round 3 delivered less value than Round 1: '
        + `${countCoins(third.value)} instead of ${firstShown}.`);
    }
    return {
      headline: `Same team, same cards. Round 3 delivered ${countCoins(third.value)} of value. `
        + `Round 1 delivered ${first.delivered === 0 ? 'nothing' : firstShown}.`,
      reason: describeWinReason(reviews[0], reviews[2]),
      note: null,
    };
  }

  // The headline compares Rounds 1 and 3, so a loss to Round 2 is said beside it, without a cause. (FR32.1)
  function describeLossToRound2([, second, third]) {
    if (engine.compareValues(third.value, second.value) !== 'less') return null;
    return `Round 3 delivered less than Round 2 this time: ${countCoins(third.value)} instead of ${formatCoins(second.value)}. `
      + 'Would other limits do better? Try some below.';
  }

  // Everything on the results screen, from top to bottom. (FR10.4, FR11.4, FR12.4)
  function describeComparison({ round, results, reviews }) {
    const figures = describeResults(results);
    return {
      ...describeHeadline({ results, reviews }),
      loss: describeLossToRound2(results),
      figures,
      limits: describeLimitsUsed(round, 'Limits in Round 3'), // (FR28.5)
      rounds: reviews.map((review, index) => ({
        name: figures.rounds[index],
        pileUp: describePileUp(review.worstPileUp),
        showCards: { title: 'Show the cards', titleForScreenReaders: ` for Round ${index + 1}` },
        chart: describeChart(review, index),
      })),
    };
  }

  // ---- What if? ----

  // The three figures of a try, by their names in the table of the rounds. (FR31.3)
  const TRY_FIGURES = ['Value delivered', 'Cards delivered', 'Average cycle time'];

  function describeFigures({ value, cardsDelivered, averageCycleTime }) {
    return [
      countCoins(value),
      formatNumber(cardsDelivered),
      averageCycleTime === null ? NO_CARD_FINISHED : formatCount(averageCycleTime, 'day'),
    ];
  }

  // "2 / 3 / 2", and whether it has new cards, or the last limits that the team itself used. (FR31.4, FR31.6)
  function describeTryName({ limits, newCards }, limitHistory) {
    if (limits === null) return 'No limits';
    const name = engine.WORKING_COLUMNS.map((column) => limits[column]).join(' / ');
    if (newCards > 0) return `${name}, new cards ${newCards}`;
    if (!engine.areSameLimits(limits, limitHistory[limitHistory.length - 1].limits)) return name;
    return `Your limits${limitHistory.length > 1 ? ' after the change' : ''}: ${name}`;
  }

  // The table with a row for each try, in the order in which they were made. (FR31.3, FR31.6)
  function describeTries(tries, { latest, limitHistory }) {
    const { rows } = describeResults([]);
    return {
      groups: ['Limits', 'One game', `Typical of ${engine.TYPICAL_GAME_COUNT} games`],
      order: engine.WORKING_COLUMNS.map((column) => COLUMN_NAMES[column]).join(' / '), // Of the three numbers in a name.
      columns: TRY_FIGURES.map((name) => {
        const { label, explanation } = rows.find((row) => row.label === name);
        return { label, explanation };
      }),
      rows: tries.map((each) => ({
        name: describeTryName(each, limitHistory),
        isLatest: each === latest,
        values: [...describeFigures(each.oneGame), ...describeFigures(each.typical)],
      })),
    };
  }

  // For screen readers. (FR31.7)
  function describeTryResult({ limits, newCards, oneGame, typical }) {
    const cards = newCards > 0 ? `new cards ${newCards}` : 'your cards';
    return `${listLimits(limits).join(', ')}: ${countCoins(oneGame.value)} with ${cards}, typically ${countCoins(typical.value)}.`;
  }

  const view = {
    SIMULATION_SPEEDS,
    NEWS_SECONDS,
    NEWS_BREAK,
    describeLosses,
    describeIntroduction,
    describeLimitLists,
    describeMissing,
    describeLimitChange,
    describeLimitsButton,
    describeProgress,
    describeDay,
    describeColumns,
    describeCard,
    describeMood,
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
    describePileUp,
    describeChart,
    describeReview,
    describeHeadline,
    describeComparison,
    describeTries,
    describeTryResult,
  };

  if (isNode) {
    module.exports = view;
  } else {
    window.BoardGameView = view;
  }
})();
