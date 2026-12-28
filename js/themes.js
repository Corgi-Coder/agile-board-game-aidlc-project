// The three themes with their characters, and the cast: what the start screen holds. It knows nothing about the
// game, the page or the drawings, of which it has only the names. A cast is never changed, only replaced.
(function () {
  'use strict';

  // The name and the drawing. A character has either a few neutral words about their look, or a kind. (FR40.1, NFR74)
  const PROFESSIONAL = [
    { name: 'Amir', look: 'short black hair, beard', drawing: 'amir' },
    { name: 'Priya', look: 'long black hair, earrings', drawing: 'priya' },
    { name: 'Sam', look: 'short red curls, freckles', drawing: 'sam' },
    { name: 'Tess', look: 'brown wavy hair, earrings', drawing: 'tess' },
    { name: 'Noor', look: 'purple headscarf', drawing: 'noor' },
    { name: 'Leo', look: 'short brown hair, glasses', drawing: 'leo' },
    { name: 'Mei', look: 'black bob, fringe', drawing: 'mei' },
    { name: 'Ravi', look: 'grey hair, moustache', drawing: 'ravi' },
    { name: 'Zoe', look: 'blonde hair in a bun', drawing: 'zoe' },
    { name: 'Omar', look: 'very short hair, small beard', drawing: 'omar' },
    { name: 'Ines', look: 'white wavy hair, red glasses', drawing: 'ines' },
    { name: 'Kofi', look: 'short black hair, faded sides', drawing: 'kofi' },
  ];
  const NATURE = [
    { name: 'Freya', kind: 'Fox', drawing: 'fox' },
    { name: 'Cleo', kind: 'Cat', drawing: 'cat' },
    { name: 'Bruno', kind: 'Bear', drawing: 'bear' },
    { name: 'Oscar', kind: 'Owl', drawing: 'owl' },
    { name: 'Ruby', kind: 'Rabbit', drawing: 'rabbit' },
    { name: 'Pablo', kind: 'Panda', drawing: 'panda' },
    { name: 'Finn', kind: 'Frog', drawing: 'frog' },
    { name: 'Percy', kind: 'Penguin', drawing: 'penguin' },
    { name: 'Daisy', kind: 'Dog', drawing: 'dog' },
    { name: 'Penny', kind: 'Pig', drawing: 'pig' },
    { name: 'Kiki', kind: 'Koala', drawing: 'koala' },
    { name: 'Tara', kind: 'Tiger', drawing: 'tiger' },
  ];
  const ADVENTURE = [
    { name: 'Mike', kind: 'Mage', drawing: 'mike' },
    { name: 'Ellie', kind: 'Elf', drawing: 'ellie' },
    { name: 'Bob', kind: 'Barbarian', drawing: 'bob' },
    { name: 'Vera', kind: 'Valkyrie', drawing: 'vera' },
    { name: 'Kit', kind: 'Knight', drawing: 'kit' },
    { name: 'Rosa', kind: 'Rogue', drawing: 'rosa' },
    { name: 'Remy', kind: 'Ranger', drawing: 'remy' },
    { name: 'Bella', kind: 'Bard', drawing: 'bella' },
    { name: 'Otto', kind: 'Orc', drawing: 'otto' },
    { name: 'Pippa', kind: 'Pirate', drawing: 'pippa' },
    { name: 'Drew', kind: 'Druid', drawing: 'drew' },
    { name: 'Ada', kind: 'Alchemist', drawing: 'ada' },
  ];

  // In the order of the start screen, which opens in the first. The number of a character counts from 1, and
  // face is the number of the one on the button. The colours are in styles.css. Only the
  // start screen shows the label. Elsewhere a theme goes by its id. (FR39.1, FR39.2)
  const THEMES = [
    { id: 'professional', label: 'At the Office', face: 2, characters: PROFESSIONAL },
    { id: 'nature', label: 'In the Wild', face: 1, characters: NATURE },
    { id: 'adventure', label: 'On a Quest', face: 1, characters: ADVENTURE },
  ];

  function findTheme(id) {
    const theme = THEMES.find((each) => each.id === id);
    if (!theme) throw new Error(`Unknown theme: ${id}`);
    return theme;
  }

  function findCharacter(themeId, number) {
    const character = findTheme(themeId).characters[number - 1];
    if (!character) throw new Error(`Unknown character: ${number}`);
    return character;
  }

  // For all 12 places, also those that a team does not use: the number of the character, the name, and whether that
  // name was typed. At first everyone has the character with the number of their place. (FR39.2, FR40.2)
  function createCast() {
    const [{ id, characters }] = THEMES;
    return {
      theme: id,
      characters: characters.map((_, place) => place + 1),
      names: characters.map(({ name }) => name),
      typed: characters.map(() => false),
    };
  }

  // The character of someone, whose place counts from 0.
  function characterAt({ theme, characters }, place) {
    return findCharacter(theme, characters[place]);
  }

  function replaceAt(values, place, value) {
    return values.map((each, index) => (index === place ? value : each));
  }

  // A ready-made name goes with its character, and a typed one stays. (FR40.5)
  function nameEveryone(cast) {
    return { ...cast, names: cast.names.map((name, place) => (cast.typed[place] ? name : characterAt(cast, place).name)) };
  }

  // Everyone keeps the number of their character. (FR39.3, FR40.6)
  function chooseTheme(cast, id) {
    if (id === cast.theme) return cast;
    return nameEveryone({ ...cast, theme: findTheme(id).id });
  }

  // Several people can have the same one, and nobody else changes. (FR40.3, FR40.4)
  function chooseCharacter(cast, place, number) {
    findCharacter(cast.theme, number);
    if (number === cast.characters[place]) return cast;
    return nameEveryone({ ...cast, characters: replaceAt(cast.characters, place, number) });
  }

  // Call this only when the text in a box changes, with that text tidied. Only then it is decided whether the name
  // was typed, so that "Mike" stays typed when a later character happens to have that name. (FR40.5, FR40.7)
  function typeName(cast, place, name) {
    const isTyped = name !== characterAt(cast, place).name;
    return { ...cast, names: replaceAt(cast.names, place, name), typed: replaceAt(cast.typed, place, isTyped) };
  }

  // "Bob the Barbarian", or only the name in a theme without kinds. (FR40.7)
  function nameInFull({ name, kind }) {
    return kind ? `${name} the ${kind}` : name;
  }

  // The full form of someone's name, or null for a typed name and in a theme that has none. (FR40.7)
  function fullFormAt(cast, place) {
    const character = characterAt(cast, place);
    return cast.typed[place] || !character.kind ? null : nameInFull(character);
  }

  const themes = {
    THEMES, findTheme, createCast, characterAt, chooseTheme, chooseCharacter, typeName, nameInFull, fullFormAt,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = themes;
  } else {
    window.BoardGameThemes = themes;
  }
})();
