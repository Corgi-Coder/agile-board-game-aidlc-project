'use strict';

// An animal for each person, and three moods. (FR24, FR25)
// Most tests of the moods use a small board made by hand.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engine = require('../js/engine.js');
const faces = require('../js/faces.js');
const view = require('../js/view.js');

const [PUSH, PULL, PULL_WITH_LIMITS] = engine.ROUND_POLICIES;
const SEEDS = Array.from({ length: 200 }, (_, index) => index + 1);
const PEOPLE = engine.TEAM.map(({ id }) => id);

// ---- Four animals for each game ----

test('FR24.2 in 200 games no two people share an animal, and every person gets each of the twelve', () => {
  assert.equal(new Set(engine.ANIMAL_NAMES).size, 12);
  const seen = Object.fromEntries(PEOPLE.map((id) => [id, new Set()]));
  for (const seed of SEEDS) {
    const { animals } = engine.newGame(seed);
    assert.deepEqual(Object.keys(animals), PEOPLE);
    assert.equal(new Set(Object.values(animals)).size, 4, `seed ${seed}`);
    for (const id of PEOPLE) seen[id].add(animals[id]);
  }
  for (const id of PEOPLE) assert.deepEqual([...seen[id]].sort(), [...engine.ANIMAL_NAMES].sort(), id);
});

test('FR24.2 the same seed gives the same animals, and other seeds give others', () => {
  for (const seed of [0, 7, 4294967295]) assert.deepEqual(engine.newGame(seed).animals, engine.newGame(seed).animals);
  const drawn = new Set(SEEDS.map((seed) => Object.values(engine.newGame(seed).animals).join()));
  assert.ok(drawn.size > 150, `${drawn.size} different sets`); // Of 1680 that are possible.
});

test('FR24.3 people keep their animal for all three rounds', () => {
  const game = engine.newGame(3);
  const atStart = { ...game.animals };
  assert.equal(Object.keys(atStart).length, 4);
  for (let roundIndex = 0; roundIndex < 3; roundIndex += 1) {
    engine.startDay(game.round);
    while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
    assert.deepEqual(game.animals, atStart);
    engine.startNextRound(game);
  }
  assert.equal(game.roundIndex, 2);
  assert.deepEqual(game.animals, atStart);
});

// ---- Time to spare, and yesterday ----

// Every card needs 2 Analysis, 8 Dev and 2 Test, and everyone has 6 points a day.
function makeRound(policy, cardCount) {
  const everyDay = (value) => Object.fromEntries(PEOPLE.map((id) => [id, Array(engine.ROUND_DAYS).fill(value)]));
  return engine.createRound(policy, {
    deck: Array.from({ length: cardCount }, (_, index) => ({ id: index + 1, work: { analysis: 2, dev: 8, test: 2 } })),
    dailyCapacity: everyDay(6),
    hopRolls: everyDay(false),
  });
}

function place(round, id, column, part, ownerId = null) {
  const card = engine.findCard(round, id);
  return Object.assign(card, {
    column, part, ownerId, workLeft: part === 'doing' ? card.work[column] : 0, startedDay: 1, doneDay: column === 'done' ? 1 : null,
  });
}

// The example: nothing to test, and no room in Analysis. A developer could go on, but that is for them.
function makeFullRound() {
  const round = makeRound(PULL_WITH_LIMITS, 3);
  place(round, 1, 'analysis', 'ready');
  place(round, 2, 'analysis', 'ready');
  return round;
}

const hadTimeToSpare = (round, id) => round.personDays[id].hadTimeToSpare;

test('FR25.1 someone who passes with points left and nothing useful to do had time to spare', () => {
  const round = makeFullRound();
  assert.equal(hadTimeToSpare(round, 'tess'), false); // Not before they stop.
  engine.pass(round, 'tess');
  assert.equal(hadTimeToSpare(round, 'tess'), true);
  engine.pass(round, 'priya'); // A card is waiting for a developer.
  assert.equal(hadTimeToSpare(round, 'priya'), false);
});

