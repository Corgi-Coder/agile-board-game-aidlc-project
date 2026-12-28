'use strict';

// The three themes and their characters, and what the start screen holds: a theme, and for each of the 12 places
// a character, a name and whether that name was typed. (FR39, FR40)

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');
const themes = require('../js/themes.js');

const PLACES = Array.from({ length: 12 }, (_, place) => place);

// The table of FR40.1: the name, and what the character is.
const TABLE = {
  professional: ['Amir', 'Priya', 'Sam', 'Tess', 'Noor', 'Leo', 'Mei', 'Ravi', 'Zoe', 'Omar', 'Ines', 'Kofi'],
  nature: [
    'Freya the Fox', 'Cleo the Cat', 'Bruno the Bear', 'Oscar the Owl', 'Ruby the Rabbit', 'Pablo the Panda',
    'Finn the Frog', 'Percy the Penguin', 'Daisy the Dog', 'Penny the Pig', 'Kiki the Koala', 'Tara the Tiger',
  ],
  adventure: [
    'Mike the Mage', 'Ellie the Elf', 'Bob the Barbarian', 'Vera the Valkyrie', 'Kit the Knight', 'Rosa the Rogue',
    'Remy the Ranger', 'Bella the Bard', 'Otto the Orc', 'Pippa the Pirate', 'Drew the Druid', 'Ada the Alchemist',
  ],
};

// From looks in entities.md, which is the only list that counts.
const LOOKS = [
  'short black hair, beard', 'long black hair, earrings', 'short red curls, freckles', 'brown wavy hair, earrings',
  'purple headscarf', 'short brown hair, glasses', 'black bob, fringe', 'grey hair, moustache',
  'blonde hair in a bun', 'very short hair, small beard', 'white wavy hair, red glasses', 'short black hair, faded sides',
];

const namesOf = (id) => TABLE[id].map((inFull) => inFull.split(' ')[0]);

// What the page does while someone types: the text is tidied first. (FR40.8)
function type(cast, place, text) {
  return themes.typeName(cast, place, engine.tidyName(text, place, themes.characterAt(cast, place).name));
}

test('FR39.1 there are three themes in this order, each with its name and one of its own faces', () => {
  assert.deepEqual(themes.THEMES.map(({ id, label, face }) => [id, label, face]), [
    ['professional', 'At the Office', 2], ['nature', 'In the Wild', 1], ['adventure', 'On a Quest', 1],
  ]);
});

test('FR40.1 each theme has the 12 characters of the table, and no two of them share a name or a drawing', () => {
  for (const { id, characters } of themes.THEMES) {
    assert.deepEqual(characters.map(themes.nameInFull), TABLE[id]);
    for (const part of ['name', 'drawing']) assert.equal(new Set(characters.map((each) => each[part])).size, 12, `${id}, ${part}`);
  }
});

test('FR40.1 NFR74 in Professional a character has the approved words about their look, and in the others a kind', () => {
  const [professional, ...others] = themes.THEMES;
  assert.deepEqual(professional.characters.map(({ look }) => look), LOOKS);
  assert.ok(professional.characters.every(({ kind }) => kind === undefined));
  for (const { characters } of others) assert.ok(characters.every(({ kind, look }) => kind && look === undefined));
});

test('FR39.2 FR40.2 it starts in Professional, with the characters 1 to 12 in this order and nothing typed', () => {
  assert.deepEqual(themes.createCast(), {
    theme: 'professional', characters: PLACES.map((place) => place + 1), names: TABLE.professional, typed: PLACES.map(() => false),
  });
});

test('FR40.2 the names that a game gets without a start screen are those of Professional', () => {
  assert.deepEqual(engine.READY_MADE_NAMES, themes.createCast().names);
});

test('FR39.3 FR40.6 another theme gives everyone the character with the same number, and going back gives the same as before', () => {
  let cast = themes.chooseCharacter(themes.createCast(), 0, 5);
  const before = cast;
  for (const id of ['nature', 'adventure', 'nature']) {
    cast = themes.chooseTheme(cast, id);
    assert.equal(cast.theme, id);
    assert.deepEqual(cast.characters, before.characters);
    assert.deepEqual(cast.names, before.characters.map((number) => namesOf(id)[number - 1]));
  }
  assert.deepEqual(themes.chooseTheme(cast, 'professional'), before);
});

test('FR39.3 the theme that is already chosen changes nothing, and an unknown one is an error', () => {
  const cast = themes.createCast();
  assert.equal(themes.chooseTheme(cast, 'professional'), cast);
  assert.throws(() => themes.chooseTheme(cast, 'space'), /Unknown theme: space/);
});

