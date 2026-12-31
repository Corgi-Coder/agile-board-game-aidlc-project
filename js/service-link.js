// The browser's side of the connection with the service. It is the only file that connects to something or stores
// something in the browser. It puts the changes it gets together into the state to show, and comes back by itself
// when the connection is lost.
(function () {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const messages = isNode ? require('./messages.js') : window.BoardGameMessages;

  const SECOND = 1000;
  const HOUR = 60 * 60 * SECOND;
  const ANSWER_WITHIN = 5 * SECOND; // For a move. (BR40.2)
  const CONNECT_WITHIN = 10 * SECOND; // For a new game, and for the first answer on a connection. (BR35.4)
  const QUESTION_LATE_AFTER = 7 * SECOND;
  const TRY_AFTER = [1, 2, 4, 8, 10]; // In seconds, and then every 10. (BR40.3)
  const PASS_KEPT_FOR = 48 * HOUR;
  const KEY = 'agile-board-game '; // The first name of the game. It stays, so that people keep their place.

  const GAME_IS_GONE = ['no-game', 'closed'];
  const WAIT_UNTIL_BACK = ['flood', 'used-up', 'game-limit', 'watchers-off'];
  const TRY_AGAIN = ['broken', 'silent'];

  // Only encrypted, except for a service on this computer. (NFR88.1)
  function isSafe(address) {
    return /^https:\/\//.test(address) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(address);
  }

  // Everything of the browser that it needs is passed in: fetch, WebSocket, subtle, storage, now, random, setTimeout
  // and clearTimeout. What it tells:
  // onChange({ states, before, answers }): the state after each change that came in, and the one before them, which is
  //   null when the whole state came. "answers" is the number of the message that this answers, if it does.
  // onRefusal({ answers, reason, details })
  // onConnection({ kind, reason, backAt }): kind is connected, lost (it tries again), waiting (until backAt) or over.
  function createLink({ address, browser, onChange, onRefusal, onConnection }) {
    if (!isSafe(address)) throw new Error('The address of the service has to be encrypted');

    let socket = null;
    let isReady = false; // The whole state came in on this connection.
    let state = null;
    let gameId = null;
    let number = 0;
    let tries = 0;
    let connecting = 0; // Only the newest try counts.
    let clockDifference = 0;
    const passes = new Map(); // For a browser that stores nothing.
    const timers = new Map();
    const waitingFor = new Set(); // The messages that have no answer yet.

    // ---- Timers, one of each kind ----

    function startTimer(name, delay, run) {
      stopTimer(name);
      timers.set(name, browser.setTimeout(run, delay));
    }

    function stopTimer(name) {
      if (timers.has(name)) browser.clearTimeout(timers.get(name));
      timers.delete(name);
    }

    // ---- The pass in the browser (NFR87.6) ----

    // A browser can refuse to store anything. Then the pass is known until the page closes.
    function tryStorage(run) {
      try {
        return run(browser.storage);
      } catch {
        return null;
      }
    }

    function keepPass(pass) {
      passes.set(gameId, pass);
      tryStorage((storage) => storage.setItem(KEY + gameId, JSON.stringify({ pass, lastUsedAt: browser.now() })));
      startTimer('pass', HOUR, () => keepPass(pass));
    }

    function findPass() {
      const stored = tryStorage((storage) => JSON.parse(storage.getItem(KEY + gameId)));
      return passes.get(gameId) || (stored ? stored.pass : null);
    }

    function forgetPass() {
      stopTimer('pass');
      passes.delete(gameId);
      tryStorage((storage) => storage.removeItem(KEY + gameId));
    }

    function isTooOld(text) {
      try {
        return !(JSON.parse(text).lastUsedAt >= browser.now() - PASS_KEPT_FOR);
      } catch {
        return true;
      }
    }

    // Those of games that are certainly gone.
    function forgetOldPasses() {
      tryStorage((storage) => {
        const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter((key) => key.startsWith(KEY));
        for (const key of keys) if (isTooOld(storage.getItem(key))) storage.removeItem(key);
      });
    }

    // ---- A new game (BR35.4) ----

    async function startGame() {
      const noAnswer = { ok: false, reason: 'no-answer' };
      const isLate = new Promise((done) => { startTimer('new', CONNECT_WITHIN, () => done(noAnswer)); });
      const result = await Promise.race([askForGame().catch(() => noAnswer), isLate]);
      stopTimer('new');
      return result;
    }

    async function askForGame() {
      const response = await browser.fetch(`${address}/new`, { method: 'POST' });
      const answer = await response.json();
      if (!response.ok) return { ok: false, ...answer };
      if (answer.version !== messages.VERSION) return { ok: false, reason: 'version' };
      gameId = answer.gameId;
      keepPass(answer.pass);
      return { ok: true, gameId };
    }

    // ---- The connection ----

    // Opens the game of this link. It also takes over again from another window. (BR40.7)
    async function open(id) {
      gameId = id;
      tries = 0;
      forgetOldPasses();
      await connect();
    }

    async function connect() {
      closeSocket();
      connecting += 1;
      const thisOne = connecting;
      const scrambled = await messages.scramble(gameId, browser.subtle); // The link itself is never in an address. (NFR82.3)
      if (thisOne !== connecting) return;
      const opened = new browser.WebSocket(`${address.replace(/^http/, 'ws')}/join/${scrambled}`);
      socket = opened;
      const whenCurrent = (run) => (event) => { if (socket === opened) run(event); };
      opened.onopen = whenCurrent(sayHello);
      opened.onmessage = whenCurrent(({ data }) => receive(JSON.parse(data)));
      opened.onclose = whenCurrent(lose);
      startTimer('answer', CONNECT_WITHIN, lose);
    }

    function closeSocket() {
      for (const name of ['answer', 'question', 'retry']) stopTimer(name);
      const old = socket;
      waitingFor.clear();
      socket = null;
      isReady = false;
      if (old) old.close();
    }

    function sayHello() {
      const pass = findPass();
      transmit('hello', { version: messages.VERSION, gameId, ...(pass && { pass }) });
    }

    // Back to the first page. Nothing is tried again, and the pass stays for whoever comes back. (BR40.4)
    function leave() {
      connecting += 1;
      closeSocket();
      stopTimer('pass');
    }

    function lose() {
      closeSocket();
      const seconds = TRY_AFTER[Math.min(tries, TRY_AFTER.length - 1)];
      tries += 1;
      startTimer('retry', seconds * SECOND * (0.9 + 0.2 * browser.random()), connect); // Not everyone at once. (BR40.3)
      onConnection({ kind: 'lost', reason: null, backAt: null });
    }

    // Why the service ended it. (BR40.3, BR45.2)
    function hearGoodbye({ reason, backAt = null }) {
      if (TRY_AGAIN.includes(reason)) {
        lose();
        return;
      }
      closeSocket();
      if (GAME_IS_GONE.includes(reason)) forgetPass();
      const isWaiting = WAIT_UNTIL_BACK.includes(reason) && backAt !== null;
      if (isWaiting) startTimer('retry', Math.max(0, backAt - serviceTime()) + SECOND * (1 + browser.random()), connect);
      onConnection({ kind: isWaiting ? 'waiting' : 'over', reason, backAt });
    }

    // ---- Messages ----

    function transmit(kind, details) {
      number += 1;
      socket.send(JSON.stringify({ kind, number, ...details }));
      return number;
    }

    // Returns the number of the message, or null when there is no connection. It is never sent again by itself. (BR40.1)
    function send(kind, details = {}) {
      if (!isReady) return null;
      const sent = transmit(kind, details);
      waitingFor.add(sent);
      if (waitingFor.size === 1) startTimer('answer', ANSWER_WITHIN, lose);
      return sent;
    }

    function noteAnswer({ answers }) {
      if (!waitingFor.delete(answers)) return;
      stopTimer('answer');
      if (waitingFor.size > 0) startTimer('answer', ANSWER_WITHIN, lose);
    }

    function receive(message) {
      clockDifference = message.time - browser.now();
      noteAnswer(message);
      switch (message.kind) {
        case 'whole': return takeWhole(message);
        case 'changes': return takeChanges(message);
        case 'question': return answerQuestion(message);
        case 'pass': return keepPass(message.pass);
        case 'refused': return onRefusal({ answers: message.answers, reason: message.reason, details: message.details || {} });
        case 'bye': return hearGoodbye(message);
        default: return undefined; // Something of a newer service, which is still of the same version.
      }
    }

    function takeWhole({ state: whole, answers }) {
      const isNew = !isReady;
      state = whole;
      if (isNew) {
        isReady = true;
        tries = 0;
        stopTimer('answer');
        const pass = findPass();
        if (pass) keepPass(pass); // Used now. (NFR87.6)
        onConnection({ kind: 'connected', reason: null, backAt: null });
      }
      onChange({ states: [state], before: null, answers });
    }

    // Each change has the next number. When one is missing, the whole state puts it right. (BR42.3)
    function takeChanges({ list, own, answers }) {
      if (!isReady) return;
      const news = list.filter(({ revision }) => revision > state.revision);
      if (news.some(({ revision }, index) => revision !== state.revision + 1 + index)) {
        send('whole');
        return;
      }
      const before = state;
      const states = [];
      for (const { changes } of news) {
        state = { ...messages.apply(state, changes), ...own };
        states.push(state);
      }
      if (news.length === 0) {
        state = { ...state, ...own };
        states.push(state);
      }
      onChange({ states, before, answers });
    }

    // Answered at once, also in the background, where a browser slows down timers but not messages. (BR40.2)
    function answerQuestion({ next }) {
      transmit('alive');
      stopTimer('question');
      if (next !== null) startTimer('question', next * SECOND + QUESTION_LATE_AFTER, lose);
    }

    function serviceTime() {
      return browser.now() + clockDifference;
    }

    return { startGame, open, leave, send, serviceTime, isWaiting: () => waitingFor.size > 0, isReady: () => isReady };
  }

  const serviceLink = { createLink };

  if (isNode) {
    module.exports = serviceLink;
  } else {
    window.BoardGameServiceLink = serviceLink;
  }
})();
