// The game rules. This file knows nothing about the page, and every random
// number comes from the seed that is passed in.
(function () {
  'use strict';

  const ROUND_DAYS = 10;
  const COLUMNS = ['backlog', 'analysis', 'dev', 'test', 'done'];
  const WORKING_COLUMNS = ['analysis', 'dev', 'test'];

  // The team is fixed and always acts in this order. (FR1.1, FR6.5)
  const TEAM = [
    { id: 'amir', name: 'Amir', specialty: 'analysis' },
    { id: 'priya', name: 'Priya', specialty: 'dev' },
    { id: 'sam', name: 'Sam', specialty: 'dev' },
    { id: 'tess', name: 'Tess', specialty: 'test' },
  ];

  // The one set of numbers that every round shares. (NFR1)
  const NUMBERS = {
    deckSize: 24,
    work: { analysis: [2, 4], dev: [4, 8], test: [2, 4] },
    capacity: [5, 7],
    specialtySpeed: 1,
    otherSpeed: 0.5,
    switchingCost: 1,
    hoppingChance: 0.25,
  };

  // The three policies, in playing order. Only these differ between rounds. (FR1.2, NFR1)
  const ROUND_POLICIES = [
    { assignment: 'push', batchSize: 4, helpingAllowed: false, limits: null },
    { assignment: 'choose', batchSize: null, helpingAllowed: true, limits: null },
    { assignment: 'choose', batchSize: null, helpingAllowed: true, limits: { analysis: 2, dev: 3, test: 2 } },
  ];

  // ---- Seeded numbers ----

  // A small repeatable random number generator (mulberry32). (FR3.3)
  function createRandom(seed) {
    let state = seed >>> 0;
    return function random() {
      state = (state + 0x6d2b79f5) >>> 0;
      let mixed = state;
      mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawWhole(random, [low, high]) {
    return low + Math.floor(random() * (high - low + 1));
  }

  function drawForEachDay(draw) {
    return Object.fromEntries(TEAM.map((person) => [
      person.id, Array.from({ length: ROUND_DAYS }, draw),
    ]));
  }

  // Everything random in a game, drawn before play so all rounds share it. (FR1.3, FR3.3, FR6.4)
  // A hopping chance of 0 turns hopping off and leaves everything else the same. (NFR8)
  function drawSetup(seed, { hoppingChance = NUMBERS.hoppingChance } = {}) {
    const random = createRandom(seed);
    const deck = Array.from({ length: NUMBERS.deckSize }, (_, index) => ({
      id: index + 1,
      work: {
        analysis: drawWhole(random, NUMBERS.work.analysis),
        dev: drawWhole(random, NUMBERS.work.dev),
        test: drawWhole(random, NUMBERS.work.test),
      },
    }));
    const dailyCapacity = drawForEachDay(() => drawWhole(random, NUMBERS.capacity));
    const hopRolls = drawForEachDay(() => random() < hoppingChance);
    return { deck, dailyCapacity, hopRolls };
  }

  // ---- Rounds and days ----

  function createCard({ id, work }, index, batchSize) {
    return {
      id,
      batch: batchSize ? Math.floor(index / batchSize) + 1 : null,
      work: { ...work },
      column: 'backlog',
      part: null,
      workLeft: 0,
      ownerId: null,
      workedTodayBy: [],
      startedDay: null,
      doneDay: null,
    };
  }

  // A round on day 1 with every card still in the backlog. (FR1.3, FR1.4)
  function createRound(policy, setup) {
    const round = {
      policy,
      day: 1,
      cards: setup.deck.map((card, index) => createCard(card, index, policy.batchSize)),
      dailyCapacity: setup.dailyCapacity,
      hopRolls: setup.hopRolls,
      capacitySpent: 0,
      capacityTotal: Object.values(setup.dailyCapacity).flat().reduce((sum, points) => sum + points, 0),
      personDays: {},
      days: [], // One record for each finished day. (FR8.1)
    };
    startPersonDays(round);
    return round;
  }

  function startPersonDays(round) {
    for (const person of TEAM) {
      round.personDays[person.id] = {
        capacityLeft: round.dailyCapacity[person.id][round.day - 1],
        mostExtraCards: 0,
        played: false,
        passed: false,
        automatic: false, // The turn was begun by the automatic player, not by the player.
        hopCardId: null,
      };
    }
  }

  function startDay(round) {
    startPersonDays(round);
    for (const card of round.cards) card.workedTodayBy = [];
    for (const person of TEAM) chargeSwitching(round, person.id);
    if (round.policy.assignment === 'push') handOutCards(round);
  }

  // ---- Handing out cards (push) ----

  // Gives everyone idle a card, for as long as there is one to hand out: first the work that
  // matches somebody's specialty, and then any work, so that nobody has to wait. (FR4.2)
  function handOutCards(round) {
    for (;;) {
      const idlePeople = TEAM.filter((person) => cardsInProgress(round, person.id).length === 0);
      if (idlePeople.length === 0) return;
      const specialist = idlePeople.find((idle) => nextCardToHandOut(round, idle.specialty));
      const person = specialist || idlePeople[0];
      const card = nextCardToHandOut(round, specialist && specialist.specialty);
      if (!card) return;
      giveCard(round, person.id, card);
    }
  }

  // The first card of the oldest batch that has one waiting for its current phase.
  // With a column, only a card that goes into that column next. (FR4.2, FR4.3)
  function nextCardToHandOut(round, wantedColumn) {
    const batches = new Set(round.cards.map((card) => card.batch));
    for (const batch of batches) {
      const cards = round.cards.filter((card) => card.batch === batch && card.column !== 'done');
      const phase = WORKING_COLUMNS.find((column) => cards.some((card) => columnStillToWork(card) === column));
      const waiting = cards.find((card) => card.part !== 'doing' && columnStillToWork(card) === phase);
      if (waiting && (!wantedColumn || phase === wantedColumn)) return waiting;
    }
    return null;
  }

  // The cards of the same batch that this waiting card must wait for. Empty when it can be handed out. (FR4.3)
  function cardsHoldingUp(round, card) {
    const next = COLUMNS.indexOf(nextColumn(card.column));
    return round.cards.filter((other) => (
      other.batch === card.batch && other.column !== 'done' && COLUMNS.indexOf(columnStillToWork(other)) < next
    ));
  }

  // The column in which this unfinished card has work now, or will have it next.
  function columnStillToWork(card) {
    return card.part === 'doing' ? card.column : nextColumn(card.column);
  }

  // ---- Looking things up ----

  function findPerson(personId) {
    const person = TEAM.find((member) => member.id === personId);
    if (!person) throw new Error(`Unknown person: ${personId}`);
    return person;
  }

  function findCard(round, cardId) {
    return round.cards.find((card) => card.id === cardId);
  }

  function nextColumn(column) {
    return COLUMNS[COLUMNS.indexOf(column) + 1];
  }

  // Cards this person has taken whose work in the column is not finished.
  function cardsInProgress(round, personId) {
    return round.cards.filter((card) => card.ownerId === personId);
  }

  // ---- Moves ----
  // A move returns { ok: true, ... }, or { ok: false, reason } with nothing changed. (FR5.1, FR5.2)

  function refuse(reason, details) {
    return { ok: false, reason, ...details };
  }

  // Says why this person cannot take this card into this column, or null if they can.
  function whyNotTake(round, personId, card, column) {
    if (isRoundOver(round)) return refuse('round-over');
    if (round.personDays[personId].passed) return refuse('day-ended');
    if (!card) return refuse('no-such-card');
    if (round.policy.assignment === 'push') return refuse('cards-assigned'); // (FR4.1)
    if (card.column === 'done') return refuse('already-done');
    if (card.part === 'doing') return refuse('work-not-finished'); // (FR2.4)
    if (column !== nextColumn(card.column)) return refuse('wrong-column'); // (FR2.3)
    return whyColumnIsFull(round, column);
  }

  // Whether this person can take this card into its next column now. (FR2.5)
  function canTake(round, personId, cardId) {
    const card = findCard(round, cardId);
    return whyNotTake(round, personId, card, card && nextColumn(card.column)) === null;
  }

  // A limit counts the "doing" and "ready" cards together. (FR5.1, FR5.5)
  function whyColumnIsFull(round, column) {
    if (!round.policy.limits) return null;
    const limit = round.policy.limits[column];
    const count = countCards(round, column);
    return count >= limit ? refuse('column-full', { column, count, limit }) : null;
  }

  function countCards(round, column) {
    return round.cards.filter((card) => card.column === column).length;
  }

  // The person takes a waiting card into the next column. This costs no capacity. (FR2.5)
  function takeCard(round, personId, cardId, column) {
    findPerson(personId);
    const card = findCard(round, cardId);
    const refusal = whyNotTake(round, personId, card, column);
    if (refusal) return refusal;
    giveCard(round, personId, card);
    Object.assign(round.personDays[personId], { played: true, automatic: false });
    return { ok: true, switchingCost: chargeSwitching(round, personId) };
  }

  function giveCard(round, personId, card) {
    card.column = nextColumn(card.column);
    card.part = 'doing';
    card.workLeft = card.work[card.column];
    card.ownerId = personId;
    if (card.startedDay === null) card.startedDay = round.day;
  }

  // Charges for the most cards held at once that day, so replacing a finished card is free. (FR3.5)
  function chargeSwitching(round, personId) {
    const personDay = round.personDays[personId];
    const extraCards = Math.max(0, cardsInProgress(round, personId).length - 1);
    const newExtraCards = Math.max(0, extraCards - personDay.mostExtraCards);
    const cost = Math.min(personDay.capacityLeft, newExtraCards * NUMBERS.switchingCost);
    personDay.capacityLeft -= cost;
    personDay.mostExtraCards += newExtraCards;
    return cost;
  }

  // Says why this person cannot work on this card now, or null if they can.
  function whyNotWork(round, personId, card) {
    const personDay = round.personDays[personId];
    if (isRoundOver(round)) return refuse('round-over');
    if (personDay.passed) return refuse('day-ended');
    if (!card) return refuse('no-such-card');
    if (card.part !== 'doing') return refuse('not-in-doing');
    if (card.ownerId !== personId && !round.policy.helpingAllowed) return refuse('not-your-card'); // (FR3.6, FR4.1)
    if (personDay.capacityLeft === 0) return refuse('no-capacity');
    return null;
  }

  function canWorkOn(round, personId, cardId) {
    return whyNotWork(round, personId, findCard(round, cardId)) === null;
  }

  // Works until the capacity runs out or the work in this column is finished. (FR3.8)
  function workOn(round, personId, cardId) {
    const person = findPerson(personId);
    const card = findCard(round, cardId);
    const refusal = whyNotWork(round, personId, card);
    if (refusal) return refusal;
    const personDay = round.personDays[personId];
    const speed = person.specialty === card.column ? NUMBERS.specialtySpeed : NUMBERS.otherSpeed; // (FR3.4)
    const spent = Math.min(personDay.capacityLeft, Math.ceil(card.workLeft / speed));
    personDay.capacityLeft -= spent;
    Object.assign(personDay, { played: true, automatic: false });
    round.capacitySpent += spent; // Half-speed work counts in full. (FR7.4)
    const workDone = Math.min(card.workLeft, spent * speed);
    card.workLeft -= workDone;
    if (!card.workedTodayBy.includes(personId)) card.workedTodayBy.push(personId);
    const finished = card.workLeft === 0;
    if (finished) {
      finishColumn(round, card);
      if (round.policy.assignment === 'push') handOutCards(round); // "At once", not the next day. (FR4.2)
    }
    return { ok: true, spent, workDone, finished };
  }

  // Finished work goes to "ready" by itself, or from Test straight to Done. (FR2.1, FR2.4)
  function finishColumn(round, card) {
    card.ownerId = null;
    card.workedTodayBy = [];
    if (card.column === 'test') {
      card.column = 'done';
      card.part = null;
      card.doneDay = round.day;
    } else {
      card.part = 'ready';
    }
  }

  function whyNotPass(round, personId) {
    if (isRoundOver(round)) return refuse('round-over');
    return round.personDays[personId].passed ? refuse('day-ended') : null;
  }

  function canPass(round, personId) {
    return whyNotPass(round, personId) === null;
  }

  // Ends the day for this person. Capacity they have left is lost. (FR3.7, FR3.9)
  function pass(round, personId) {
    findPerson(personId);
    const refusal = whyNotPass(round, personId);
    if (refusal) return refusal;
    const personDay = round.personDays[personId];
    Object.assign(personDay, { played: true, automatic: false, passed: true });
    return { ok: true };
  }

  // People already played who could still use their points today. These are lost at the end of the day. (FR3.9)
  function peopleWithUnusedPoints(round) {
    return TEAM.map((person) => person.id).filter((personId) => {
      const { played, automatic, capacityLeft } = round.personDays[personId];
      return played && !automatic && capacityLeft > 0 && round.cards.some((card) => (
        whyNotWork(round, personId, card) === null
          || whyNotTake(round, personId, card, nextColumn(card.column)) === null
      ));
    });
  }

  // ---- Automatic players ----

  // Oldest first: by the day started, and otherwise in backlog order. (FR6.5)
  function byAge(first, second) {
    return first.startedDay - second.startedDay || first.id - second.id;
  }

  // The first thing on the list of habits that this person can do now. (FR6.1, FR6.2, FR6.3)
  function chooseAction(round, personId) {
    const [ownCard] = cardsInProgress(round, personId).sort(byAge);
    if (ownCard) return { type: 'work', cardId: ownCard.id };
    return chooseCardToTake(round, personId) || chooseCardToHelp(round, personId) || { type: 'pass' };
  }

  // Habits 2 and 3: a waiting card in their specialty, or else a card from the backlog.
  function chooseCardToTake(round, personId) {
    const { specialty } = findPerson(personId);
    const oldestFirst = [...round.cards].sort(byAge);
    const waiting = oldestFirst.filter((card) => card.part === 'ready' && nextColumn(card.column) === specialty);
    const inBacklog = oldestFirst.filter((card) => card.column === 'backlog');
    const card = [...waiting, ...inBacklog].find((candidate) => (
      whyNotTake(round, personId, candidate, nextColumn(candidate.column)) === null
    ));
    return card ? { type: 'take', cardId: card.id, column: nextColumn(card.column) } : null;
  }

  // Habit 4: a teammate's card, in their specialty first.
  function chooseCardToHelp(round, personId) {
    const { specialty } = findPerson(personId);
    const canHelp = round.cards.filter((card) => whyNotWork(round, personId, card) === null).sort(byAge);
    const card = canHelp.find((candidate) => candidate.column === specialty) || canHelp[0];
    return card ? { type: 'work', cardId: card.id } : null;
  }

  // A hop: someone with an unfinished card first takes one more, or null if they do not. (FR6.4)
  function chooseHop(round, personId) {
    const willHop = round.hopRolls[personId][round.day - 1];
    if (!willHop || cardsInProgress(round, personId).length === 0) return null;
    return round.personDays[personId].capacityLeft > 0 ? chooseCardToTake(round, personId) : null;
  }

  // Does one thing for this person, and says what it was.
  function act(round, personId, action) {
    const { type, cardId, column } = action;
    let result;
    if (type === 'work') result = workOn(round, personId, cardId);
    else if (type === 'take') result = takeCard(round, personId, cardId, column);
    else result = pass(round, personId);
    round.personDays[personId].automatic = true; // Only a player's own move takes the turn over.
    return { personId, ...action, result };
  }

  // The next thing in this person's automatic turn, or null when the turn is over. (FR6.2, FR6.4)
  function takeAutomaticStep(round, personId) {
    const personDay = round.personDays[personId];
    if (!personDay.automatic) {
      personDay.automatic = true;
      const hop = chooseHop(round, personId);
      if (hop) {
        personDay.hopCardId = hop.cardId;
        return act(round, personId, hop);
      }
    }
    const { hopCardId } = personDay;
    personDay.hopCardId = null;
    if (hopCardId !== null && canWorkOn(round, personId, hopCardId)) {
      return act(round, personId, { type: 'work', cardId: hopCardId });
    }
    if (personDay.capacityLeft > 0 && !personDay.passed) return act(round, personId, chooseAction(round, personId));
    personDay.played = true;
    return null;
  }

  // One whole turn: follow the habits until the capacity runs out. (FR6.2)
  function playAutomatically(round, personId) {
    while (takeAutomaticStep(round, personId));
  }

  // Everyone the player left alone, or whose automatic turn was only begun. (FR3.2, FR3.11)
  function peopleToPlayAutomatically(round) {
    return TEAM.map((person) => person.id).filter((personId) => {
      const { played, automatic } = round.personDays[personId];
      return !played || automatic;
    });
  }

  // The next single action of today, or null when only ending the day is left. (FR3.11)
  function nextAutomaticAction(round) {
    if (isRoundOver(round)) return null;
    for (const personId of peopleToPlayAutomatically(round)) {
      const action = takeAutomaticStep(round, personId);
      if (action) return action;
    }
    return null;
  }

  // ---- The end of the day and the round ----

  function isRoundOver(round) {
    return round.day > ROUND_DAYS;
  }

  // Everyone not yet played takes their turn, and the next day starts. (FR1.2, FR3.2, FR3.9)
  function endDay(round) {
    if (isRoundOver(round)) return refuse('round-over');
    for (const personId of peopleToPlayAutomatically(round)) playAutomatically(round, personId);
    round.days.push(recordDay(round)); // Before the next day hands out cards that waited overnight.
    round.day += 1;
    if (!isRoundOver(round)) startDay(round);
    return { ok: true };
  }

  // ---- Remembering each day ----

  // Where every card is now, and why the waiting ones wait. (FR8.1)
  function recordDay(round) {
    return {
      day: round.day,
      backlog: countCards(round, 'backlog'),
      doing: round.cards.filter((card) => card.part === 'doing').length,
      done: countCards(round, 'done'),
      waiting: round.cards.filter((card) => card.part === 'ready').map((card) => (
        { cardId: card.id, column: card.column, ...whyWaiting(round, card) }
      )),
    };
  }

  // The policy decides the possible reasons, never the round number. (FR10.2)
  function whyWaiting(round, card) {
    if (round.policy.assignment === 'push') {
      const waitsFor = cardsHoldingUp(round, card).map((other) => other.id);
      return { reason: waitsFor.length ? 'batch' : 'free', waitsFor };
    }
    return { reason: whyColumnIsFull(round, nextColumn(card.column)) ? 'full' : 'pull', waitsFor: [] };
  }

  // The most cards waiting in one column at the end of a day, or null if none ever waited. The first
  // time counts, and then the column further left, because only a bigger pile replaces it. (FR8.2, FR8.3)
  function findWorstPileUp(days) {
    let worst = null;
    for (const { day, waiting } of days) {
      for (const column of WORKING_COLUMNS) {
        const cards = waiting.filter((card) => card.column === column);
        if (cards.length > (worst ? worst.cards.length : 0)) worst = { day, column, cards };
      }
    }
    return worst;
  }

  // In progress is started and not done: worked on or waiting. (FR8.4)
  function averageInProgress(days) {
    return average(days.map(({ doing, waiting }) => doing + waiting.length));
  }

  function reviewRound({ days }) {
    return { days, worstPileUp: findWorstPileUp(days), averageInProgress: averageInProgress(days) };
  }

  // ---- Results ----

  function average(values) {
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  }

  // An average with no cards behind it is null, never 0. (FR7.2, FR7.3)
  function summariseRound(round) {
    const done = round.cards.filter((card) => card.column === 'done');
    const unfinished = round.cards.filter((card) => card.startedDay !== null && card.column !== 'done');
    return {
      delivered: done.length,
      averageCycleTime: average(done.map((card) => card.doneDay - card.startedDay + 1)),
      unfinished: unfinished.length,
      averageAge: average(unfinished.map((card) => ROUND_DAYS - card.startedDay + 1)),
      percentBusy: (100 * round.capacitySpent) / round.capacityTotal, // (FR7.4)
    };
  }

  // ---- The game ----

  // A new game waits on day 1 with an empty board. startDay(game.round) begins play. (FR1.4)
  function newGame(seed) {
    return {
      seed,
      roundIndex: 0,
      results: [],
      reviews: [],
      round: createRound(ROUND_POLICIES[0], drawSetup(seed)),
    };
  }

  // Ends the day, and keeps the result and the review when that was the last day of the round. (FR7.1, FR9.3)
  function endDayOfGame(game) {
    const result = endDay(game.round);
    if (result.ok && isRoundOver(game.round)) {
      game.results.push(summariseRound(game.round));
      game.reviews.push(reviewRound(game.round));
    }
    return result;
  }

  // roundIndex only picks the next policy. The rules never see it. (FR1.2, NFR1)
  function startNextRound(game) {
    if (!isRoundOver(game.round)) return refuse('round-not-over');
    if (game.roundIndex === ROUND_POLICIES.length - 1) return refuse('game-over');
    game.roundIndex += 1;
    game.round = createRound(ROUND_POLICIES[game.roundIndex], drawSetup(game.seed));
    return { ok: true };
  }

  const engine = {
    ROUND_DAYS,
    COLUMNS,
    WORKING_COLUMNS,
    TEAM,
    NUMBERS,
    ROUND_POLICIES,
    drawSetup,
    createRound,
    startDay,
    handOutCards,
    findPerson,
    findCard,
    nextColumn,
    countCards,
    cardsInProgress,
    cardsHoldingUp,
    canTake,
    canWorkOn,
    canPass,
    takeCard,
    workOn,
    pass,
    peopleWithUnusedPoints,
    chooseAction,
    playAutomatically,
    nextAutomaticAction,
    isRoundOver,
    endDay,
    findWorstPileUp,
    averageInProgress,
    summariseRound,
    newGame,
    endDayOfGame,
    startNextRound,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = engine;
  } else {
    window.BoardGameEngine = engine;
  }
})();
