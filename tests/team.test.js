'use strict';

// A team of any size: who is in it, the cards they get, and how they play. (FR33, FR34, NFR59)

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engine = require('../js/engine.js');

const [PUSH, PULL, PULL_WITH_LIMITS] = engine.ROUND_POLICIES;
const SIZES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const READY_MADE = ['Amir', 'Priya', 'Sam', 'Tess', 'Noor', 'Leo', 'Mei', 'Ravi', 'Zoe', 'Omar', 'Ines', 'Kofi'];

// From numbersBySize in entities.md: the roles in the order in which people act, and the numbers of the deck.
const EXPECTED = {
  2: ['analysis+test dev', { cards: 12, problems: 3, defects: 3, needs: 2, unwanted: 2, highestLimit: 6, aboutTheSame: 1 }],
  3: ['analysis dev test', { cards: 18, problems: 4, defects: 4, needs: 2, unwanted: 2, highestLimit: 6, aboutTheSame: 1 }],
  4: ['analysis dev dev test', { cards: 24, problems: 5, defects: 5, needs: 3, unwanted: 3, highestLimit: 6, aboutTheSame: 2 }],
  5: ['analysis dev dev dev test', { cards: 30, problems: 6, defects: 6, needs: 4, unwanted: 4, highestLimit: 9, aboutTheSame: 2 }],
  6: ['analysis dev dev dev test test', { cards: 36, problems: 8, defects: 8, needs: 5, unwanted: 5, highestLimit: 9, aboutTheSame: 2 }],
  7: ['analysis analysis dev dev dev test test', { cards: 42, problems: 9, defects: 9, needs: 5, unwanted: 5, highestLimit: 9, aboutTheSame: 2 }],
  8: ['analysis analysis dev dev dev dev test test', { cards: 48, problems: 10, defects: 10, needs: 6, unwanted: 6, highestLimit: 12, aboutTheSame: 2 }],
  9: ['analysis analysis dev dev dev dev dev test test', { cards: 54, problems: 11, defects: 11, needs: 7, unwanted: 7, highestLimit: 15, aboutTheSame: 2 }],
  10: ['analysis analysis dev dev dev dev dev test test test', { cards: 60, problems: 13, defects: 13, needs: 8, unwanted: 8, highestLimit: 15, aboutTheSame: 2 }],
  11: ['analysis analysis analysis dev dev dev dev dev test test test', { cards: 66, problems: 14, defects: 14, needs: 8, unwanted: 8, highestLimit: 15, aboutTheSame: 2 }],
  12: ['analysis analysis analysis dev dev dev dev dev dev test test test', { cards: 72, problems: 15, defects: 15, needs: 9, unwanted: 9, highestLimit: 18, aboutTheSame: 2 }],
};

const limitsOf = (analysis, dev, testing) => ({ analysis, dev, test: testing });
const countIf = (items, isCounted) => items.filter(isCounted).length;

// A round with cards that need 2 Analysis, 8 Dev and 2 Test, in which everyone has 6 points a day and nobody hops.
function makeRound(policy, team, cardCount) {
  const everyDay = (value) => Object.fromEntries(team.map(({ id }) => [id, Array(engine.ROUND_DAYS).fill(value)]));
  return engine.createRound(policy, {
    team,
    deck: Array.from({ length: cardCount }, (_, index) => ({ id: index + 1, work: { analysis: 2, dev: 8, test: 2 } })),
    dailyCapacity: everyDay(6),
    hopRolls: everyDay(false),
  });
}

function place(round, id, column, part, fields = {}) {
  const card = engine.findCard(round, id);
  return Object.assign(card, { column, part, workLeft: part === 'doing' ? card.work[column] : 0, startedDay: 1 }, fields);
}

function finishRound(round) {
  while (!engine.isRoundOver(round)) engine.endDay(round);
}

// ---- Who is in the team ----

test('FR33.2 for each number of people the roles are those of the table: analysts, then developers, then testers', () => {
  assert.deepEqual(engine.TEAM_SIZES, SIZES);
  for (const size of SIZES) {
    const team = engine.createTeam(size);
    assert.equal(team.map(({ specialties }) => specialties.join('+')).join(' '), EXPECTED[size][0], `${size} people`);
  }
});