test('FR25.1 someone who passes while there is work, or without points, had no time to spare', () => {
  const round = makeRound(PULL, 2);
  place(round, 1, 'dev', 'doing', 'sam');
  round.personDays.sam.capacityLeft = 4;
  engine.pass(round, 'sam');
  assert.equal(hadTimeToSpare(round, 'sam'), false);
  const full = makeFullRound();
  full.personDays.tess.capacityLeft = 0;
  engine.pass(full, 'tess');
  assert.equal(hadTimeToSpare(full, 'tess'), false);
});

test('FR25.1 a player who ends the day without passing counts as stopping, before the teammates play', () => {
  const round = makeFullRound();
  Object.assign(place(round, 2, 'analysis', 'doing', 'amir'), { workLeft: 1 });
  engine.workOn(round, 'tess', 2); // Costs 2 of their 6 points, and nothing is left for them.
  engine.endDay(round);
  // The developers took both cards after that, which made room in Analysis. That no longer counts.
  assert.equal(engine.countCards(round, 'analysis'), 0);
  assert.deepEqual(round.personDays.tess.yesterday, { extraCards: 0, hadTimeToSpare: true });
});

// The board on which Tess has nothing left to do, until the developers make room in Analysis.
function makeRoundWhereTessStops() {
  const round = makeFullRound();
  Object.assign(place(round, 2, 'analysis', 'doing', 'amir'), { workLeft: 1 });
  engine.workOn(round, 'tess', 2);
  return round;
}

test('FR25.1 the day gives the same face when the simulation ends it, also when it is stopped halfway', () => {
  const simulate = (round, actions) => {
    for (let count = 0; count < actions && engine.nextAutomaticAction(round); count += 1);
    engine.endDay(round);
    return round.personDays.tess.yesterday;
  };
  for (const actions of [0, 1, 3, Infinity]) {
    assert.deepEqual(simulate(makeRoundWhereTessStops(), actions), { extraCards: 0, hadTimeToSpare: true }, `${actions} actions`);
  }
});

test('FR25.1 in 200 games a day ends with the same faces, whether the simulation or "End day" ends it', () => {
  const describe = (round) => PEOPLE.map((id) => round.personDays[id].yesterday);
  let timesToSpare = 0;
  for (const seed of SEEDS) {
    const [atOnce, stepByStep] = [engine.newGame(seed), engine.newGame(seed)];
    for (let roundIndex = 0; roundIndex < 3; roundIndex += 1) {
      for (const { round } of [atOnce, stepByStep]) engine.startDay(round);
      while (!engine.isRoundOver(atOnce.round)) {
        const played = PEOPLE[(seed + atOnce.round.day) % PEOPLE.length];
        for (const { round } of [atOnce, stepByStep]) {
          const { type, cardId, column } = engine.chooseAction(round, played);
          if (type === 'work') engine.workOn(round, played, cardId);
          if (type === 'take') engine.takeCard(round, played, cardId, column);
        }
        while (engine.nextAutomaticAction(stepByStep.round));
        for (const game of [atOnce, stepByStep]) engine.endDayOfGame(game);
        assert.deepEqual(describe(stepByStep.round), describe(atOnce.round), `seed ${seed}, round ${roundIndex + 1}, day ${atOnce.round.day}`);
        timesToSpare += describe(atOnce.round).filter((yesterday) => yesterday && yesterday.hadTimeToSpare).length;
      }
      for (const game of [atOnce, stepByStep]) engine.startNextRound(game);
    }
  }
  assert.ok(timesToSpare > 50, `${timesToSpare} times`);
});

test('FR25.1 FR25.2 a move of their own after the simulation was stopped replaces the answer', () => {
  const round = makeRoundWhereTessStops();
  engine.nextAutomaticAction(round);
  assert.equal(hadTimeToSpare(round, 'tess'), true);
  place(round, 3, 'test', 'doing', 'tess');
  engine.workOn(round, 'tess', 3); // Something to do after all, and they go on.
  assert.equal(hadTimeToSpare(round, 'tess'), false);
  engine.pass(round, 'tess'); // That card is done, and two points are left.
  assert.equal(hadTimeToSpare(round, 'tess'), true);
});

test('FR25.1 someone nobody played is judged when they stop, not when the day ends', () => {
  const round = makeRound(PULL, 1);
  place(round, 1, 'analysis', 'ready');
  round.personDays.tess.capacityLeft = 2;
  assert.deepEqual(engine.chooseAction(round, 'tess'), { type: 'pass' }); // Nothing for Tess yet.
  engine.endDay(round);
  assert.equal(engine.findCard(round, 1).column, 'done'); // The developers finished it, and Tess spent every point on it.
  assert.deepEqual(round.personDays.tess.yesterday, { extraCards: 0, hadTimeToSpare: false });
});

