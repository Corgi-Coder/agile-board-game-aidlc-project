// Checks everything that comes in before anything is done with it, and works out what has to change on a page.
// js/messages.js has what the page needs as well.
(function () {
  'use strict';

  const { VERSION } = require('../js/messages.js');

  const LONGEST_MESSAGE = 2000; // In characters. (NFR84.1)

  // ---- What a page may ask for ----

  const isWhole = (low, high) => (value) => Number.isInteger(value) && value >= low && value <= high;
  const isSecret = (value) => typeof value === 'string' && /^[\w-]{22,64}$/.test(value);
  const isText = (value) => typeof value === 'string';
  const isOneOf = (...values) => (value) => values.includes(value);
  const orNull = (isRight) => (value) => value === null || isRight(value);
  const isGroup = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
  const optional = (isRight) => Object.assign((value) => isRight(value), { isOptional: true });

  const isNumber = isWhole(0, 1000000000);
  const isRound = isWhole(1, 3);
  const isDay = isWhole(1, 10);
  const isCard = isWhole(1, 1000);
  const isCharacter = isWhole(1, 12);
  const isLimit = orNull(isWhole(1, 1000)); // Whether the team may choose it is up to the rules.
  const isLimits = (value) => isGroup(value) && hasExactly(value, { analysis: isLimit, dev: isLimit, test: isLimit });
  const moment = { round: isRound, day: isDay }; // What someone saw when they clicked. (BR37.3)

  // Every kind, with its fields and what may be in them: the table "What people can ask for" of functional-spec.md.
  // (BR45.1)
  const FIELDS = {
    hello: { version: isNumber, gameId: isSecret, pass: optional(isSecret) },
    alive: {},
    join: { name: isText, character: orNull(isCharacter) },
    'change-me': { name: isText, character: isCharacter },
    leave: {},
    watch: { isWatching: (value) => typeof value === 'boolean', name: isText },
    here: {},
    work: { card: isCard, ...moment },
    take: { card: isCard, column: isOneOf('analysis', 'dev', 'test', 'done'), ...moment },
    'clock-out': moment,
    theme: { theme: isOneOf('professional', 'nature', 'adventure') },
    'start-game': {},
    remove: { place: isNumber },
    limits: { limits: isLimits },
    guess: { guess: isOneOf('more', 'same', 'less') },
    'start-round': { phase: isOneOf('introduction'), round: isRound },
    'go-on': { phase: isOneOf('review'), round: isRound },
    'end-day': moment,
    pause: {},
    'start-clocks': {},
    'change-limits': { limits: isLimits, ...moment },
    timer: { action: isOneOf('start', 'pause', 'reset', 2, 3, 5, 10) }, // A number is the minutes.
    'show-results': { round: isRound },
    'start-over': {},
    close: {},
    whole: {},
  };

  function hasExactly(value, fields) {
    return Object.keys(value).every((name) => Object.hasOwn(fields, name)) && Object.entries(fields).every(([name, isRight]) => (
      Object.hasOwn(value, name) ? isRight(value[name]) : Boolean(isRight.isOptional)
    ));
  }

  // The message in this text, or null for anything that is not exactly one of these. A page of another version may say
  // hello in another way, and still has to hear that it must be loaded again. (BR45.1, BR45.3)
  function read(text) {
    if (typeof text !== 'string' || text.length > LONGEST_MESSAGE) return null;
    let message;
    try {
      message = JSON.parse(text);
    } catch {
      return null;
    }
    if (!isGroup(message) || typeof message.kind !== 'string' || !Object.hasOwn(FIELDS, message.kind)) return null;
    const { kind, number, version } = message;
    if (kind === 'hello' && isNumber(number) && isNumber(version) && version !== VERSION) return { kind, number, version };
    return hasExactly(message, { kind: isText, number: isNumber, ...FIELDS[kind] }) ? message : null;
  }

  // Without control characters, those that turn text around, those that cannot be seen, and half ones. The two that
  // join characters stay, because some languages need them, but a name of only those is empty. (NFR86.2)
  function cleanName(text) {
    const cleaned = text.replace(/\s+/g, ' ').replace(/(?![\u200c\u200d])[\p{Cc}\p{Cf}\p{Cs}]/gu, '');
    return /[^\s\u200c\u200d]/.test(cleaned) ? cleaned : '';
  }

  // ---- Changes ----

  const canHaveParts = (value) => typeof value === 'object' && value !== null;

  // What has to change in one state to get the other: a list of paths, each with the new value, or without one for
  // what is gone. Lists of another length are replaced as a whole. (BR42.3)
  function compare(before, after, path = []) {
    if (before === after) return [];
    const isSameKind = canHaveParts(before) && canHaveParts(after) && Array.isArray(before) === Array.isArray(after)
      && (!Array.isArray(before) || before.length === after.length);
    if (!isSameKind) return [[path, after]];
    const gone = Object.keys(before).filter((key) => !(key in after)).map((key) => [[...path, key]]);
    return [...gone, ...Object.keys(after).flatMap((key) => (
      key in before ? compare(before[key], after[key], [...path, key]) : [[[...path, key], after[key]]]
    ))];
  }

  module.exports = { KINDS: Object.keys(FIELDS), read, cleanName, compare };
})();