test('FR33.1 a team of any other size is an error, never a half-made team', () => {
  for (const size of [0, 1, 13, 4.5, '4', null, NaN]) assert.throws(() => engine.createTeam(size), /No team of/);
});

test('FR33.2 an id follows from the place and never from the name, and the first four keep the ids of today', () => {
  const ready = engine.createTeam(12).map(({ id }) => id);
  assert.deepEqual(ready.slice(0, 4), ['amir', 'priya', 'sam', 'tess']);
  assert.equal(new Set(ready).size, 12);
  assert.deepEqual(engine.createTeam(12, READY_MADE.map((_, index) => `Name ${index}`)).map(({ id }) => id), ready);
});

test('FR33.3 the 12 ready-made names all differ, and a team without names gets the first ones', () => {
  assert.deepEqual(engine.READY_MADE_NAMES, READY_MADE);
  for (const size of SIZES) assert.deepEqual(engine.createTeam(size).map(({ name }) => name), READY_MADE.slice(0, size));
});

test('FR33.3 FR33.4 names are tidied: no spaces at the ends, single ones inside, at most 14 characters, and ready-made when empty', () => {
  for (const [typed, expected] of [
    ['  Al  ', 'Al'], ['Anna   Maria', 'Anna Maria'], ['Anna\t\u00a0Maria', 'Anna Maria'],
    ['', 'Leo'], ['   ', 'Leo'], ['\u00a0', 'Leo'], [undefined, 'Leo'],
    ['abcdefghijklmn', 'abcdefghijklmn'], ['abcdefghijklmnop', 'abcdefghijklmn'], ['abcdefghijklm nop', 'abcdefghijklm'],
    ['<b>Al</b>', '<b>Al</b>'], ['"]', '"]'],
  ]) assert.equal(engine.tidyName(typed, 5), expected, JSON.stringify(typed)); // The sixth place, which is Leo's.
  assert.deepEqual(engine.createTeam(3, [' Bo ', '', 'Cy']).map(({ name }) => name), ['Bo', 'Priya', 'Cy']);
});

test('FR40.9 FR33.4 a team with double names starts, and the people are told apart by their place', () => {
  for (const names of [['Bob', 'Bob'], ['Al', 'Sam', 'sAM'], Array(12).fill('Bob')]) {
    const game = engine.newGame(1, { team: engine.createTeam(names.length, names) });
    assert.equal(engine.startRound(game).ok, true);
    assert.deepEqual(game.team.map(({ name }) => name), names);
    assert.equal(new Set(game.team.map(({ id }) => id)).size, names.length);
  }
  assert.equal(engine.whyNotTeam, undefined); // The check is gone, not only unused.
});

test('FR40.8 an empty name can get another ready-made name than that of its place', () => {
  assert.equal(engine.tidyName('  ', 0, 'Bob'), 'Bob');
  assert.equal(engine.tidyName(' Al ', 0, 'Bob'), 'Al');
});

test('FR33.7 correcting names changes them everywhere at once, and nothing else', () => {
  const game = engine.newGame(3, { team: engine.createTeam(5) });
  engine.startDay(game.round);
  engine.endDayOfGame(game);
  const before = structuredClone(game);
  assert.deepEqual(engine.correctNames(game.team, ['Amir', ' Bo ', 'Sam', 'Tess', 'Cy', 'Bo']), { ok: true, isChanged: true }); // Only five play.
  assert.equal(engine.findPerson(game.round, 'priya').name, 'Bo');
  assert.equal(engine.findPerson(game.round, before.team[4].id).name, 'Cy');
  assert.deepEqual(engine.correctNames(game.team, ['Amir', 'Bo', 'Sam', 'Tess', 'Cy']), { ok: true, isChanged: false });
  engine.correctNames(game.team, READY_MADE);
  assert.deepEqual(game, before);
});

test('FR40.9 FR33.7 a double name is fine when correcting too', () => {
  const team = engine.createTeam(3);
  assert.deepEqual(engine.correctNames(team, ['Al', 'Bo', 'Al']), { ok: true, isChanged: true });
  assert.deepEqual(team.map(({ id, name }) => [id, name]), [['amir', 'Al'], ['priya', 'Bo'], ['sam', 'Al']]);
});

// ---- The deck ----

test('FR34.1 FR34.2 FR34.5 FR34.7 the numbers of the deck are those of the table for every size', () => {
  for (const size of SIZES) assert.deepEqual(engine.numbersFor(engine.createTeam(size)), EXPECTED[size][1], `${size} people`);
});