test('FR25.1 a player who ends the day with useful work left had no time to spare', () => {
  const round = makeFullRound();
  place(round, 3, 'test', 'doing', 'tess');
  engine.takeCard(round, 'priya', 1, 'dev');
  engine.endDay(round);
  assert.deepEqual(round.personDays.priya.yesterday, { extraCards: 0, hadTimeToSpare: false });
});

test('FR25.2 a simulated teammate who stops for want of work had time to spare too', () => {
  const round = makeFullRound();
  assert.deepEqual(engine.nextAutomaticAction(round), { personId: 'amir', type: 'pass', result: { ok: true } });
  assert.equal(hadTimeToSpare(round, 'amir'), true);
});

test('FR25.7 what yesterday was like is kept overnight, and is empty on day 1 of every round', () => {
  const game = engine.newGame(1);
  for (let roundIndex = 0; roundIndex < 3; roundIndex += 1) {
    assert.ok(PEOPLE.every((id) => game.round.personDays[id].yesterday === null));
    engine.startDay(game.round);
    assert.ok(PEOPLE.every((id) => game.round.personDays[id].yesterday === null));
    while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
    engine.startNextRound(game);
  }
  const round = makeRound(PULL, 4);
  engine.takeCard(round, 'amir', 1, 'analysis');
  engine.takeCard(round, 'amir', 2, 'analysis');
  engine.workOn(round, 'amir', 1);
  engine.workOn(round, 'amir', 2);
  engine.endDay(round);
  assert.deepEqual(round.personDays.amir.yesterday, { extraCards: 1, hadTimeToSpare: false });
  assert.deepEqual([round.personDays.amir.mostExtraCards, hadTimeToSpare(round, 'amir')], [0, false]);
});

test('FR25.1 when the round is over, the last day stays as it was', () => {
  const round = makeFullRound();
  round.day = round.dayCount;
  engine.pass(round, 'tess');
  engine.endDay(round);
  assert.ok(engine.isRoundOver(round));
  assert.equal(hadTimeToSpare(round, 'tess'), true);
});

test('FR25.3 the same test of time to spare holds under every policy', () => {
  for (const policy of [PUSH, PULL, PULL_WITH_LIMITS]) {
    const nothingLeft = makeRound(policy, 1);
    place(nothingLeft, 1, 'done', null);
    engine.pass(nothingLeft, 'tess');
    assert.equal(hadTimeToSpare(nothingLeft, 'tess'), true);
    const withWork = makeRound(policy, 1);
    place(withWork, 1, 'test', 'doing', 'tess');
    engine.pass(withWork, 'tess');
    assert.equal(hadTimeToSpare(withWork, 'tess'), false);
  }
});

test('FR25.8 a stressed day is counted once for each person and day, also on the last day', () => {
  const round = makeRound(PULL, 6);
  const takeTwo = (id, first) => {
    for (const cardId of [first, first + 1]) engine.takeCard(round, id, cardId, 'analysis');
    for (const cardId of [first, first + 1]) engine.workOn(round, id, cardId);
  };
  assert.equal(engine.summariseRound(round).stressedDays, 0);
  takeTwo('amir', 1);
  assert.ok(round.personDays.amir.mostExtraCards > 0);
  assert.equal(engine.summariseRound(round).stressedDays, 0); // The day is not over.
  for (const id of ['priya', 'sam', 'tess']) engine.pass(round, id);
  engine.endDay(round);
  assert.equal(engine.summariseRound(round).stressedDays, 1);
  round.day = round.dayCount;
  takeTwo('amir', 3);
  takeTwo('priya', 5);
  for (const id of ['sam', 'tess']) engine.pass(round, id);
  engine.endDay(round);
  assert.ok(engine.isRoundOver(round));
  assert.equal(engine.summariseRound(round).stressedDays, 3);
});

