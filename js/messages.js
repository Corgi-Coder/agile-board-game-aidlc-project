// What the page and the service of an online game have to agree on. The same file is used on both sides. What only the
// service does with a message is in service/incoming.js, so that visitors do not load it. It knows nothing about the
// game, the page or the network.
(function () {
  'use strict';

  const VERSION = 1; // Goes up when a page and a service no longer understand each other. (NFR92.1)

  // ---- Changes ----

  const canHaveParts = (value) => typeof value === 'object' && value !== null;
  const BUILT_IN = ['__proto__', 'constructor', 'prototype'];

  // The state with these changes. The one before stays as it was, so that the two can be compared.
  function apply(state, changes) {
    return changes.reduce((before, [path, ...value]) => replaceAt(before, path, value), state);
  }

  function replaceAt(state, [key, ...path], value) {
    if (key === undefined) return value[0];
    if (BUILT_IN.includes(key) || !canHaveParts(state)) throw new Error('Not a change of this state');
    const copy = Array.isArray(state) ? [...state] : { ...state };
    if (path.length > 0) copy[key] = replaceAt(state[key], path, value);
    else if (value.length > 0) [copy[key]] = value;
    else delete copy[key];
    return copy;
  }

  // ---- The address of a game ----

  // The link of a game holds a secret. In an address only this appears, and nobody can work back from it. (NFR82.3)
  async function scramble(secret, subtle) {
    const bytes = new Uint8Array(await subtle.digest('SHA-256', new TextEncoder().encode(`agile-board-game ${secret}`)));
    return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  }

  const messages = { VERSION, apply, scramble };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = messages;
  } else {
    window.BoardGameMessages = messages;
  }
})();
