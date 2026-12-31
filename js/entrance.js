// Decides what the page starts with: the choice between the two kinds of game, the game of the link, or only the
// game on this computer when there is no service. (FR42)
(function () {
  'use strict';

  const localGame = window.BoardGameLocalGame;
  const address = window.BoardGameOnlineAddress;
  const screens = window.BoardGameScreens;
  const themes = window.BoardGameThemes;
  const words = window.BoardGameOnlineWords;
  const onlinePage = window.BoardGameOnlinePage;
  const { byId } = screens;

  const PUBLIC_PAGE = 'corgi-coder.github.io/agile-board-game-aidlc-project';
  let openGame = ''; // The game of the link that is open now.

  // Nothing is asked for until someone clicks, or opens a link. (NFR87.4)
  function createLink() {
    return window.BoardGameServiceLink.createLink({
      address,
      browser: {
        fetch: window.fetch.bind(window),
        WebSocket: window.WebSocket,
        subtle: window.crypto.subtle,
        get storage() { return window.localStorage; }, // Some browsers refuse this with an error.
        now: () => Date.now(),
        random: Math.random,
        setTimeout: window.setTimeout.bind(window),
        clearTimeout: window.clearTimeout.bind(window),
      },
      onChange: onlinePage.change,
      onRefusal: onlinePage.refuse,
      onConnection: onlinePage.connect,
    });
  }

  function drawFaces(placeId, numbers) {
    const [{ characters }] = themes.THEMES;
    byId(placeId).replaceChildren(...numbers.map((number) => screens.createDrawing(characters[number - 1].drawing, 'happy', 'face-way')));
  }

  // Also the way back, with the reason when a game ended by itself. (BR35.1, BR36.11)
  function showFirstPage(message = '') {
    openGame = '';
    if (window.location.hash) window.location.hash = '';
    screens.drawTheme(themes.THEMES[0].id);
    byId('first-message').textContent = message;
    screens.showScreen('first-page');
    screens.focusTitle('first-title');
  }

  function openOnlineGame(link, gameId) {
    openGame = gameId;
    onlinePage.open(link, gameId, showFirstPage);
  }

  // When it fails, both choices stay as they were. (BR35.4)
  async function startOnlineGame() {
    const button = byId('start-online-game');
    if (button.disabled) return;
    button.disabled = true;
    byId('first-message').textContent = '';
    const link = createLink();
    const answer = await link.startGame();
    button.disabled = false;
    if (byId('first-page').hidden) return; // They went on to the local game meanwhile.
    if (!answer.ok) {
      byId('first-message').textContent = words.describeNoGame(answer, Date.now());
      return;
    }
    openOnlineGame(link, answer.gameId);
    window.location.hash = answer.gameId;
  }

  // Another link in the same window only changes what is behind the "#".
  function noticeOtherLink() {
    if (window.location.hash.slice(1) !== openGame) window.location.reload();
  }

  function start() {
    const gameId = window.location.hash.slice(1);
    const isFromDisk = window.location.protocol === 'file:';
    screens.useHost({ hasNewGame: false, hasLimitsButton: false });
    drawFaces('faces-online', [1, 2, 3, 4, 5, 6]);
    drawFaces('faces-here', [7]);
    byId('play-here').addEventListener('click', () => localGame.start(() => showFirstPage()));
    byId('start-online-game').hidden = isFromDisk;
    screens.setOptionalText('public-page', isFromDisk && `Online games start from the public page: ${PUBLIC_PAGE}`);
    if (isFromDisk) {
      showFirstPage(gameId && words.describeNoGame({ reason: 'from-disk' }, Date.now()));
      return;
    }
    byId('start-online-game').addEventListener('click', startOnlineGame);
    window.addEventListener('hashchange', noticeOtherLink);
    if (gameId) openOnlineGame(createLink(), gameId);
    else showFirstPage();
  }

  // Without a service there is nothing to choose. (FR42.4)
  if (address) start();
  else localGame.start();
})();
