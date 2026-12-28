'use strict';

// The words for a team of any size: names, the setup, the hint, the board of a big team, and a review that
// first holds back its results. (FR33, FR34, FR35, NFR63, NFR65, NFR70)

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');
const view = require('../js/view.js');

const [PUSH, PULL, PULL_WITH_LIMITS] = engine.ROUND_POLICIES;
const SIZES = engine.TEAM_SIZES;
const TYPED = ['<b>Al</b>', '"]', 'Bo & Co', '\'Cy\'', '${Di}', 'Eve', 'Flo', 'Gus', 'Hal', 'Ida', 'Jo', 'Kim'];
const READY_MADE = new RegExp(`\\b(?:${engine.READY_MADE_NAMES.join('|')})\\b`);

// All the words in here, however deep. Ids are not words: they stay as they are when a name is typed.
function wordsIn(value, key) {
  if (key === 'id' || value === null || value === undefined) return [];
  if (typeof value === 'object') return Object.entries(value).flatMap(([name, each]) => wordsIn(each, name));
  return typeof value === 'string' ? [value] : [];
}

function describeBoard(round) {
  return [
    view.describeColumns(round).map(({ name, limit }) => ({ name, limit })),
    round.team.map(({ id }) => [
      view.describePerson(round, id), view.describePersonName(round, id, { isActing: true }),
      view.describePersonName(round, id, { isPlaying: true }), view.describePersonName(round, id, {}),
      view.describePass(round, id),
    ]),
    round.cards.map((card) => view.describeCard(round, card, round.team[0].id)),
    round.cards.map(({ id }) => view.describeRefusal(round, round.team[0].id, id, { reason: 'other-work-first', firstCardId: id }).text),
    round.cards.filter(({ ownerId }) => ownerId).map(({ id }) => view.describeRefusal(round, round.team[1].id, id, { reason: 'not-your-card' })),
    view.describeUnusedPoints(round), view.describeLosses(round).total,
  ];
}

// Every screen of a whole game that plays itself, in the order in which they show.
function describeWholeGame(game, describeEach) {
  const [first] = game.team;
  game.team.forEach(({ id }, place) => { describeEach(view.describeSetup(game.team.length, game).labels[place], id); });
  for (;;) {
    const { round } = game;
    const isLimited = engine.needsLimits(game);
    describeEach(view.describeIntroduction(game));
    engine.startRound(game, { limits: isLimited ? { analysis: 2, dev: 3, test: 2 } : null, guess: 'same' });
    describeEach(view.describeDay(game));
    while (!engine.isRoundOver(round)) {
      if (round.policy.assignment !== 'push' && engine.canTake(round, first.id, 1)) {
        describeEach(view.describeTake(round, first.id, 1, 'analysis', engine.takeCard(round, first.id, 1, 'analysis')));
      }
      describeEach(describeBoard(round));
      for (let action = engine.nextAutomaticAction(round); action; action = engine.nextAutomaticAction(round)) {
        describeEach(view.describeAction(round, action));
      }
      const { untouched } = engine.endDayOfGame(game);
      describeEach(view.describeDay(game, untouched));
    }
    describeEach(view.describeReviewStart(game));
    describeEach(view.describeReview(game));
    if (!engine.startNextRound(game).ok) break;
  }
  describeEach(view.describeComparison(game));
}

// ---- Names ----

test('FR33.8 NFR63 in a whole game every name is as it was typed, also with signs, and no ready-made one shows', () => {
  for (const size of [2, 4, 12]) {
    const said = [];
    describeWholeGame(engine.newGame(11, { team: engine.createTeam(size, TYPED) }), (value) => said.push(...wordsIn(value)));
    assert.deepEqual(said.filter((words) => READY_MADE.test(words)), [], `${size} people`);
    for (const name of TYPED.slice(0, size)) assert.ok(said.some((words) => words.includes(name)), `${name} is never named`);
    assert.ok(said.every((words) => !words.includes('undefined')));
  }
});

