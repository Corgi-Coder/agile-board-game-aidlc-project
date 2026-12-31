// The online game in the browser of a facilitator, a player or a watcher: the lobby, the facilitator's bar, the
// alert, the connection messages, and what the shared screens need to know. It decides nothing about the game. Every
// click goes to the service, and what comes back is drawn. (ADR-004)
// The words are in online-words.js. All text goes in through textContent, never as HTML.
(function () {
  'use strict';

  const engine = window.BoardGameEngine;
  const themes = window.BoardGameThemes;
  const timers = window.BoardGameTimer;
  const view = window.BoardGameView;
  const words = window.BoardGameOnlineWords;
  const sheet = window.BoardGameResultsSheet;
  const screens = window.BoardGameScreens;
  const { byId, createElement, setOptionalText } = screens;

  const SECOND = 1000;
  const TICK = 250; // How often the clocks are drawn, in milliseconds.
  const COPIED_FOR = 2 * SECOND;
  const NOTICE_FOR = 3 * SECOND; // Such as "You are connected again."
  const REFUSAL_FOR = 6 * SECOND;
  const BANNER_FOR = 2 * SECOND;
  const BOARD_FADES_FOR = SECOND; // Then the screen changes, unseen. The style sheet has the same times. (BR41.6)
  const ROUND_OVER_FOR = 4.5 * SECOND;
  const SLIDE = 350; // Of a card that someone else took, in milliseconds.
  const TITLE = document.title;
  const NO_MESSAGE = { text: '', options: [], cardIds: [] };

  let link = null;
  let gameId = '';
  let onLeave = null; // Shows the first page.
  let state = null; // As the service sent it, or null until the first time.
  let message = NO_MESSAGE;
  let awayNotice = null; // The last one that the facilitator got. (FR45.3)
  let isClockOutWarned = false; // The next click on "Clock out" counts. (BR37.5)
  let pending = null; // The move that has no answer yet: its number and its card. (BR40.1)
  let comingBack = null; // The number of the message that says so, until its answer comes. (FR45.6)
  let connection = { kind: 'opening' };
  let lostAt = 0;
  let notice = null; // A text in the strip that goes away by itself: { text, until }.
  let ticking = null;
  let copyButton = null; // The one that says "Copied", and until when.
  let secondsShown = 0; // On the timer for the discussion.
  let isPointerDown = false; // While someone clicks or drags, the board waits, or the click would be lost.
  let isDragging = false;
  let waitingToDraw = null;
  let shownDay = 0;
  let bannerUntil = 0; // The large words over the board.
  let reviewFrom = null; // When the review replaces the board, during the pause after a round. (BR41.6)
  let roundOverUntil = null;
  let isListening = false;

  // What this visitor filled in, in the lobby.
  let draft = null; // { character, isChanging }
  let suggested = 0; // The character by chance, until they pick one.
  let watchName = null; // Of someone who chose to watch, or null.

  // ---- Who I am ----

  const isFacilitator = () => state.you.role === 'facilitator';
  const isPlayer = () => state.you.role === 'player';
  const findMe = () => state.people.find(({ placeId }) => placeId === state.you.placeId);
  const isConnected = () => connection.kind === 'connected';
  const isOnBoard = () => state !== null && state.phase === 'board';
  const moment = () => ({ round: state.roundNumber, day: shownDay }); // What someone saw when they clicked. (BR37.3)
  const whyNot = (reason) => words.describeRefusal(state, { reason }).text;

  function hide(parts) {
    for (const [id, isHidden] of Object.entries(parts)) byId(id).hidden = isHidden;
  }

  function toCast({ themeId, people }) {
    return {
      theme: themeId,
      characters: people.map(({ characterNumber }) => characterNumber),
      names: people.map(({ name }) => name),
      typed: people.map(({ isTyped }) => isTyped),
    };
  }

  // Hands over everything that can be seen, just before it is drawn.
  function tellScreens() {
    screens.show({ game: words.toGame(state), cast: toCast(state), playingAs: isPlayer() ? state.you.personId : null, message });
  }

  // ---- What the service says ----

  function noteAnswer(answers) {
    if (pending && pending.number === answers) pending = null;
    if (comingBack === answers) comingBack = null;
  }

  // The state after each change, and the one before them, or null when the whole state came. (BR42.3)
  function change({ states, before, answers }) {
    const known = state;
    state = states.at(-1);
    noteAnswer(answers);
    if (known && !before && watchName !== null) link.send('watch', { isWatching: true, name: watchName }); // Each connection has to hear it.
    if (!known || known.phase !== state.phase || known.roundNumber !== state.roundNumber) {
      if (known && known.phase === 'board' && state.phase === 'review') pauseAfterRound();
      else {
        endPause();
        enterPhase(known);
      }
      return;
    }
    if (reviewFrom !== null) return; // The review shows everything when it comes.
    if (state.phase === 'lobby') drawLobby();
    else if (state.phase === 'board') changeBoard(known, before && states);
    else if (state.phase === 'introduction') {
      if (!before && isFacilitator()) screens.fillChoices(state.limitsAndGuess); // What was chosen without a connection is lost.
      drawChoices();
    } else if (state.phase === 'review' && state.isRevealed && !known.isRevealed) revealResults();
    if (state.phase === 'review') drawTimer();
    drawAround();
  }

  // Why something did not work. Only the one who tried hears it. (FR44.3)
  function refuse({ answers, reason, details }) {
    const cardId = pending && pending.number === answers ? pending.cardId : null;
    noteAnswer(answers);
    if (!state || reason === 'same-limits') return; // As "Cancel" does. (FR29.4)
    if (isOnBoard() && !isFacilitator()) {
      message = { ...words.describeRefusal(state, { reason, details }, cardId), isRefusal: true };
      drawBoard();
      showDayOver(null);
    } else if (state.phase === 'introduction' && ['limits-missing', 'guess-missing'].includes(reason)) {
      screens.showMissing('intro-message', { reason, ...details }, 'intro');
    } else {
      const { text } = words.describeRefusal(state, { reason, details }, cardId);
      notice = { text, until: Date.now() + REFUSAL_FOR };
      announce(text);
      drawStrip();
    }
  }

  function connect(next) {
    const wasLost = connection.kind === 'lost' && state !== null;
    if (next.kind === 'lost' && connection.kind !== 'lost') lostAt = Date.now();
    if (next.kind === 'connected') {
      notice = wasLost ? { text: 'You are connected again.', until: Date.now() + NOTICE_FOR } : null;
      if (wasLost) announce(notice.text);
    }
    const isNews = next.kind !== connection.kind || next.reason !== connection.reason;
    connection = next;
    if (next.kind !== 'connected') [pending, comingBack] = [null, null]; // Not sent again, and not shown as done. (BR40.1)
    // A link that leads nowhere needs no screen of its own. (BR36.11)
    if (next.kind === 'over' && next.reason === 'no-game' && state === null) {
      leave(words.describeNoGame(next, Date.now()));
      return;
    }
    drawStrip();
    if (isNews && next.kind !== 'connected') announce(byId('connection-text').textContent);
    drawAlert();
    drawPending();
  }

  // ---- Changing the screen ----

  // Everyone goes on together, and the focus goes to the title. (BR41.1)
  function enterPhase(known) {
    const { phase } = state;
    for (const id of ['limits-window', 'confirm-window', 'remove-window', 'character-window']) if (byId(id).open) byId(id).close();
    isClockOutWarned = false;
    waitingToDraw = null;
    message = NO_MESSAGE;
    screens.drawTheme(state.themeId);
    if (phase !== 'lobby') {
      tellScreens();
      screens.drawTeamLook();
      screens.createAllLimitLists();
    }
    ({ lobby: enterLobby, introduction: enterIntroduction, board: enterBoard, review: enterReview, comparison: enterComparison }[phase])(known);
    drawAround();
  }

  // A moment to step back before the review. The board stays until nobody can see it. (BR41.6)
  function pauseAfterRound() {
    const { title, text } = words.describeRoundOver(state);
    byId('round-over').replaceChildren(createElement('strong', { text: title }), createElement('span', { text: `${text}\u2026` }));
    byId('round-over').hidden = false;
    [reviewFrom, roundOverUntil] = [Date.now() + BOARD_FADES_FOR, Date.now() + ROUND_OVER_FOR];
    drawAround();
    announce(`${title}. ${text}.`);
  }

  function endPause() {
    [reviewFrom, roundOverUntil] = [null, null];
    byId('round-over').hidden = true;
  }

  // What is around the screens.
  function drawAround() {
    drawWatchers();
    drawFacilitatorBar();
    drawStrip();
    drawAlert();
  }

  // The names are one click away during a game. (FR43.4)
  function drawWatchers() {
    const names = words.describeWatchers(state.watchers);
    setOptionalText('lobby-watchers', names);
    byId('watchers').hidden = state.phase === 'lobby' || !names;
    byId('watcher-count').textContent = `${state.watchers.length} watching`;
    byId('watcher-names').textContent = names.replace('Watching: ', '');
  }

  // ---- The lobby (FR43) ----

  function enterLobby() {
    draft = { character: null, isChanging: false };
    byId('join-name').value = '';
    drawLobby();
    screens.showScreen('lobby-screen');
    screens.focusTitle('lobby-title');
  }

  // What to say above the box, and what this visitor can do. (BR36.4, BR36.9)
  function describeOwnPlace() {
    const isFull = state.people.length === engine.TEAM_SIZES.at(-1);
    if (isPlayer()) {
      return draft.isChanging
        ? { text: '', canFillIn: true }
        : { text: 'You have joined. The game starts when the facilitator is ready.', canChange: true };
    }
    if (state.you.isRemoved) return { text: whyNot('removed') };
    if (isFull) return { text: whyNot('full') };
    if (state.you.isWatching) return { text: 'You are watching.', canJoinAfterAll: true };
    return { text: '', canFillIn: true };
  }

  function drawLobby() {
    const isLeader = isFacilitator();
    const { text, canFillIn, canChange, canJoinAfterAll } = isLeader ? { text: '' } : describeOwnPlace();
    screens.drawTheme(state.themeId);
    drawChosenTheme(state.themeId);
    drawThemeForAll(isLeader);
    hide({
      'lobby-themes': !isLeader, invite: !isLeader, 'lobby-buttons': !isLeader,
      'join-part': !canFillIn, 'just-watch': isPlayer(),
      'own-buttons': !canChange && !canJoinAfterAll, 'change-me': !canChange, 'leave-game': !canChange, 'join-after-all': !canJoinAfterAll,
    });
    byId('lobby-title').textContent = isLeader ? 'Invite the players' : 'Join the game';
    byId('game-link').value = isLeader ? describeLink() : '';
    byId('lobby-state').textContent = text;
    byId('join-game').textContent = isPlayer() ? 'Save' : 'Join';
    byId('lobby-count').textContent = words.describeCount(state);
    keepFocus(() => byId('joined').replaceChildren(...createJoined(isLeader)));
    const hasTooFew = state.people.length < engine.TEAM_SIZES[0];
    byId('start-online').disabled = hasTooFew;
    byId('start-reason').textContent = isLeader && hasTooFew ? whyNot('too-few') : ''; // (BR36.5)
    drawJoinFace();
  }

  function characterOf(number) {
    return themes.findTheme(state.themeId).characters[number - 1];
  }

  // Who cannot pick the theme still sees which one it is. (FR43.5)
  function drawThemeForAll(isLeader) {
    const { label, face } = themes.findTheme(state.themeId);
    byId('lobby-theme').hidden = isLeader;
    byId('lobby-theme').replaceChildren(screens.createDrawing(characterOf(face).drawing, 'happy', 'face-joined'), createElement('span', { text: `Theme: ${label}` }));
  }

  // Everyone who joined, and a place for the next one. (FR43.4)
  function createJoined(isLeader) {
    const people = state.people.map(({ placeId, name, characterNumber, isConnected }) => {
      const status = isConnected ? 'Has joined' : 'No connection';
      return createElement('li', { className: 'joined-person', testId: `joined-${placeId}` }, [
        screens.createDrawing(characterOf(characterNumber).drawing, 'happy', 'face-joined'),
        createElement('span', { className: 'joined-words' }, [
          createElement('span', { className: 'joined-name', text: name }),
          !(isLeader && isConnected) && createElement('span', { className: 'joined-state', text: status }),
        ]),
        isLeader && createElement('button', {
          className: 'joined-remove', text: '\u2715', testId: `remove-${placeId}`, label: `Remove ${name}`, onClick: () => askToConfirm('remove', placeId, name),
        }),
      ]);
    });
    const hasRoom = people.length < engine.TEAM_SIZES.at(-1);
    return hasRoom ? [...people, createElement('li', { className: 'joined-person joined-free', text: 'Free place' })] : people;
  }

  // The character that they picked, or one by chance that nobody has. It stays for as long as it is free. (BR36.7)
  function findDraftCharacter() {
    if (draft.character) return draft.character;
    const taken = state.people.map(({ characterNumber }) => characterNumber);
    const free = themes.findTheme(state.themeId).characters.map((_, index) => index + 1).filter((number) => !taken.includes(number));
    if (free.length > 0 && !free.includes(suggested)) suggested = free[Math.floor(Math.random() * free.length)];
    return suggested || 1;
  }

  // The ready-made name stands in the empty box, in grey. (FR43.2)
  function drawJoinFace() {
    const character = characterOf(findDraftCharacter());
    byId('join-name').placeholder = character.name;
    byId('join-face').replaceChildren(screens.createDrawing(character.drawing, 'happy', 'face-setup'));
    byId('join-face').setAttribute('aria-label', view.describeFaceButton(byId('join-name').value.trim() || character.name, character));
  }

  function pickCharacter() {
    const own = findDraftCharacter();
    screens.openCharacterWindow({
      theme: state.themeId,
      own,
      name: byId('join-name').value.trim() || characterOf(own).name,
      onChoose: (number) => {
        draft.character = number;
        drawJoinFace();
      },
      onClose: () => byId('join-face').focus(),
    });
  }

  function joinGame() {
    const name = byId('join-name').value;
    if (isPlayer()) link.send('change-me', { name, character: findDraftCharacter() });
    else link.send('join', { name, character: findDraftCharacter() });
    watchName = null;
    draft.isChanging = false;
    drawLobby();
    screens.focusTitle('lobby-title');
  }

  function changeMe() {
    const { name, isTyped, characterNumber } = findMe();
    draft = { ...draft, isChanging: true, character: characterNumber };
    byId('join-name').value = isTyped ? name : '';
    drawLobby();
    byId('join-name').focus();
  }

  function leavePlace() {
    draft.character = null;
    link.send('leave');
  }

  function watchOnly(isWatching) {
    const name = byId('join-name').value;
    watchName = isWatching ? name : null;
    link.send('watch', { isWatching, name });
    screens.focusTitle('lobby-title');
  }

  // ---- The link ----

  function describeLink() {
    const { origin, pathname } = window.location;
    return `${origin}${pathname}#${gameId}`;
  }

  // Not every browser lets a page copy something. Then it is selected, to copy it with the keyboard. (BR36.1)
  async function copyLink(button) {
    try {
      await window.navigator.clipboard.writeText(describeLink());
      restoreCopyButton();
      copyButton = { button, until: Date.now() + COPIED_FOR };
      button.textContent = 'Copied';
      byId('copy-help').textContent = '';
    } catch {
      if (state.phase !== 'lobby') {
        window.prompt('Copy this link with the keyboard:', describeLink());
        return;
      }
      byId('game-link').focus();
      byId('game-link').select();
      byId('copy-help').textContent = 'Press Ctrl+C, or Cmd+C on a Mac, to copy the link.';
    }
  }

  function restoreCopyButton() {
    if (copyButton) copyButton.button.textContent = 'Copy the link';
    copyButton = null;
  }

  // ---- The introduction (FR47.1, FR47.2, FR47.4) ----

  function enterIntroduction() {
    screens.showIntroduction();
    const isLeader = isFacilitator();
    if (isLeader) screens.fillChoices(state.limitsAndGuess); // What was filled in before the page was opened again.
    else for (const id of ['choose-limits', 'make-guess']) byId(id).hidden = true;
    byId('start-round').hidden = !isLeader;
    byId('intro-wait').hidden = isLeader;
    byId('intro-message').textContent = '';
    drawChoices();
  }

  // What the facilitator filled in so far, for everyone else. (BR41.2)
  function drawChoices() {
    const game = words.toGame(state);
    const { limits, guess } = state.limitsAndGuess;
    const parts = [engine.needsLimits(game) && words.describeLimitsSoFar(limits), engine.needsGuess(game) && words.describeGuessSoFar(guess)];
    setOptionalText('choices-so-far', !isFacilitator() && parts.filter(Boolean).join(' '));
  }

  function changeChoices(kind) {
    if (!isInGame() || !isFacilitator() || state.phase !== 'introduction') return;
    const { limits, guess } = screens.readChoices();
    byId('intro-message').textContent = '';
    if (kind === 'limits') link.send('limits', { limits });
    else if (guess) link.send('guess', { guess });
  }

  // ---- The board (FR44) ----

  function enterBoard(known) {
    screens.closeStacks();
    awayNotice = null;
    message = say(describeArrival(known));
    noticeAway();
    drawBoard();
    if (known) showNewDay(); // Not for someone who opens the page in the middle of a day.
    byId('board').scrollTop = 0;
    screens.focusTitle('board-title');
  }

  const say = (text) => ({ ...NO_MESSAGE, text });

  // The news of the day for whoever comes in, and for a watcher first that they are one. (BR36.10)
  function describeArrival(known) {
    if (state.you.isRemoved && !(known && known.you.isRemoved)) return whyNot('removed');
    if (state.you.role !== 'watcher') return words.describeDay(state);
    return known ? `You are watching. ${words.describeDay(state)}` : 'You are watching. The game has already started.';
  }

  // Something changed on the board. "states" is null when the whole state came again.
  function changeBoard(known, states) {
    const isNewDay = known.game.day !== state.game.day;
    const news = states ? words.describeNews({ before: known, states }) : (isNewDay && words.describeDay(state));
    if (isNewDay) isClockOutWarned = false;
    if (state.you.isRemoved && !known.you.isRemoved) message = say(whyNot('removed'));
    else if (news) message = say(news);
    noticeAway();
    if (isNewDay) showNewDay();
    else showDayOver(known);
    const isTakenByOther = Boolean(states) && states.some(({ latest, revision }) => (
      latest && latest.revision === revision && latest.type === 'take' && latest.personId !== state.you.personId
    ));
    drawBoardSoon({ isNewDay, isTakenByOther });
  }

  // Large over the board, so that nobody misses it. The message bar says the same to screen readers. (FR44.5)
  function showNewDay() {
    showBanner(words.describeNewDay(state));
  }

  function showBanner(banner) {
    screens.showBanner(banner);
    bannerUntil = Date.now() + BANNER_FOR;
  }

  // In the flow of clicking and dragging nobody reads the message bar. "known" is null after a refusal. (BR37.10)
  function showDayOver(known) {
    const banner = words.describeDayOver(known, state);
    if (!banner) return;
    showBanner(banner);
    announce(`${banner.title}. ${banner.text}.`);
  }

  // The facilitator hears it once for each time that it changes. News of the next day replaces it. (FR45.3, FR45.8)
  function noticeAway() {
    if (!isFacilitator()) return;
    const text = words.describeAway(state);
    if (text === awayNotice) return;
    if (text) message = { ...say(text), isNotice: true };
    else if (message.isNotice) message = say(words.describeDay(state));
    awayNotice = text;
  }

  // Drawing replaces every card. In the middle of a click or a drag that would lose it, so it waits until then.
  function drawBoardSoon(how) {
    const { isNewDay, isTakenByOther } = waitingToDraw || {};
    waitingToDraw = { isNewDay: how.isNewDay || isNewDay, isTakenByOther: how.isTakenByOther || isTakenByOther };
    if (!isPointerDown && !isDragging) drawWaiting();
  }

  function drawWaiting() {
    if (!waitingToDraw || !isOnBoard()) return;
    const { isNewDay, isTakenByOther } = waitingToDraw;
    waitingToDraw = null;
    const coins = isNewDay ? screens.findCoinPlaces() : null;
    const cards = isTakenByOther ? screens.findCardPlaces() : null;
    drawBoard();
    if (coins) screens.dropCoins(coins); // (BR37.8)
    if (cards) screens.slideCards(cards, SLIDE);
  }

  // The focus stays where it is. When its card is gone, it goes to the message bar.
  function drawBoard() {
    shownDay = state.game.day;
    message = { ...message, more: words.describeStatus(state) };
    const hadFocus = Boolean(document.activeElement.dataset.testid) && !byId('board-screen').hidden;
    tellScreens();
    screens.showBoard();
    if (hadFocus && document.activeElement === document.body) byId('message').focus();
    byId('message').classList.toggle('message-notice', Boolean(message.isNotice));
    drawPending();
  }

  // Until the answer comes, the board takes no other move. A button that is switched off would lose the focus, so
  // they only look like it. (BR40.1)
  function drawPending() {
    byId('board').classList.toggle('board-waiting', pending !== null);
    document.body.classList.toggle('no-connection', link !== null && !isConnected());
  }

  // Nothing is shown as done until the service says so. (FR46.1)
  function move(kind, details, cardId) {
    if (pending !== null || !isPlayer()) return;
    if (kind !== 'clock-out') isClockOutWarned = false;
    sendMove(kind, details, cardId);
  }

  function sendMove(kind, details, cardId = null) {
    const number = link.send(kind, { ...details, ...moment() });
    pending = number === null ? null : { number, cardId };
    drawPending();
  }

  // The first click says what would be lost, and the second goes ahead. (BR37.5)
  function clockOut(event) {
    if (pending !== null || !isConnected() || (isClockOutWarned && event.detail > 1)) return; // Half of a double-click is not a decision.
    const loss = words.describeLoss(state);
    if (loss && !isClockOutWarned) {
      isClockOutWarned = true;
      message = { ...say(loss), isRefusal: true };
      drawBoard();
      return;
    }
    move('clock-out');
  }

  function describeActions() {
    const actions = { pass: null, endDay: null, canSimulate: false, canLeave: false };
    if (!isPlayer()) return actions;
    const { passed, capacityLeft } = state.game.personDays[state.you.personId];
    return { ...actions, pass: { text: isClockOutWarned ? 'Clock out anyway' : 'Clock out', isOff: passed || capacityLeft === 0 } };
  }

  // ---- "Your move" (FR45.2) ----

  function drawAlert() {
    const isRunning = isOnBoard() && isPlayer() && isConnected() && state.yourClock !== null;
    const alert = isRunning ? words.describeAlert(findMe().name, (link.serviceTime() - state.yourClock) / SECOND) : null;
    const before = byId('your-move');
    if (alert && before.hidden) announce(alert.text);
    if (alert && alert.isCountdown && before.dataset.isCountdown !== 'true') announce('The computer takes over in 10 seconds.');
    before.dataset.isCountdown = String(Boolean(alert && alert.isCountdown));
    if (!alert && !before.hidden) announce('');
    setOptionalText('your-move', alert && alert.text);
    document.title = alert ? 'Your move!' : TITLE;
  }

  // Whoever is away is back with the first thing that they do on the page. A mouse moves many times before the answer
  // comes, so it is said once. (FR45.6, NFR85.1)
  function noticeSomeone() {
    if (isInGame() && comingBack === null && isPlayer() && findMe().isAway) comingBack = link.send('here');
  }

  // For screen readers, each text once. (NFR90.2)
  function announce(text) {
    byId('online-news').textContent = text;
  }

  // ---- The review (FR47.5, FR47.6) ----

  function enterReview() {
    byId('timer-news').textContent = '';
    secondsShown = 0;
    screens.showReview();
    if (state.isRevealed) screens.showReviewResults();
    drawReviewButtons();
    drawTimer();
  }

  function revealResults() {
    tellScreens();
    screens.showReviewResults();
    drawReviewButtons();
  }

  function drawReviewButtons() {
    const isLeader = isFacilitator();
    hide({ 'show-results': !isLeader || state.isRevealed, 'leave-review': !isLeader });
    setOptionalText('review-wait', !isLeader && (state.isRevealed ? 'The facilitator moves on.' : 'The facilitator shows the results.'));
  }

  // Everyone sees the time, and only the facilitator has the buttons. (BR41.4)
  function drawTimer() {
    const now = link.serviceTime();
    const timer = timers.check(state.timer, now);
    const before = secondsShown;
    secondsShown = timers.secondsLeft(timer, now);
    screens.drawTimer(timer, secondsShown);
    const news = timers.findNews(before, secondsShown);
    if (news) screens.announceTimer(news, timer.minutes);
    if (!isFacilitator()) for (const id of ['timer-minutes', 'timer-main', 'timer-reset']) byId(id).hidden = true;
  }

  // ---- The comparison (FR47.7, FR48) ----

  function enterComparison() {
    screens.showComparison();
    hide({ 'results-keep': !isFacilitator(), 'results-shared': isFacilitator() });
  }

  // With who played, but for those who were removed.
  function describeResults() {
    const game = words.toGame(state);
    const people = state.people.filter(({ isRemoved }) => !isRemoved).map(({ name, personId, characterNumber }) => (
      { name, role: view.describeRole(game.team.find(({ id }) => id === personId)), drawing: characterOf(characterNumber).drawing }
    ));
    return [game, new Date(), { themeId: state.themeId, people }];
  }

  // The sheet is in the page only while it prints. (BR43.1)
  function printResults() {
    const drawingKind = byId('chart-patterns').namespaceURI;
    const trees = [['style', {}, [sheet.STYLE]], sheet.describeContent(...describeResults())];
    byId('print-sheet').replaceChildren(...trees.map((tree) => sheet.toElement(tree, document, drawingKind)));
    document.body.classList.add('prints-sheet');
    window.print();
  }

  function finishPrinting() {
    document.body.classList.remove('prints-sheet');
    byId('print-sheet').replaceChildren();
  }

  function saveResults() {
    const results = describeResults();
    const address = window.URL.createObjectURL(new window.Blob([sheet.toHtml(sheet.describeSheet(...results))], { type: 'text/html' }));
    const file = createElement('a');
    file.href = address;
    file.download = sheet.fileName(results[1]);
    file.click();
    setTimeout(() => window.URL.revokeObjectURL(address), SECOND);
  }

  // ---- The facilitator's bar (FR43.7, FR44.6, FR45.7, FR49) ----

  function drawFacilitatorBar() {
    const isShown = isFacilitator() && state.phase !== 'lobby';
    byId('facilitator-bar').hidden = !isShown;
    if (!isShown) return;
    const isBoard = state.phase === 'board';
    hide({
      'lead-end-day': !isBoard,
      'lead-clocks': !isBoard,
      'lead-limits': !isBoard || !engine.canChangeLimits(words.toGame(state).round), // (FR47.3)
      'lead-remove': state.people.every(({ isRemoved }) => isRemoved),
    });
    byId('lead-clocks').textContent = state.pausedBecause === 'facilitator' ? 'Start the clocks' : 'Pause the clocks';
  }

  // A second click while the first has no answer yet, or a double-click, ends one day only. (BR37.3)
  function endDay(event) {
    if (pending !== null || event.detail > 1) return;
    sendMove('end-day');
  }

  function changeLimits(limits) {
    if (!engine.areSameLimits(limits, words.toGame(state).round.policy.limits)) link.send('change-limits', { limits, ...moment() });
  }

  function leaveLimitsWindow() {
    byId(byId('lead-limits').hidden ? 'lead-end-day' : 'lead-limits').focus();
  }

  function chooseWhoToRemove() {
    byId('remove-names').replaceChildren(...state.people.filter(({ isRemoved }) => !isRemoved).map(({ placeId, name }) => createElement('button', {
      className: 'button',
      text: name,
      testId: `remove-name-${placeId}`,
      onClick: () => {
        byId('remove-window').close();
        askToConfirm('remove', placeId, name);
      },
    })));
    byId('remove-window').showModal();
  }

  // Before something that cannot be undone. (BR36.9, BR43.3, BR44.1, BR44.2)
  let confirmed = null; // What "yes" does.

  function askToConfirm(kind, placeId, name) {
    const { text, yes, canSave } = words.describeConfirmation(kind, state, name);
    confirmed = () => link.send(kind, kind === 'remove' ? { place: placeId } : {});
    byId('confirm-text').textContent = text;
    byId('confirm-yes').textContent = yes;
    byId('confirm-save').hidden = !canSave;
    byId('confirm-window').showModal();
    byId('confirm-no').focus(); // The safe one.
  }

  function confirm() {
    byId('confirm-window').close();
    confirmed();
  }

  // ---- The connection messages (FR46) ----

  function describeStrip() {
    const now = Date.now();
    if (connection.kind === 'opening') return { text: 'Opening the game...' };
    if (!isConnected()) {
      const strip = words.describeConnection(connection, now, (now - lostAt) / SECOND);
      if (state !== null || strip.button) return strip;
      const text = connection.kind === 'lost' ? words.describeNoGame({ reason: 'no-answer' }, now) : strip.text;
      return { text, button: { text: 'To the first page', does: 'leave' } }; // There is no screen to go on with. (BR35.4)
    }
    if (state && state.pausedBecause === 'facilitator-gone' && !isFacilitator()) {
      return { text: 'Waiting for the facilitator to come back. The game goes on by itself.' }; // (BR40.6)
    }
    return notice && notice.until > now ? notice : null;
  }

  function drawStrip() {
    const strip = describeStrip();
    const button = strip && strip.button;
    const isWaiting = Boolean(strip) && isConnected() && !notice;
    if (isWaiting && byId('connection').hidden) announce(strip.text);
    byId('connection').hidden = !strip;
    byId('connection-text').textContent = strip ? strip.text : '';
    setOptionalText('connection-button', button && button.text);
  }

  function pressStripButton() {
    const { does } = describeStrip().button;
    if (does === 'leave') leave();
    else if (does === 'reload') window.location.reload();
    else {
      connection = { kind: 'opening' };
      drawStrip();
      link.open(gameId); // (BR40.7)
    }
  }

  // ---- Time that passes ----

  function tick() {
    if (copyButton && Date.now() >= copyButton.until) restoreCopyButton();
    if (notice && Date.now() >= notice.until) notice = null;
    drawStrip();
    if (Date.now() >= bannerUntil) byId('new-day').hidden = true;
    if (state === null) return;
    if (reviewFrom !== null && Date.now() >= reviewFrom) {
      reviewFrom = null;
      enterPhase(state);
    }
    if (roundOverUntil !== null && Date.now() >= roundOverUntil) endPause();
    drawAlert();
    if (state.phase === 'review' && state.timer.state === 'running') drawTimer();
  }

  // ---- Opening and leaving ----

  const isInGame = () => link !== null && state !== null;

  const HOST = {
    hasNewGame: false,
    hasLimitsButton: false, // That button is in the bar of the facilitator.
    describeActions,
    describePerson: (id) => words.describeDoing(state, id),
    work: (card) => move('work', { card }, card),
    drop: (card, column) => move('take', { card, column }, card),
    pass: clockOut,
    startRound: () => link.send('start-round', { phase: 'introduction', round: state.roundNumber }),
    changeLimits,
    leaveLimitsWindow,
    chooseMinutes: (action) => link.send('timer', { action }),
    pressTimer: () => link.send('timer', { action: state.timer.state === 'running' ? 'pause' : 'start' }),
    resetTimer: () => link.send('timer', { action: 'reset' }),
    showResults: () => link.send('show-results', { round: state.roundNumber }),
    leaveReview: () => link.send('go-on', { phase: 'review', round: state.roundNumber }),
  };

  function open(newLink, id, whenLeft) {
    connection = { kind: 'opening' };
    [link, gameId, onLeave, state, pending, notice, message] = [newLink, id, whenLeft, null, null, null, NO_MESSAGE];
    [suggested, watchName] = [0, null];
    screens.useHost(HOST);
    listen();
    hide({ 'first-page': true, 'setup-screen': true, 'how-to-play': true, 'how-to-play-online': false, 'play-again': true });
    byId('people').setAttribute('aria-label', 'The team');
    drawStrip();
    if (ticking === null) ticking = setInterval(tick, TICK);
    link.open(gameId);
  }

  // Everything is put back for the local game.
  function leave(text = '') {
    link.leave();
    endPause();
    clearInterval(ticking);
    restoreCopyButton();
    [link, state, ticking, pending, notice, waitingToDraw] = [null, null, null, null, null, null];
    hide({
      'how-to-play-online': true, 'facilitator-bar': true, connection: true, 'your-move': true, 'intro-wait': true, 'choices-so-far': true,
      'review-wait': true, watchers: true, 'new-day': true, 'results-keep': true, 'results-shared': true,
      'how-to-play': false, 'play-again': false, 'start-round': false, 'leave-review': false, 'timer-minutes': false,
    });
    byId('people').setAttribute('aria-label', 'Playing as');
    byId('message').classList.toggle('message-notice', false);
    screens.show({ message: NO_MESSAGE });
    drawPending();
    announce('');
    document.title = TITLE;
    onLeave(text);
  }

  // For the whole page, and only once there is an online game.
  function listen() {
    if (isListening) return;
    isListening = true;
    const release = () => {
      isPointerDown = false;
      setTimeout(() => { if (isInGame() && !isPointerDown && !isDragging) drawWaiting(); }, 0); // After the click itself.
    };
    document.addEventListener('pointerdown', () => {
      isPointerDown = true;
      noticeSomeone();
    }, true);
    for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, release, true);
    document.addEventListener('dragstart', () => { isDragging = true; }, true);
    document.addEventListener('dragend', () => {
      isDragging = false;
      release();
    }, true);
    for (const type of ['keydown', 'pointermove', 'wheel']) document.addEventListener(type, noticeSomeone, { capture: true, passive: true });
    window.addEventListener('afterprint', finishPrinting);
  }

  const drawChosenTheme = screens.createThemeButtons('lobby-themes', 'online-theme-', (theme) => link.send('theme', { theme }));

  // The focus stays on a button that was drawn again.
  function keepFocus(run) {
    const { testid } = document.activeElement.dataset;
    run();
    screens.restoreFocus(testid);
  }

  const CLICKS = {
    'join-face': pickCharacter,
    'join-game': joinGame,
    'just-watch': () => watchOnly(true),
    'join-after-all': () => watchOnly(false),
    'change-me': changeMe,
    'leave-game': leavePlace,
    'start-online': () => link.send('start-game'),
    'close-lobby': () => askToConfirm('close'),
    'lead-end-day': endDay,
    'lead-clocks': () => link.send(byId('lead-clocks').textContent === 'Start the clocks' ? 'start-clocks' : 'pause'),
    'lead-limits': () => screens.openLimitsWindow(),
    'lead-remove': chooseWhoToRemove,
    'lead-start-over': () => askToConfirm('start-over'),
    'lead-close': () => askToConfirm('close'),
    'confirm-yes': confirm,
  };
  const CLICKS_ALWAYS = {
    'copy-link': () => copyLink(byId('copy-link')),
    'lead-copy': () => copyLink(byId('lead-copy')),
    'cancel-remove': () => byId('remove-window').close(),
    'confirm-save': saveResults,
    'confirm-no': () => byId('confirm-window').close(),
    'print-results': printResults,
    'save-results': saveResults,
    'connection-button': pressStripButton,
  };
  // Without a connection there is nobody to ask. (BR40.3)
  const ifConnected = ([id, run]) => [id, (event) => { if (isConnected()) run(event); }];
  screens.listenToClicks({ ...Object.fromEntries(Object.entries(CLICKS).map(ifConnected)), ...CLICKS_ALWAYS });

  byId('intro-limits').addEventListener('change', () => changeChoices('limits'));
  byId('make-guess').addEventListener('change', () => changeChoices('guess'));
  byId('join-name').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing && isConnected()) joinGame();
  });

  window.BoardGameOnlinePage = { open, change, refuse, connect };
})();