test('FR34.1 FR34.2 for every size the setup has the cards and the trouble of those numbers, with one urgent request', () => {
  for (const size of SIZES) {
    const team = engine.createTeam(size);
    const { cards, problems, defects, needs, unwanted } = EXPECTED[size][1];
    for (const seed of [1, 2, 3]) {
      const { deck, urgentCard, unwantedIds, dailyCapacity } = engine.drawSetup(seed, { team });
      assert.deepEqual(deck.map(({ id }) => id), Array.from({ length: cards }, (_, index) => index + 1));
      assert.deepEqual([
        countIf(deck, ({ problem }) => problem), countIf(deck, ({ hasDefect }) => hasDefect),
        countIf(deck, ({ neededCardId }) => neededCardId), new Set(unwantedIds).size, unwantedIds.length,
        countIf(deck, ({ isSensitive }) => isSensitive), countIf(deck, ({ isSensitive, hasDefect }) => isSensitive && hasDefect),
      ], [problems, defects, needs, unwanted, unwanted, 2 * defects, 0], `${size} people, seed ${seed}`);
      for (const worth of [1, 2, 3]) assert.equal(countIf(deck, (card) => card.worth === worth), cards / 3);
      assert.deepEqual([urgentCard.id, urgentCard.isUrgent, urgentCard.worth], [cards + 1, true, 6]);
      assert.deepEqual(Object.keys(dailyCapacity), team.map(({ id }) => id));
    }
  }
});

test('FR34.2 with 18 cards the last batch has 2, no card in it needs another, and Round 1 can finish it', () => {
  const team = engine.createTeam(3);
  for (let seed = 1; seed <= 20; seed += 1) {
    const round = engine.createRound(PUSH, engine.drawSetup(seed, { team, dayCount: 150, plansChange: false }));
    const sizes = [1, 2, 3, 4, 5, 6].map((batch) => countIf(round.cards, (card) => card.batch === batch));
    assert.deepEqual(sizes, [4, 4, 4, 4, 2, 0]);
    for (const card of round.cards.filter(({ neededCardId }) => neededCardId)) {
      assert.equal(engine.findCard(round, card.neededCardId).batch, card.batch - 1);
      assert.ok(card.batch < 5);
    }
    engine.startDay(round);
    finishRound(round);
    assert.ok(round.cards.every(({ column }) => column === 'done'), `seed ${seed}`);
  }
});

test('NFR59 for every size all three rounds have the same team, cards, points and hops', () => {
  for (const size of SIZES) {
    const game = engine.newGame(7, { team: engine.createTeam(size) });
    const setups = [0, 1, 2].map(() => {
      const { batch, policy, ...rest } = game.round;
      assert.equal(game.round.team, game.team); // The team itself, not a copy.
      assert.equal(game.round.cards.length, 6 * size);
      const same = structuredClone({ ...rest, cards: rest.cards.map((card) => ({ ...card, batch: null })) });
      engine.startDay(game.round);
      while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
      engine.startNextRound(game);
      return same;
    });
    assert.deepEqual(setups[1], setups[0], `${size} people`);
    assert.deepEqual(setups[2], setups[0], `${size} people`);
  }
});

test('NFR58 without a team, a setup, a round, a game and a try are those of the four people of today', () => {
  const team = engine.createTeam(4);
  assert.deepEqual(engine.drawSetup(5), engine.drawSetup(5, { team }));
  assert.deepEqual(engine.newGame(5), engine.newGame(5, { team }));
  assert.deepEqual(engine.playTypicalGames(limitsOf(2, 3, 2)), engine.playTypicalGames(limitsOf(2, 3, 2), team));
  const { team: left, ...setup } = engine.drawSetup(5);
  assert.deepEqual(engine.createRound(PULL, setup).team, left);
  const game = engine.newGame(5);
  engine.correctNames(game.team, ['Al', 'Bo', 'Cy', 'Di']);
  assert.equal(engine.newGame(5).team[0].name, 'Amir'); // One game never renames the people of another.
});

