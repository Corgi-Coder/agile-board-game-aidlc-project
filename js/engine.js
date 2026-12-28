// The game rules. This file knows nothing about the page, and every random
// number comes from the seed that is passed in.
(function () {
  'use strict';

  const ROUND_DAYS = 10;
  const COLUMNS = ['backlog', 'analysis', 'dev', 'test', 'done'];
  const WORKING_COLUMNS = ['analysis', 'dev', 'test'];

  // How many analysts, developers and testers a team of each size has. Two people share the three kinds of
  // work in a way of their own. The team always acts in this order. (FR1.1, FR6.5, FR33.2)
  const ROLES_BY_SIZE = {
    3: [1, 1, 1], 4: [1, 2, 1], 5: [1, 3, 1], 6: [1, 3, 2], 7: [2, 3, 2],
    8: [2, 4, 2], 9: [2, 5, 2], 10: [2, 5, 3], 11: [3, 5, 3], 12: [3, 6, 3],
  };
  const SPECIALTIES_OF_TWO = [['analysis', 'test'], ['dev']];
  const TEAM_SIZES = [2, ...Object.keys(ROLES_BY_SIZE).map(Number)]; // (FR33.1)
  const DEFAULT_SIZE = 4;

  // By place in the team. The ids come from these too, and stay when a name is corrected. (FR33.3, FR33.7)
  const READY_MADE_NAMES = ['Amir', 'Priya', 'Sam', 'Tess', 'Noor', 'Leo', 'Mei', 'Ravi', 'Zoe', 'Omar', 'Ines', 'Kofi'];
  const LONGEST_NAME = 14; // In characters. (FR33.4)

  // Each person is one of these. The drawings are in faces.js. (FR24.1, FR34.9)
  const ANIMAL_NAMES = ['fox', 'cat', 'bear', 'owl', 'rabbit', 'panda', 'frog', 'penguin', 'dog', 'pig', 'koala', 'tiger'];

  // Changes the seed for the animals, so that drawing them leaves every other number as it was. (NFR34)
  const ANIMAL_SEED_CHANGE = 0x9e3779b9;

  // And for the cards that stress can spoil, for the same reason. (NFR43)
  const STRESS_SEED_CHANGE = 0x5bd1e995;

  // The one set of numbers that every round shares. The counts are those for 24 cards, which is the deck of
  // a team of 4. Other teams get a share of them, from numbersFor. (NFR1, FR34.1, FR34.2)
  const NUMBERS = {
    deckSize: 24,
    cardsPerPerson: 6,
    work: { analysis: [2, 4], dev: [4, 8], test: [2, 4] },
    capacity: [5, 7],
    specialtySpeed: 1,
    otherSpeed: 0.5,
    switchingCost: 1,
    hoppingChance: 0.25,
    // What goes wrong, and what it costs. Only these may change if the balance check fails. (NFR15, NFR16)
    problemCount: 5,
    problemCost: 3,
    defectCount: 5,
    defectBaseCost: 2,
    defectCostPerDay: 1,
    defectMaxCost: 6,
    dependencyCount: 3,
    // How plans change. The worths, the shares, the days and the number of unwanted cards may change if the
    // balance check fails, but not the chance of trouble. (FR19.1, FR19.2, FR20.1, FR20.2, FR20.3, FR21.1, NFR26)
    worths: [1, 2, 3], // In coins. Each goes to an equal part of the deck.
    fadingPerDay: 5, // In percent of the starting worth. Whole numbers keep every sum exact. (FR19.3)
    urgentDay: 4,
    urgentWorth: 6,
    urgentFadingPerDay: 20,
    urgentTroubleChance: 0.2, // For a problem, and separately for a defect.
    planChangeDay: 6,
    unwantedCount: 3,
    // The cards in which stress leads to a mistake. The owner is asked before these change. (FR26.1, NFR41)
    sensitivePerFifth: 2,
    urgentSensitiveChance: 0.5,
  };

  // The number of the urgent card in a team of 4. It has one like any other card, so that the same rules find
  // it, but only the card itself says that it is urgent. The screens never show the number. (FR22.2, FR34.1)
  const URGENT_CARD_ID = NUMBERS.deckSize + 1;

  // Each problem has one of this many texts for its column. The words are in view.js. (FR13.1)
  const PROBLEM_TEXT_COUNT = 3;

  // The three policies, in playing order. Only these differ between rounds. (FR1.2, NFR1)
  const ROUND_POLICIES = [
    { assignment: 'push', batchSize: 4, helpingAllowed: false, limits: null },
    { assignment: 'choose', batchSize: null, helpingAllowed: true, limits: null },
    { assignment: 'choose', batchSize: null, helpingAllowed: true, limits: { analysis: 2, dev: 3, test: 2 } },
  ];

  // As the choice of the team, a limit is at least 1. The highest is 3 for each developer, and never below 6.
  // Rounds that tests set up may have others. (FR28.1, FR34.5)
  const LOWEST_LIMIT = 1;
  const LIMIT_PER_DEVELOPER = 3;
  const LEAST_HIGHEST_LIMIT = 6;

  // What players can guess, which is also how two rounds can compare. (FR30.1, FR30.3)
  const GUESSES = ['more', 'same', 'less'];

  // The biggest difference that still counts as the same, in coins. A small team delivers less. (FR34.7)
  const ABOUT_THE_SAME = 2;
  const ABOUT_THE_SAME_WHEN_SMALL = 1;
  const BIGGEST_SMALL_TEAM = 3;

  // The other games of a try, with seeds 1 to 200. (FR31.2)
  const TYPICAL_GAME_COUNT = 200;
  const SEED_COUNT = 4294967296; // A seed is a whole number below this.

  // ---- The team ----

  // Typed names are tidied: no spaces at the ends, single ones inside, and not too long. An empty one becomes
  // the ready-made name of its place, which counts from 0. (FR33.3, FR33.4)
  function tidyName(name, place) {
    const tidied = String(name === undefined ? '' : name).replace(/\s+/g, ' ').trim().slice(0, LONGEST_NAME).trim();
    return tidied || READY_MADE_NAMES[place];
  }

  function specialtiesFor(size) {
    if (size === 2) return SPECIALTIES_OF_TWO;
    return ROLES_BY_SIZE[size].flatMap((count, index) => Array.from({ length: count }, () => [WORKING_COLUMNS[index]]));
  }

  // Analysts first, then developers, then testers. Without names they get the ready-made ones. (FR33.2, FR33.3)
  function createTeam(size, names = []) {
    if (!TEAM_SIZES.includes(size)) throw new Error(`No team of ${size} people`);
    return specialtiesFor(size).map((specialties, place) => ({
      id: READY_MADE_NAMES[place].toLowerCase(), name: tidyName(names[place], place), specialties: [...specialties],
    }));
  }

  // The four people of a game for which no team is given. Only what is called without a team uses them. (NFR58)
  const TEAM = createTeam(DEFAULT_SIZE);

  // The first two people with the same name, whatever the capitals, or null. Accents do count. (FR33.4)
  function whyNotTeam(team) {
    const names = team.map(({ name }) => name.normalize().toLowerCase());
    const place = names.findIndex((name, index) => names.indexOf(name) < index);
    return place < 0 ? null : refuse('same-name', { name: team[names.indexOf(names[place])].name, place });
  }

  // Only names can change during a game. Every round refers to this same list, so they count at once. (FR33.7)
  function correctNames(team, names) {
    const corrected = team.map((person, place) => ({ ...person, name: tidyName(names[place], place) }));
    const refusal = whyNotTeam(corrected);
    if (refusal) return refusal;
    const isChanged = corrected.some(({ name }, place) => name !== team[place].name);
    corrected.forEach(({ name }, place) => { team[place].name = name; });
    return { ok: true, isChanged };
  }

  function isSpecialist({ specialties }, column) {
    return specialties.includes(column); // Someone with two is one for both. (FR34.3)
  }

  // How much of everything a game with this team has. Halves round up. (FR34.1, FR34.2, FR34.5, FR34.7)
  function numbersFor(team) {
    const cards = NUMBERS.cardsPerPerson * team.length;
    const shareOf = (count) => Math.round((count * cards) / NUMBERS.deckSize);
    const developers = team.filter((person) => isSpecialist(person, 'dev')).length;
    return {
      cards,
      problems: shareOf(NUMBERS.problemCount),
      defects: shareOf(NUMBERS.defectCount),
      needs: shareOf(NUMBERS.dependencyCount),
      unwanted: shareOf(NUMBERS.unwantedCount),
      highestLimit: Math.max(LEAST_HIGHEST_LIMIT, LIMIT_PER_DEVELOPER * developers),
      aboutTheSame: team.length <= BIGGEST_SMALL_TEAM ? ABOUT_THE_SAME_WHEN_SMALL : ABOUT_THE_SAME,
    };
  }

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

  function drawForEachDay(team, dayCount, draw) {
    return Object.fromEntries(team.map(({ id }) => [id, Array.from({ length: dayCount }, draw)]));
  }

  function addDays(byPerson, extraDays) {
    return Object.fromEntries(Object.entries(byPerson).map(([id, days]) => [id, [...days, ...extraDays[id]]]));
  }

  function drawWork(random) {
    return {
      analysis: drawWhole(random, NUMBERS.work.analysis),
      dev: drawWhole(random, NUMBERS.work.dev),
      test: drawWhole(random, NUMBERS.work.test),
    };
  }

  // One card or more from each equal part of the deck, so that every game meets some early. (FR13.1, FR16.1,
  // NFR20, FR26.1) Each part first leaves out the cards that may not be drawn. (FR21.1)
  function drawSpreadCards(random, cardCount, partCount, leftOut = [], cardsPerPart = 1) {
    const lastOf = (part) => Math.ceil((part * cardCount) / partCount);
    return Array.from({ length: partCount }, (_, index) => {
      const idsLeft = listNumbers(lastOf(index) + 1, lastOf(index + 1)).filter((id) => !leftOut.includes(id));
      return Array.from({ length: cardsPerPart }, () => takeAny(random, idsLeft));
    }).flat();
  }

  // Draws one of these values and takes it out, so that it is not drawn again.
  function takeAny(random, values) {
    return values.splice(drawWhole(random, [0, values.length - 1]), 1)[0];
  }

  function listNumbers(first, last) {
    return Array.from({ length: last - first + 1 }, (_, index) => first + index);
  }

  // Swaps every value but the first with one at or before its place. (FR19.1)
  function shuffle(random, values) {
    const shuffled = [...values];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const other = drawWhole(random, [0, index]);
      [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
    }
    return shuffled;
  }

  // A different animal for each person, from random numbers of their own. (FR24.2, NFR34)
  function drawAnimals(seed, team) {
    const random = createRandom(seed ^ ANIMAL_SEED_CHANGE);
    const namesLeft = [...ANIMAL_NAMES];
    return Object.fromEntries(team.map(({ id }) => [id, takeAny(random, namesLeft)]));
  }

  // The cards that get a defect if someone stressed works on them in Dev, from random numbers of their own. Each
  // equal part of the deck, a fifth for 4 people, has one planned defect, and that card is left out. (FR26.1,
  // FR34.2, NFR40, NFR43)
  function drawSensitiveCards(seed, { cards, defects }, { defectIds }) {
    const random = createRandom(seed ^ STRESS_SEED_CHANGE);
    return {
      sensitiveIds: drawSpreadCards(random, cards, defects, defectIds, NUMBERS.sensitivePerFifth),
      urgentIsSensitive: random() < NUMBERS.urgentSensitiveChance,
    };
  }

  function drawProblem(random) {
    return {
      column: WORKING_COLUMNS[drawWhole(random, [0, WORKING_COLUMNS.length - 1])],
      textNumber: drawWhole(random, [1, PROBLEM_TEXT_COUNT]),
    };
  }

  // One card from each of the batches after the first, for as many as are needed, and the card it needs from the batch just before. An
  // older one would usually be done already, and one of the same batch could wait for its own. (FR14.1, FR14.2)
  function drawDependencies(random, { needs }) {
    const { batchSize } = ROUND_POLICIES.find(({ assignment }) => assignment === 'push');
    const drawFromBatch = (batch) => drawWhole(random, [(batch - 1) * batchSize + 1, batch * batchSize]);
    return Array.from({ length: needs }, (_, index) => (
      { cardId: drawFromBatch(index + 2), neededCardId: drawFromBatch(index + 1) }
    ));
  }

  // What will go wrong, for every card in the deck. Nothing here depends on the round. (NFR15)
  function drawTrouble(random, numbers) {
    const problems = drawSpreadCards(random, numbers.cards, numbers.problems)
      .map((cardId) => ({ cardId, ...drawProblem(random) }));
    return {
      problems,
      defectIds: drawSpreadCards(random, numbers.cards, numbers.defects),
      dependencies: drawDependencies(random, numbers),
    };
  }

  function addTrouble(card, { problems, defectIds, dependencies }) {
    const problem = problems.find(({ cardId }) => cardId === card.id);
    const dependency = dependencies.find(({ cardId }) => cardId === card.id);
    return {
      ...card,
      problem: problem ? { column: problem.column, textNumber: problem.textNumber } : null,
      hasDefect: defectIds.includes(card.id),
      neededCardId: dependency ? dependency.neededCardId : null,
    };
  }

  // The urgent card, as big as any other. All its trouble is drawn, also when it has none, so that every
  // game draws equally many numbers. No other card is involved. (FR20.1, FR20.3, NFR28)
  function drawUrgentCard(random, id) {
    const hasTrouble = () => random() < NUMBERS.urgentTroubleChance;
    const work = drawWork(random);
    const hasProblem = hasTrouble();
    const problem = drawProblem(random);
    const hasDefect = hasTrouble();
    return {
      id, isUrgent: true, worth: NUMBERS.urgentWorth, work, problem: hasProblem ? problem : null, hasDefect,
    };
  }

  // How the plans change in this game. Nothing here depends on the round. A card that another one needs
  // stays wanted, because otherwise that one could never be done. (FR19.1, FR20.1, FR21.1, NFR25)
  function drawPlans(random, { cards, unwanted }, { dependencies }) {
    const cardsPerWorth = cards / NUMBERS.worths.length;
    return {
      worths: shuffle(random, NUMBERS.worths.flatMap((worth) => Array(cardsPerWorth).fill(worth))),
      urgentCard: drawUrgentCard(random, cards + 1), // It gets the number after the last card of the deck. (FR34.1)
      unwantedIds: drawSpreadCards(random, cards, unwanted, dependencies.map(({ neededCardId }) => neededCardId)),
    };
  }

  // Everything random in a game, drawn before play so all rounds share it. (FR1.3, FR3.3, FR6.4)
  // The options, except for the team, are for tests. A hopping chance of 0 turns hopping off, troubleIsOn turns off all that can
  // go wrong, and plansChange turns off worth, the urgent card and the unwanted cards, with everything else
  // the same. (NFR8, NFR18, NFR28) stressIsOn turns off only what stress leads to. (NFR43) More draws always
  // come after the older ones, and the extra days last, so that a seed keeps its cards and its first 10 days. (NFR19)
  function drawSetup(seed, options = {}) {
    const {
      team = createTeam(DEFAULT_SIZE), hoppingChance = NUMBERS.hoppingChance, troubleIsOn = true, plansChange = true,
      dayCount = ROUND_DAYS,
    } = options;
    const numbers = numbersFor(team);
    const stressIsOn = troubleIsOn && options.stressIsOn !== false;
    const random = createRandom(seed);
    const cards = Array.from({ length: numbers.cards }, (_, index) => ({ id: index + 1, work: drawWork(random) }));
    const drawCapacity = () => drawWhole(random, NUMBERS.capacity);
    const drawHop = () => random() < hoppingChance;
    const dailyCapacity = drawForEachDay(team, ROUND_DAYS, drawCapacity);
    const hopRolls = drawForEachDay(team, ROUND_DAYS, drawHop);
    const trouble = drawTrouble(random, numbers);
    const { worths, urgentCard, unwantedIds } = drawPlans(random, numbers, trouble);
    const { sensitiveIds, urgentIsSensitive } = drawSensitiveCards(seed, numbers, trouble);
    const extraDays = dayCount - ROUND_DAYS;
    const deck = troubleIsOn ? cards.map((card) => addTrouble(card, trouble)) : cards;
    const urgentInThisGame = troubleIsOn ? urgentCard : { ...urgentCard, problem: null, hasDefect: false };
    return {
      team,
      deck: deck.map((card, index) => ({
        ...card, worth: plansChange ? worths[index] : 1, isSensitive: stressIsOn && sensitiveIds.includes(card.id),
      })),
      urgentCard: plansChange ? { ...urgentInThisGame, isSensitive: stressIsOn && urgentIsSensitive } : null,
      unwantedIds: plansChange ? unwantedIds : [],
      dailyCapacity: addDays(dailyCapacity, drawForEachDay(team, extraDays, drawCapacity)),
      hopRolls: addDays(hopRolls, drawForEachDay(team, extraDays, drawHop)),
      troubleIsOn,
      stressIsOn,
      plansChange,
      dayCount,
    };
  }

  // ---- Rounds and days ----

  // A problem is hidden until half the work in its column is done, rounded up. (FR13.2)
  function createProblem({ column, textNumber }, work) {
    return {
      column,
      textNumber,
      state: 'hidden', // Then 'open', and then 'cleared'.
      appearsAt: Math.ceil(work[column] / 2),
      pointsLeft: NUMBERS.problemCost,
      appearedDay: null,
      isDue: false, // Whether it comes before a new card, when cards are handed out. (FR15.2)
    };
  }

  // A defect is hidden until Test is finished. Its cost is set then. A planned one and one from stress are
  // the same in everything else. (FR16.1, FR16.3, FR26.4)
  function createDefect({ isFromStress }) {
    return { state: 'hidden', cost: null, pointsLeft: null, capacitySpent: 0, isFromStress }; // Then 'found', and then 'fixed'.
  }

  function createCard(card, batch) {
    const {
      id, work, worth = 1, isUrgent = false, problem = null, hasDefect = false, neededCardId = null, isSensitive = false,
    } = card;
    return {
      id,
      batch,
      worth, // In coins, on the day it became available. (FR19.1, FR20.2)
      isUrgent,
      capacitySpent: 0, // Working, clearing and fixing. It is wasted if the card leaves the board. (FR21.6)
      work: { ...work },
      column: 'backlog',
      part: null,
      workLeft: 0,
      ownerId: null,
      workedTodayBy: [],
      startedDay: null,
      doneDay: null,
      neededCardId, // The card that must be done before this one enters Dev. (FR14.1)
      builderId: null, // Whoever took it into Dev, or took it over there. (FR17.1, FR17.5)
      isUntouched: false, // Taken into Dev today, and the taker has done no work on it yet. (FR17.5)
      isTakenOver: false,
      devFinishedDay: null,
      gotStuck: false,
      stuckDays: 0,
      problem: problem && createProblem(problem, work),
      defect: hasDefect ? createDefect({ isFromStress: false }) : null,
      isSensitive, // Whether stress leads to a defect in it. The screens never read it. (FR26.1, FR27.4)
      stressedBuilders: [], // Who did Dev work on it while they were stressed, in the order they did. (FR26.2, FR27.1)
    };
  }

  // A round on day 1 with every card still in the backlog. (FR1.3, FR1.4)
  function createRound(policy, setup) {
    const {
      team = createTeam(DEFAULT_SIZE), troubleIsOn = true, stressIsOn = troubleIsOn, dayCount = ROUND_DAYS,
      urgentCard = null, unwantedIds = [],
    } = setup;
    const batchOf = (index) => (policy.batchSize ? Math.floor(index / policy.batchSize) + 1 : null);
    const round = {
      team, // The list of the game itself, so that a corrected name counts at once. (FR33.7)
      numbers: numbersFor(team),
      policy, // With limits, startRound puts in a copy that has those of the team.
      limitHistory: [], // The limits of the team, each with the day they began. Two at most. (FR28.5, FR29.2)
      day: 1,
      dayCount,
      troubleIsOn,
      stressIsOn,
      cards: setup.deck.map((card, index) => createCard(card, batchOf(index))), // Those on the board now.
      urgentCard: urgentCard && createCard(urgentCard, null), // Waits here until its day, and has no batch. (FR20.1, FR20.5)
      unwantedIds: [...unwantedIds], // Waits here until its day. The screens never read it. (FR21.2)
      droppedCards: [], // The cards that left the board because nobody wants them any more. (FR21.3)
      news: null, // How the plans changed at the start of today, if they did. (FR22.3, FR22.4)
      dailyCapacity: setup.dailyCapacity,
      hopRolls: setup.hopRolls,
      cardsHeldUp: 0, // Cards that got stuck on a dependency. (NFR17)
      capacitySpent: 0,
      capacityTotal: Object.values(setup.dailyCapacity).flat().reduce((sum, points) => sum + points, 0),
      personDays: {},
      stressedDays: 0, // How often someone switched between cards for a day. No rule reads it. (FR25.8)
      days: [], // One record for each finished day. (FR8.1)
      untouched: [], // What became of the cards left untouched in Dev today. (FR17.5)
    };
    startPersonDays(round);
    return round;
  }

  function startPersonDays(round) {
    for (const person of round.team) {
      const dayBefore = round.day > 1 ? round.personDays[person.id] : undefined;
      round.personDays[person.id] = {
        capacityLeft: round.dailyCapacity[person.id][round.day - 1],
        mostExtraCards: 0,
        played: false,
        passed: false,
        automatic: false, // The turn was begun by the automatic player, not by the player.
        hopCardId: null,
        // Only for the faces. No rule of the game reads these three. (FR25.1, FR25.7)
        hasStopped: false, // Whether it is known if they had time to spare. Another move of their own undoes it.
        hadTimeToSpare: false, // Stopped with points left and nothing useful to do.
        yesterday: dayBefore ? { extraCards: dayBefore.mostExtraCards, hadTimeToSpare: dayBefore.hadTimeToSpare } : null,
      };
    }
  }

  // The plans change before anyone pays for the extra cards they hold. (FR20.1, FR21.3)
  function startDay(round) {
    startPersonDays(round);
    for (const card of round.cards) card.workedTodayBy = [];
    round.news = changePlans(round);
    for (const person of round.team) chargeSwitching(round, person.id);
    if (round.policy.assignment === 'push') handOutCards(round);
    if (round.stressIsOn) keepOnePoint(round);
  }

  // However many cards someone holds, they start the day with a point. Otherwise someone with 8 cards could
  // never finish one, because switching between them takes every point, every day. (NFR44)
  function keepOnePoint({ personDays }) {
    for (const personDay of Object.values(personDays)) personDay.capacityLeft = Math.max(1, personDay.capacityLeft);
  }

  // ---- When plans change ----

  // What is different from today on, or null on every other day. It never depends on the round. (NFR25)
  function changePlans(round) {
    const isUrgentDay = round.day === NUMBERS.urgentDay && round.urgentCard !== null;
    const isPlanChangeDay = round.day === NUMBERS.planChangeDay && round.unwantedIds.length > 0;
    if (!isUrgentDay && !isPlanChangeDay) return null;
    return {
      urgentArrived: isUrgentDay,
      holderId: isUrgentDay ? addUrgentCard(round) : null,
      ...(isPlanChangeDay ? dropUnwantedCards(round) : { droppedIds: [], keptIds: [], wastedPoints: 0 }),
    };
  }

  // It is the first card in the backlog. Says who got it at once, if somebody did. (FR20.1, FR20.4)
  function addUrgentCard(round) {
    round.cards.unshift(round.urgentCard);
    round.urgentCard = null;
    return handOnUrgentCard(round);
  }

  // Cards that nobody wants any more leave the board from any column, and all work on them is wasted. One
  // that is already done stays as it is. A list of their own keeps them out of every count. (FR21.3, FR21.4, FR21.6)
  function dropUnwantedCards(round) {
    const isDropped = ({ id, column }) => round.unwantedIds.includes(id) && column !== 'done';
    const keptIds = round.unwantedIds.filter((id) => findCard(round, id).column === 'done');
    round.droppedCards = round.cards.filter(isDropped);
    round.cards = round.cards.filter((card) => !isDropped(card));
    for (const card of round.droppedCards) card.ownerId = null;
    round.unwantedIds = [];
    return { droppedIds: round.droppedCards.map(({ id }) => id), keptIds, wastedPoints: pointsWasted(round) };
  }

  function pointsWasted({ droppedCards }) {
    return droppedCards.reduce((sum, { capacitySpent }) => sum + capacitySpent, 0);
  }

  // When cards are handed out, the urgent card never waits: the specialist for its next column gets it,
  // whatever they hold and even if their day has ended. Of several, the one with the fewest cards. Says who got
  // it, or null when it did not have to move on. They still have to pay for it. (FR20.4, FR20.5)
  function handOnUrgentCard(round) {
    const card = round.cards.find(({ isUrgent, part, column }) => isUrgent && part !== 'doing' && column !== 'done');
    if (!card || round.policy.assignment !== 'push') return null;
    const countOf = ({ id }) => cardsInProgress(round, id).length;
    const [{ id }] = round.team.filter((person) => isSpecialist(person, nextColumn(card.column)))
      .sort((first, second) => countOf(first) - countOf(second)); // Of equals, the team order stays.
    giveCard(round, id, card);
    return id;
  }

  function heldUrgentCard(round, personId) {
    return cardsInProgress(round, personId).find(({ isUrgent }) => isUrgent);
  }

  // ---- Handing out cards (push) ----

  // Gives everyone with nothing to do a card, for as long as there is one to hand out: first the work
  // that matches somebody's specialty, and then any work, so that nobody has to wait. A stuck card
  // stays with its owner, who pays for the extra one. Returns what was given. (FR4.2, FR15.1)
  function handOutCards(round) {
    const given = [];
    for (;;) {
      const people = round.team.filter((person) => needsNewCard(round, person.id));
      const next = findCardFor(round, people, ({ specialties }) => specialties)
        || findCardFor(round, people, () => WORKING_COLUMNS);
      if (!next) return given;
      giveCard(round, next.personId, next.card);
      chargeSwitching(round, next.personId);
      given.push({ personId: next.personId, cardId: next.card.id });
    }
  }

  // Whether this person holds nothing to work on, to fix, or to clear before a new card. The urgent card
  // always comes before a new one, whatever it needs. (FR15.1, FR15.2, FR20.6)
  function needsNewCard(round, personId) {
    return !cardsInProgress(round, personId).some((card) => (
      card.isUrgent || isWorkable(round, personId, card) || hasFoundDefect(card) || (hasOpenProblem(card) && card.problem.isDue)
    ));
  }

  // The first of these people for whom there is a card, and that card, or null.
  function findCardFor(round, people, columnsFor) {
    for (const person of people) {
      const card = nextCardToHandOut(round, person.id, columnsFor(person));
      if (card) return { personId: person.id, card };
    }
    return null;
  }

  // The first card this person may have, of the oldest batch that has one waiting for its current phase.
  // Only a card that goes into one of these columns next counts. It does not matter here whether the
  // card needs another one. The urgent card is in no batch. (FR4.2, FR4.3, FR14.7, FR17.3, FR20.5)
  function nextCardToHandOut(round, personId, wantedColumns) {
    const batches = new Set(round.cards.filter(({ isUrgent }) => !isUrgent).map((card) => card.batch));
    for (const batch of batches) {
      const cards = round.cards.filter((card) => card.batch === batch && card.column !== 'done');
      const phase = WORKING_COLUMNS.find((column) => cards.some((card) => columnStillToWork(card) === column));
      const waiting = cards.find((card) => (
        card.part !== 'doing' && columnStillToWork(card) === phase && !isTestedByBuilder(card, personId, phase)
      ));
      if (waiting && wantedColumns.includes(phase)) return waiting;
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

  function findPerson({ team }, personId) {
    const person = team.find((member) => member.id === personId);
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

  // ---- What a card is worth ----

  // In hundredths of a coin, so that every figure is a whole number and adding them never rounds.
  // A share of the starting worth goes each day, until nothing is left. (FR19.2, FR19.3, FR20.2)
  function worthOn({ worth, isUrgent }, day) {
    const percentLost = isUrgent
      ? (day - NUMBERS.urgentDay) * NUMBERS.urgentFadingPerDay
      : (day - 1) * NUMBERS.fadingPerDay;
    return worth * Math.max(0, 100 - percentLost);
  }

  // What a card earned if it is done, and otherwise what it is worth today. (FR19.2, FR21.4)
  function worthNow(round, card) {
    return worthOn(card, card.column === 'done' ? card.doneDay : Math.min(round.day, round.dayCount));
  }

  // What each card is worth less than yesterday, in hundredths of a coin: those that were not done, and those
  // that left the board this morning, which lost all they had. (FR19.2, FR21.3, FR22.13)
  function lossesOvernight(round) {
    if (round.day === 1 || isRoundOver(round)) return [];
    const faded = round.cards
      .filter((card) => card.doneDay === null || card.doneDay >= round.day)
      .filter(({ isUrgent }) => !isUrgent || round.day > NUMBERS.urgentDay)
      .map((card) => ({ cardId: card.id, lost: worthOn(card, round.day - 1) - worthOn(card, round.day) }));
    const leftToday = round.news ? round.droppedCards.filter(({ id }) => round.news.droppedIds.includes(id)) : [];
    const gone = leftToday.map((card) => ({ cardId: card.id, lost: worthOn(card, round.day - 1) }));
    return [...faded, ...gone].filter(({ lost }) => lost > 0);
  }

  // A card that is not done earns nothing. (FR19.3)
  function valueDelivered(round) {
    return round.cards.filter(({ column }) => column === 'done').reduce((sum, card) => sum + worthNow(round, card), 0);
  }

  // As a value is shown: rounded to one decimal, and still a whole number. (FR30.3)
  function toTenths(hundredths) {
    return Math.round(hundredths / 10);
  }

  // Whether a round delivered more, about the same or less than another one. (FR30.3, FR32.1, FR34.7)
  function compareValues(value, valueBefore, { aboutTheSame } = numbersFor(TEAM)) {
    const difference = toTenths(value) - toTenths(valueBefore);
    if (Math.abs(difference) <= 10 * aboutTheSame) return 'same'; // In tenths of a coin.
    return difference > 0 ? 'more' : 'less';
  }

  // ---- What is wrong with a card ----

  function hasOpenProblem({ problem }) {
    return problem !== null && problem.state === 'open';
  }

  // A card in rework: its defect is found and not fixed yet. (FR16.2)
  function hasFoundDefect({ defect }) {
    return defect !== null && defect.state === 'found';
  }

  // Whether this card needs another one that is not done yet. (FR14.3)
  function needsUnfinishedCard(round, { neededCardId }) {
    return neededCardId !== null && findCard(round, neededCardId).column !== 'done';
  }

  // Says why this card may not enter this column yet, or null if it may. (FR14.4, FR14.6)
  function whyNeededCardStops(round, card, column) {
    if (!needsUnfinishedCard(round, card)) return null;
    if (column === 'dev') return refuse('needed-card-not-done');
    const isStarted = findCard(round, card.neededCardId).column !== 'backlog';
    return isStarted ? null : refuse('needed-card-not-started');
  }

  // An open problem, or a needed card that is not done once the Analysis is finished. (FR18.5)
  function isStuck(round, card) {
    const isPastAnalysis = card.part === 'ready' || card.column === 'dev';
    return hasOpenProblem(card) || (isPastAnalysis && needsUnfinishedCard(round, card));
  }

  // What acting on this card does. It never needs more than one of these at once. (FR13.3)
  function kindOfWork(card) {
    if (hasOpenProblem(card)) return 'clear';
    return hasFoundDefect(card) ? 'fix' : 'work';
  }

  // Says why this person cannot do the work of this column on this card, or null if they can. The one
  // who built it may still clear its problem and fix its defect. (FR14.5, FR17.1, FR17.4)
  function whyNotWorkInColumn(round, personId, card, column) {
    if (isTestedByBuilder(card, personId, column)) return refuse('built-it');
    return whyNeededCardStops(round, card, column);
  }

  function isTestedByBuilder({ builderId }, personId, column) {
    return column === 'test' && builderId === personId;
  }

  // Whether this card is ready for normal work by the person who holds it. (FR15.1)
  function isWorkable(round, personId, card) {
    return kindOfWork(card) === 'work' && whyNotWorkInColumn(round, personId, card, card.column) === null;
  }

  // The card that comes first when cards are handed out: the urgent card, then one to work on, then a
  // problem, and then a defect. Undefined when this person holds nothing they can act on. (FR15.2, FR20.6)
  function firstOfOwnCards(round, personId) {
    const oldestFirst = cardsInProgress(round, personId).sort(byAge);
    return heldUrgentCard(round, personId) || oldestFirst.find((card) => isWorkable(round, personId, card))
      || oldestFirst.find(hasOpenProblem) || oldestFirst.find(hasFoundDefect);
  }

  // The player keeps to that order too, but may pick any card of the kind that comes first. (FR15.2)
  function whyNotFirst(round, personId, card) {
    const first = firstOfOwnCards(round, personId);
    return kindOfWork(first) === kindOfWork(card) ? null : refuse('other-work-first', { firstCardId: first.id });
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
    // A reason that room would not solve comes before a full column.
    return whyNotWorkInColumn(round, personId, card, column) || whyColumnIsFull(round, column);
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
    findPerson(round, personId);
    const card = findCard(round, cardId);
    const refusal = whyNotTake(round, personId, card, column);
    if (refusal) return refusal;
    giveCard(round, personId, card);
    noteOwnMove(round, personId);
    const switchingCost = chargeSwitching(round, personId);
    const mayGoBack = card.isUntouched && round.personDays[personId].capacityLeft === 0; // (FR17.5)
    return { ok: true, switchingCost, mayGoBack };
  }

  function giveCard(round, personId, card) {
    card.column = nextColumn(card.column);
    card.part = 'doing';
    card.workLeft = card.work[card.column];
    card.ownerId = personId;
    if (card.startedDay === null) card.startedDay = round.day;
    if (card.column === 'dev' && round.troubleIsOn) {
      card.builderId = personId; // (FR17.1)
      card.isUntouched = round.policy.assignment !== 'push'; // A card that is handed out is never given back. (FR17.5)
    }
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
    if (card.ownerId !== personId && !round.policy.helpingAllowed) return refuse('not-your-card'); // (FR3.6, FR4.1, FR13.5)
    const refusal = whyNotKindOfWork(round, personId, card);
    if (refusal) return refusal;
    if (personDay.capacityLeft === 0) return refuse('no-capacity');
    return null;
  }

  // Someone who was given the urgent card works on nothing else, not even on the same kind of work. (FR20.6)
  function whyNotKindOfWork(round, personId, card) {
    const isHandedOut = round.policy.assignment === 'push';
    const urgentCard = isHandedOut ? heldUrgentCard(round, personId) : undefined;
    if (urgentCard && urgentCard !== card) return refuse('urgent-card-first', { firstCardId: urgentCard.id });
    if (kindOfWork(card) === 'work') return whyNotWorkInColumn(round, personId, card, card.column);
    return isHandedOut ? whyNotFirst(round, personId, card) : null;
  }

  function canWorkOn(round, personId, cardId) {
    return whyNotWork(round, personId, findCard(round, cardId)) === null;
  }

  const DO_WORK = { clear: clearProblem, fix: fixDefect, work: doWork };

  // One action on a card: it clears a problem, fixes a defect or does the work, whichever the card needs.
  // It ends when that is finished, when a problem appears, or when the capacity runs out. (FR3.8, FR13.3)
  function workOn(round, personId, cardId) {
    findPerson(round, personId);
    const card = findCard(round, cardId);
    const refusal = whyNotWork(round, personId, card);
    if (refusal) return refusal;
    noteOwnMove(round, personId);
    const kind = kindOfWork(card);
    const outcome = {
      problemAppeared: false, defectFound: false, switchingCost: 0, builderSwitchingCost: 0,
      ...DO_WORK[kind](round, personId, card),
    };
    const urgentHolderId = handOnUrgentCard(round); // Before any other card is handed out. (FR20.5)
    const urgentSwitchingCost = urgentHolderId === null ? 0 : chargeSwitching(round, urgentHolderId); // (FR20.4)
    const given = round.policy.assignment === 'push' ? handOutAfter(round, personId, card, kind, outcome) : [];
    const givenCardIds = given.filter((gift) => gift.personId === personId).map((gift) => gift.cardId);
    return { ok: true, kind, ...outcome, urgentHolderId, urgentSwitchingCost, givenCardIds };
  }

  // When cards are handed out, someone who is free or stuck gets a new one "at once", not the next day. But
  // first come a problem they have begun to clear, and after finishing a card all their problems. (FR4.2, FR15.2)
  function handOutAfter(round, personId, card, kind, { finished, problemAppeared }) {
    if (kind === 'clear') card.problem.isDue = true;
    else if (finished) cardsInProgress(round, personId).filter(hasOpenProblem).forEach(({ problem }) => { problem.isDue = true; });
    return finished || problemAppeared ? handOutCards(round) : [];
  }

  // Spends this person's capacity on this card until this many points are done or the capacity runs
  // out. What is spent is always whole points, and never more is done than was asked. (FR3.4)
  function spendOn(round, personId, card, points, speed) {
    const personDay = round.personDays[personId];
    const spent = Math.min(personDay.capacityLeft, Math.ceil(points / speed));
    personDay.capacityLeft -= spent;
    round.capacitySpent += spent; // Half-speed work counts in full. (FR7.4)
    card.capacitySpent += spent; // (FR21.6)
    if (spent > 0 && !card.workedTodayBy.includes(personId)) card.workedTodayBy.push(personId);
    if (spent > 0 && card.builderId === personId) card.isUntouched = false;
    return { spent, workDone: Math.min(points, spent * speed) };
  }

  function speedOf(round, personId, column) {
    return isSpecialist(findPerson(round, personId), column) ? NUMBERS.specialtySpeed : NUMBERS.otherSpeed; // (FR3.4)
  }

  // Everyone clears at the same speed, whatever their specialty. The work already done stays. (FR13.3, FR13.4)
  function clearProblem(round, personId, card) {
    const { problem } = card;
    const { spent, workDone } = spendOn(round, personId, card, problem.pointsLeft, NUMBERS.specialtySpeed);
    problem.pointsLeft -= workDone;
    const finished = problem.pointsLeft === 0;
    if (finished) problem.state = 'cleared';
    return { spent, workDone, finished };
  }

  // Fixing is Dev work. A defect that nobody holds becomes this person's, even when the point for an extra
  // card was their last. A fixed card is done, and is not tested again. (FR16.4, FR16.6, FR16.7)
  function fixDefect(round, personId, card) {
    const { defect, ownerId } = card;
    const switchingCost = ownerId === null ? holdDefect(round, personId, card) : 0;
    const { spent, workDone } = spendOn(round, personId, card, defect.pointsLeft, speedOf(round, personId, 'dev'));
    defect.pointsLeft -= workDone;
    defect.capacitySpent += spent;
    const finished = defect.pointsLeft === 0;
    if (finished) {
      defect.state = 'fixed';
      moveToDone(round, card);
    }
    return { spent, workDone, finished, switchingCost };
  }

  // The work this card still allows now: up to its hidden problem, or to the end of the column. (FR13.2)
  function workBeforeProblem({ column, problem, work, workLeft }) {
    const isAhead = problem !== null && problem.state === 'hidden' && problem.column === column;
    return isAhead ? workLeft - (work[column] - problem.appearsAt) : workLeft;
  }

  function doWork(round, personId, card) {
    const points = workBeforeProblem(card);
    const { spent, workDone } = spendOn(round, personId, card, points, speedOf(round, personId, card.column));
    if (card.column === 'dev') noteStressedBuilder(round, personId, card);
    card.workLeft -= workDone;
    const finished = card.workLeft === 0;
    const problemAppeared = !finished && workDone === points;
    if (problemAppeared) openProblem(round, card);
    return { spent, workDone, finished, problemAppeared, ...(finished && finishColumn(round, card)) };
  }

  // Stressed is having held two cards or more at any time today, up to now. (FR26.2)
  function noteStressedBuilder(round, personId, { stressedBuilders }) {
    const isStressed = round.personDays[personId].mostExtraCards > 0;
    if (isStressed && !stressedBuilders.includes(personId)) stressedBuilders.push(personId);
  }

  // A sensitive card that somebody stressed worked on gets a defect, unless it has one already. (FR26.2, FR26.3)
  function finishDev(round, card) {
    card.devFinishedDay = round.day;
    const isSpoiled = card.isSensitive && card.stressedBuilders.length > 0;
    if (isSpoiled && card.defect === null) card.defect = createDefect({ isFromStress: true });
  }

  function openProblem(round, card) {
    Object.assign(card.problem, { state: 'open', appearedDay: round.day });
    card.gotStuck = true;
  }

  // Finished work goes to "ready" by itself, or from Test straight to Done, unless testing found a
  // defect. Says what else that led to. (FR2.1, FR2.4, FR16.2)
  function finishColumn(round, card) {
    if (card.isUntouched) settleUntouched(round, card);
    card.ownerId = null;
    card.workedTodayBy = [];
    if (card.column === 'test') {
      if (card.defect !== null) return findDefect(round, card);
      moveToDone(round, card);
      return null;
    }
    card.part = 'ready';
    if (card.column === 'dev') finishDev(round, card);
    else if (needsUnfinishedCard(round, card)) {
      card.gotStuck = true;
      round.cardsHeldUp += 1;
    }
    return null;
  }

  // Whoever took this card into Dev did no work on it. The first teammate who did takes it over, and
  // counts as its builder. If nobody did, it goes back, even to a full column. (FR17.5)
  function settleUntouched(round, card) {
    const takerId = card.builderId;
    const helperId = card.workedTodayBy.length ? card.workedTodayBy[0] : null;
    Object.assign(card, { isUntouched: false, builderId: helperId, ownerId: helperId, isTakenOver: helperId !== null });
    if (helperId === null) Object.assign(card, { column: 'analysis', part: 'ready', workLeft: 0 });
    round.untouched.push({ cardId: card.id, takerId, helperId });
  }

  function moveToDone(round, card) {
    Object.assign(card, { column: 'done', part: null, ownerId: null, workedTodayBy: [], doneDay: round.day });
  }

  // The later a defect is found, the more it costs to fix, up to a point. (FR16.3)
  function findDefect(round, card) {
    const daysLater = round.day - card.devFinishedDay;
    const cost = Math.min(NUMBERS.defectMaxCost, NUMBERS.defectBaseCost + daysLater * NUMBERS.defectCostPerDay);
    Object.assign(card.defect, { state: 'found', cost, pointsLeft: cost });
    const goesToBuilder = round.policy.assignment === 'push'; // Otherwise it waits for whoever starts on it. (FR16.7)
    return { defectFound: true, builderSwitchingCost: goesToBuilder ? holdDefect(round, card.builderId, card) : 0 };
  }

  // The person now holds this card in rework, which needs no room in a column. (FR16.7)
  function holdDefect(round, personId, card) {
    card.ownerId = personId;
    return chargeSwitching(round, personId);
  }

  // Taking a card or working on one. Whoever does that has not stopped yet.
  function noteOwnMove(round, personId) {
    Object.assign(round.personDays[personId], { played: true, automatic: false, hasStopped: false, hadTimeToSpare: false });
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
    findPerson(round, personId);
    const refusal = whyNotPass(round, personId);
    if (refusal) return refusal;
    const personDay = round.personDays[personId];
    noteTimeToSpare(round, personId); // While they can still choose.
    Object.assign(personDay, { played: true, automatic: false, passed: true });
    return { ok: true };
  }

  // For someone who stops now. Useful is what the habits of a teammate would still do, so that the same
  // question is asked of everyone. (FR25.1, FR25.2, FR25.3)
  function noteTimeToSpare(round, personId) {
    const personDay = round.personDays[personId];
    personDay.hasStopped = true;
    personDay.hadTimeToSpare = personDay.capacityLeft > 0 && chooseAction(round, personId).type === 'pass';
  }

  // The player's own people who did not pass stop when the player hands over to the teammates: with "End day",
  // or by starting the simulation. That happens once, before the teammates change what is left to do. (FR25.1)
  function stopPlayedPeople(round) {
    for (const { id } of round.team) {
      const { played, automatic, hasStopped } = round.personDays[id];
      if (played && !automatic && !hasStopped) noteTimeToSpare(round, id);
    }
  }

  // People already played who could still use their points today. These are lost at the end of the day. (FR3.9)
  function peopleWithUnusedPoints(round) {
    return round.team.map((person) => person.id).filter((personId) => {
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

  // The most valuable first, by what a card was worth at the start. Of equal cards the order stays. (FR19.4)
  function byWorth(first, second) {
    return second.worth - first.worth;
  }

  function workOnFirst(card) {
    return card ? { type: 'work', cardId: card.id } : null;
  }

  // The first thing this person can do now, from the list that goes with the policy. (FR6.1, FR15.2, FR15.3)
  function chooseAction(round, personId) {
    const action = round.policy.assignment === 'push'
      ? workOnFirst(firstOfOwnCards(round, personId))
      : chooseByHabit(round, personId);
    return action || { type: 'pass' };
  }

  // The habits of people who choose their own work, the same with and without limits. (FR6.3, FR15.3, FR15.5)
  function chooseByHabit(round, personId) {
    const canDo = round.cards.filter((card) => whyNotWork(round, personId, card) === null).sort(byAge);
    const own = canDo.filter((card) => card.ownerId === personId);
    const ownProblems = own.filter(hasOpenProblem);
    return workOnFirst(ownProblems.find(({ problem }) => problem.appearedDay < round.day)) // Habit 1.
      || workOnFirst(own.find((card) => !hasOpenProblem(card))) // Habit 2.
      || chooseWorkToTake(round, personId) // Habits 3 and 4.
      || workOnFirst(ownProblems[0]) // Habit 5: it appeared today, and there is nothing new to start.
      || chooseCardToHelp(round, personId, canDo); // Habit 6.
  }

  // A tester built this card, so anyone else may have to test it, also in a team with other testers. (FR17.3, FR34.4)
  function isLeftByTester(round, { column, part, builderId }) {
    return column === 'dev' && part === 'ready' && builderId !== null && isSpecialist(findPerson(round, builderId), 'test');
  }

  // Habits 3 and 4: waiting work in their specialty, then a card that its tester may not test, or else
  // a card from the backlog, the most valuable first. A defect that nobody holds is waiting work for a
  // developer. The urgent card comes before all of these, also outside their specialty. (FR15.3, FR19.4, FR20.7)
  function chooseWorkToTake(round, personId) {
    const person = findPerson(round, personId);
    const oldestFirst = [...round.cards].sort(byAge);
    const isDefectToFix = (card) => isSpecialist(person, 'dev') && hasFoundDefect(card) && card.ownerId === null;
    const isWaiting = (card) => (card.part === 'ready' && isSpecialist(person, nextColumn(card.column))) || isDefectToFix(card);
    const urgent = oldestFirst.filter((card) => card.isUrgent && (!hasFoundDefect(card) || isDefectToFix(card)));
    const inBacklog = oldestFirst.filter((card) => card.column === 'backlog').sort(byWorth);
    const leftByTester = oldestFirst.filter((card) => isLeftByTester(round, card));
    for (const card of [...urgent, ...oldestFirst.filter(isWaiting), ...leftByTester, ...inBacklog]) {
      const column = nextColumn(card.column);
      if (hasFoundDefect(card)) {
        if (whyNotWork(round, personId, card) === null) return workOnFirst(card);
      } else if (whyNotTake(round, personId, card, column) === null) {
        return { type: 'take', cardId: card.id, column };
      }
    }
    return null;
  }

  // Habit 6: the urgent card, then a problem, then a defect, and then a card in their specialty before
  // any other. (FR15.4, FR20.8)
  function chooseCardToHelp(round, personId, canDo) {
    const person = findPerson(round, personId);
    return workOnFirst(canDo.find(({ isUrgent }) => isUrgent) || canDo.find(hasOpenProblem) || canDo.find(hasFoundDefect)
      || canDo.find((card) => isSpecialist(person, card.column)) || canDo[0]);
  }

  // A hop: someone with an unfinished card first takes more work, before any habit, or null if they
  // do not. (FR6.4, FR15.3)
  function chooseHop(round, personId) {
    const willHop = round.hopRolls[personId][round.day - 1];
    if (!willHop || cardsInProgress(round, personId).length === 0) return null;
    return round.personDays[personId].capacityLeft > 0 ? chooseWorkToTake(round, personId) : null;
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
    return round.team.map((person) => person.id).filter((personId) => {
      const { played, automatic } = round.personDays[personId];
      return !played || automatic;
    });
  }

  // The next single action of today, or null when only ending the day is left. (FR3.11)
  function nextAutomaticAction(round) {
    if (isRoundOver(round)) return null;
    stopPlayedPeople(round);
    for (const personId of peopleToPlayAutomatically(round)) {
      const action = takeAutomaticStep(round, personId);
      if (action) return action;
    }
    return null;
  }

  // ---- The end of the day and the round ----

  function isRoundOver(round) {
    return round.day > round.dayCount;
  }

  // Everyone not yet played takes their turn, and the next day starts. Says which cards their takers
  // left untouched in Dev, and who took those over. (FR1.2, FR3.2, FR3.9, FR17.5)
  function endDay(round) {
    if (isRoundOver(round)) return refuse('round-over');
    stopPlayedPeople(round);
    for (const personId of peopleToPlayAutomatically(round)) playAutomatically(round, personId);
    for (const card of round.cards) if (card.isUntouched) settleUntouched(round, card);
    const { untouched } = round;
    round.untouched = [];
    for (const card of round.cards) if (isStuck(round, card)) card.stuckDays += 1; // (FR18.5)
    round.stressedDays += Object.values(round.personDays).filter(({ mostExtraCards }) => mostExtraCards > 0).length; // (FR25.8)
    round.days.push(recordDay(round)); // Before the next day hands out cards that waited overnight.
    round.day += 1;
    if (!isRoundOver(round)) startDay(round);
    return { ok: true, untouched };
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
    if (needsUnfinishedCard(round, card)) return { reason: 'needs', waitsFor: [card.neededCardId] }; // (FR18.7)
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

  // Only defects that testing found are known, so a round that tests less also finds less. (FR18.6) How many
  // came from stress is counted also when nobody found them, for after the round. (FR27.2)
  function summariseDefects(cards) {
    const found = cards.map(({ defect }) => defect).filter((defect) => defect !== null && defect.state !== 'hidden');
    return {
      defectPoints: found.reduce((sum, { capacitySpent }) => sum + capacitySpent, 0),
      defectsFound: found.length,
      defectsFixed: found.filter(({ state }) => state === 'fixed').length,
      averageDefectCost: average(found.map(({ cost }) => cost)),
      cardsTested: cards.filter(({ column, defect }) => column === 'done' || found.includes(defect)).length,
      stressDefectsMade: cards.filter(({ defect }) => defect !== null && defect.isFromStress).length,
      stressDefectsFound: found.filter(({ isFromStress }) => isFromStress).length,
    };
  }

  // How plans that change worked out. No days are given for an urgent card that is not done. (FR19.3, FR22.6, FR22.7)
  function summarisePlans(round) {
    const urgentCard = round.cards.find(({ isUrgent, column }) => isUrgent && column === 'done');
    return {
      value: valueDelivered(round), // In hundredths of a coin.
      urgentDays: urgentCard ? urgentCard.doneDay - NUMBERS.urgentDay + 1 : null,
      wastedPoints: pointsWasted(round),
      wastedCards: round.droppedCards.filter(({ capacitySpent }) => capacitySpent > 0).length,
    };
  }

  // An average with no cards behind it is null, never 0. (FR7.2, FR7.3, FR18.5)
  // Cards that left the board still count in the time blocked and the defects. (FR22.12, FR27.3)
  function summariseRound(round) {
    const allCards = [...round.cards, ...round.droppedCards];
    const done = round.cards.filter((card) => card.column === 'done');
    const unfinished = round.cards.filter((card) => card.startedDay !== null && card.column !== 'done');
    return {
      delivered: done.length,
      averageCycleTime: average(done.map((card) => card.doneDay - card.startedDay + 1)),
      unfinished: unfinished.length,
      averageAge: average(unfinished.map((card) => round.dayCount - card.startedDay + 1)),
      percentBusy: (100 * round.capacitySpent) / round.capacityTotal, // (FR7.4)
      averageBlocked: average(allCards.filter(({ gotStuck }) => gotStuck).map(({ stuckDays }) => stuckDays)),
      ...summariseDefects(allCards),
      cardsHeldUp: round.cardsHeldUp,
      ...summarisePlans(round),
      stressedDays: round.stressedDays,
    };
  }

  // ---- The game ----

  // A new game waits on day 1 with an empty board. startDay(game.round) begins play. (FR1.4)
  // The team and the options hold for all three rounds. All options but the team are for tests only. (FR33.6,
  // NFR18, NFR19, NFR28, NFR43)
  function newGame(seed, options = {}) {
    const {
      team = createTeam(DEFAULT_SIZE), troubleIsOn = true, stressIsOn = true, plansChange = true, dayCount = ROUND_DAYS,
    } = options;
    return {
      seed,
      team,
      troubleIsOn,
      stressIsOn,
      plansChange,
      dayCount,
      animals: drawAnimals(seed, team), // By person, for all three rounds. (FR24.2, FR24.3)
      roundIndex: 0,
      results: [],
      reviews: [],
      guesses: {}, // By roundIndex, for the rounds that had one. No rule of play reads them. (FR30.4, FR30.5)
      round: createRound(ROUND_POLICIES[0], drawSetup(seed, { team, troubleIsOn, stressIsOn, plansChange, dayCount })),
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
    game.round = createRound(ROUND_POLICIES[game.roundIndex], drawSetupOf(game));
    return { ok: true };
  }

  // The same for every round of this game, and for a try with its cards.
  function drawSetupOf({ seed, team, troubleIsOn, stressIsOn, plansChange, dayCount }) {
    return drawSetup(seed, { team, troubleIsOn, stressIsOn, plansChange, dayCount });
  }

  // ---- The team's choices ----

  // Only the policy decides, never the number of the round. (NFR48)
  function needsLimits({ round }) {
    return round.policy.limits !== null;
  }

  // There is something to compare with once a round has been played. (FR30.1)
  function needsGuess({ results }) {
    return results.length > 0;
  }

  // Begins day 1 with what the team chose, or says what is missing: first a limit, and then a guess. (FR28.3, FR30.2)
  function startRound(game, { limits = null, guess = null } = {}) {
    const { round } = game;
    const refusal = (needsLimits(game) && whyNotLimits(limits, round.numbers)) || (needsGuess(game) && whyNotGuess(guess));
    if (refusal) return refusal;
    if (needsLimits(game)) useLimits(round, limits);
    if (needsGuess(game)) game.guesses[game.roundIndex] = guess;
    startDay(round);
    return { ok: true };
  }

  // Says which columns have no limit that the team may choose, in order, or null when all three have one. (FR28.1, FR34.5)
  function whyNotLimits(limits, { highestLimit } = numbersFor(TEAM)) {
    const isAllowed = (limit) => Number.isInteger(limit) && limit >= LOWEST_LIMIT && limit <= highestLimit;
    const columns = WORKING_COLUMNS.filter((column) => !isAllowed(limits && limits[column]));
    return columns.length ? refuse('limits-missing', { columns }) : null;
  }

  function whyNotGuess(guess) {
    return GUESSES.includes(guess) ? null : refuse('guess-missing');
  }

  // The round gets a policy of its own, so that a choice never reaches the shared one or another game. (FR28.4)
  function useLimits(round, { analysis, dev, test }) {
    const limits = { analysis, dev, test };
    round.policy = { ...round.policy, limits };
    round.limitHistory.push({ day: round.day, limits });
  }

  // Only a round that began with the team's limits, and still has those. (FR29.1, FR29.2)
  function canChangeLimits(round) {
    return !isRoundOver(round) && round.limitHistory.length === 1;
  }

  // Counts at once, and changes nothing else. Cards that no longer fit stay where they are. (FR29.2, FR29.3, FR29.4)
  function changeLimits(round, limits) {
    if (isRoundOver(round)) return refuse('round-over');
    if (!canChangeLimits(round)) return refuse('limits-fixed');
    const refusal = whyNotLimits(limits, round.numbers);
    if (refusal) return refusal;
    if (areSameLimits(limits, round.policy.limits)) return refuse('same-limits');
    useLimits(round, limits);
    return { ok: true };
  }

  // No limits, which is null, are the same only as no limits. (FR29.2, FR31.6)
  function areSameLimits(first, second) {
    if (first === null || second === null) return first === second;
    return WORKING_COLUMNS.every((column) => first[column] === second[column]);
  }

  // ---- What if? ----

  // The round with limits, played by itself with these limits, or with none. (FR31.2)
  function playByItself(limits, setup) {
    const policy = ROUND_POLICIES.find((each) => each.limits !== null);
    const round = createRound({ ...policy, limits }, setup);
    startDay(round);
    while (!isRoundOver(round)) endDay(round);
    const { value, delivered, averageCycleTime } = summariseRound(round);
    return { value, cardsDelivered: delivered, averageCycleTime };
  }

  // With the cards of this game, or with a numbered set of new ones, which is the same for all limits.
  // The game stays as it is. (FR31.2, FR31.6)
  function playOneGame(game, limits, newCards = 0) {
    return playByItself(limits, drawSetupOf({ ...game, seed: (game.seed + newCards) % SEED_COUNT }));
  }

  // The middle of 200 other games. It depends on nothing but the limits and the roles in the team. (FR31.3, FR34.8)
  function playTypicalGames(limits, team = createTeam(DEFAULT_SIZE)) {
    return medianFigures(listNumbers(1, TYPICAL_GAME_COUNT).map((seed) => playByItself(limits, drawSetup(seed, { team }))));
  }

  // Each figure by itself. A round without a finished card has no cycle time, and is left out there. (FR31.3)
  function medianFigures(figures) {
    const medianOf = (name) => median(figures.map((each) => each[name]).filter((value) => value !== null));
    return { value: medianOf('value'), cardsDelivered: medianOf('cardsDelivered'), averageCycleTime: medianOf('averageCycleTime') };
  }

  // The average of the middle two when there is no single middle one.
  function median(values) {
    const sorted = [...values].sort((first, second) => first - second);
    const middle = (sorted.length - 1) / 2;
    return average(sorted.slice(Math.floor(middle), Math.ceil(middle) + 1));
  }

  const engine = {
    ROUND_DAYS,
    COLUMNS,
    WORKING_COLUMNS,
    TEAM,
    TEAM_SIZES,
    READY_MADE_NAMES,
    LONGEST_NAME,
    ANIMAL_NAMES,
    NUMBERS,
    URGENT_CARD_ID,
    ROUND_POLICIES,
    LOWEST_LIMIT,
    GUESSES,
    TYPICAL_GAME_COUNT,
    tidyName,
    createTeam,
    whyNotTeam,
    correctNames,
    numbersFor,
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
    worthOn,
    worthNow,
    lossesOvernight,
    valueDelivered,
    toTenths,
    compareValues,
    hasOpenProblem,
    hasFoundDefect,
    needsUnfinishedCard,
    kindOfWork,
    whyNotTake,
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
    needsLimits,
    needsGuess,
    startRound,
    whyNotLimits,
    canChangeLimits,
    changeLimits,
    areSameLimits,
    playOneGame,
    SEED_COUNT,
    playTypicalGames,
    medianFigures,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = engine;
  } else {
    window.BoardGameEngine = engine;
  }
})();