test('FR25.8 over 200 games the stressed days are those on which a face looked stressed', () => {
  const totals = [[], [], []];
  for (const seed of SEEDS) {
    const game = engine.newGame(seed);
    for (let roundIndex = 0; roundIndex < 3; roundIndex += 1) {
      let seen = 0;
      engine.startDay(game.round);
      while (!engine.isRoundOver(game.round)) {
        while (engine.nextAutomaticAction(game.round));
        seen += PEOPLE.filter((id) => view.describePerson(game.round, id).mood === 'stressed').length;
        engine.endDayOfGame(game);
      }
      assert.equal(game.results[roundIndex].stressedDays, seen, `seed ${seed}, round ${roundIndex + 1}`);
      totals[roundIndex].push(seen);
      engine.startNextRound(game);
    }
  }
  const [first, second, third] = totals.map((days) => days.sort((a, b) => a - b)[100]);
  assert.ok(first > second && second > third, `${first}, ${second}, ${third}`);
});

// ---- The drawings ----

const SHAPES = ['path', 'circle', 'ellipse'];
const COLOURS = ['fill', 'stroke'];

// Only where the lines go, as in a picture without colour.
function outlineOf(name, mood) {
  const { head, marks } = faces.describeFace(name, mood);
  return JSON.stringify([...head, ...marks].map(([tag, attributes]) => (
    [tag, ...Object.entries(attributes).filter(([attribute]) => !COLOURS.includes(attribute))]
  )));
}

test('FR24.1 there is a drawing for exactly the eight animals that the game draws from', () => {
  assert.deepEqual([...faces.NAMES].sort(), [...engine.ANIMAL_NAMES].sort());
});

test('FR24.1 FR25.1 every animal can be drawn in all three moods, from complete shapes', () => {
  assert.deepEqual([...faces.MOODS].sort(), ['happy', 'relaxed', 'stressed']);
  for (const name of faces.NAMES) {
    for (const mood of faces.MOODS) {
      const { head, marks } = faces.describeFace(name, mood);
      assert.ok(head.length > 5, `${name}, ${mood}`);
      for (const [tag, attributes] of [...head, ...marks]) {
        assert.ok(SHAPES.includes(tag), tag);
        assert.ok('fill' in attributes, `${name}, ${mood}: ${tag}`); // Without one it would be black.
        for (const value of Object.values(attributes)) assert.doesNotMatch(String(value), /undefined|NaN/, `${name}, ${mood}`);
      }
    }
  }
});

test('FR24.6 no two animals have the same shapes, whatever their colours', () => {
  for (const mood of faces.MOODS) assert.equal(new Set(faces.NAMES.map((name) => outlineOf(name, mood))).size, 12, mood);
});

test('FR34.9 the dog, the pig, the koala and the tiger share no part of their head with another animal but in colour', () => {
  const partsOf = (name) => faces.describeFace(name, 'happy').head.slice(1, -5) // Without the back, the eyes and the mouth.
    .map(([tag, { fill, stroke, ...shape }]) => JSON.stringify([tag, shape]));
  for (const name of ['dog', 'pig', 'koala', 'tiger']) {
    const others = faces.NAMES.filter((other) => other !== name).flatMap(partsOf);
    assert.ok(partsOf(name).length >= 5, name);
    assert.deepEqual(partsOf(name).filter((part) => others.includes(part)), [], name);
  }
});

test('NFR37 no two moods of one animal have the same shapes, whatever their colours', () => {
  for (const name of faces.NAMES) assert.equal(new Set(faces.MOODS.map((mood) => outlineOf(name, mood))).size, 3, name);
});

test('FR25.1 NFR37 only a stressed face has a ring, in the named red of the game', () => {
  const ringsOf = (mood) => faces.describeFace('owl', mood).marks.filter(([, { stroke }]) => stroke === 'var(--refused)');
  assert.equal(ringsOf('stressed').length, 1);
  assert.deepEqual([ringsOf('happy').length, ringsOf('relaxed').length], [0, 0]);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'css', 'styles.css'), 'utf8'), /^  --refused: #[0-9a-f]{6};$/m);
});

test('FR24.1 an unknown animal or mood is an error, never an empty face', () => {
  assert.throws(() => faces.describeFace('dragon', 'happy'), /Unknown animal: dragon/);
  assert.throws(() => faces.describeFace('fox', 'bored'), /Unknown mood: bored/);
});