test('FR33.8 the names show on cards and in messages, in full for screen readers', () => {
  const round = engine.createRound(PULL, engine.drawSetup(1, { team: engine.createTeam(4, TYPED), troubleIsOn: false, plansChange: false }));
  engine.startDay(round);
  assert.equal(view.describeTake(round, 'amir', 1, 'analysis', engine.takeCard(round, 'amir', 1, 'analysis')), '<b>Al</b> took Card 1 into Analysis.');
  Object.assign(engine.findCard(round, 1), { workedTodayBy: ['priya', 'sam'] });
  const { people, peopleInFull } = view.describeCard(round, engine.findCard(round, 1), 'amir');
  assert.deepEqual(people.map(({ name }) => name), ['<b>Al</b>', '"]', 'Bo & Co']);
  assert.equal(peopleInFull, '<b>Al</b>, helped by "] and Bo & Co');
  assert.equal(view.describePass(round, 'priya'), '"]\'s day has ended.');
});

test('FR33.7 FR33.8 a corrected name counts at once in the round that is being played', () => {
  const game = engine.newGame(1);
  engine.startDay(game.round);
  assert.equal(view.describePerson(game.round, 'amir').name, 'Amir');
  engine.correctNames(game.team, ['Al', 'Priya', 'Sam', 'Tess']);
  assert.equal(view.describePerson(game.round, 'amir').name, 'Al');
  const card = game.round.cards.find(({ ownerId }) => ownerId === 'amir');
  assert.deepEqual(view.describeCard(game.round, card, 'sam').people.map(({ name }) => name), ['Al']);
});

test('FR33.8 without a round, no name is made up', () => {
  assert.throws(() => view.describePass(undefined, 'amir'), TypeError);
  assert.throws(() => view.describePersonName(undefined, 'amir', {}), TypeError);
});

// ---- The setup ----

test('FR33.2 FR33.6 each box is labelled with the place and the role, and the buttons say what they do', () => {
  assert.deepEqual(view.describeSetup(2, null).labels, ['1. Analyst and tester', '2. Developer']);
  assert.deepEqual(view.describeSetup(6, null).labels,
    ['1. Analyst', '2. Developer', '3. Developer', '4. Developer', '5. Tester', '6. Tester']);
  for (const size of SIZES) assert.equal(view.describeSetup(size, null).labels.length, size);
  const { startText, backNote } = view.describeSetup(4, null);
  assert.deepEqual([startText, backNote], ['Start the game', null]);
  const during = view.describeSetup(9, engine.newGame(1)); // Another number is picked than that of the game.
  assert.equal(during.startText, 'Start a new game');
  assert.equal(during.backNote,
    'Your game is still there. A new game ends it. Going back keeps its 4 people, with the names above.');
});

// ---- Themes and characters ----

const BOB = { name: 'Bob', kind: 'Barbarian' };
const PRIYA = { name: 'Priya', look: 'long black hair, earrings' };

test('FR39.1 NFR74 the button of a theme says whether it is the chosen one', () => {
  assert.equal(view.describeTheme({ label: 'In the Wild' }, true), 'In the Wild, chosen');
  assert.equal(view.describeTheme({ label: 'In the Wild' }, false), 'In the Wild');
});

test('FR40.3 NFR74 a face says who it is, what they look like, and that it can be changed', () => {
  assert.equal(view.describeFaceButton('Bob', BOB), 'Bob, barbarian. Change character');
  assert.equal(view.describeFaceButton('Jack', BOB), 'Jack, barbarian. Change character');
  assert.equal(view.describeFaceButton('Priya', PRIYA), 'Priya: long black hair, earrings. Change character');
  assert.equal(view.describeFaceButton('<b>Al</b>', BOB), '<b>Al</b>, barbarian. Change character');
});

