// Draws the page and handles drags and clicks. The rules live in engine.js and
// the words in view.js. All text goes in through textContent, never as HTML.
(function () {
  'use strict';

  const engine = window.BoardGameEngine;
  const view = window.BoardGameView;
  const SCREENS = ['intro-screen', 'board-screen', 'results-screen'];

  let game = null;
  let playingAs = engine.TEAM[0].id;
  let message = { text: '', options: [], cardIds: [] };
  let simulationTimer = null; // Set only while the simulation is on. (FR3.11)
  let action = null; // What the simulation just did, while it is on. (FR3.12)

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
    byId('round-name').textContent = shownId === 'results-screen' ? '' : progress.round;
    byId('day').textContent = shownId === 'board-screen' ? progress.day : '';
  }

  // (FR1.5)
  function showIntroduction() {
    const { title, text, reason } = view.describeIntroduction(game);
    byId('intro-title').textContent = title;
    byId('intro-text').textContent = text;
    byId('intro-reason').textContent = reason || '';
    byId('intro-reason').hidden = !reason; // (FR4.5)
    showScreen('intro-screen');
    byId('intro-title').focus();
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

  // (FR7.1)
  function showResults() {
    const { rounds, rows } = view.describeResults(game.results);
    byId('results-head').replaceChildren(
      createElement('td'),
      ...rounds.map((round) => createHeading(round, 'col')),
    );
    byId('results-body').replaceChildren(...rows.map(({ label, hint, explanation, values }, index) => {
      const heading = createHeading(label, 'row');
      heading.append(createExplanation(label, explanation, `explanation-${index + 1}`));
      heading.append(createElement('span', { className: 'hint', text: hint }));
      return createElement('tr', {}, [heading, ...values.map((value) => createElement('td', { text: value }))]);
    }));
    showScreen('results-screen');
    byId('results-title').focus();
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

  // ---- The board screen ----

  // (FR3.1)
  function drawPeople() {
    byId('people').replaceChildren(...engine.TEAM.map(({ id }) => {
      const { name, role, capacity, switching, turn } = view.describePerson(game.round, id);
      const isActing = Boolean(action) && action.personId === id;
      const isPlaying = !isSimulating() && id === playingAs;
      const button = createElement('button', { className: `person${isActing ? ' person-acting' : ''}`, testId: `person-${id}` }, [
        createElement('span', { className: 'person-name', text: view.describePersonName(id, { isActing, isPlaying }) }),
        createElement('span', { className: 'person-role', text: role }),
        createElement('span', { className: 'person-capacity', text: capacity }),
        createElement('span', { className: 'person-turn', text: turn }),
        createElement('span', { className: 'person-switching', text: switching }),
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
    byId('leave-board').textContent = isLastRound() ? 'See the results' : 'Go to the next round';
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
    byId('simulation-speed').textContent = chosenSpeed().name;
    byId('simulation').setAttribute('aria-valuetext', chosenSpeed().name);
  }

  function isLastRound() {
    return game.roundIndex === engine.ROUND_POLICIES.length - 1;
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

  // (FR2.2, FR4.6)
  function createCard(card) {
    const { title, batch, state, work, people, action: buttonText } = view.describeCard(game.round, card, playingAs);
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
        + `${isActedOn ? ` card-acted-on card-${action.type}` : ''}`,
      testId: `card-${card.id}`,
    }, [
      createElement('div', { className: 'card-line' }, [
        createElement('span', { className: 'card-title', text: title }),
        batch && createElement('span', { className: 'card-batch', text: batch }),
        button,
      ]),
      work && createElement('div', { className: 'card-line' }, [
        createElement('span', { text: work }),
        people && createElement('span', { text: people }),
      ]),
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

  function startRound() {
    engine.startDay(game.round);
    say(view.describeDay(game));
    byId('end-day').focus();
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
    engine.endDayOfGame(game);
    say(view.describeDay(game));
    if (engine.isRoundOver(game.round)) byId('leave-board').focus();
  }

  // The simulation plays the same automatic turns as "End day", one action at a time. (FR3.11)
  // It starts when the slider is let go, so that the warning about unused points comes once.
  function startSimulation(event) {
    if (!isSimulating() && chosenSpeed().secondsPerAction !== null && mayEndDay(event)) simulateNextAction();
  }

  // While the slider moves: another speed counts from the next action, and "Off" stops at once.
  function changeSimulationSpeed() {
    if (chosenSpeed().secondsPerAction === null) stopSimulation();
    drawSimulationSpeed();
  }

  // Draws each action after the timer is set, so that the page already knows it is on.
  function simulateNextAction() {
    const milliseconds = chosenSpeed().secondsPerAction * 1000;
    simulationTimer = setTimeout(simulateNextAction, milliseconds);
    byId('board').style.setProperty('--action-time', `${milliseconds}ms`);
    const before = findCardPlaces();
    action = engine.nextAutomaticAction(game.round);
    if (action) say(view.describeAction(game.round, action));
    else goToNextDay();
    slideCards(before, milliseconds * 0.6);
    if (engine.isRoundOver(game.round)) stopSimulation();
  }

  // Leaves the board as it is, because the player may be dragging a card on it.
  function stopSimulation() {
    if (!isSimulating()) return;
    clearTimeout(simulationTimer);
    simulationTimer = null;
    action = null;
    drawPeople();
    drawSimulation();
  }

  // ---- Cards that slide to their new place (FR3.12) ----

  function findCardPlaces() {
    return new Map([...document.querySelectorAll('.card')].map((card) => {
      const { left, top } = card.getBoundingClientRect();
      return [card.dataset.testid, { left, top, list: card.parentElement.dataset.testid }];
    }));
  }

  // The board is already drawn, so each card that changed lists starts from where it was before.
  // The others just close the gap: a whole column in motion would hide the card that matters.
  function slideCards(before, milliseconds) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const after = findCardPlaces();
    for (const card of document.querySelectorAll('.card')) {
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

  function leaveBoard() {
    if (engine.startNextRound(game).ok) showIntroduction();
    else showResults();
  }

  // Randomness enters here and nowhere else. (FR1.4, FR3.3)
  function startNewGame() {
    stopSimulation();
    game = engine.newGame(Math.floor(Math.random() * 4294967296));
    [{ id: playingAs }] = engine.TEAM;
    showIntroduction();
  }

  byId('new-game').addEventListener('click', startNewGame);
  byId('play-again').addEventListener('click', startNewGame);
  byId('start-round').addEventListener('click', startRound);
  byId('pass').addEventListener('click', passTurn);
  byId('end-day').addEventListener('click', endDay);
  byId('simulation').addEventListener('input', changeSimulationSpeed);
  byId('simulation').addEventListener('change', startSimulation);
  byId('leave-board').addEventListener('click', leaveBoard);
  startNewGame();
})();