// ---- The moods and their words ----

const HAPPY = { mood: 'happy', words: null };
const SWITCHING = { mood: 'stressed', words: 'Switching between 2 cards' };
const SPARE = { mood: 'relaxed', words: 'Time to spare' };

function moodOf(round, id) {
  return view.describeMood(round, id);
}

// Amir takes two cards today, which costs him a point.
function takeTwoCards(round) {
  engine.takeCard(round, 'amir', 1, 'analysis');
  engine.takeCard(round, 'amir', 2, 'analysis');
}

test('FR25.1 FR25.2 FR25.4 someone who takes a second card is stressed at once, and the words say how many cards', () => {
  const round = makeRound(PULL, 4);
  engine.takeCard(round, 'amir', 1, 'analysis');
  assert.deepEqual(moodOf(round, 'amir'), HAPPY);
  engine.takeCard(round, 'amir', 2, 'analysis');
  assert.deepEqual(moodOf(round, 'amir'), SWITCHING);
  engine.takeCard(round, 'amir', 3, 'analysis');
  assert.deepEqual(moodOf(round, 'amir'), { mood: 'stressed', words: 'Switching between 3 cards' });
});

test('FR25.1 FR25.2 someone who switched stays stressed that day, also when one card is finished and they pass', () => {
  const round = makeRound(PULL, 2);
  takeTwoCards(round);
  engine.workOn(round, 'amir', 1);
  engine.workOn(round, 'amir', 2);
  assert.equal(engine.cardsInProgress(round, 'amir').length, 0);
  assert.deepEqual(moodOf(round, 'amir'), SWITCHING);
  for (const card of round.cards) place(round, card.id, 'done', null); // Now nothing useful is left either.
  engine.pass(round, 'amir');
  assert.equal(hadTimeToSpare(round, 'amir'), true);
  assert.deepEqual(moodOf(round, 'amir'), SWITCHING); // The first line that fits counts.
});

test('FR25.1 FR25.4 someone who stops with nothing useful left is relaxed, and with work left they are happy', () => {
  const round = makeFullRound();
  assert.deepEqual(moodOf(round, 'tess'), HAPPY);
  engine.pass(round, 'tess');
  engine.pass(round, 'priya');
  assert.deepEqual(moodOf(round, 'tess'), SPARE);
  assert.deepEqual(moodOf(round, 'priya'), HAPPY);
});

test('FR25.1 someone who spends every point on one card is happy', () => {
  const round = makeRound(PULL, 1);
  place(round, 1, 'dev', 'doing', 'sam');
  engine.workOn(round, 'sam', 1);
  assert.equal(round.personDays.sam.capacityLeft, 0);
  assert.deepEqual(moodOf(round, 'sam'), HAPPY);
});

test('FR25.7 in the morning people show how yesterday ended, until they do something themselves', () => {
  const round = makeRound(PULL, 6);
  takeTwoCards(round);
  engine.workOn(round, 'amir', 1);
  engine.workOn(round, 'amir', 2);
  engine.endDay(round);
  const yesterday = { mood: 'stressed', words: 'Yesterday: 2 cards at once' };
  assert.deepEqual(moodOf(round, 'amir'), yesterday);
  engine.workOn(round, 'priya', engine.cardsInProgress(round, 'priya')[0].id);
  assert.deepEqual(moodOf(round, 'amir'), yesterday); // Somebody else acted, not Amir.
  const [{ id }] = round.cards.filter(({ column }) => column === 'backlog');
  engine.takeCard(round, 'amir', id, 'analysis');
  assert.deepEqual(moodOf(round, 'amir'), HAPPY);
});

test('FR25.7 time to spare yesterday shows in the morning too, and is gone after a pass with work left', () => {
  const round = makeFullRound();
  Object.assign(round.personDays.amir, { yesterday: { extraCards: 0, hadTimeToSpare: true } });
  assert.deepEqual(moodOf(round, 'amir'), { mood: 'relaxed', words: 'Yesterday: time to spare' });
  Object.assign(round.personDays.priya, { yesterday: { extraCards: 0, hadTimeToSpare: true } });
  engine.pass(round, 'priya');
  assert.deepEqual(moodOf(round, 'priya'), HAPPY);
});

