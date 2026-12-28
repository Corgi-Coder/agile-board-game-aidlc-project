// Draws the page and handles drags and clicks. The rules live in engine.js, the
// words in view.js, the timer in timer.js, the characters in themes.js and their drawings in faces.js.
// The outlines behind the start screen are in outlines.js.
// All text goes in through textContent, never as HTML.
(function () {
  'use strict';

  const engine = window.BoardGameEngine;
  const view = window.BoardGameView;
  const timers = window.BoardGameTimer;
  const faces = window.BoardGameFaces;
  const outlines = window.BoardGameOutlines;
  const themes = window.BoardGameThemes;
  const SCREENS = ['setup-screen', 'intro-screen', 'board-screen', 'review-screen', 'results-screen'];
  const CHART = { height: 230, left: 24, right: 10, top: 24, bottom: 34 }; // The space around the bands.

  const STICKY_HEIGHT = 48; // The titles of the columns that stay on top of the board of a big team. (NFR65)
  const SMALL_COINS_PER_STACK = 3; // A stack loses more, but a shower of coins says no more. (FR37.4)
  const CLOCK_STEP = 250; // How often the timer is drawn, in milliseconds. It counts by the clock. (FR36.1)

  let cast = themes.createCast(); // The theme, and who has which character and name. It stays for the next game. (FR39.5)
  let placeOfWindow = null; // Whose character the window changes, counted from 0. (FR40.3)
  let game = null; // Null until the first team is set up. (FR33.1)
  let playingAs = null;
  let message = { text: '', options: [], cardIds: [] };
  let simulationTimer = null; // Set only while the simulation is on. (FR3.11)
  let action = null; // What the simulation just did, while it is on. (FR3.12)
  let isNewsBreak = false; // While the simulation waits so that the news can be read. (FR22.3, FR22.4)
  let tries = []; // The rows of "What if?", in the order in which they were tried. (FR31.6)
  // The typical figures of every set of limits played so far. They hold for any game with as many people. (FR31.3, FR34.8)
  const typicalPlayed = [];
  let limitLists = {}; // The lists of the introduction, the window and "What if?", made for each game. (FR34.5)
  // Where "Back to the game" goes, the button that was pressed there, and how far the board was scrolled. (FR33.7)
  let screenBeforeSetup = null;
  let timer = timers.createTimer(); // For the discussion in a review. (FR36)
  let secondsShown = 0; // What it showed last.
  let clockTimer = null; // Set only while it runs.
  const openStacks = new Set(); // Those that the player opened in this round. (FR37.5)
  let stackOfCard = new Map(); // The closed stack on the board that holds a card, for each card in one.

  function byId(id) {
    return document.getElementById(id);
  }

  function createElement(tag, { className, text, testId } = {}, children = []) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    if (testId) element.dataset.testid = testId;
    element.append(...children.filter(Boolean));
    return element;
  }

  // ---- Screens ----

  function showScreen(shownId) {
    for (const id of SCREENS) byId(id).hidden = id !== shownId;
    const isSetup = shownId === 'setup-screen'; // Which shows nothing of a game that is waiting.
    byId('new-game').hidden = isSetup;
    const progress = isSetup ? {} : view.describeProgress(game);
    const days = { 'board-screen': progress.day, 'review-screen': 'Round over' };
    byId('round-name').textContent = isSetup || shownId === 'results-screen' ? '' : progress.round;
    byId('day').textContent = days[shownId] || '';
    setOptionalText('day-loss', shownId === 'board-screen' && view.describeLosses(game.round).total); // (FR22.13)
    drawLimitsButton(shownId === 'board-screen');
    if (shownId !== 'board-screen') byId('falling-coins').replaceChildren(); // (FR22.13)
  }

  // Only while a round with limits is being played, and off after the change. (FR29.1, FR29.2)
  function drawLimitsButton(isOnBoard) {
    const button = isOnBoard ? view.describeLimitsButton(game.round) : null;
    setOptionalText('change-limits', button && button.text);
    byId('change-limits').disabled = Boolean(button) && button.isOff;
  }

  // A new screen starts at the top, with the focus on its title.
  function focusTitle(id) {
    byId(id).focus();
    window.scrollTo(0, 0);
  }

  // Text that some games or rounds do not have. Its element is hidden then.
  function setOptionalText(id, text) {
    byId(id).textContent = text || '';
    byId(id).hidden = !text;
  }

  // ---- Setting up the team (FR33) ----

  function createTeamSizes() {
    byId('team-size').append(...engine.TEAM_SIZES.map((size) => createOption(String(size), String(size))));
  }

  // One for each theme. They are made once, so that the focus stays on the one that was clicked. (FR39.1)
  function createThemeButtons() {
    const buttons = themes.THEMES.map((theme) => {
      const button = createElement('button', { className: 'theme', testId: `theme-${theme.id}` }, [
        createDrawing(theme.characters[theme.face - 1].drawing, 'happy', 'face-theme'),
        createElement('span', { text: theme.label }),
      ]);
      button.type = 'button';
      button.addEventListener('click', () => {
        cast = themes.chooseTheme(cast, theme.id);
        drawCast();
      });
      return { theme, button };
    });
    byId('themes').append(...buttons.map(({ button }) => button));
    return buttons;
  }

  // For each of the 12 places a face, a labelled box and the full form of the name. They are made once, so that
  // every name stays when the number changes. (FR33.3, FR33.5, FR40.3, FR40.7)
  function createPlaces() {
    const made = cast.names.map((_, place) => {
      const face = createElement('button', { className: 'person-face', testId: `person-face-${place + 1}` });
      face.type = 'button';
      face.addEventListener('click', () => openCharacterWindow(place));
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
    document.documentElement.dataset.theme = cast.theme;
    byId('outlines').replaceChildren(...outlines.describeOutlines(cast.theme).map((outline) => createSvg('path', outline)));
    for (const { theme, button } of themeButtons) {
      const isChosen = theme.id === cast.theme;
      button.classList.toggle('theme-chosen', isChosen);
      button.setAttribute('aria-label', view.describeTheme(theme, isChosen));
    }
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
    face.replaceChildren(createDrawing(character.drawing, 'happy', 'face-setup'));
    face.setAttribute('aria-label', view.describeFaceButton(cast.names[place], character));
    fullForm.textContent = themes.fullFormAt(cast, place) || '';
  }

  // The focus starts on the character that they have. (FR40.3)
  function openCharacterWindow(place) {
    placeOfWindow = place;
    const { characters } = themes.findTheme(cast.theme);
    const own = cast.characters[place] - 1;
    const choices = characters.map((character, index) => createChoice(character, index + 1, index === own));
    byId('character-window-title').textContent = view.describeCharacterWindow(cast.names[place]);
    byId('character-choices').replaceChildren(...choices);
    byId('character-window').showModal();
    choices[own].focus();
  }

  // A character in the window. (FR40.3, FR40.7)
  function createChoice(character, number, isOwn) {
    const name = themes.nameInFull(character);
    const { inFull, now } = view.describeChoice(name, character, isOwn ? cast.names[placeOfWindow] : null);
    const button = createElement('button', { className: `character${isOwn ? ' character-own' : ''}`, testId: `character-${number}` }, [
      createDrawing(character.drawing, 'happy', 'face-choice'),
      createElement('span', { text: name }),
      now && createElement('span', { className: 'character-now', text: now }),
    ]);
    button.type = 'button';
    button.setAttribute('aria-label', inFull);
    button.addEventListener('click', () => giveCharacter(number));
    return button;
  }

  // The window closes first: below it, screen readers would not hear the news. (FR40.3, NFR74)
  function giveCharacter(number) {
    const place = placeOfWindow;
    const before = cast;
    cast = themes.chooseCharacter(cast, place, number);
    byId('character-window').close();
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
    focusTitle('setup-title');
  }

  // The game waits, just as it is, but for the simulation. (FR33.7)
  function openSetup(openedBy) {
    stopSimulation();
    screenBeforeSetup = { id: SCREENS.find((id) => !byId(id).hidden), openedBy, scrollTop: byId('board').scrollTop, theme: cast.theme };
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

  // ---- The introduction ----

  // The guess is empty every time, so that an old one never counts twice. (FR1.5, FR28.1, FR30.1, FR30.2)
  function showIntroduction() {
    const { title, text, news, plans, hint, asksForGuess, guessNote } = view.describeIntroduction(game);
    byId('intro-title').textContent = title;
    byId('intro-text').textContent = text;
    byId('intro-text').append(createElement('span', { className: 'intro-news', text: news })); // (FR18.9)
    byId('intro-text').append(createElement('span', { className: 'intro-news', text: plans })); // (FR22.11)
    byId('intro-hint').textContent = hint || '';
    byId('choose-limits').hidden = !hint;
    byId('make-guess').hidden = !asksForGuess;
    byId('guess-note').textContent = guessNote; // (FR34.7)
    for (const guess of engine.GUESSES) byId(`guess-${guess}`).checked = false;
    byId('intro-message').textContent = '';
    showScreen('intro-screen');
    focusTitle('intro-title');
  }

  function showBoard() {
    showScreen('board-screen');
    const focusedTestId = document.activeElement.dataset.testid;
    drawPeople();
    drawMessage();
    drawActions();
    drawBoard();
    restoreFocus(focusedTestId);
  }

  // Drawing replaces the buttons, so give the focus back for keyboard users.
  function restoreFocus(testId) {
    if (!testId) return;
    const element = [...document.querySelectorAll('[data-testid]')].find((item) => item.dataset.testid === testId);
    if (element && element !== document.activeElement) element.focus();
  }

  // What only the results fill in.
  const RESULT_PARTS = [
    'review-results-title', 'review-head', 'review-body', 'review-more-head', 'review-more-body', 'review-pile-up', 'review-legend', 'review-chart', 'questions-list', 'questions-note', 'leave-review',
  ];

  // The round just played, before going on. At first nothing of its results is on the page, also not hidden. (FR9.1,
  // FR35.1, FR35.2)
  function showReview() {
    const { title, question, guess, limits, showText } = view.describeReviewStart(game);
    byId('review-title').textContent = title;
    byId('review-question').textContent = question;
    setOptionalText('review-guess', guess); // (FR30.4)
    setOptionalText('review-limits', limits); // (FR28.5)
    byId('show-results').textContent = showText;
    byId('show-results').hidden = false;
    byId('review-results').hidden = true;
    for (const id of RESULT_PARTS) byId(id).replaceChildren();
    showScreen('review-screen');
    focusTitle('review-title');
  }

  // There is no way back to before. The focus goes to what is new. (FR9.2, FR9.3, FR35.3)
  function showReviewResults() {
    const { resultsTitle, guess, figures, moreFigures, pileUp, chart, questions, questionsNote, leaveText } = view.describeReview(game);
    byId('review-results-title').textContent = resultsTitle;
    setOptionalText('review-guess', guess); // Now with what happened. (FR30.4)
    drawFigures('review', figures, 'review-explanation', game.roundIndex);
    drawFigures('review-more', moreFigures, 'review-more-explanation', game.roundIndex);
    byId('review-more').open = false; // (FR38.2)
    byId('review-pile-up').replaceChildren(...createPileSummary(pileUp), ...createPileCards(pileUp));
    byId('review-legend').replaceChildren(...createLegend(chart));
    byId('review-chart').replaceChildren(...createChart(chart, 410, 'review-numbers'));
    byId('questions-list').replaceChildren(...questions.map((question) => createElement('li', { text: question })));
    byId('questions-note').textContent = questionsNote;
    byId('leave-review').textContent = leaveText;
    showQuestions(false);
    byId('show-results').hidden = true;
    byId('review-results').hidden = false;
    byId('review-results-title').focus();
  }

  // Hidden every time the results are shown. (FR9.4)
  function showQuestions(areShown) {
    byId('questions').hidden = !areShown;
    byId('toggle-questions').setAttribute('aria-expanded', String(areShown));
    byId('toggle-questions').textContent = areShown ? 'Hide the questions' : 'Show questions for the group';
  }

  // ---- The timer for the discussion (FR36) ----

  function createTimerMinutes() {
    byId('timer-minutes').append(...timers.MINUTES.map((minutes) => createOption(String(minutes), view.describeMinutes(minutes))));
  }

  // Every change goes through here, and so does every moment that it runs. (FR36.1, FR36.3, FR36.5)
  function setTimer(next) {
    const now = Date.now();
    const secondsBefore = secondsShown;
    timer = timers.check(next, now);
    secondsShown = timers.secondsLeft(timer, now);
    drawTimer();
    const news = timers.findNews(secondsBefore, secondsShown);
    if (news) announceTimer(news);
    if (timer.state === 'running' && clockTimer === null) clockTimer = setInterval(() => setTimer(timer), CLOCK_STEP);
    if (timer.state !== 'running' && clockTimer !== null) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  }

  function drawTimer() {
    const { time, mainText, canReset, canChoose, isUp } = view.describeTimer(timer, secondsShown);
    const focused = document.activeElement;
    byId('timer-minutes').value = String(timer.minutes);
    byId('timer-minutes').disabled = !canChoose;
    byId('timer-time').textContent = time;
    byId('timer-time').classList.toggle('time-is-up', isUp);
    setOptionalText('timer-main', mainText);
    byId('timer-reset').hidden = !canReset;
    // The focus never stays on a button that is gone.
    if (focused === byId('timer-main') && !mainText) byId('timer-reset').focus();
    if (focused === byId('timer-reset') && !canReset) byId('timer-main').focus();
  }

  function announceTimer(news) {
    byId('timer-news').textContent = view.describeTimerNews(news, timer.minutes);
  }

  // "Start", "Pause" or "Continue". Only a start from ready is announced. (FR36.1, FR36.5)
  function pressTimer() {
    if (timer.state === 'running') {
      setTimer(timers.pause(timer, Date.now()));
      return;
    }
    if (timer.state === 'ready') announceTimer('started');
    setTimer(timers.start(timer, Date.now()));
  }

  // Ready again with the same minutes, also when the review is left or a new game starts. (FR36.1, FR36.4)
  function resetTimer() {
    byId('timer-news').textContent = ''; // So that the next start is announced again.
    setTimer(timers.reset(timer));
  }

  // ---- The results of the game ----

  // The headline, the reason, and then what shows it. (FR7.1, FR12.4)
  function showResults() {
    const { headline, reason, note, loss, figures, moreFigures, limits, rounds } = view.describeComparison(game);
    byId('results-headline').textContent = headline;
    setOptionalText('results-reason', reason);
    setOptionalText('results-note', note);
    setOptionalText('results-loss', loss); // (FR32.1)
    drawFigures('results', figures, 'explanation');
    drawFigures('results-more', moreFigures, 'more-explanation');
    byId('results-more').open = false; // (FR38.2)
    setOptionalText('results-limits', limits); // (FR28.5)
    startTries();
    byId('results-pile-ups').replaceChildren(...rounds.map(({ name, pileUp, showCards }, index) => (
      createRoundColumn(name, [
        ...createPileSummary(pileUp),
        ...(pileUp.cards.length ? [createFold(showCards, `results-cards-${index + 1}`, createPileCards(pileUp))] : []),
      ])
    )));
    byId('results-legend').replaceChildren(...createLegend(rounds[0].chart));
    byId('results-charts').replaceChildren(...rounds.map(({ name, chart }, index) => (
      createRoundColumn(name, createChart(chart, 280, `results-numbers-${index + 1}`))
    )));
    showScreen('results-screen');
    focusTitle('results-title');
  }

  function createRoundColumn(name, children) {
    return createElement('div', {}, [createElement('h4', { text: name }), ...children]);
  }

  // In a narrow column "7.6 days (5 cards)" goes on a new line before the bracket, not inside it. (NFR31)
  function keepBracketsTogether(text) {
    return text.replace(/\([^)]*\)/g, (part) => part.replaceAll(' ', '\u00a0'));
  }

  // The figures, for the rounds played so far. With a current round, that one stands out. (FR7.1, FR9.2, FR22.5)
  function drawFigures(tableName, { rounds, rows }, explanationId, currentIndex = null) {
    const classFor = (index) => {
      if (currentIndex === null) return '';
      return index === currentIndex ? 'this-round' : 'earlier-round';
    };
    byId(`${tableName}-head`).replaceChildren(createElement('td'), ...rounds.map((round, index) => {
      const heading = createHeading(round, 'col');
      heading.className = classFor(index);
      return heading;
    }));
    byId(`${tableName}-body`).replaceChildren(...rows.map(({ label, hint, explanation, values }, rowIndex) => {
      const heading = createHeading(label, 'row');
      heading.append(createExplanation(label, explanation, `${explanationId}-${rowIndex + 1}`));
      heading.append(createElement('span', { className: 'hint', text: hint }));
      const cells = values.map((value, index) => createElement('td', { className: classFor(index), text: keepBracketsTogether(value) }));
      return createElement('tr', {}, [heading, ...cells]);
    }));
  }

  // A "?" that explains a figure while it is pointed at, focused or clicked. Escape closes it. (FR7.1)
  function createExplanation(label, text, id) {
    const button = createElement('button', { className: 'explain-button', text: '?', testId: id });
    button.type = 'button';
    button.setAttribute('aria-label', `Explain: ${label}`);
    button.setAttribute('aria-describedby', id);
    button.addEventListener('click', () => button.focus()); // Safari does not focus a clicked button.
    const tip = createElement('span', { className: 'explain-text', text });
    tip.id = id;
    tip.setAttribute('role', 'tooltip');
    const wrapper = createElement('span', { className: 'explain' }, [button, tip]);
    button.addEventListener('keydown', (event) => wrapper.classList.toggle('explain-closed', event.key === 'Escape'));
    for (const type of ['blur', 'mouseenter']) {
      button.addEventListener(type, () => wrapper.classList.remove('explain-closed'));
    }
    return wrapper;
  }

  function createHeading(text, scope) {
    const heading = createElement('th', { text });
    heading.scope = scope;
    return heading;
  }

  // ---- The three lists of limits: in the introduction, the window and "What if?" (FR28.1, FR29.1, FR31.1) ----

  // Puts a labelled list for each column into this place, and gives them back by column. (FR34.5)
  function createLimitLists(placeId) {
    const { empty, numbers, columns } = view.describeLimitLists(game.round);
    const lists = {};
    byId(placeId).replaceChildren(...columns.map(({ id, name }) => {
      const list = createElement('select', { className: 'list', testId: `${placeId}-${id}` }, [
        createOption('', empty), ...numbers.map((number) => createOption(String(number), String(number))),
      ]);
      list.id = `${placeId}-${id}`;
      list.value = ''; // Otherwise a browser skips "Choose", and picks 1. (FR28.1)
      const label = createElement('label', { text: name });
      label.htmlFor = list.id;
      lists[id] = list;
      return createElement('span', { className: 'limit-list' }, [label, list]);
    }));
    return lists;
  }

  // What stands for no choice yet cannot be chosen.
  function createOption(value, text) {
    const option = createElement('option', { text });
    option.value = value;
    option.disabled = value === '';
    return option;
  }

  // New ones for each game, because the highest limit depends on the team. All are empty. (FR28.1, FR31.6, FR34.5)
  function createAllLimitLists() {
    limitLists = {
      intro: createLimitLists('intro-limits'),
      window: createLimitLists('window-limits'),
      tries: createLimitLists('try-limits'),
    };
  }

  function fillLimitLists(lists, limits) {
    for (const [column, list] of Object.entries(lists)) list.value = String(limits[column]);
  }

  function readLimits(lists) {
    return Object.fromEntries(Object.entries(lists).map(([column, { value }]) => [column, value === '' ? null : Number(value)]));
  }

  // Says what is missing, and goes there. (FR28.3, FR30.2, FR31.1)
  function showMissing(messageId, refusal, lists) {
    byId(messageId).textContent = view.describeMissing(refusal);
    const missing = refusal.reason === 'guess-missing' ? byId(`guess-${engine.GUESSES[0]}`) : lists[refusal.columns[0]];
    missing.focus();
  }

  // ---- What if? (FR31) ----

  // The last limits of the team, and none, are there from the start. (FR31.4)
  function startTries() {
    tries = [];
    byId('try-message').textContent = '';
    byId('try-result').textContent = '';
    for (const limits of [game.round.policy.limits, null]) playTry(limits);
    drawTries(null);
  }

  // First with the cards of this game, and every time after that with the next set of new cards. (FR31.2, FR31.6)
  function playTry(limits) {
    const newCards = tries.filter((each) => engine.areSameLimits(each.limits, limits)).length;
    const added = { limits, newCards, oneGame: engine.playOneGame(game, limits, newCards), typical: findTypical(limits) };
    tries.push(added);
    return added;
  }

  // The 200 other games are played once for each set of limits and each number of people. (NFR52, FR34.8)
  function findTypical(limits) {
    const size = game.team.length;
    const known = typicalPlayed.find((each) => each.size === size && engine.areSameLimits(each.limits, limits));
    if (known) return known.typical;
    const typical = engine.playTypicalGames(limits, game.team);
    typicalPlayed.push({ size, limits, typical });
    return typical;
  }

  // (FR31.1, FR31.3, FR31.6, FR31.7)
  function tryLimits() {
    const limits = readLimits(limitLists.tries);
    const refusal = engine.whyNotLimits(limits, game.round.numbers);
    if (refusal) {
      showMissing('try-message', refusal, limitLists.tries);
      return;
    }
    const latest = playTry(limits);
    byId('try-message').textContent = '';
    drawTries(latest);
    byId('try-result').textContent = view.describeTryResult(latest);
  }

  // "2 / 3 / 2" stays on one line.
  function keepLimitsTogether(text) {
    return text.replaceAll(' / ', '\u00a0/\u00a0');
  }

  function drawTries(latest) {
    const { groups, order, columns, rows } = view.describeTries(tries, { latest, limitHistory: game.round.limitHistory });
    drawTriesHead(groups, order, columns);
    byId('tries-body').replaceChildren(...rows.map(({ name, isLatest, values }) => {
      const heading = createHeading(keepLimitsTogether(name), 'row');
      if (isLatest) heading.append(createElement('span', { className: 'latest-try', text: 'Latest' }));
      return createElement('tr', { className: isLatest ? 'latest-row' : '' }, [
        heading, ...values.map((value) => createElement('td', { text: value })),
      ]);
    }));
  }

  // Two groups of the same figures. The first has the explanations. (FR31.3)
  function drawTriesHead([limitsTitle, ...groupTitles], order, columns) {
    const limitsHeading = createHeading(limitsTitle, 'col');
    limitsHeading.rowSpan = 2;
    limitsHeading.append(createElement('span', { className: 'hint', text: order }));
    const groups = groupTitles.map((title) => {
      const heading = createHeading(title, 'colgroup');
      heading.colSpan = columns.length;
      return heading;
    });
    const figures = groupTitles.flatMap((_, groupIndex) => columns.map(({ label, explanation }, index) => {
      const explained = groupIndex === 0 && createExplanation(label, explanation, `try-explanation-${index + 1}`);
      const words = label.split(' ');
      const heading = createHeading(`${words.slice(0, -1).join(' ')} `, 'col');
      heading.append(createElement('span', { className: 'last-word', text: words.at(-1) }, [explained]));
      return heading;
    }));
    byId('tries-head').replaceChildren(createElement('tr', {}, [limitsHeading, ...groups]), createElement('tr', {}, figures));
  }

  // ---- Pile-ups and flow charts ----

  // (FR10.1, FR10.3)
  function createPileSummary({ summary, details }) {
    return [
      createElement('p', { className: 'pile-summary', text: summary }),
      ...(details ? [createElement('p', { className: 'pile-details', text: details })] : []),
    ];
  }

  // The cards that waited, looking as they do on the board. (FR10.2)
  function createPileCards({ cards }) {
    const items = cards.map(({ title, reason }) => createElement('li', { className: 'card card-ready' }, [
      createElement('span', { className: 'card-title', text: title }),
      createElement('span', { text: reason }),
    ]));
    return items.length ? [createElement('ul', { className: 'pile-cards' }, items)] : [];
  }

  // Closed until it is asked for. Screen readers also hear which round it is for.
  function createFold({ title, titleForScreenReaders }, testId, children) {
    return createElement('details', { className: 'fold' }, [
      createElement('summary', { text: title, testId }, [
        createElement('span', { className: 'visually-hidden', text: titleForScreenReaders }),
      ]),
      ...children,
    ]);
  }

  // The namespace comes from a drawing that is already in the page.
  function createSvg(tag, attributes = {}, text = '') {
    const element = document.createElementNS(byId('chart-patterns').namespaceURI, tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    element.textContent = text;
    return element;
  }

  // Waiting is striped, so that the bands can be told apart without colour. (FR11.5)
  function createBandShape(tag, bandId, attributes) {
    const shape = createSvg(tag, { class: `band-${bandId}`, ...attributes });
    if (bandId === 'waiting') shape.setAttribute('fill', 'url(#waiting-stripes)');
    return shape;
  }

  // The names of the bands, in the order in which they are seen: from the top down. (FR11.5)
  function createLegend({ bands }) {
    return [...bands].reverse().map(({ id, name }) => {
      const swatch = createSvg('svg', { width: 18, height: 14, 'aria-hidden': 'true' });
      swatch.append(createBandShape('rect', id, { width: 18, height: 14, rx: 2 }));
      return createElement('li', {}, [swatch, createElement('span', { text: name })]);
    });
  }

  // The drawing, and the same numbers as a table for those who cannot see it. (FR11.5)
  function createChart(chart, width, testId) {
    return [drawChart(chart, width), createNumbers(chart.numbers, testId)];
  }

  // (FR11.1, FR11.3)
  function drawChart(chart, width) {
    const { height, left, right, top, bottom } = CHART;
    const dayWidth = (width - left - right) / (chart.dayCount - 1);
    const x = (day) => left + (day - 1) * dayWidth;
    const y = (cards) => top + (1 - cards / chart.cardCount) * (height - top - bottom);
    const pointsAt = (counts) => counts.map((count, index) => `${x(index + 1)},${y(count)}`);
    const drawing = createSvg('svg', { class: 'chart', viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' });
    drawing.append(
      ...chart.gridLines.flatMap((cards) => [
        createSvg('path', { class: 'chart-grid', d: `M${left},${y(cards)}H${width - right}` }),
        createSvg('text', { x: left - 6, y: y(cards) + 4, 'text-anchor': 'end' }, cards),
      ]),
      ...chart.bands.map(({ id, from, to }) => createBandShape('path', id, {
        d: `M${[...pointsAt(to), ...pointsAt(from).reverse()].join('L')}Z`,
      })),
      ...chart.bands.slice(0, -1).map(({ to }) => (
        createSvg('path', { class: 'chart-edge', d: `M${pointsAt(to).join('L')}` })
      )),
      ...(chart.mark ? createMark(chart.mark, x(chart.mark.day), y(0)) : []),
      ...chart.days.map((_, index) => (
        createSvg('text', { x: x(index + 1), y: y(0) + 15, 'text-anchor': 'middle' }, index + 1)
      )),
      createSvg('text', { x: (left + width - right) / 2, y: height - 3, 'text-anchor': 'middle' }, 'End of day'),
      ...chart.days.map((text, index) => createDayLabel(text, {
        x: x(index + 1) - dayWidth / 2, y: top, width: dayWidth, height: y(0) - top,
      })),
    );
    return drawing;
  }

  // The day of the worst pile-up. (FR11.2)
  function createMark({ text, align }, x, bottom) {
    const line = `M${x},${CHART.top}V${bottom}`;
    return [
      createSvg('path', { class: 'chart-mark-edge', d: line }),
      createSvg('path', { class: 'chart-mark', d: line }),
      createSvg('text', { class: 'chart-mark-text', x, y: CHART.top - 9, 'text-anchor': align }, text),
    ];
  }

  // An unseen area that shows a day's counts while it is pointed at.
  function createDayLabel(text, place) {
    const area = createSvg('rect', { fill: 'transparent', ...place });
    area.append(createSvg('title', {}, text));
    return area;
  }

  function createNumbers({ columns, rows, ...titles }, testId) {
    return createFold(titles, testId, [
      createElement('table', { className: 'numbers' }, [
        createElement('thead', {}, [
          createElement('tr', {}, columns.map((column) => createHeading(column, 'col'))),
        ]),
        createElement('tbody', {}, rows.map(([day, ...counts]) => createElement('tr', {}, [
          createHeading(day, 'row'),
          ...counts.map((count) => createElement('td', { text: count })),
        ]))),
      ]),
    ]);
  }

  // ---- The board screen ----

  // Where someone is in the team, which is also their place in the cast.
  function placeOf(personId) {
    return game.team.findIndex(({ id }) => id === personId);
  }

  // Someone's character in their mood. (FR24.4, FR24.5)
  function createFace(personId, mood, className) {
    return createDrawing(themes.characterAt(cast, placeOf(personId)).drawing, mood, className);
  }

  // Screen readers skip a face, because the words say the same. (FR25.4)
  function createDrawing(character, mood, className) {
    const { head, marks } = faces.describeFace(character, mood);
    const drawShape = ([tag, attributes]) => createSvg(tag, attributes);
    const face = createSvg('svg', {
      class: `face ${className}`, viewBox: '0 0 64 64', 'aria-hidden': 'true', 'data-character': character, 'data-mood': mood,
    });
    const roundHead = createSvg('g', { 'clip-path': 'url(#face-circle)' });
    roundHead.append(...head.map(drawShape));
    face.append(roundHead, ...marks.map(drawShape));
    return face;
  }

  // The look depends on the number of people, and stays for the whole game. (NFR65)
  function drawTeamLook() {
    const { isCompact, perRow, perRowWhenNarrow } = view.describeTeamLook(game.team);
    byId('board-screen').classList.toggle('big-team', isCompact);
    byId('people').className = `people per-row-${perRow} narrow-per-row-${perRowWhenNarrow}`;
  }

  // Someone's name, in its full form if it has one. (FR40.7)
  function createPersonName(id, name, doing) {
    const fullForm = themes.fullFormAt(cast, placeOf(id));
    const inFull = view.describePersonName(game.round, id, doing, fullForm);
    const words = fullForm || name;
    return createShortened(createElement('span', { className: 'person-name', text: words }), words, inFull);
  }

  // (FR3.1, FR25.4)
  function drawPeople() {
    byId('people').replaceChildren(...game.team.map(({ id }) => {
      const isActing = Boolean(action) && action.personId === id;
      const isPlaying = !isSimulating() && id === playingAs;
      const { name, role, capacity, mood, moodWords, turn } = view.describePerson(game.round, id, { isActing, isPlaying });
      const button = createElement('button', { className: `person${isActing ? ' person-acting' : ''}`, testId: `person-${id}` }, [
        createFace(id, mood, 'face-large'),
        ...createPersonName(id, name, { isActing, isPlaying }),
        createElement('span', { className: 'person-role', text: role }),
        createElement('span', { className: 'person-capacity', text: capacity }),
        createElement('span', { className: 'person-turn', text: turn }),
        createElement('span', { className: 'person-mood', text: moodWords }),
      ]);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(isPlaying));
      button.addEventListener('click', () => {
        stopSimulation();
        playingAs = id;
        say(`You are playing as ${name}.`);
      });
      return button;
    }));
  }

  function drawMessage() {
    const { name } = engine.findPerson(game.round, playingAs);
    byId('message').classList.toggle('message-refused', Boolean(message.isRefusal));
    byId('message').classList.toggle('message-waiting', isNewsBreak);
    byId('message-text').textContent = message.text;
    byId('message-options').hidden = message.options.length === 0;
    byId('message-options-title').textContent = `${name} can now:`;
    byId('message-options-list').replaceChildren(
      ...message.options.map((option) => createElement('li', { text: option })),
    );
  }

  function drawActions() {
    const isOver = engine.isRoundOver(game.round);
    const { name } = engine.findPerson(game.round, playingAs);
    byId('pass').textContent = `Pass for ${name}`;
    byId('pass').disabled = !engine.canPass(game.round, playingAs);
    byId('pass').hidden = isOver;
    byId('end-day').hidden = isOver;
    byId('end-day').textContent = message.isEndDayWarning ? 'End day anyway' : 'End day';
    byId('simulation-controls').hidden = isOver;
    drawSimulation();
    byId('leave-board').hidden = !isOver;
  }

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

  // (FR2.1, FR4.5)
  function drawBoard() {
    stackOfCard = new Map();
    byId('board').replaceChildren(...view.describeColumns(game.round).map((column) => {
      const limit = column.limit && createElement('span', {
        className: 'limit',
        text: column.isFull ? `${column.limit}, full` : column.limit,
        testId: `limit-${column.id}`,
      });
      const element = createElement('section', {
        className: `column column-${column.id}${column.isFull ? ' column-full' : ''}`,
        testId: `column-${column.id}`,
      }, [
        createElement('header', { className: 'column-header' }, [
          createElement('h3', { text: column.name }),
          limit,
        ]),
        createElement('div', { className: 'parts' }, column.parts.map((part) => createPart(column, part))),
      ]);
      acceptDrops(element, column.id);
      return element;
    }));
  }

  // The card that the simulation just acted on, or one that the message names. (FR37.3)
  function findShownCardIds() {
    return [...(action ? [action.cardId] : []), ...(message.shownCardIds || [])];
  }

  function createPart(column, part) {
    const cards = view.describePiles(game.round, column.id, part.id, findShownCardIds())
      .flatMap(({ card, stack }) => (card ? [createCard(card)] : createStack(stack)));
    return createElement('div', { className: `part part-${part.id || column.id}` }, [
      part.name && createElement('h4', { text: `${part.name}: ${part.cards.length}` }),
      createElement('ul', {
        className: 'cards',
        testId: part.id ? `cards-${column.id}-${part.id}` : `cards-${column.id}`,
      }, cards),
    ]);
  }

  // A closed stack, or an open one with its cards after it. A click anywhere on it opens or closes it, and so does
  // its button. (FR37.4, FR37.5)
  function createStack(stack) {
    const { id, cards: [first] } = stack;
    const isOpen = openStacks.has(id);
    const { title, name, common, coins, coinsInFull, top } = view.describeStack(game.round, stack);
    const button = createElement('button', { className: 'stack-button', text: title, testId: `stack-${id}` });
    button.type = 'button';
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-expanded', String(isOpen));
    const close = isOpen && createElement('span', { className: 'stack-close', text: 'Close' });
    if (close) close.setAttribute('aria-hidden', 'true'); // The button says that it is open.
    const element = createElement('li', {
      className: `stack stack-${first.part || first.column}${first.batch !== null && !top && first.column !== 'done' ? ' stack-batch' : ''}${isOpen ? ' stack-open' : ''}`,
    }, [
      button,
      common && createElement('span', { className: 'stack-common', text: common }),
      createElement('span', { className: 'stack-coins' }, [
        createElement('span', { className: 'coin' }),
        ...createShortened(createElement('span', { text: coins }), coins, coinsInFull),
      ]),
      top && !isOpen && createElement('span', { className: 'stack-top', text: top }),
      close,
    ]);
    element.addEventListener('click', () => toggleStack(id));
    element.draggable = false;
    if (isOpen) return [element, ...stack.cards.map(createCard)];
    if (first.column !== 'done') makeDraggable(element, first);
    for (const card of stack.cards) stackOfCard.set(card.id, { id, element });
    return [element];
  }

  // This is no move, so the message stays, and so does the simulation. (FR37.5)
  function toggleStack(id) {
    if (!openStacks.delete(id)) openStacks.add(id);
    drawBoard();
    restoreFocus(`stack-${id}`);
  }

  // One coin for each coin that a card started with, or an amount and one coin. The part that is lost is
  // empty, and screen readers hear the worth in words. (FR22.1, NFR32)
  function createCoins({ parts, amount, words }) {
    const coins = createElement('span', { className: 'card-coins' }, [
      amount && createElement('span', { className: 'coin-amount', text: amount }),
      ...parts.map((part) => {
        const coin = createElement('span', { className: 'coin' });
        coin.style.setProperty('--lost', String(1 - part));
        return coin;
      }),
    ]);
    coins.setAttribute('aria-hidden', 'true');
    return [coins, createHeardOnly(words)];
  }

  // The names on a card, each with a small face. (FR24.5, FR25.5)
  function createPeopleOnCard(people) {
    return createElement('span', {}, people.flatMap(({ id, name, mood }, index) => [
      index > 0 && createElement('span', { text: ' + ' }),
      createElement('span', { className: 'card-person' }, [
        createFace(id, mood, 'face-small'),
        createElement('span', { text: name }),
      ]),
    ]));
  }

  // Short words to see, with the full ones for screen readers when those are different. (FR24.7)
  function createShortened(element, words, wordsInFull) {
    if (words === wordsInFull) return [element];
    element.setAttribute('aria-hidden', 'true');
    return [element, createHeardOnly(wordsInFull)];
  }

  function createHeardOnly(text) {
    return createElement('span', { className: 'visually-hidden', text });
  }

  // What is left to do on a card, and who is on it. (FR2.2, FR24.7)
  function createSecondLine({ work, workInFull, people, peopleInFull }) {
    const names = people && people.map(({ name }) => name).join(' + ');
    return createElement('div', { className: 'card-line' }, [
      ...createShortened(createElement('span', { text: work }), work, workInFull),
      ...(people ? createShortened(createPeopleOnCard(people), names, peopleInFull) : []),
    ]);
  }

  // (FR2.2, FR4.6, FR18.1, FR22.1, FR22.2, NFR65)
  function createCard(card) {
    const description = view.describeCard(game.round, card, playingAs);
    const {
      isSmall, title, titleInFull, isUrgent, coins, batch, state, work, workInFull, tag, tagInFull, trouble, action: buttonText,
    } = description;
    const isHighlighted = message.cardIds.includes(card.id);
    const button = buttonText && createElement('button', {
      className: 'card-action', text: buttonText, testId: `card-${card.id}-action`,
    });
    if (button) {
      button.type = 'button';
      button.setAttribute('aria-label', `${buttonText}: ${titleInFull}`);
    }
    const isActedOn = Boolean(action) && action.cardId === card.id;
    const hit = isActedOn && createElement('span', { className: 'hit', text: view.describeHit(action) });
    if (hit) hit.setAttribute('aria-hidden', 'true'); // The message says the same.
    const element = createElement('li', {
      className: `card card-${state}${button ? ' card-workable' : ''}${isHighlighted ? ' card-highlighted' : ''}`
        + `${trouble ? ` card-${trouble}` : ''}${tag ? ' card-tagged' : ''}${isUrgent ? ' card-urgent' : ''}`
        + `${isActedOn ? ` card-acted-on card-${action.type}` : ''}${isSmall ? ' card-small' : ''}`,
      testId: `card-${card.id}`,
    }, [
      createElement('div', { className: 'card-line' }, [
        ...createShortened(createElement('span', { className: 'card-title', text: title }), title, titleInFull),
        batch && createElement('span', { className: 'card-batch', text: batch }),
        button,
      ]),
      ...createCoins(coins), // Placed on the edge by the style sheet, and read out after the title.
      work && createSecondLine(description),
      !work && workInFull && createHeardOnly(workInFull), // A small card shows no second line.
      ...(tag ? createShortened(createElement('span', { className: 'card-tag', text: tag }), tag, tagInFull) : []),
      hit,
    ]);
    // A click on the button inside also arrives here, so this works with mouse and keyboard.
    element.addEventListener('click', () => workOnCard(card.id));
    makeDraggable(element, card);
    return element;
  }

  // A card, or a closed stack with this card on top. (FR2.5, FR37.5)
  function makeDraggable(element, card) {
    element.draggable = !engine.isRoundOver(game.round);
    element.addEventListener('dragstart', (event) => {
      stopSimulation(); // A new day would redraw the board and drop the card.
      event.dataTransfer.setData('text/plain', String(card.id));
      event.dataTransfer.effectAllowed = 'move';
      if (engine.canTake(game.round, playingAs, card.id)) showWhereToDrop(engine.nextColumn(card.column));
    });
    element.addEventListener('dragend', () => showWhereToDrop(null));
  }

  // Lights up the column where the dragged card can go. (FR2.5)
  function showWhereToDrop(columnId) {
    for (const column of engine.COLUMNS) {
      document.querySelector(`.column-${column}`).classList.toggle('column-can-drop', column === columnId);
    }
  }

  // Any drop goes to the rules, which move the card or refuse. (FR2.5)
  function acceptDrops(element, columnId) {
    element.addEventListener('dragover', (event) => {
      event.preventDefault();
      element.classList.add('column-drop-target');
    });
    element.addEventListener('dragleave', (event) => {
      if (!element.contains(event.relatedTarget)) element.classList.remove('column-drop-target');
    });
    element.addEventListener('drop', (event) => {
      event.preventDefault();
      dropCard(Number(event.dataTransfer.getData('text/plain')), columnId);
    });
  }

  // ---- What the player does ----

  function say(text) {
    message = { text, options: [], cardIds: [] };
    showBoard();
  }

  // Shows the result of a move: what happened, or why it was refused. (FR5.3)
  function showMove(cardId, result, describeSuccess) {
    if (result.ok) {
      say(describeSuccess());
      return;
    }
    message = { ...view.describeRefusal(game.round, playingAs, cardId, result), isRefusal: true };
    showBoard();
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
  function startRound() {
    const guess = engine.GUESSES.find((each) => byId(`guess-${each}`).checked);
    const result = engine.startRound(game, { limits: readLimits(limitLists.intro), guess });
    if (!result.ok) {
      showMissing('intro-message', result, limitLists.intro);
      return;
    }
    openStacks.clear();
    say(view.describeDay(game));
    byId('board').scrollTop = 0; // A big board may still stand where the last round ended. (NFR65)
    byId('end-day').focus();
  }

  // ---- Changing the limits (FR29) ----

  // The message stays as it is, also a warning that waits. (FR29.1, FR29.5)
  function openLimitsWindow() {
    stopSimulation();
    fillLimitLists(limitLists.window, game.round.policy.limits);
    byId('limits-window').showModal();
    limitLists.window[engine.WORKING_COLUMNS[0]].focus();
  }

  // The same limits are refused, which leaves everything as "Cancel" does. (FR29.2, FR29.4)
  function confirmLimits() {
    const { ok } = engine.changeLimits(game.round, readLimits(limitLists.window));
    if (ok) say(view.describeLimitChange(game.round));
    byId('limits-window').close();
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
    const places = findCoinPlaces();
    const { untouched } = engine.endDayOfGame(game);
    isNewsBreak = isSimulating() && !chosenSpeed().skipsNewsBreak && Boolean(game.round.news); // (FR22.3, FR22.4)
    say(view.describeDay(game, untouched));
    dropCoins(places);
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
    const before = findCardPlaces();
    action = engine.nextAutomaticAction(game.round);
    if (action) say(view.describeAction(game.round, action));
    else simulateNextDay(milliseconds);
    slideCards(before, milliseconds * 0.6);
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
    drawPeople();
    drawMessage();
    drawSimulation();
  }

  // ---- Cards that slide to their new place (FR3.12) ----

  // Only the board: the cards of a pile-up on the review screen never move.
  function findCardsOnBoard() {
    return [...byId('board').querySelectorAll('.card')];
  }

  // Of every card, also of those in a closed stack, which are where their stack is. (FR37)
  function findCardPlaces() {
    const placeOf = (element) => {
      const { left, top } = element.getBoundingClientRect();
      return { left, top, list: element.parentElement.dataset.testid };
    };
    return new Map([
      ...findCardsOnBoard().map((card) => [card.dataset.testid, placeOf(card)]),
      ...[...stackOfCard].map(([cardId, { element }]) => [`card-${cardId}`, placeOf(element)]),
    ]);
  }

  // The board is already drawn, so each card that changed lists starts from where it was before.
  // The others just close the gap: a whole column in motion would hide the card that matters.
  function slideCards(before, milliseconds) {
    if (wantsLessMotion()) return;
    const after = findCardPlaces();
    for (const card of findCardsOnBoard()) {
      const from = before.get(card.dataset.testid);
      const to = after.get(card.dataset.testid);
      if (from && from.list !== to.list) {
        card.classList.add('card-moving');
        card.animate(
          [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }],
          { duration: milliseconds, easing: 'ease-in-out' },
        );
      }
    }
  }

  // ---- Coins that fall off the cards (FR22.13) ----

  function wantsLessMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // Only of cards and stacks that are in view: a big board scrolls below the titles of its columns. (NFR65)
  function findCoinPlaces() {
    if (wantsLessMotion()) return new Map();
    const board = byId('board').getBoundingClientRect();
    const highest = board.top + (view.describeTeamLook(game.team).isCompact ? STICKY_HEIGHT : 0);
    const lowest = Math.min(board.bottom, window.innerHeight);
    return new Map([
      ...findCardsOnBoard().map((card) => [card.dataset.testid, { place: card.querySelector('.card-coins').getBoundingClientRect() }]),
      ...[...stackOfCard].map(([cardId, { id, element }]) => (
        [`card-${cardId}`, { place: element.querySelector('.stack-coins').getBoundingClientRect(), stackId: id }]
      )),
    ].filter(([, { place }]) => place.top >= highest && place.bottom <= lowest));
  }

  // Coins fall from where a card is now, or was before it left the board. They lie above the page, so that
  // the board can be drawn again while they fall.
  function dropCoins(before) {
    if (wantsLessMotion()) return;
    const after = findCoinPlaces();
    const smallFrom = {}; // How many small coins have fallen from each stack.
    for (const { cardId, count, isBig } of view.describeLosses(game.round).falling) {
      const found = after.get(`card-${cardId}`) || before.get(`card-${cardId}`);
      if (!found) continue;
      const { place, stackId } = found;
      if (stackId && !isBig) {
        smallFrom[stackId] = (smallFrom[stackId] || 0) + 1;
        if (smallFrom[stackId] <= SMALL_COINS_PER_STACK) dropCoin(place, smallFrom[stackId] - 1, false);
      } else {
        for (let index = 0; index < count; index += 1) dropCoin(place, index, isBig);
      }
    }
  }

  function dropCoin({ right, top }, index, isBig) {
    const coin = createElement('span', { className: isBig ? 'coin' : 'coin falling-coin-small' });
    coin.style.left = `${right - 14 * (index + 1)}px`;
    coin.style.top = `${top}px`;
    byId('falling-coins').append(coin);
    const sideways = [-7, 6, -14][index % 3];
    const fall = coin.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translate(${sideways}px, -12px) rotate(40deg)`, opacity: 1, offset: 0.2 },
      { transform: `translate(${sideways * 2.5}px, 42px) rotate(240deg)`, opacity: 1, offset: 0.8 },
      { transform: `translate(${sideways * 3}px, 58px) rotate(300deg)`, opacity: 0 },
    ], { duration: 1100, delay: index * 90, easing: 'ease-in', fill: 'both' });
    fall.onfinish = () => coin.remove();
  }

  // On to the next round, or after the last one to the results. (FR9.1, FR36.4)
  function leaveReview() {
    resetTimer();
    if (engine.startNextRound(game).ok) showIntroduction();
    else showResults();
  }

  // With the team on the setup screen. The game that was there ends. Randomness enters here and nowhere else.
  // (FR1.4, FR3.3, FR33.6)
  function startNewGame() {
    resetTimer();
    const team = engine.createTeam(chosenSize(), cast.names);
    game = engine.newGame(Math.floor(Math.random() * engine.SEED_COUNT), { team });
    [{ id: playingAs }] = game.team;
    drawTeamLook();
    createAllLimitLists();
    showIntroduction();
  }

  const themeButtons = createThemeButtons();
  const places = createPlaces();
  createTeamSizes();
  createTimerMinutes();
  byId('team-size').addEventListener('change', () => drawSetup(chosenSize()));
  byId('close-characters').addEventListener('click', () => byId('character-window').close());
  byId('character-window').addEventListener('close', () => places[placeOfWindow].face.focus()); // Also after Escape. (NFR74)
  byId('start-game').addEventListener('click', startNewGame);
  byId('back-to-game').addEventListener('click', goBackToGame);
  byId('new-game').addEventListener('click', () => openSetup('new-game'));
  byId('play-again').addEventListener('click', () => openSetup('play-again'));
  byId('start-round').addEventListener('click', startRound);
  byId('change-limits').addEventListener('click', openLimitsWindow);
  byId('confirm-limits').addEventListener('click', confirmLimits);
  byId('cancel-limits').addEventListener('click', () => byId('limits-window').close());
  byId('limits-window').addEventListener('close', leaveLimitsWindow);
  byId('try-these-limits').addEventListener('click', tryLimits);
  byId('pass').addEventListener('click', passTurn);
  byId('end-day').addEventListener('click', endDay);
  byId('simulation').addEventListener('input', changeSimulationSpeed);
  byId('simulation').addEventListener('change', startSimulation);
  byId('leave-board').addEventListener('click', showReview);
  byId('timer-minutes').addEventListener('change', () => setTimer(timers.chooseMinutes(timer, Number(byId('timer-minutes').value))));
  byId('timer-main').addEventListener('click', pressTimer);
  byId('timer-reset').addEventListener('click', resetTimer);
  byId('show-results').addEventListener('click', showReviewResults);
  byId('toggle-questions').addEventListener('click', () => showQuestions(byId('questions').hidden));
  byId('leave-review').addEventListener('click', leaveReview);
  setTimer(timer);
  showSetup();
})();