test('FR40.3 NFR74 after a choice it says who has which character now, with the new name', () => {
  assert.equal(view.describeNewCharacter(0, 'Bob', BOB, 'Bob the Barbarian'), '1 is now Bob the Barbarian.');
  assert.equal(view.describeNewCharacter(0, 'Jack', BOB, null), '1 is now Jack, barbarian.');
  assert.equal(view.describeNewCharacter(11, 'Priya', PRIYA, null), '12 is now Priya: long black hair, earrings.');
  assert.equal(view.describeNewCharacter(1, '<b>Al</b>', PRIYA, null), '2 is now <b>Al</b>: long black hair, earrings.');
});

test('FR40.3 FR40.7 the window names the person, and marks their own character', () => {
  assert.equal(view.describeCharacterWindow('<b>Al</b>'), 'Choose a character for <b>Al</b>');
  assert.deepEqual(view.describeChoice('Bob the Barbarian', BOB, null), { inFull: 'Bob the Barbarian', now: null });
  assert.deepEqual(view.describeChoice('Bob the Barbarian', BOB, 'Jack'), { inFull: 'Bob the Barbarian, Jack now', now: 'Jack now' });
  assert.deepEqual(view.describeChoice('Priya', PRIYA, null), { inFull: 'Priya: long black hair, earrings', now: null });
  assert.deepEqual(view.describeChoice('Priya', PRIYA, '<b>Al</b>'),
    { inFull: 'Priya: long black hair, earrings, <b>Al</b> now', now: '<b>Al</b> now' });
});

test('FR40.7 with up to 4 people "Playing" and "Their turn" stand beside the role, and with more they do not', () => {
  for (const [size, turns] of [[2, ['Playing', 'Their turn']], [4, ['Playing', 'Their turn']], [5, ['Not played yet', 'Not played yet']]]) {
    const { round } = engine.newGame(1, { team: engine.createTeam(size) });
    assert.equal(view.describePerson(round, 'priya').turn, 'Not played yet');
    assert.deepEqual([
      view.describePerson(round, 'priya', { isPlaying: true }).turn, view.describePerson(round, 'priya', { isActing: true }).turn,
    ], turns, `${size} people`);
  }
});

test('FR40.7 "Playing" replaces "Can still work", while "Turn used" and "Day ended" stay because they say more', () => {
  const { round } = engine.newGame(1);
  const doing = [{}, { isPlaying: true }, { isActing: true }];
  const turns = () => doing.map((each) => view.describePerson(round, 'amir', each).turn);
  Object.assign(round.personDays.amir, { played: true });
  assert.deepEqual(turns(), ['Can still work', 'Playing', 'Their turn']);
  round.personDays.amir.capacityLeft = 0;
  assert.deepEqual(turns(), ['Turn used', 'Turn used', 'Turn used']);
  round.personDays.amir.passed = true;
  assert.deepEqual(turns(), ['Day ended', 'Day ended', 'Day ended']);
});

test('FR40.7 NFR74 screen readers hear the full form with who is played or acts, and a typed name as it is', () => {
  const { round } = engine.newGame(1, { team: engine.createTeam(4, ['Bob', '<b>Al</b>']) });
  const heard = (id, doing) => view.describePersonName(round, id, doing, id === 'amir' ? 'Bob the Barbarian' : null);
  assert.deepEqual([heard('amir', {}), heard('amir', { isPlaying: true }), heard('amir', { isActing: true })],
    ['Bob the Barbarian', 'Playing as Bob the Barbarian', 'Bob the Barbarian\'s turn']);
  assert.equal(heard('priya', { isPlaying: true }), 'Playing as <b>Al</b>');
});

test('FR34.3 someone with two specialties is shown as both', () => {
  const round = engine.createRound(PULL, engine.drawSetup(1, { team: engine.createTeam(2) }));
  assert.deepEqual(round.team.map(({ id }) => view.describePerson(round, id).role), ['Analyst and tester', 'Developer']);
});

// ---- The hint, the guess and the figures ----