test('FR25.1 FR25.7 of a day with both, the switching shows in the morning', () => {
  const round = makeRound(PULL, 2);
  round.personDays.tess.yesterday = { extraCards: 1, hadTimeToSpare: true };
  const { mood, moodWords } = view.describePerson(round, 'tess');
  assert.deepEqual([mood, moodWords], ['stressed', 'Yesterday: 2 cards at once']);
});

test('FR25.5 someone who is relaxed looks relaxed on a card too', () => {
  const round = makeRound(PULL, 1);
  const card = place(round, 1, 'test', 'doing', 'tess'); // Handed to them after they stopped.
  round.personDays.tess.hadTimeToSpare = true;
  assert.deepEqual(view.describeCard(round, card, 'sam').people, [{ id: 'tess', name: 'Tess', mood: 'relaxed' }]);
});

test('FR25.7 someone who pays for switching in the morning is stressed today, not yesterday', () => {
  const round = makeRound(PULL, 2);
  place(round, 1, 'dev', 'doing', 'sam');
  place(round, 2, 'dev', 'doing', 'sam');
  round.day = 2;
  Object.assign(round.personDays.sam, { mostExtraCards: 2 });
  engine.startDay(round);
  assert.equal(round.personDays.sam.yesterday.extraCards, 2);
  assert.deepEqual(moodOf(round, 'sam'), SWITCHING);
});

test('FR25.7 a simulated teammate who has begun their turn no longer shows yesterday', () => {
  const round = makeRound(PULL, 2);
  Object.assign(round.personDays.amir, { yesterday: { extraCards: 1, hadTimeToSpare: false } });
  assert.equal(engine.nextAutomaticAction(round).personId, 'amir');
  assert.deepEqual(moodOf(round, 'amir'), HAPPY);
});

test('FR25.7 on day 1 of every round everyone who is not switching starts happy', () => {
  const game = engine.newGame(2);
  for (let roundIndex = 0; roundIndex < 3; roundIndex += 1) {
    engine.startDay(game.round);
    for (const id of PEOPLE) assert.deepEqual(moodOf(game.round, id), HAPPY);
    while (!engine.isRoundOver(game.round)) engine.endDayOfGame(game);
    engine.startNextRound(game);
  }
});

test('FR25.4 in whole games the words are there for each stressed or relaxed face, and match it', () => {
  const WORDS = {
    happy: /^null$/,
    stressed: /^(Switching between [2-9] cards|Yesterday: [2-9] cards at once)$/,
    relaxed: /^(Time to spare|Yesterday: time to spare)$/,
  };
  const seen = new Set();
  for (const seed of SEEDS.slice(0, 20)) {
    const game = engine.newGame(seed);
    for (let roundIndex = 0; roundIndex < 3; roundIndex += 1) {
      engine.startDay(game.round);
      while (!engine.isRoundOver(game.round)) {
        do {
          for (const id of PEOPLE) {
            const { mood, words } = moodOf(game.round, id);
            assert.match(String(words), WORDS[mood]);
            seen.add(mood);
          }
        } while (engine.nextAutomaticAction(game.round));
        engine.endDayOfGame(game);
      }
      engine.startNextRound(game);
    }
  }
  assert.equal(seen.size, 3);
});

test('FR25.1 FR25.3 over 200 games people are stressed less in each round, and hardly ever relaxed before Round 3', () => {
  const counts = [0, 1, 2].map(() => ({ happy: 0, stressed: 0, relaxed: 0 }));
  for (const seed of SEEDS) {
    const game = engine.newGame(seed, { stressIsOn: false }); // The figures below are those of Increment 5. (NFR43)
    for (const count of counts) {
      engine.startDay(game.round);
      while (!engine.isRoundOver(game.round)) {
        while (engine.nextAutomaticAction(game.round));
        for (const id of PEOPLE) count[moodOf(game.round, id).mood] += 1;
        engine.endDayOfGame(game);
      }
      engine.startNextRound(game);
    }
  }
  const percentOf = (mood) => counts.map((count) => Math.round((100 * count[mood]) / (200 * 10 * 4)));
  assert.deepEqual(percentOf('stressed'), [44, 34, 14]); // As in requirements.md.
  assert.deepEqual(percentOf('relaxed'), [0, 0, 5]);
});
