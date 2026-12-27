// Draws the page and handles drags and clicks. The rules live in engine.js, the
// words in view.js and the drawings of the animals in faces.js. All text goes in
// through textContent, never as HTML.
(function () {
  'use strict';

  const engine = window.BoardGameEngine;
  const view = window.BoardGameView;
  const faces = window.BoardGameFaces;
  const SCREENS = ['intro-screen', 'board-screen', 'review-screen', 'results-screen'];
  const CHART = { height: 230, left: 24, right: 10, top: 24, bottom: 34 }; // The space around the bands.

  let game = null;
  let playingAs = engine.TEAM[0].id;
  let message = { text: '', options: [], cardIds: [] };
  let simulationTimer = null; // Set only while the simulation is on. (FR3.11)
  let action = null; // What the simulation just did, while it is on. (FR3.12)
  let isNewsBreak = false; // While the simulation waits so that the news can be read. (FR22.3, FR22.4)
  let tries = []; // The rows of "What if?", in the order in which they were tried. (FR31.6)
  const typicalPlayed = []; // The typical figures of every set of limits played so far. They hold for any game. (FR31.3)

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
    const progress = view.describeProgress(game);
    const days = { 'board-screen': progress.day, 'review-screen': 'Round over' };
    byId('round-name').textContent = shownId === 'results-screen' ? '' : progress.round;
    byId('day').textContent = days[shownId] || '';
    setOptionalText('day-loss', shownId === 'board-screen' && view.describeLosses(game.round).total); // (FR22.13)
    drawLimitsButton(shownId === 'board-screen');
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

  // The guess is empty every time, so that an old one never counts twice. (FR1.5, FR28.1, FR30.1, FR30.2)
  function showIntroduction() {
    const { title, text, news, plans, hint, asksForGuess } = view.describeIntroduction(game);
    byId('intro-title').textContent = title;
    byId('intro-text').textContent = text;
    byId('intro-text').append(createElement('span', { className: 'intro-news', text: news })); // (FR18.9)
    byId('intro-text').append(createElement('span', { className: 'intro-news', text: plans })); // (FR22.11)
    byId('intro-hint').textContent = hint || '';
    byId('choose-limits').hidden = !hint;
    byId('make-guess').hidden = !asksForGuess;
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

  // The round just played, before going on. (FR9.1, FR9.2, FR9.3)
  function showReview() {
    const { title, guess, limits, figures, pileUp, chart, questions, leaveText } = view.describeReview(game);
    byId('review-title').textContent = title;
    setOptionalText('review-guess', guess); // (FR30.4)
    setOptionalText('review-limits', limits); // (FR28.5)
    drawFigures('review', figures, 'review-explanation', game.roundIndex);
    byId('review-pile-up').replaceChildren(...createPileSummary(pileUp), ...createPileCards(pileUp));
    byId('review-legend').replaceChildren(...createLegend(chart));
    byId('review-chart').replaceChildren(...createChart(chart, 410, 'review-numbers'));
    byId('questions-list').replaceChildren(...questions.map((question) => createElement('li', { text: question })));
    byId('leave-review').textContent = leaveText;
    showQuestions(false);
    showScreen('review-screen');
    focusTitle('review-title');
  }

  // Hidden every time a review opens. (FR9.4)
  function showQuestions(areShown) {
    byId('questions').hidden = !areShown;
    byId('toggle-questions').setAttribute('aria-expanded', String(areShown));
    byId('toggle-questions').textContent = areShown ? 'Hide the questions' : 'Show questions for the group';
  }

  // The headline, the reason, and then what shows it. (FR7.1, FR12.4)
  function showResults() {
    const { headline, reason, note, loss, figures, limits, rounds } = view.describeComparison(game);
    byId('results-headline').textContent = headline;
    setOptionalText('results-reason', reason);
    setOptionalText('results-note', note);
    setOptionalText('results-loss', loss); // (FR32.1)
    drawFigures('results', figures, 'explanation');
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

  // Puts a labelled list for each column into this place, and gives them back by column.
  function createLimitLists(placeId) {
    const { empty, numbers, columns } = view.describeLimitLists();
    const lists = {};
    byId(placeId).append(...columns.map(({ id, name }) => {
      const list = createElement('select', { testId: `${placeId}-${id}` }, [
        createOption('', empty), ...numbers.map((number) => createOption(String(number), String(number))),
      ]);
      list.id = `${placeId}-${id}`;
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

  const limitLists = {
    intro: createLimitLists('intro-limits'),
    window: createLimitLists('window-limits'),
    tries: createLimitLists('try-limits'),
  };

  // With null, all three are empty.
  function fillLimitLists(lists, limits) {
    for (const [column, list] of Object.entries(lists)) list.value = limits ? String(limits[column]) : '';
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

  // The 200 other games are played once for each set of limits. (NFR52)
  function findTypical(limits) {
    const known = typicalPlayed.find((each) => engine.areSameLimits(each.limits, limits));
    if (known) return known.typical;
    const typical = engine.playTypicalGames(limits);
    typicalPlayed.push({ limits, typical });
    return typical;
  }

  // (FR31.1, FR31.3, FR31.6, FR31.7)
  function tryLimits() {
    const limits = readLimits(limitLists.tries);
    const refusal = engine.whyNotLimits(limits);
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

  // Someone's animal in their mood. Screen readers skip it, because the words say the same. (FR24.4, FR24.5, FR25.4)
  function createFace(personId, mood, className) {
    const animal = game.animals[personId];
    const { head, marks } = faces.describeFace(animal, mood);
    const drawShape = ([tag, attributes]) => createSvg(tag, attributes);
    const face = createSvg('svg', {
      class: `face ${className}`, viewBox: '0 0 64 64', 'aria-hidden': 'true', 'data-animal': animal, 'data-mood': mood,
    });
    const roundHead = createSvg('g', { 'clip-path': 'url(#face-circle)' });
    roundHead.append(...head.map(drawShape));
    face.append(roundHead, ...marks.map(drawShape));
    return face;
  }

  // (FR3.1, FR25.4)
  function drawPeople() {
    byId('people').replaceChildren(...engine.TEAM.map(({ id }) => {
      const { name, role, capacity, mood, moodWords, turn } = view.describePerson(game.round, id);
      const isActing = Boolean(action) && action.personId === id;
      const isPlaying = !isSimulating() && id === playingAs;
      const button = createElement('button', { className: `person${isActing ? ' person-acting' : ''}`, testId: `person-${id}` }, [
        createFace(id, mood, 'face-large'),
        createElement('span', { className: 'person-name', text: view.describePersonName(id, { isActing, isPlaying }) }),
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
    const { name } = engine.findPerson(playingAs);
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
    const { name } = engine.findPerson(playingAs);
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

  function createPart(column, part) {
    const cards = part.cards.map(createCard);
    return createElement('div', { className: `part part-${part.id || column.id}` }, [
      part.name && createElement('h4', { text: `${part.name}: ${cards.length}` }),
      createElement('ul', {
        className: 'cards',
        testId: part.id ? `cards-${column.id}-${part.id}` : `cards-${column.id}`,
      }, cards),
    ]);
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
    return [coins, createElement('span', { className: 'visually-hidden', text: words })];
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
    return [element, createElement('span', { className: 'visually-hidden', text: wordsInFull })];
  }

  // What is left to do on a card, and who is on it. (FR2.2, FR24.7)
  function createSecondLine({ work, workInFull, people, peopleInFull }) {
    const names = people && people.map(({ name }) => name).join(' + ');
    return createElement('div', { className: 'card-line' }, [
      ...createShortened(createElement('span', { text: work }), work, workInFull),
      ...(people ? createShortened(createPeopleOnCard(people), names, peopleInFull) : []),
    ]);
  }

  // (FR2.2, FR4.6, FR18.1, FR22.1, FR22.2)
  function createCard(card) {
    const description = view.describeCard(game.round, card, playingAs);
    const { title, isUrgent, coins, batch, state, tag, trouble, action: buttonText } = description;
    const isHighlighted = message.cardIds.includes(card.id);
    const button = buttonText && createElement('button', {
      className: 'card-action', text: buttonText, testId: `card-${card.id}-action`,
    });
    if (button) {
      button.type = 'button';
      button.setAttribute('aria-label', `${buttonText}: ${title}`);
    }
    const isActedOn = Boolean(action) && action.cardId === card.id;
    const hit = isActedOn && createElement('span', { className: 'hit', text: view.describeHit(action) });
    if (hit) hit.setAttribute('aria-hidden', 'true'); // The message says the same.
    const element = createElement('li', {
      className: `card card-${state}${button ? ' card-workable' : ''}${isHighlighted ? ' card-highlighted' : ''}`
        + `${trouble ? ` card-${trouble}` : ''}${tag ? ' card-tagged' : ''}${isUrgent ? ' card-urgent' : ''}`
        + `${isActedOn ? ` card-acted-on card-${action.type}` : ''}`,
      testId: `card-${card.id}`,
    }, [
      createElement('div', { className: 'card-line' }, [
        createElement('span', { className: 'card-title', text: title }),
        batch && createElement('span', { className: 'card-batch', text: batch }),
        button,
      ]),
      ...createCoins(coins), // Placed on the edge by the style sheet, and read out after the title.
      description.work && createSecondLine(description),
      tag && createElement('span', { className: 'card-tag', text: tag }),
      hit,
    ]);
    // A click on the button inside also arrives here, so this works with mouse and keyboard.
    element.addEventListener('click', () => workOnCard(card.id));
    element.draggable = !engine.isRoundOver(game.round);
    element.addEventListener('dragstart', (event) => {
      stopSimulation(); // A new day would redraw the board and drop the card.
      event.dataTransfer.setData('text/plain', String(card.id));
      event.dataTransfer.effectAllowed = 'move';
      if (engine.canTake(game.round, playingAs, card.id)) showWhereToDrop(engine.nextColumn(card.column));
    });
    element.addEventListener('dragend', () => showWhereToDrop(null));
    return element;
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
    showMove(cardId, result, () => view.describeTake(playingAs, cardId, columnId, result));
  }

  function passTurn() {
    stopSimulation();
    const result = engine.pass(game.round, playingAs);
    showMove(null, result, () => view.describePass(playingAs));
  }

  // Starts nothing while a limit or the guess is missing. (FR28.3, FR30.2)
  function startRound() {
    const guess = engine.GUESSES.find((each) => byId(`guess-${each}`).checked);
    const result = engine.startRound(game, { limits: readLimits(limitLists.intro), guess });
    if (!result.ok) {
      showMissing('intro-message', result, limitLists.intro);
      return;
    }
    say(view.describeDay(game));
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
    const milliseconds = chosenSpeed().secondsPerAction * 1000;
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

  function findCardPlaces() {
    return new Map(findCardsOnBoard().map((card) => {
      const { left, top } = card.getBoundingClientRect();
      return [card.dataset.testid, { left, top, list: card.parentElement.dataset.testid }];
    }));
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

  function findCoinPlaces() {
    if (wantsLessMotion()) return new Map();
    return new Map(findCardsOnBoard().map((card) => [
      card.dataset.testid, card.querySelector('.card-coins').getBoundingClientRect(),
    ]));
  }

  // Coins fall from where a card is now, or was before it left the board. They lie above the page, so that
  // the board can be drawn again while they fall.
  function dropCoins(before) {
    if (wantsLessMotion()) return;
    const after = findCoinPlaces();
    for (const { cardId, count, isBig } of view.describeLosses(game.round).falling) {
      const place = after.get(`card-${cardId}`) || before.get(`card-${cardId}`);
      if (place) for (let index = 0; index < count; index += 1) dropCoin(place, index, isBig);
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

  // On to the next round, or after the last one to the results. (FR9.1)
  function leaveReview() {
    if (engine.startNextRound(game).ok) showIntroduction();
    else showResults();
  }

  // Randomness enters here and nowhere else. (FR1.4, FR3.3)
  function startNewGame() {
    stopSimulation();
    game = engine.newGame(Math.floor(Math.random() * engine.SEED_COUNT));
    [{ id: playingAs }] = engine.TEAM;
    for (const lists of Object.values(limitLists)) fillLimitLists(lists, null); // (FR28.1, FR31.6)
    showIntroduction();
  }

  byId('new-game').addEventListener('click', startNewGame);
  byId('play-again').addEventListener('click', startNewGame);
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
  byId('toggle-questions').addEventListener('click', () => showQuestions(byId('questions').hidden));
  byId('leave-review').addEventListener('click', leaveReview);
  startNewGame();
})();