test('FR34.6 the hint names the team, for every size', () => {
  const teams = {
    2: '1 person for Analysis and Test, and 1 developer', 3: '1 analyst, 1 developer and 1 tester',
    4: '1 analyst, 2 developers and 1 tester', 5: '1 analyst, 3 developers and 1 tester', 6: '1 analyst, 3 developers and 2 testers',
    7: '2 analysts, 3 developers and 2 testers', 8: '2 analysts, 4 developers and 2 testers', 9: '2 analysts, 5 developers and 2 testers',
    10: '2 analysts, 5 developers and 3 testers', 11: '3 analysts, 5 developers and 3 testers', 12: '3 analysts, 6 developers and 3 testers',
  };
  for (const size of SIZES) {
    const team = engine.createTeam(size);
    const round = engine.createRound(PULL_WITH_LIMITS, engine.drawSetup(1, { team }));
    const { hint } = view.describeIntroduction({ ...engine.newGame(1, { team }), roundIndex: 2, round });
    assert.equal(hint, `You have ${teams[size]}. Many teams start with ${size === 3 ? '2' : '1 or 2'} cards per specialist.`);
  }
});

test('FR34.5 the lists of limits go up to the highest limit for this team', () => {
  for (const [size, highest] of [[2, 6], [4, 6], [5, 9], [8, 12], [12, 18]]) {
    const { numbers } = view.describeLimitLists(engine.newGame(1, { team: engine.createTeam(size) }).round);
    assert.deepEqual(numbers, Array.from({ length: highest }, (_, index) => index + 1));
  }
});

test('FR34.7 the note below the guess says what counts as about the same, and the sentence about the guess keeps to it', () => {
  for (const [size, note, words] of [
    [2, '1 coin or less', 'more'], [3, '1 coin or less', 'more'], [4, '2 coins or less', 'about the same'], [12, '2 coins or less', 'about the same'],
  ]) {
    const game = engine.newGame(1, { team: engine.createTeam(size) });
    assert.equal(view.describeIntroduction(game).guessNote, `About the same means a difference of ${note}.`);
    Object.assign(game, { roundIndex: 1, results: [{ value: 1000 }, { value: 1150 }], guesses: { 1: 'less' } });
    const { guess } = view.describeReview({ ...game, reviews: [null, { days: [], worstPileUp: null }], results: game.results.map(fillResult) });
    assert.equal(guess, `You guessed: less. It was ${words}: 11.5 coins, against 10 in Round 1.`);
  }
});

function fillResult(result) {
  return { delivered: 1, averageCycleTime: 1, unfinished: 0, percentBusy: 0, urgentDays: null, wastedPoints: 0, wastedCards: 0, stressedDays: 0,
    stressDefectsMade: 0, stressDefectsFound: 0, averageBlocked: null, defectsFound: 0, averageDefectCost: null, cardsTested: 0, ...result };
}

test('FR34.7 the comparison says that Round 3 lost to Round 2 only when that is more than about the same for this team', () => {
  const lossOf = (size, third) => {
    const game = engine.newGame(1, { team: engine.createTeam(size) });
    const results = [500, 1000, third].map((value) => fillResult({ value }));
    return view.describeComparison({ ...game, results, reviews: [1, 2, 3].map(() => ({ days: [], worstPileUp: null, averageInProgress: 1 })) }).loss;
  };
  assert.match(lossOf(3, 850), /^Round 3 delivered less than Round 2 this time: 8\.5 coins instead of 10\./);
  assert.equal(lossOf(4, 850), null);
  assert.match(lossOf(4, 790), /^Round 3 delivered less/);
});

test('FR34.4 stressed days are out of 10 for each person', () => {
  for (const size of SIZES) {
    const { round } = engine.newGame(1, { team: engine.createTeam(size) });
    const { hint } = view.describeResults([], round).rows.find(({ label }) => label === 'Stressed days');
    assert.match(hint, new RegExp(`, out of ${10 * size}\\.`));
  }
});