test('FR40.4 FR40.5 choosing a character changes that place and no other, also when someone else has it', () => {
  const cast = themes.chooseTheme(themes.createCast(), 'adventure');
  const changed = themes.chooseCharacter(themes.chooseCharacter(cast, 0, 3), 7, 3);
  assert.deepEqual([0, 2, 7].map((place) => [changed.characters[place], changed.names[place]]), [[3, 'Bob'], [3, 'Bob'], [3, 'Bob']]);
  for (const place of PLACES.filter((each) => ![0, 7].includes(each))) {
    assert.deepEqual(themes.characterAt(changed, place), themes.characterAt(cast, place));
    assert.equal(changed.names[place], cast.names[place]);
  }
  assert.equal(cast.names[0], 'Mike'); // What was there before is not touched.
});

test('FR40.3 someone\'s own character changes nothing, and a number that does not exist is an error', () => {
  const cast = themes.createCast();
  assert.equal(themes.chooseCharacter(cast, 4, 5), cast);
  for (const number of [0, 13, 1.5, undefined]) assert.throws(() => themes.chooseCharacter(cast, 4, number), /Unknown character/);
});

test('FR40.5 a typed name stays, whatever happens to the character or the theme', () => {
  let cast = type(themes.chooseTheme(themes.createCast(), 'adventure'), 0, 'Jack');
  cast = themes.chooseCharacter(cast, 0, 9);
  assert.equal(cast.names[0], 'Jack');
  cast = themes.chooseTheme(cast, 'nature');
  assert.deepEqual([cast.names[0], cast.names[1], themes.characterAt(cast, 0).name], ['Jack', 'Cleo', 'Daisy']);
});

test('FR40.5 FR40.7 "Mike" typed in Professional stays a typed name, also in Adventure where he has the mage', () => {
  let cast = themes.chooseTheme(type(themes.createCast(), 0, 'Mike'), 'adventure');
  assert.equal(themes.characterAt(cast, 0).name, 'Mike');
  assert.deepEqual([cast.names[0], cast.typed[0], themes.fullFormAt(cast, 0)], ['Mike', true, null]);
  cast = themes.chooseCharacter(cast, 0, 3);
  assert.equal(cast.names[0], 'Mike');
  assert.equal(themes.chooseTheme(cast, 'professional').names[0], 'Mike');
});

test('FR40.5 typing exactly the ready-made name of the character counts as ready-made, and other capitals do not', () => {
  const cast = themes.chooseTheme(themes.createCast(), 'adventure');
  const again = type(type(cast, 2, 'Bo'), 2, ' Bob ');
  assert.deepEqual([again.names[2], again.typed[2]], ['Bob', false]);
  assert.equal(themes.chooseCharacter(again, 2, 1).names[2], 'Mike');
  const small = type(cast, 2, 'bob');
  assert.deepEqual([small.names[2], small.typed[2], themes.fullFormAt(small, 2)], ['bob', true, null]);
  assert.equal(type(cast, 1, 'Bob').typed[1], true); // Someone else's ready-made name.
});

test('FR40.8 an empty box gives back the ready-made name of the character that the person has, not that of the place', () => {
  let cast = themes.chooseCharacter(themes.chooseTheme(themes.createCast(), 'adventure'), 0, 3);
  cast = type(cast, 0, 'Jack');
  for (const text of ['', '   ', '\u00a0']) {
    const emptied = type(cast, 0, text);
    assert.deepEqual([emptied.names[0], emptied.typed[0]], ['Bob', false]);
  }
});

test('FR40.7 only ready-made names in Nature and Adventure have a full form', () => {
  const cast = themes.createCast();
  assert.deepEqual(PLACES.map((place) => themes.fullFormAt(cast, place)), PLACES.map(() => null));
  for (const id of ['nature', 'adventure']) {
    const other = themes.chooseTheme(cast, id);
    assert.deepEqual(PLACES.map((place) => themes.fullFormAt(other, place)), TABLE[id]);
    assert.equal(themes.fullFormAt(type(other, 3, 'Jack'), 3), null);
  }
});

test('NFR76 a name with signs of page code is kept exactly as it was typed', () => {
  const cast = themes.chooseTheme(type(themes.createCast(), 0, '<b>Al</b>'), 'nature');
  assert.deepEqual([cast.names[0], cast.typed[0]], ['<b>Al</b>', true]);
});