test('FR40.9 NFR71 a whole game in which all are called Bob plays exactly like one in which all names differ', () => {
  const play = (names) => {
    const game = engine.newGame(7, { team: engine.createTeam(12, names) });
    let movesByHand = 0;
    for (let roundIndex = 0; roundIndex < 3; roundIndex += 1) {
      assert.equal(engine.startRound(game, { limits: limitsOf(3, 6, 3), guess: 'same' }).ok, true);
      for (const [index, id] of ['priya', 'sam'].entries()) {
        if (engine.takeCard(game.round, id, index + 1, 'analysis').ok) movesByHand += 1;
      }
      while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
      engine.startNextRound(game);
    }
    assert.ok(movesByHand > 0);
    assert.deepEqual(game.team.map(({ name }) => name), names);
    engine.correctNames(game.team, READY_MADE); // So that only the names could differ.
    return game;
  };
  assert.deepEqual(play(Array(12).fill('Bob')), play(READY_MADE));
});

test('FR40.10 FR40.11 the game knows no character and no theme', () => {
  const game = engine.newGame(1);
  assert.deepEqual(Object.keys(game.team[0]).sort(), ['id', 'name', 'specialties']);
  for (const field of ['animals', 'characters', 'theme']) assert.ok(!(field in game), field);
  const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'engine.js'), 'utf8');
  assert.doesNotMatch(source, /animal|\btheme|barbarian|\bfaces?\.js/i);
});

// ---- Playing ----

test('FR34.3 someone with two specialties works at full speed in both, and at half speed in the third', () => {
  const team = engine.createTeam(2);
  for (const [column, expected, points] of [['analysis', 2, 2], ['test', 2, 2], ['dev', 3, 6]]) {
    const round = makeRound(PULL, team, 1);
    engine.startDay(round);
    place(round, 1, column, 'doing', { ownerId: 'amir', builderId: column === 'dev' ? 'amir' : 'priya' });
    const { workDone, spent } = engine.workOn(round, 'amir', 1);
    assert.deepEqual([workDone, spent], [expected, points], column);
  }
});

test('FR34.3 when people choose, waiting work in either specialty comes before a new card', () => {
  const round = makeRound(PULL, engine.createTeam(2), 4);
  engine.startDay(round);
  place(round, 3, 'dev', 'ready', { builderId: 'priya' });
  assert.deepEqual(engine.chooseAction(round, 'amir'), { type: 'take', cardId: 3, column: 'test' });
  place(round, 3, 'analysis', 'ready');
  assert.deepEqual(engine.chooseAction(round, 'amir'), { type: 'take', cardId: 1, column: 'analysis' }); // Dev is for Priya.
  assert.deepEqual(engine.chooseAction(round, 'priya'), { type: 'take', cardId: 3, column: 'dev' });
});

test('FR34.3 when nothing waits for them, they help in either specialty before Dev', () => {
  for (const column of ['analysis', 'test']) {
    const round = makeRound(PULL, engine.createTeam(2), 2);
    engine.startDay(round);
    place(round, 1, 'dev', 'doing', { ownerId: 'priya', builderId: 'priya' });
    place(round, 2, column, 'doing', { ownerId: 'priya', builderId: 'priya', startedDay: 2 });
    assert.deepEqual(engine.chooseAction(round, 'amir'), { type: 'work', cardId: 2 }, column);
  }
});

test('FR34.3 when cards are handed out, someone with two specialties gets the work of both before Dev work', () => {
  for (const [column, expected] of [['backlog', 'analysis'], ['dev', 'test']]) {
    const round = makeRound(PUSH, engine.createTeam(2), 8);
    for (const card of round.cards.slice(0, 4)) if (column === 'dev') place(round, card.id, 'dev', 'ready', { builderId: 'priya' });
    for (const card of round.cards.slice(4)) place(round, card.id, 'analysis', 'ready'); // Dev work, for Priya.
    const given = engine.handOutCards(round);
    assert.deepEqual(given[0], { personId: 'amir', cardId: 1 });
    assert.equal(engine.findCard(round, 1).column, expected);
    assert.equal(engine.findCard(round, given[1].cardId).column, 'dev');
    assert.equal(given[1].personId, 'priya');
  }
});