test('FR34.1 "few cards tested" and the scale of the chart follow from the size of the deck', () => {
  const defectsOf = (size, cardsTested) => {
    const { round } = engine.newGame(1, { team: engine.createTeam(size) });
    return view.describeResults([fillResult({ value: 0, cardsTested })], round).rows.at(-1).values[0];
  };
  assert.deepEqual([defectsOf(2, 5), defectsOf(2, 6), defectsOf(12, 35), defectsOf(12, 36)],
    ['None found yet: few cards tested', 'None found', 'None found yet: few cards tested', 'None found']);
  for (const size of SIZES) {
    const { round } = engine.newGame(1, { team: engine.createTeam(size) });
    const { cardCount, gridLines } = view.describeChart({ days: [], worstPileUp: null }, 0, round);
    assert.equal(cardCount, 6 * size + 1);
    assert.ok(gridLines.length >= 3 && gridLines.length <= 10, `${size} people: ${gridLines}`);
    assert.ok(gridLines.at(-1) <= cardCount && gridLines[0] === 0);
  }
});

test('FR34.1 an ordinary card 25 is a number, and only the card that is urgent is called so', () => {
  const { round } = engine.newGame(1, { team: engine.createTeam(12) });
  engine.startDay(round);
  while (round.day < 4) engine.endDay(round);
  const urgent = round.cards.find(({ isUrgent }) => isUrgent);
  assert.equal(urgent.id, 73);
  assert.equal(view.describeCard(round, engine.findCard(round, 25), 'amir').titleInFull, 'Card 25');
  assert.equal(view.describeCard(round, urgent, 'amir').titleInFull, 'Urgent card');
  const pile = { day: 4, column: 'dev', cards: [25, 73].map((cardId) => ({ cardId, reason: 'free', waitsFor: [] })) };
  assert.deepEqual(view.describePileUp(pile, round).cards.map(({ title }) => title), ['Card 25', 'Urgent card']);
  const falling = view.describeLosses(Object.assign(round, { day: 5, news: null })).falling;
  assert.deepEqual(falling.find(({ cardId }) => cardId === 73), { cardId: 73, count: 2, isBig: true });
  assert.equal(falling.find(({ cardId }) => cardId === 25).isBig, false);
});

// ---- The board of a big team ----

function placeWaiting(round, id, fields) {
  const card = engine.findCard(round, id);
  return Object.assign(card, { column: 'analysis', part: 'ready', startedDay: 1, ...fields });
}

test('NFR65 with 5 people or more a waiting card has few words, and screen readers hear all of them', () => {
  const setup = (size) => engine.drawSetup(1, { team: engine.createTeam(size), troubleIsOn: false, plansChange: false });
  const round = engine.createRound(PULL, setup(5));
  const { isSmall, title, titleInFull, work, workInFull, tag } = view.describeCard(round, placeWaiting(round, 1), 'amir');
  assert.deepEqual([isSmall, title, titleInFull, work, workInFull, tag], [true, 'Card 1', 'Card 1', null, 'Drag to Dev', null]);

  const needing = view.describeCard(round, placeWaiting(round, 14, { neededCardId: 12 }), 'amir');
  assert.deepEqual([needing.tag, needing.tagInFull, needing.work, needing.workInFull], ['Needs 12', 'Needs card 12', null, null]); // Said once.

  const urgent = view.describeCard(round, placeWaiting(round, 3, { isUrgent: true, worth: 6 }), 'amir');
  assert.deepEqual([urgent.title, urgent.titleInFull], ['Urgent', 'Urgent card']);

  const handedOut = engine.createRound(PUSH, setup(5));
  const waiting = view.describeCard(handedOut, placeWaiting(handedOut, 1, { batch: 9 }), 'amir');
  assert.deepEqual([waiting.batch, waiting.work, waiting.workInFull], ['Batch 9', null, 'Waits for someone free']);
});

