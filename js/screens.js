// Draws the screens of a game: the introduction, the board, the review and the results. It is told what to show, and
// reports what was clicked to its host, which makes the moves. It does not know what kind of game it shows, and never
// changes one. What someone opens for themselves, such as a stack or a try of "What if?", stays here. (ADR-004)
// The words are in view.js, the characters in themes.js and their drawings in faces.js.
// All text goes in through textContent, never as HTML.
(function () {
  'use strict';

  const engine = window.BoardGameEngine;
  const view = window.BoardGameView;
  const timers = window.BoardGameTimer;
  const faces = window.BoardGameFaces;
  const outlines = window.BoardGameOutlines;
  const themes = window.BoardGameThemes;
  const SCREENS_WITHOUT_GAME = ['first-page', 'lobby-screen', 'setup-screen'];
  const SCREENS = [...SCREENS_WITHOUT_GAME, 'intro-screen', 'board-screen', 'review-screen', 'results-screen'];
  const CHART = { height: 230, left: 24, right: 10, top: 24, bottom: 34 }; // The space around the bands.

  const STICKY_HEIGHT = 48; // The titles of the columns that stay on top of the board of a big team. (NFR65)
  const SMALL_COINS_PER_STACK = 3; // A stack loses more, but a shower of coins says no more. (FR37.4)

  // What to show. The host tells it with show(), and says nothing about what stays the same.
  let game = null;
  let cast = null; // The theme, and who has which character and name.
  let playingAs = null; // Whose moves are shown, or null for someone who only looks.
  let message = { text: '', options: [], cardIds: [] };
  let action = null; // What the simulation just did, while it is on. (FR3.12)
  let isSimulating = false;
  let isNewsBreak = false; // While the simulation waits so that the news can be read. (FR22.3, FR22.4)
  let host = null; // Who hears what was clicked, and says which controls there are.

  let tries = []; // The rows of "What if?", in the order in which they were tried. (FR31.6)
  // The typical figures of every set of limits played so far. They hold for any game with as many people. (FR31.3, FR34.8)
  const typicalPlayed = [];
  let limitLists = {}; // The lists of the introduction, the window and "What if?", made for each game. (FR34.5)
  const openStacks = new Set(); // Those that the player opened in this round. (FR37.5)
  let stackOfCard = new Map(); // The closed stack on the board that holds a card, for each card in one.
  let characterWindow = null; // Who is asked, while it is open. (FR40.3)

  function show(changes) {
    ({ game, cast, playingAs, message, action, isSimulating, isNewsBreak } = {
      game, cast, playingAs, message, action, isSimulating, isNewsBreak, ...changes,
    });
  }

  function useHost(newHost) {
    host = newHost;
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function createElement(tag, { className, text, testId, label, isUnread, onClick } = {}, children = []) {
    const element = document.createElement(tag);
    if (tag === 'button') element.type = 'button';
    if (label) element.setAttribute('aria-label', label);
    if (isUnread) element.setAttribute('aria-hidden', 'true'); // By screen readers.
    if (onClick) element.addEventListener('click', onClick);
    if (className) element.className = className;
    if (text) element.textContent = text;
    if (testId) element.dataset.testid = testId;
    element.append(...children.filter(Boolean));
    return element;
  }

  function listenToClicks(clicks) {
    for (const [id, run] of Object.entries(clicks)) byId(id).addEventListener('click', run);
  }

  // ---- Screens ----

  function showScreen(shownId) {
    for (const id of SCREENS) byId(id).hidden = id !== shownId;
    const isWithoutGame = SCREENS_WITHOUT_GAME.includes(shownId); // Such a screen shows nothing of a game that is waiting.
    byId('new-game').hidden = isWithoutGame || !host.hasNewGame;
    placeOutlines(shownId);
    const progress = isWithoutGame ? {} : view.describeProgress(game);
    const days = { 'board-screen': progress.day, 'review-screen': 'Round over' };
    byId('round-name').textContent = isWithoutGame || shownId === 'results-screen' ? '' : progress.round;
    byId('day').textContent = days[shownId] || '';
    setOptionalText('day-loss', shownId === 'board-screen' && view.describeLosses(game.round).total); // (FR22.13)
    drawLimitsButton(shownId === 'board-screen' && host.hasLimitsButton);
    if (shownId !== 'board-screen') byId('falling-coins').replaceChildren(); // (FR22.13)
  }

  // The outlines are behind every screen that has no game, but there is only one drawing. (FR41.9)
  function placeOutlines(screenId) {
    const drawing = byId('outlines').parentElement?.parentElement;
    if (drawing && SCREENS_WITHOUT_GAME.includes(screenId) && drawing.parentElement !== byId(screenId)) byId(screenId).prepend(drawing);
  }

  function findShownScreen() {
    return SCREENS.find((id) => !byId(id).hidden);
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

  // ---- Themes and characters ----

  // The colours and the outlines. (FR39.3, FR41.9)
  function drawTheme(themeId) {
    document.documentElement.dataset.theme = themeId;
    byId('outlines').replaceChildren(...outlines.describeOutlines(themeId).map((outline) => createSvg('path', outline)));
  }

  // One for each theme. They are made once, so that the focus stays on the one that was clicked. Gives back how to
  // draw which one is chosen. (FR39.1)
  function createThemeButtons(placeId, testIdStart, onChoose) {
    const buttons = themes.THEMES.map((theme) => {
      const button = createElement('button', { className: 'theme', testId: `${testIdStart}${theme.id}`, onClick: () => onChoose(theme.id) }, [
        createDrawing(theme.characters[theme.face - 1].drawing, 'happy', 'face-theme'),
        createElement('span', { text: theme.label }),
      ]);
      return { theme, button };
    });
    byId(placeId).append(...buttons.map(({ button }) => button));
    return function drawChosen(themeId) {
      for (const { theme, button } of buttons) {
        const isChosen = theme.id === themeId;
        button.classList.toggle('theme-chosen', isChosen);
        button.setAttribute('aria-label', view.describeTheme(theme, isChosen));
      }
    };
  }

  // The focus starts on the character that they have. (FR40.3)
  function openCharacterWindow({ theme, own, name, onChoose, onClose }) {
    characterWindow = { onChoose, onClose };
    const choices = themes.findTheme(theme).characters.map((character, index) => (
      createChoice(character, index + 1, index + 1 === own ? name : null)
    ));
    byId('character-window-title').textContent = view.describeCharacterWindow(name);
    byId('character-choices').replaceChildren(...choices);
    byId('character-window').showModal();
    choices[own - 1].focus();
  }

  // A character in the window, with the name of who has it if that is the person who is asked. The window closes
  // before the choice counts: below it, screen readers would not hear the news. (FR40.3, FR40.7, NFR74)
  function createChoice(character, number, ownerName) {
    const name = themes.nameInFull(character);
    const { inFull, now } = view.describeChoice(name, character, ownerName);
    const onClick = () => {
      byId('character-window').close();
      characterWindow.onChoose(number);
    };
    return createElement('button', { className: `character${now ? ' character-own' : ''}`, testId: `character-${number}`, label: inFull, onClick }, [
      createDrawing(character.drawing, 'happy', 'face-choice'),
      createElement('span', { text: name }),
      now && createElement('span', { className: 'character-now', text: now }),
    ]);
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

  // ---- Changing the board ----

  function showBoard() {
    showScreen('board-screen');
    byId('board').classList.toggle('board-spent', isDayOver());
    const focusedTestId = document.activeElement.dataset.testid;
    drawPeople();
    drawMessage();
    drawActions();
    drawBoard();
    restoreFocus(focusedTestId);
  }

  // Whether who is played can do no more work today. (BR37.10)
  function isDayOver() {
    if (playingAs === null || isSimulating || engine.isRoundOver(game.round)) return false;
    const { passed, capacityLeft } = game.round.personDays[playingAs];
    return passed || capacityLeft === 0;
  }

  // Large over the board for a moment. The style sheet lets it fade away. (BR37.8, BR37.10)
  function showBanner({ title, text }) {
    byId('new-day').replaceChildren(createElement('div', {}, [createElement('strong', { text: title }), createElement('span', { text })]));
    byId('new-day').hidden = false;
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

  function drawTimer(timer, secondsShown) {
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

  function announceTimer(news, minutes) {
    byId('timer-news').textContent = view.describeTimerNews(news, minutes);
  }

  // ---- The results of the game ----

  // The headline, the reason, and then what shows it. (FR7.1, FR12.4)
  function showComparison() {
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
    const button = createElement('button', { className: 'explain-button', text: '?', testId: id, label: `Explain: ${label}` });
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
    for (const [column, list] of Object.entries(lists)) list.value = String(limits[column] ?? '');
  }

  function readLimits(lists) {
    return Object.fromEntries(Object.entries(lists).map(([column, { value }]) => [column, value === '' ? null : Number(value)]));
  }

  // Says what is missing, and goes there. (FR28.3, FR30.2, FR31.1)
  function showMissing(messageId, refusal, place) {
    byId(messageId).textContent = view.describeMissing(refusal);
    const missing = refusal.reason === 'guess-missing' ? byId(`guess-${engine.GUESSES[0]}`) : limitLists[place][refusal.columns[0]];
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
      showMissing('try-message', refusal, 'tries');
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

  // Boxes to click for who is played, or plain ones. The host can say more about someone. (FR3.1, FR25.4)
  function drawPeople() {
    byId('people').replaceChildren(...game.team.map(({ id }) => createPerson(id)));
  }

  function createPerson(id) {
    const isActing = Boolean(action) && action.personId === id;
    const isPlaying = !isSimulating && id === playingAs;
    const { name, role, capacity, mood, moodWords, turn } = view.describePerson(game.round, id, { isActing, isPlaying });
    const more = host.describePerson ? host.describePerson(id) : { turn };
    const box = createElement(host.playAs ? 'button' : 'div', {
      className: `person${isActing ? ' person-acting' : ''}${more.look ? ` person-${more.look}` : ''}`, testId: `person-${id}`,
    }, [
      createFace(id, mood, 'face-large'),
      ...createPersonName(id, name, { isActing, isPlaying: isPlaying && Boolean(host.playAs) }),
      createElement('span', { className: 'person-role', text: role }),
      createElement('span', { className: 'person-capacity', text: capacity }),
      createElement('span', { className: 'person-turn', text: more.turn }),
      createElement('span', { className: 'person-mood', text: moodWords }),
      more.label && createElement('span', { className: 'person-label', text: more.label }),
    ]);
    if (!host.playAs) return box;
    box.setAttribute('aria-pressed', String(isPlaying));
    box.addEventListener('click', () => host.playAs(id, name));
    return box;
  }

  function drawMessage() {
    byId('message').classList.toggle('message-refused', Boolean(message.isRefusal));
    byId('message').classList.toggle('message-waiting', isNewsBreak);
    byId('message-text').textContent = message.text;
    setOptionalText('message-more', message.more);
    byId('message-options').hidden = message.options.length === 0;
    byId('message-options-title').textContent = message.options.length === 0 ? '' : `${engine.findPerson(game.round, playingAs).name} can now:`;
    byId('message-options-list').replaceChildren(
      ...message.options.map((option) => createElement('li', { text: option })),
    );
  }

  // Which buttons there are, and what is on them, comes from the host. Null means that there is none.
  function drawActions() {
    const { pass, endDay, canSimulate, canLeave } = host.describeActions();
    setOptionalText('pass', pass && pass.text);
    byId('pass').disabled = Boolean(pass) && pass.isOff;
    setOptionalText('end-day', endDay);
    byId('simulation-controls').hidden = !canSimulate;
    byId('leave-board').hidden = !canLeave;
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
    const button = createElement('button', { className: 'stack-button', text: title, testId: `stack-${id}`, label: name });
    button.setAttribute('aria-expanded', String(isOpen));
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
      isOpen && createElement('span', { className: 'stack-close', text: 'Close', isUnread: true }), // The button says it.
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
    const coins = createElement('span', { className: 'card-coins', isUnread: true }, [
      amount && createElement('span', { className: 'coin-amount', text: amount }),
      ...parts.map((part) => {
        const coin = createElement('span', { className: 'coin' });
        coin.style.setProperty('--lost', String(1 - part));
        return coin;
      }),
    ]);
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
    const description = describeCard(card);
    const {
      isSmall, title, titleInFull, isUrgent, coins, batch, state, work, workInFull, tag, tagInFull, trouble, action: buttonText,
    } = description;
    const isHighlighted = message.cardIds.includes(card.id);
    const button = buttonText && createElement('button', {
      className: 'card-action', text: buttonText, testId: `card-${card.id}-action`, label: `${buttonText}: ${titleInFull}`,
    });
    const isActedOn = Boolean(action) && action.cardId === card.id;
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
      isActedOn && createElement('span', { className: 'hit', text: view.describeHit(action), isUnread: true }), // The message says it.
    ]);
    // A click on the button inside also arrives here, so this works with mouse and keyboard.
    element.addEventListener('click', () => host.work(card.id));
    makeDraggable(element, card);
    return element;
  }

  // Someone who only looks can do nothing with a card.
  function describeCard(card) {
    if (playingAs !== null) return view.describeCard(game.round, card, playingAs);
    return { ...view.describeCard(game.round, card, game.team[0].id), action: null };
  }

  // A card, or a closed stack with this card on top. (FR2.5, FR37.5)
  function makeDraggable(element, card) {
    element.draggable = playingAs !== null && !engine.isRoundOver(game.round);
    element.addEventListener('dragstart', (event) => {
      if (host.pickUp) host.pickUp(); // A new day would redraw the board and drop the card.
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
      host.drop(Number(event.dataTransfer.getData('text/plain')), columnId);
    });
  }

  // ---- What was chosen ----

  // The limits and the guess of the introduction, with null for what is still missing. (FR28.1, FR30.1)
  function readChoices() {
    return {
      limits: readLimits(limitLists.intro),
      guess: engine.GUESSES.find((each) => byId(`guess-${each}`).checked) || null,
    };
  }

  // For someone who comes back to an introduction. (FR46.5)
  function fillChoices({ limits, guess }) {
    fillLimitLists(limitLists.intro, limits);
    for (const each of engine.GUESSES) byId(`guess-${each}`).checked = each === guess;
  }

  // A round starts with closed stacks, at the top of a big board, which may still stand where the last one ended. (FR37.5, NFR65)
  function closeStacks() {
    openStacks.clear();
  }

  // ---- Changing the limits (FR29) ----

  // The message stays as it is, also a warning that waits. (FR29.1, FR29.5)
  function openLimitsWindow() {
    if (host.pickUp) host.pickUp();
    fillLimitLists(limitLists.window, game.round.policy.limits);
    byId('limits-window').showModal();
    limitLists.window[engine.WORKING_COLUMNS[0]].focus();
  }

  // The same limits are refused, which leaves everything as "Cancel" does. (FR29.2, FR29.4)
  function confirmLimits() {
    host.changeLimits(readLimits(limitLists.window));
    byId('limits-window').close();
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

  // ---- Clicks ----

  createTimerMinutes();
  listenToClicks({
    'close-characters': () => byId('character-window').close(),
    'start-round': () => host.startRound(readChoices()),
    'change-limits': openLimitsWindow,
    'confirm-limits': confirmLimits,
    'cancel-limits': () => byId('limits-window').close(),
    'try-these-limits': tryLimits,
    pass: (event) => host.pass(event),
    'end-day': (event) => host.endDay(event),
    'leave-board': () => host.leaveBoard(),
    'timer-main': () => host.pressTimer(),
    'timer-reset': () => host.resetTimer(),
    'show-results': () => host.showResults(),
    'toggle-questions': () => showQuestions(byId('questions').hidden),
    'leave-review': () => host.leaveReview(),
  });
  byId('character-window').addEventListener('close', () => characterWindow.onClose()); // Also after Escape. (NFR74)
  byId('limits-window').addEventListener('close', () => host.leaveLimitsWindow());
  byId('timer-minutes').addEventListener('change', () => host.chooseMinutes(Number(byId('timer-minutes').value)));

  window.BoardGameScreens = {
    show, useHost, byId, createElement, listenToClicks, restoreFocus, createOption, setOptionalText, showScreen, findShownScreen, focusTitle, drawTheme, createThemeButtons,
    openCharacterWindow, createDrawing, showIntroduction, showBoard, showBanner, drawPeople, drawMessage, showReview, showReviewResults, drawTimer,
    announceTimer, showComparison, createAllLimitLists, readChoices, fillChoices, openLimitsWindow, showMissing, drawTeamLook, closeStacks,
    findCardPlaces, slideCards, findCoinPlaces, dropCoins,
  };
})();