test('FR34.3 when cards are handed out, someone with two specialties gets the urgent card for both', () => {
  const round = makeRound(PUSH, engine.createTeam(2), 1);
  Object.assign(engine.findCard(round, 1), { isUrgent: true, batch: null });
  place(round, 1, 'analysis', 'doing', { ownerId: 'amir' });
  assert.equal(engine.workOn(round, 'amir', 1).urgentHolderId, 'priya');
  Object.assign(engine.findCard(round, 1), { workLeft: 1 });
  assert.equal(engine.workOn(round, 'priya', 1).urgentHolderId, 'amir');
  assert.equal(engine.findCard(round, 1).column, 'test');
});

test('FR34.4 BR26.4 a card that a tester built may be tested by anyone else, also when there are other testers', () => {
  const team = engine.createTeam(6);
  const tester = team[4];
  assert.deepEqual(tester.specialties, ['test']);
  const round = makeRound(PULL, team, 2);
  engine.startDay(round);
  place(round, 1, 'dev', 'ready', { builderId: tester.id });
  place(round, 2, 'dev', 'ready', { builderId: 'sam' });
  assert.equal(engine.canTake(round, tester.id, 1), false);
  assert.equal(engine.canTake(round, team[5].id, 1), true);
  assert.equal(engine.canTake(round, 'priya', 1), true);
});

test('FR34.4 everyone in a team of 12 can be played, and "End day" plays the rest in the order of the team', () => {
  const game = engine.newGame(4, { team: engine.createTeam(12) });
  engine.startDay(game.round);
  assert.equal(engine.pass(game.round, game.team[11].id).ok, true);
  const acted = [];
  for (let action = engine.nextAutomaticAction(game.round); action; action = engine.nextAutomaticAction(game.round)) acted.push(action.personId);
  assert.ok(acted.length > 0 && !acted.includes(game.team[11].id));
  assert.equal(engine.endDay(game.round).ok, true);
});

test('FR34.5 for every size the highest limit is allowed and one more is refused, at the start and in a change', () => {
  for (const size of SIZES) {
    const { highestLimit } = EXPECTED[size][1];
    const round = engine.createRound(PULL_WITH_LIMITS, engine.drawSetup(1, { team: engine.createTeam(size) }));
    const game = { ...engine.newGame(1), round };
    const tooHigh = limitsOf(1, highestLimit + 1, 1);
    const refusal = { ok: false, reason: 'limits-missing', columns: ['dev'] };
    assert.deepEqual(engine.startRound(game, { limits: tooHigh }), refusal, `${size} people`);
    assert.equal(engine.startRound(game, { limits: limitsOf(1, highestLimit, 1) }).ok, true, `${size} people`);
    assert.deepEqual(engine.changeLimits(round, tooHigh), refusal);
    assert.deepEqual(engine.whyNotLimits(tooHigh, round.numbers), refusal);
    assert.equal(engine.whyNotLimits(limitsOf(highestLimit, highestLimit, highestLimit), round.numbers), null);
  }
});

test('FR34.7 up to 1 coin is about the same for 2 and 3 people, and up to 2 coins for more', () => {
  for (const size of SIZES) {
    const numbers = engine.numbersFor(engine.createTeam(size));
    const compare = (tenths) => engine.compareValues(1000 + 10 * tenths, 1000, numbers);
    assert.deepEqual([10, 11, 20, 21, -10, -11, -20, -21].map(compare), size <= 3
      ? ['same', 'more', 'more', 'more', 'same', 'less', 'less', 'less']
      : ['same', 'same', 'same', 'more', 'same', 'same', 'same', 'less'], `${size} people`);
  }
});

test('FR34.8 a try is played by this team, with its own cards and in the 200 typical games', () => {
  const limits = limitsOf(1, 2, 1);
  for (const size of [2, 6]) {
    const team = engine.createTeam(size);
    const playOne = (seed) => {
      const round = engine.createRound({ ...PULL_WITH_LIMITS, limits }, engine.drawSetup(seed, { team }));
      engine.startDay(round);
      finishRound(round);
      const { value, delivered, averageCycleTime } = engine.summariseRound(round);
      return { value, cardsDelivered: delivered, averageCycleTime };
    };
    assert.deepEqual(engine.playOneGame(engine.newGame(8, { team }), limits), playOne(8));
    const typical = engine.medianFigures(Array.from({ length: 200 }, (_, index) => playOne(index + 1)));
    assert.deepEqual(engine.playTypicalGames(limits, team), typical);
    assert.notDeepEqual(typical, engine.playTypicalGames(limits));
  }
});