test('NFR65 with 4 people or fewer a waiting card says everything, and so do the other cards of a big team', () => {
  for (const [size, fields] of [[4, {}], [12, { column: 'dev', part: 'doing', workLeft: 3, ownerId: 'priya' }]]) {
    const round = engine.createRound(PULL, engine.drawSetup(1, { team: engine.createTeam(size), troubleIsOn: false, plansChange: false }));
    const card = view.describeCard(round, placeWaiting(round, 1, { isUrgent: true, worth: 6, ...fields }), 'amir');
    assert.deepEqual([card.isSmall, card.title, card.work], [false, 'Urgent card', size === 4 ? 'Drag to Dev' : '3 left']);
    placeWaiting(round, 2, { neededCardId: 1, ...fields });
    assert.equal(view.describeCard(round, engine.findCard(round, 2), 'amir')[size === 4 ? 'work' : 'tag'], 'Needs card 1');
  }
});

test('NFR65 the people fill their rows, and the look is compact from 5 people on', () => {
  const looks = SIZES.map((size) => view.describeTeamLook(engine.createTeam(size)));
  assert.deepEqual(looks.map(({ isCompact }) => isCompact), SIZES.map((size) => size >= 5));
  assert.deepEqual(looks.map(({ perRow }) => perRow), [2, 3, 4, 5, 6, 4, 4, 5, 5, 6, 6]);
  assert.deepEqual(looks.map(({ perRowWhenNarrow }) => perRowWhenNarrow), [2, 3, 4, 3, 3, 4, 4, 3, 4, 4, 4]);
});

test('NFR70 BR29.1 with more than 5 people a step of the simulation is as much shorter as there are more people', () => {
  const secondsFor = (size, seconds) => view.secondsPerStep(seconds, engine.createTeam(size));
  for (const size of [2, 3, 4, 5]) assert.equal(secondsFor(size, 1.6), 1.6);
  assert.deepEqual([secondsFor(10, 1.6), secondsFor(12, 1.2)], [0.8, 0.5]);
});

// ---- A review that first holds back its results ----

function finishedGame(size, guess = 'more') {
  const game = engine.newGame(2, { team: engine.createTeam(size) });
  for (;;) {
    engine.startRound(game, { limits: { analysis: 2, dev: 3, test: 2 }, guess });
    while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
    if (game.roundIndex === 2) return game;
    engine.startNextRound(game);
  }
}

test('FR35.1 FR35.2 a review opens with a question, the guess and the limits, and no result at all', () => {
  const game = finishedGame(4);
  const start = view.describeReviewStart(game);
  assert.deepEqual(start, {
    title: 'Round 3 review: Pull with WIP limits',
    question: 'What do you think happened in this round, and why?',
    guess: 'You guessed: more.',
    limits: 'Limits: Analysis 2, Dev 3, Test 2.',
    showText: 'Show the results',
  });
  const first = view.describeReviewStart({ ...game, roundIndex: 0, round: { ...game.round, limitHistory: [] } });
  assert.deepEqual([first.title, first.guess, first.limits], ['Round 1 review: Push in batches', null, null]);
});

test('FR35.3 after the click the review has its title, the guess with what happened, and everything of before', () => {
  const review = view.describeReview(finishedGame(4));
  assert.equal(review.resultsTitle, 'What happened');
  assert.match(review.guess, /^You guessed: more\. It was /);
  assert.equal(review.figures.rows.length, 4);
  assert.equal(review.moreFigures.rows.length, 7);
  assert.equal(review.questions.length, 3);
  assert.ok(review.pileUp && review.chart && review.leaveText);
});

test('FR35.5 the message at the end of a round only says that it is over, also with cards left untouched', () => {
  const game = finishedGame(3);
  for (const roundIndex of [0, 1, 2]) {
    assert.equal(view.describeDay({ ...game, roundIndex }), `Round ${roundIndex + 1} is over.`);
    assert.equal(view.describeDay({ ...game, roundIndex }, [{ cardId: 1, takerId: 'amir', helperId: null }]), `Round ${roundIndex + 1} is over.`);
  }
});
