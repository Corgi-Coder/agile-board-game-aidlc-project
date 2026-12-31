// The game on one computer: the start screen, the moves and the simulation. It needs no network and stores nothing.
// screens.js draws the game and reports what was clicked. The rules live in engine.js, the words in view.js, the
// timer in timer.js and the characters in themes.js.
// All text goes in through textContent, never as HTML.
(function () {
  'use strict';

  const engine = window.BoardGameEngine;
  const view = window.BoardGameView;
  const timers = window.BoardGameTimer;
  const themes = window.BoardGameThemes;
  const screens = window.BoardGameScreens;
  const { byId, createElement, createOption, setOptionalText } = screens;

  const CLOCK_STEP = 250; // How often the timer is drawn, in milliseconds. It counts by the clock. (FR36.1)

  let cast = themes.createCast(); // The theme, and who has which character and name. It stays for the next game. (FR39.5)
  let game = null; // Null until the first team is set up. (FR33.1)
  let playingAs = null;
  let message = { text: '', options: [], cardIds: [] };
  let simulationTimer = null; // Set only while the simulation is on. (FR3.11)
  let action = null; // What the simulation just did, while it is on. (FR3.12)
  let isNewsBreak = false; // While the simulation waits so that the news can be read. (FR22.3, FR22.4)
  // Where "Back to the game" goes, the button that was pressed there, and how far the board was scrolled. (FR33.7)
  let screenBeforeSetup = null;
  let timer = timers.createTimer(); // For the discussion in a review. (FR36)
  let secondsShown = 0; // What it showed last.
  let clockTimer = null; // Set only while it runs.

  // ---- Setting up the team (FR33) ----

  function createTeamSizes() {
    byId('team-size').append(...engine.TEAM_SIZES.map((size) => createOption(String(size), String(size))));
  }

  // For each of the 12 places a face, a labelled box and the full form of the name. They are made once, so that
  // every name stays when the number changes. (FR33.3, FR33.5, FR40.3, FR40.7)
  function createPlaces() {
    const made = cast.names.map((_, place) => {
      const face = createElement('button', { className: 'person-face', testId: `person-face-${place + 1}`, onClick: () => openCharacterWindow(place) });
      const box = createElement('input', { testId: `person-name-${place + 1}` });
      Object.assign(box, { type: 'text', id: `person-name-${place + 1}`, maxLength: engine.LONGEST_NAME });
      box.setAttribute('autocomplete', 'off');
      box.setAttribute('spellcheck', 'false');
      // Only here it is decided whether the name was typed. The box is tidied when it is left. (FR40.5, FR40.8)
      box.addEventListener('input', () => {
        cast = themes.typeName(cast, place, engine.tidyName(box.value, place, themes.characterAt(cast, place).name));
        drawCharacter(place);
      });
      box.addEventListener('blur', () => { box.value = cast.names[place]; });
      box.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' || event.isComposing) return;
        event.preventDefault(); // Otherwise it also presses the button that gets the focus.
        if (game) goBackToGame(); // The safe thing: a slip never ends a game. (FR33.7)
        else startNewGame();
      });
      const label = createElement('label');
      label.htmlFor = box.id;
      const fullForm = createElement('span', { className: 'full-form' });
      return { face, box, label, fullForm, field: createElement('div', { className: 'team-name' }, [face, label, box, fullForm]) };
    });
    byId('team-names').append(...made.map(({ field }) => field));
    return made;
  }

  // The theme with its outlines, and the characters and names of all 12 places. (FR39.3, FR41.9)
  function drawCast() {
    screens.drawTheme(cast.theme);
    drawChosenTheme(cast.theme);
    places.forEach(({ box }, place) => {
      box.value = cast.names[place];
      drawCharacter(place);
    });
    byId('character-news').textContent = ''; // It may no longer be true.
  }

  // Someone's face and full form. The box is left alone, because they may be typing in it. (FR40.3, FR40.7)
  function drawCharacter(place) {
    const { face, fullForm } = places[place];
    const character = themes.characterAt(cast, place);
    face.replaceChildren(screens.createDrawing(character.drawing, 'happy', 'face-setup'));
    face.setAttribute('aria-label', view.describeFaceButton(cast.names[place], character));
    fullForm.textContent = themes.fullFormAt(cast, place) || '';
  }

  // The focus starts on the character that they have. (FR40.3)
  function openCharacterWindow(place) {
    screens.openCharacterWindow({
      theme: cast.theme,
      own: cast.characters[place],
      name: cast.names[place],
      onChoose: (number) => giveCharacter(place, number),
      onClose: () => places[place].face.focus(), // Also after Escape. (NFR74)
    });
  }

  // (FR40.3, NFR74)
  function giveCharacter(place, number) {
    const before = cast;
    cast = themes.chooseCharacter(cast, place, number);
    if (cast === before) return;
    drawCast();
    byId('character-news').textContent = view.describeNewCharacter(
      place, cast.names[place], themes.characterAt(cast, place), themes.fullFormAt(cast, place),
    );
  }

  function chosenSize() {
    return Number(byId('team-size').value);
  }

  // As many places as there are people, each with its role. (FR33.2, FR33.5)
  function drawSetup(size) {
    const { labels, startText, backNote } = view.describeSetup(size, game);
    byId('team-size').value = String(size);
    places.forEach(({ field, label }, place) => {
      field.hidden = place >= size;
      if (place < size) label.textContent = labels[place];
    });
    byId('back-to-game').hidden = !game;
    byId('start-game').textContent = startText;
    byId('start-game').classList.toggle('button-main', !game); // During a game, going back stands out.
    setOptionalText('setup-note', backNote);
  }

  // With the last team, or at first with four people. (FR33.1, FR33.3, FR33.6, FR39.5)
  function showSetup() {
    drawSetup(game ? game.team.length : engine.TEAM.length);
    drawCast();
    showScreen('setup-screen');
    screens.focusTitle('setup-title');
  }

  // The game waits, just as it is, but for the simulation. (FR33.7)
  function openSetup(openedBy) {
    stopSimulation();
    screenBeforeSetup = { id: screens.findShownScreen(), openedBy, scrollTop: byId('board').scrollTop, theme: cast.theme };
    showSetup();
  }

  // Only the names of the people in the game count, and another number is ignored. Nothing else changes, but for
  // the message on the board, which may still have an old name. Only the board has faces and names, so no other
  // screen is drawn again, and what was opened or tried there stays. (FR33.7, FR39.4)
  function goBackToGame() {
    const isCorrected = game.team.some(({ name }, place) => cast.typed[place] && cast.names[place] !== name);
    const { isChanged } = engine.correctNames(game.team, cast.names);
    const { id, openedBy, scrollTop, theme } = screenBeforeSetup;
    if (id !== 'board-screen') showScreen(id);
    else if (isChanged) say(cast.theme !== theme && !isCorrected ? view.THEME_CHANGED : view.NAMES_CORRECTED);
    else showBoard();
    byId('board').scrollTop = scrollTop; // A browser forgets it for a screen that is hidden.
    byId(openedBy).focus();
  }

  // ---- Showing the game ----

  // Hands over everything that can be seen, just before it is drawn.
  function tellScreens() {
    screens.show({ game, cast, playingAs, message, action, isSimulating: isSimulating(), isNewsBreak });
  }

  function showScreen(id) {
    tellScreens();
    screens.showScreen(id);
  }

  function showBoard() {
    byId('new-day').hidden = true;
    tellScreens();
    screens.showBoard();
    drawSimulation();
  }

  // The buttons of the board. (FR3.7, FR3.9, FR3.11, FR9.1)
  function describeActions() {
    const isOver = engine.isRoundOver(game.round);
    const { name } = engine.findPerson(game.round, playingAs);
    return {
      pass: isOver ? null : { text: `Pass for ${name}`, isOff: !engine.canPass(game.round, playingAs) },
      endDay: isOver ? null : (message.isEndDayWarning ? 'End day anyway' : 'End day'),
      canSimulate: !isOver,
      canLeave: isOver,
    };
  }

  // ---- The timer for the discussion (FR36) ----

  // Every change goes through here, and so does every moment that it runs. (FR36.1, FR36.3, FR36.5)
  function setTimer(next) {
    const now = Date.now();
    const secondsBefore = secondsShown;
    timer = timers.check(next, now);
    secondsShown = timers.secondsLeft(timer, now);
    screens.drawTimer(timer, secondsShown);
    const news = timers.findNews(secondsBefore, secondsShown);
    if (news) screens.announceTimer(news, timer.minutes);
    if (timer.state === 'running' && clockTimer === null) clockTimer = setInterval(() => setTimer(timer), CLOCK_STEP);
    if (timer.state !== 'running' && clockTimer !== null) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  }

  // "Start", "Pause" or "Continue". Only a start from ready is announced. (FR36.1, FR36.5)
  function pressTimer() {
    if (timer.state === 'running') {
      setTimer(timers.pause(timer, Date.now()));
      return;
    }
    if (timer.state === 'ready') screens.announceTimer('started', timer.minutes);
    setTimer(timers.start(timer, Date.now()));
  }

  // Ready again with the same minutes, also when the review is left or a new game starts. (FR36.1, FR36.4)
  function resetTimer() {
    byId('timer-news').textContent = ''; // So that the next start is announced again.
    setTimer(timers.reset(timer));
  }

  // ---- The simulation slider ----

  function isSimulating() {
    return simulationTimer !== null;
  }

  function drawSimulation() {
    const isOn = isSimulating();
    if (!isOn) byId('simulation').value = 0;
    drawSimulationSpeed();
    byId('simulation-controls').classList.toggle('simulation-on', isOn);
    byId('board').classList.toggle('simulating', isOn);
    byId('message').setAttribute('aria-live', isOn ? 'off' : 'polite'); // Too many messages to read aloud.
  }

  function chosenSpeed() {
    return view.SIMULATION_SPEEDS[Number(byId('simulation').value)];
  }

  function drawSimulationSpeed() {
    const text = isNewsBreak ? view.NEWS_BREAK : chosenSpeed().name;
    byId('simulation-speed').textContent = text;
    byId('simulation').setAttribute('aria-valuetext', text);
  }

  // ---- What the player does ----

  function playAs(personId, name) {
    stopSimulation();
    playingAs = personId;
    say(`You are playing as ${name}.`);
  }

  function showReview() {
    tellScreens();
    screens.showReview();
  }

  function say(text) {
    message = { text, options: [], cardIds: [] };
    showBoard();
  }

  // Shows the result of a move: what happened, or why it was refused. (FR5.3)
  function showMove(cardId, result, describeSuccess) {
    const { passed, capacityLeft } = game.round.personDays[playingAs];
    if (result.ok) {
      const isNew = capacityLeft === 0 && !passed && !result.mayGoBack; // That message says it already.
      say(describeSuccess() + (isNew ? ` ${engine.findPerson(game.round, playingAs).name} has no points left today.` : ''));
    } else {
      message = { ...view.describeRefusal(game.round, playingAs, cardId, result), isRefusal: true };
      showBoard();
    }
    const hasPassed = result.ok && passed; // A choice, so nothing large says it. (BR37.10)
    if ((passed || capacityLeft === 0) && !hasPassed && !engine.isRoundOver(game.round)) screens.showBanner(view.describeDayOver(game.round, playingAs, false));
  }

  function workOnCard(cardId) {
    stopSimulation();
    const result = engine.workOn(game.round, playingAs, cardId);
    showMove(cardId, result, () => view.describeWork(game.round, playingAs, cardId, result));
  }

  function dropCard(cardId, columnId) {
    const result = engine.takeCard(game.round, playingAs, cardId, columnId);
    showMove(cardId, result, () => view.describeTake(game.round, playingAs, cardId, columnId, result));
  }

  function passTurn() {
    stopSimulation();
    const result = engine.pass(game.round, playingAs);
    showMove(null, result, () => view.describePass(game.round, playingAs));
  }

  // Starts nothing while a limit or the guess is missing. (FR28.3, FR30.2)
  function startRound(choices) {
    const result = engine.startRound(game, choices);
    if (!result.ok) {
      screens.showMissing('intro-message', result, 'intro');
      return;
    }
    screens.closeStacks();
    say(view.describeDay(game));
    byId('board').scrollTop = 0; // A big board may still stand where the last round ended. (NFR65)
    byId('end-day').focus();
  }

  // ---- Changing the limits (FR29) ----

  // The same limits are refused, which leaves everything as "Cancel" does. (FR29.2, FR29.4)
  function changeLimits(limits) {
    const { ok } = engine.changeLimits(game.round, limits);
    if (ok) say(view.describeLimitChange(game.round));
  }

  // After "Cancel", Escape and a change alike.
  function leaveLimitsWindow() {
    byId(engine.canChangeLimits(game.round) ? 'change-limits' : 'end-day').focus();
  }

  // The first press warns when points would be lost, and the second goes ahead. Any other
  // action replaces the message and so withdraws the warning. (FR3.9)
  function mayEndDay(event) {
    if (message.isEndDayWarning) return !(event.detail > 1); // The second half of a double-click is not a decision.
    const warning = view.describeUnusedPoints(game.round);
    if (!warning) return true;
    message = { text: warning, options: [], cardIds: [], isEndDayWarning: true, isRefusal: true };
    showBoard();
    return false;
  }

  function endDay(event) {
    stopSimulation();
    if (mayEndDay(event)) goToNextDay();
  }

  function goToNextDay() {
    const places = screens.findCoinPlaces();
    const { untouched } = engine.endDayOfGame(game);
    isNewsBreak = isSimulating() && !chosenSpeed().skipsNewsBreak && Boolean(game.round.news); // (FR22.3, FR22.4)
    say(view.describeDay(game, untouched));
    screens.dropCoins(places);
    if (engine.isRoundOver(game.round)) byId('leave-board').focus();
  }

  // The simulation plays the same automatic turns as "End day", one action at a time. (FR3.11)
  // It starts when the slider is let go, so that the warning about unused points comes once.
  function startSimulation(event) {
    if (!isSimulating() && chosenSpeed().secondsPerAction !== null && mayEndDay(event)) simulateNextAction();
  }

  // While the slider moves: another speed counts from the next action, "Off" stops
  // at once, and "Fast" ends a news break at once. (FR22.3)
  function changeSimulationSpeed() {
    const { secondsPerAction, skipsNewsBreak } = chosenSpeed();
    if (secondsPerAction === null) stopSimulation();
    if (isNewsBreak && skipsNewsBreak) {
      clearTimeout(simulationTimer);
      simulateNextAction();
    }
    drawSimulationSpeed();
  }

  // Draws each action after the timer is set, so that the page already knows it is on.
  function simulateNextAction() {
    const milliseconds = 1000 * view.secondsPerStep(chosenSpeed().secondsPerAction, game.team); // (NFR70)
    simulationTimer = setTimeout(simulateNextAction, milliseconds);
    byId('board').style.setProperty('--action-time', `${milliseconds}ms`);
    isNewsBreak = false;
    const before = screens.findCardPlaces();
    action = engine.nextAutomaticAction(game.round);
    if (action) say(view.describeAction(game.round, action));
    else simulateNextDay(milliseconds);
    screens.slideCards(before, milliseconds * 0.6);
    if (engine.isRoundOver(game.round)) stopSimulation();
  }

  // On a day with news nobody acts until there was time to read it, except at Fast. (FR22.3, FR22.4)
  function simulateNextDay(milliseconds) {
    goToNextDay();
    if (!isNewsBreak) return;
    const wait = Math.max(milliseconds, view.NEWS_SECONDS * 1000);
    byId('message').style.setProperty('--wait', `${wait}ms`);
    clearTimeout(simulationTimer);
    simulationTimer = setTimeout(simulateNextAction, wait);
  }

  // Leaves the board as it is, because the player may be dragging a card on it.
  function stopSimulation() {
    if (!isSimulating()) return;
    clearTimeout(simulationTimer);
    simulationTimer = null;
    action = null;
    isNewsBreak = false;
    tellScreens();
    screens.drawPeople();
    screens.drawMessage();
    drawSimulation();
  }

  // On to the next round, or after the last one to the results. (FR9.1, FR36.4)
  function leaveReview() {
    resetTimer();
    const { ok } = engine.startNextRound(game);
    tellScreens();
    if (ok) screens.showIntroduction();
    else screens.showComparison();
  }

  // With the team on the setup screen. The game that was there ends. Randomness enters here and nowhere else.
  // (FR1.4, FR3.3, FR33.6)
  function startNewGame() {
    resetTimer();
    const team = engine.createTeam(chosenSize(), cast.names);
    game = engine.newGame(Math.floor(Math.random() * engine.SEED_COUNT), { team });
    [{ id: playingAs }] = game.team;
    tellScreens();
    screens.drawTeamLook();
    screens.createAllLimitLists();
    screens.showIntroduction();
  }

  const drawChosenTheme = screens.createThemeButtons('themes', 'theme-', (id) => {
    cast = themes.chooseTheme(cast, id);
    drawCast();
  });
  const places = createPlaces();
  createTeamSizes();
  byId('team-size').addEventListener('change', () => drawSetup(chosenSize()));
  screens.listenToClicks({
    'start-game': startNewGame,
    'back-to-game': goBackToGame,
    'new-game': () => openSetup('new-game'),
    'play-again': () => openSetup('play-again'),
  });
  byId('simulation').addEventListener('input', changeSimulationSpeed);
  byId('simulation').addEventListener('change', startSimulation);

  // Opens the start screen. "Back" is there only when there is something to go back to. (FR42.2)
  function start(goBack = null) {
    screens.useHost({
      hasNewGame: true,
      hasLimitsButton: true,
      describeActions,
      playAs,
      work: workOnCard,
      pickUp: stopSimulation,
      drop: dropCard,
      pass: passTurn,
      endDay,
      startRound,
      changeLimits,
      leaveLimitsWindow,
      leaveBoard: showReview,
      chooseMinutes: (minutes) => setTimer(timers.chooseMinutes(timer, minutes)),
      pressTimer,
      resetTimer,
      showResults: screens.showReviewResults,
      leaveReview,
    });
    byId('back-to-first').hidden = !goBack;
    if (goBack) byId('back-to-first').addEventListener('click', goBack);
    setTimer(timer);
    showSetup();
  }

  window.BoardGameLocalGame = { start };
})();
