'use strict';

// Clicks through online games: the real page of everyone, on the real service, both on stand-ins.
// How the page looks is not checked here.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const themes = require('../js/themes.js');
const view = require('../js/view.js');
const { openBrowser, openOnlineGame, startService } = require('./helpers/online-browser.js');

const START = Date.UTC(2026, 11, 28, 9, 0, 0);

// ---- The first page (FR42) ----

test('FR42.1 FR42.2 BR35.1 NFR87.4 "Play here" opens the start screen of today, and nothing was asked for', async () => {
  const page = openBrowser(await startService());
  assert.equal(page.shownScreen(), 'first-page');
  assert.equal(page.byId('faces-online').children.length, 6);
  await page.click('play-here');
  assert.equal(page.shownScreen(), 'setup-screen');
  await page.click('back-to-first');
  assert.equal(page.shownScreen(), 'first-page');
  await page.click('play-here');
  await page.click('start-game');
  await page.click('start-round');
  assert.equal(page.shownScreen(), 'board-screen');
  assert.ok(page.isShown('end-day') && page.isShown('simulation-controls') && !page.isShown('facilitator-bar'));
  assert.deepEqual([page.requests, page.sockets.length, page.storage.size], [[], 0, 0]);
});

test('FR42.3 BR35.3 a page from disk names the public page, and never tries to connect, also not with a link', async () => {
  const service = await startService();
  for (const hash of ['', `#${'a'.repeat(22)}`]) {
    const page = openBrowser(service, { protocol: 'file:', hash });
    assert.equal(page.shownScreen(), 'first-page');
    assert.equal(page.isShown('start-online-game'), false);
    assert.equal(page.text('public-page'), 'Online games start from the public page: corgi-coder.github.io/agile-board-game-aidlc-project');
    assert.equal(page.text('first-message') !== '', hash !== '');
    assert.deepEqual([page.requests, page.sockets.length], [[], 0]);
    await page.click('play-here');
    assert.equal(page.shownScreen(), 'setup-screen');
  }
});

test('FR42.4 without an address of the service the page is the local game only', async () => {
  const page = openBrowser(await startService(), { address: '' });
  assert.equal(page.shownScreen(), 'setup-screen');
  assert.equal(page.isShown('back-to-first'), false);
});

test('NFR80.1 NFR80.3 BR35.4 when the service does not answer, the page says so after 10 seconds, and the local game works', async () => {
  const service = await startService();
  const page = openBrowser(service);
  page.setOffline(true);
  await page.click('start-online-game');
  assert.equal(page.byId('start-online-game').disabled, true);
  service.clock.now += 10000;
  page.runTimers();
  await page.settle();
  assert.match(page.text('first-message'), /^Online play is not available right now\. .* You can still play on this computer\.$/);
  assert.equal(page.byId('start-online-game').disabled, false);
  await page.click('play-here');
  assert.equal(page.shownScreen(), 'setup-screen');
});

test('FR43.9 BR36.11 a dead link says so on the first page, without endless waiting', async () => {
  const page = openBrowser(await startService(), { hash: `#${'x'.repeat(22)}` });
  await page.settle();
  assert.equal(page.shownScreen(), 'first-page');
  assert.equal(page.text('first-message'), 'This game does not exist, or it was closed.');
  assert.equal(page.location.hash, '');
});

// ---- The lobby (FR43) ----

test('FR43.1 FR43.4 the facilitator gets the link with a button that copies it, and everyone sees who has joined', async () => {
  const { facilitator, players: [jo, kim], hash, service } = await openOnlineGame(['Jo', '<b>Kim</b>']);
  const link = `${service.PAGE}/agile-board-game-aidlc-project/${hash}`;
  assert.match(hash, /^#[\w-]{22}$/);
  assert.equal(facilitator.byId('game-link').value, link);
  await facilitator.click('copy-link');
  assert.deepEqual([facilitator.copied, facilitator.text('copy-link')], [[link], 'Copied']);
  service.clock.now += 2000;
  facilitator.runTimers();
  assert.equal(facilitator.text('copy-link'), 'Copy the link');
  for (const page of [facilitator, jo, kim]) {
    assert.equal(page.shownScreen(), 'lobby-screen');
    assert.equal(page.text('lobby-count'), '2 of 12 players have joined');
    assert.match(page.text('joined'), /Jo.*<b>Kim<\/b>.*Free place/); // As typed. (NFR86.1)
  }
  assert.equal(facilitator.text('lobby-title'), 'Invite the players');
  assert.deepEqual([facilitator, jo].map((page) => [page.isShown('invite'), page.isShown('lobby-themes'), page.isShown('lobby-buttons')]), [[true, true, true], [false, false, false]]);
  assert.equal(jo.text('lobby-state'), 'You have joined. The game starts when the facilitator is ready.');
});

test('FR43.2 FR43.5 BR36.7 a player picks a character, an empty box shows the ready-made name, and both can change', async () => {
  const room = await openOnlineGame(['Jo']);
  const page = await room.open();
  const { characters } = themes.THEMES[0];
  assert.equal(page.byId('join-name').placeholder, characters[1].name);
  await page.click('join-face');
  await page.press(page.find('character-5', 'character-choices'));
  assert.equal(page.byId('join-name').placeholder, characters[4].name);
  await page.click('join-game');
  assert.match(room.facilitator.text('joined'), new RegExp(characters[4].name));
  await page.click('change-me');
  page.byId('join-name').value = 'Bea';
  await page.click('join-game');
  assert.match(room.facilitator.text('joined'), /Jo.*Bea/);
  await room.facilitator.press(room.facilitator.find('online-theme-nature', 'lobby-themes'));
  assert.equal(page.document.documentElement.dataset.theme, 'nature');
  await page.click('leave-game');
  assert.equal(room.facilitator.text('lobby-count'), '1 of 12 players has joined'); // They can still join, and did not choose to watch.
  assert.equal(page.isShown('join-part'), true);
});

test('FR43.3 with too few players the button says why, and when it is full a visitor can only watch', async () => {
  const few = await openOnlineGame(['Jo']);
  assert.equal(few.facilitator.byId('start-online').disabled, true);
  assert.equal(few.facilitator.text('start-reason'), 'At least 2 players are needed.');
  const { open } = await openOnlineGame(Array(12).fill(''));
  const late = await open();
  assert.deepEqual([late.shownScreen(), late.isShown('join-part'), late.text('lobby-state')], ['lobby-screen', false, 'All 12 places are taken. You can watch.']);
});

test('FR43.4 whoever watches can give a name, and everyone sees it in the lobby and in the game', async () => {
  const room = await openOnlineGame(['Jo', 'Kim'], { watchers: 1 });
  const { watching: [page], facilitator, players: [jo] } = room;
  assert.equal(facilitator.isShown('lobby-watchers'), false);
  page.byId('join-name').value = '<b>Ana</b>';
  await page.click('just-watch');
  for (const each of room.everyone) assert.equal(each.text('lobby-watchers'), 'Watching: <b>Ana</b>'); // As typed. (NFR86.1)
  assert.equal(jo.isShown('watchers'), false); // The top bar has it only in the game.
  page.setOffline(true);
  await room.pass(20);
  page.setOffline(false);
  await room.pass(20);
  assert.equal(facilitator.text('lobby-watchers'), 'Watching: <b>Ana</b>'); // Said again after a lost connection.
  await room.start();
  for (const each of room.everyone) assert.deepEqual([each.isShown('watchers'), each.text('watcher-count'), each.text('watcher-names')], [true, '1 watching', '<b>Ana</b>']);
});

test('FR43.5 each visitor starts with a character of their own, by chance and one that is free', async () => {
  const room = await openOnlineGame([]);
  const { characters } = themes.THEMES[0];
  const nameOf = (page) => page.byId('join-name').placeholder;
  const first = await room.open({ random: () => 0.5 });
  const second = await room.open({ random: () => 0.99 });
  assert.deepEqual([nameOf(first), nameOf(second)], [characters[6].name, characters[11].name]);
  const same = await room.open({ random: () => 0.5 });
  await first.click('join-game');
  assert.match(room.facilitator.text('joined'), new RegExp(characters[6].name)); // The one that they saw.
  assert.notEqual(nameOf(same), characters[6].name);
  assert.equal(nameOf(second), characters[11].name); // It does not change without a reason.
  await room.facilitator.press(room.facilitator.find('online-theme-nature', 'lobby-themes'));
  assert.equal(nameOf(second), themes.THEMES[1].characters[11].name);
});

test('FR43.5 everyone in the lobby sees which theme the facilitator picked', async () => {
  const room = await openOnlineGame(['Jo'], { watchers: 1 });
  const { facilitator, players: [jo], watching: [visitor] } = room;
  assert.equal(facilitator.isShown('lobby-theme'), false); // They have the three buttons.
  for (const page of [jo, visitor]) assert.equal(page.text('lobby-theme').trim(), 'Theme: At the Office');
  await facilitator.press(facilitator.find('online-theme-adventure', 'lobby-themes'));
  for (const page of [jo, visitor]) assert.equal(page.text('lobby-theme').trim(), 'Theme: On a Quest');
});

test('FR43.3 "Just watch" and "Join after all"', async () => {
  const { watching: [page], facilitator } = await openOnlineGame(['Jo'], { watchers: 1 });
  assert.equal(facilitator.text('lobby-count'), '1 of 12 players has joined');
  await page.click('just-watch');
  assert.equal(facilitator.text('lobby-count'), '1 of 12 players has joined, and 1 person is watching');
  assert.deepEqual([page.text('lobby-state'), page.isShown('join-part')], ['You are watching.', false]);
  assert.equal(facilitator.text('lobby-watchers'), 'Watching: 1 guest');
  await page.click('join-after-all');
  assert.equal(page.isShown('join-part'), true);
});

test('FR43.4 FR46.1 who only watches is still watching after a lost connection', async () => {
  const room = await openOnlineGame(['Jo'], { watchers: 1 });
  const { watching: [page], facilitator, service } = room;
  await page.click('just-watch');
  await service.hangUp(page.sockets.at(-1).socket);
  page.sockets.at(-1).onclose({});
  await room.pass(3);
  assert.equal(page.sockets.length, 2);
  assert.deepEqual([page.isShown('connection'), page.text('lobby-state')], [true, 'You are watching.']);
  assert.equal(facilitator.text('lobby-count'), '1 of 12 players has joined, and 1 person is watching');
});

test('FR43.7 BR36.9 removing asks first with the name, and the person reads it, in the lobby and in a game', async () => {
  const room = await openOnlineGame(['Jo', 'Kim', 'Bea']);
  const { facilitator, players: [jo, kim] } = room;
  const cross = facilitator.byId('joined').querySelectorAll('.joined-remove')[0];
  assert.equal(cross.attributes['aria-label'], 'Remove Jo');
  await facilitator.press(cross);
  assert.equal(facilitator.text('confirm-text'), 'Remove Jo from the game? They cannot join again.');
  await facilitator.click('confirm-no');
  assert.match(facilitator.text('joined'), /Jo/);
  await facilitator.press(cross);
  await facilitator.click('confirm-yes');
  assert.doesNotMatch(facilitator.text('joined'), /Jo/);
  assert.deepEqual([jo.text('lobby-state'), jo.isShown('join-part')], ['The facilitator removed you from this game. You can still watch.', false]);
  await room.start();
  await facilitator.click('lead-remove');
  await facilitator.press(facilitator.byId('remove-names').children[0]);
  assert.match(facilitator.text('confirm-text'), /^Remove Kim from the game\? The computer will play for them\./);
  await facilitator.click('confirm-yes');
  assert.match(kim.text('message-text'), /^The facilitator removed you from this game\. You can still watch\./);
  assert.ok(facilitator.people()[0].includes('Removed') && !facilitator.people()[0].includes('Kim'));
  assert.equal(kim.actions().length, 0);
});

// ---- The board (FR44) ----

test('FR44.1 FR44.7 BR37.6 each player works for their own person, at the same time, and everyone sees it', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'], { watchers: 1 })).start();
  const { facilitator, players: [jo, kim], watching: [watcher] } = room;
  for (const page of room.everyone) assert.equal(page.shownScreen(), 'board-screen');
  assert.ok(jo.people()[0].includes('Jo') && jo.people()[0].includes('You'));
  assert.ok(jo.people()[1].includes('Busy'));
  assert.deepEqual([facilitator, watcher].map((page) => [page.actions().length, page.isShown('pass')]), [[0, false], [0, false]]);
  assert.match(watcher.text('message-text'), /^You are watching\. Day 1 begins\./);
  for (const page of [jo, kim]) {
    assert.deepEqual(['end-day', 'simulation-controls', 'leave-board', 'new-game', 'facilitator-bar'].map((id) => page.isShown(id)), Array(5).fill(false));
    assert.equal(page.text('pass'), 'Clock out');
  }
  await jo.press(jo.actions()[0]);
  assert.match(jo.text('message-text'), /^Jo spent /);
  assert.match(kim.text('message-text'), /^Day 1 begins\./); // Not the move of someone else. (Checks on the page)
  await kim.press(kim.actions()[0]);
  assert.match(jo.text('message-text'), /^Jo spent /);
});

test('BR40.1 while a move has no answer, another click does nothing', async () => {
  const { players: [jo] } = await (await openOnlineGame(['Jo', 'Kim'])).start();
  const [action] = jo.actions();
  jo.startPress(action);
  jo.startPress(action);
  assert.equal(jo.byId('board').classList.contains('board-waiting'), true);
  await jo.settle();
  assert.equal(jo.byId('board').classList.contains('board-waiting'), false);
  assert.match(jo.text('message-text'), /^Jo spent /); // Not a refusal of the second one.
});

test('BR37.3 when the day ends in the middle of a click, the click counts for the day that was on the screen', async () => {
  const { players: [jo], facilitator } = await (await openOnlineGame(['Jo', 'Kim'])).start();
  const card = jo.actions().find((each) => each.className === 'card-action');
  jo.listeners.document.pointerdown({});
  await facilitator.click('lead-end-day');
  assert.equal(jo.text('day'), 'Day 1 of 10'); // The board waits, or the click would be lost.
  await jo.press(card);
  assert.match(jo.text('message-text'), /^That day had just ended\./);
  assert.equal(jo.text('day'), 'Day 2 of 10');
});

test('FR44.4 BR37.5 clocking out with work left asks once more, and says what is lost', async () => {
  const { players: [jo], facilitator } = await (await openOnlineGame(['Jo', 'Kim'])).start();
  await jo.click('pass');
  assert.deepEqual([jo.text('pass'), /points are lost when you clock out/.test(jo.text('message-text'))], ['Clock out anyway', true]);
  await jo.click('pass');
  assert.ok(facilitator.people()[0].includes('Finished'));
  assert.equal(jo.byId('pass').disabled, true);
  assert.match(jo.text('message-more'), /^You are finished for today\. 1 of 2 players has finished today\./);
});

test('FR44.3 BR37.4 a refused move says why, only to the one who tried', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'])).start();
  await room.playRound();
  await room.facilitator.click('show-results');
  await room.facilitator.click('leave-review');
  room.facilitator.byId('guess-more').checked = true;
  await room.facilitator.change('make-guess');
  await room.facilitator.click('start-round');
  const { players: [jo, kim] } = room;
  const take = (page, card, column) => {
    page.byId('board').children.find(({ dataset }) => dataset.testid === `column-${column}`).listeners.drop({ preventDefault() {}, dataTransfer: { getData: () => String(card) } });
    return page.settle();
  };
  await take(jo, 1, 'analysis');
  assert.match(jo.text('message-text'), /^Jo took Card 1 into Analysis\./);
  await take(kim, 1, 'analysis');
  assert.equal(kim.text('message-text'), 'Jo took card 1 just before you.');
  assert.equal(kim.byId('message').classList.contains('message-refused'), true);
  assert.match(jo.text('message-text'), /^Jo took Card 1/);
});

test('FR44.6 BR38.6 the facilitator ends the day, and everyone reads the news of the new one', async () => {
  const { facilitator, players: [jo], service } = await (await openOnlineGame(['Jo', 'Kim'])).start();
  await facilitator.click('lead-end-day');
  assert.match(jo.text('day'), /^Day 2 of 10$/);
  assert.match(jo.text('message-text'), /^Day 2\. Work on your cards, or clock out when you are done\./);
  assert.match(facilitator.text('message-text'), /^Day 2 begins\./);
  assert.ok(service.clock.now >= START);
});

// ---- Your move, and away (FR45) ----

test('FR45.2 NFR90.2 BR39.2 the alert comes after 10 seconds, counts down, is read out twice at most, and goes with a move', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'])).start();
  const { players: [jo], facilitator } = room;
  await room.pass(9.5);
  assert.equal(jo.isShown('your-move'), false);
  await room.pass(1);
  assert.deepEqual([jo.text('your-move'), jo.document.title, facilitator.isShown('your-move')], ['Your move, Jo!', 'Your move!', false]);
  const news = new Set();
  for (let count = 0; count < 24; count += 1) {
    news.add(jo.text('online-news'));
    await room.pass(0.5);
  }
  assert.match(jo.text('your-move'), /^Your move, Jo! The computer takes over in \d+ seconds$/);
  assert.deepEqual([...news], ['Your move, Jo!', 'The computer takes over in 10 seconds.']);
  await jo.press(jo.actions()[0]);
  assert.deepEqual([jo.isShown('your-move'), jo.document.title], [false, 'Agile board game']);
});

test('FR45.3 FR45.6 BR39.5 after 30 seconds "Away" is on every screen, and any key brings the player back', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim', 'Sam'])).start();
  const { players: [jo, kim], facilitator } = room;
  await room.pass(20);
  if (kim.actions().length) await kim.press(kim.actions()[0]);
  await room.pass(10.5);
  for (const page of room.everyone) assert.ok(page.people()[0].includes('Away'));
  assert.match(facilitator.text('message-text'), /^Jo( and Sam)? ha(s|ve) been away for a while\. The computer will finish their day\.$/);
  jo.listeners.document.keydown({});
  await jo.settle();
  assert.ok(!kim.people()[0].includes('Away'));
  assert.match(jo.text('message-text'), /^You are back\. (Carry on\.|The computer finished your day)/);
});

test('FR45.6 NFR85.1 an away player who moves the mouse is back, and is not cut off for it', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim', 'Sam'])).start();
  const { players: [jo, kim], service } = room;
  await room.pass(20);
  if (kim.actions().length) await kim.press(kim.actions()[0]);
  await room.pass(10.5);
  assert.ok(jo.people()[0].includes('Away'));
  for (let count = 0; count < 60; count += 1) jo.listeners.document.pointermove({});
  await jo.settle();
  assert.ok(!kim.people()[0].includes('Away'));
  assert.equal(jo.isShown('connection'), false);
  assert.ok(!service.logs.some((line) => line.includes('connection-cut-off')));
});

test('FR45.6 BR39.5 an away player also comes back during a review', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'])).start();
  const { players: [jo] } = room;
  await room.pass(31);
  await room.playRound();
  const isAway = async () => (await room.service.roomOf(room.hash.slice(1))).instance.online.places[0].isAway;
  assert.deepEqual([jo.shownScreen(), await isAway()], ['review-screen', true]);
  jo.listeners.document.keydown({});
  await jo.settle();
  assert.equal(await isAway(), false);
});

test('FR45.7 BR39.6 the facilitator pauses the clocks, everyone reads it, and the same button starts them', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'])).start();
  const { players: [jo], facilitator } = room;
  assert.equal(facilitator.text('lead-clocks'), 'Pause the clocks');
  await facilitator.click('lead-clocks');
  assert.equal(facilitator.text('lead-clocks'), 'Start the clocks');
  assert.match(jo.text('message-more'), /^The clocks are paused\. Take your time\./);
  await room.pass(15);
  assert.equal(jo.isShown('your-move'), false);
  await facilitator.click('lead-clocks');
  assert.equal(facilitator.text('lead-clocks'), 'Pause the clocks');
});

test('FR45.8 BR39.7 when everyone is away the computer plays on, and the facilitator reads it', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'])).start();
  await room.pass(31);
  assert.equal(room.facilitator.text('day'), 'Day 2 of 10');
  assert.equal(room.facilitator.text('message-text'), 'Everyone is away. The computer plays on, one day every 30 seconds.');
  assert.equal(room.facilitator.text('lead-clocks'), 'Pause the clocks'); // There is nothing to start.
  await room.pass(15);
  assert.match(room.players[0].text('your-move'), /^Your move, Jo!/); // Any click brings them back in time.
  await room.pass(16);
  assert.equal(room.facilitator.text('day'), 'Day 3 of 10');
});

test('FR44.5 a new day is shown large over the board for 2 seconds, on every page', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'])).start();
  for (const page of [room.facilitator, room.players[0]]) assert.match(page.text('new-day'), /Day 1.*Round 1 begins/);
  await room.pass(2.5);
  for (const page of room.everyone) assert.equal(page.isShown('new-day'), false);
  await room.facilitator.click('lead-end-day');
  for (const page of room.everyone) {
    assert.equal(page.isShown('new-day'), true);
    assert.match(page.text('new-day'), /Day 2.*0 cards reached Done/);
  }
  await room.pass(2.5);
  for (const page of room.everyone) assert.equal(page.isShown('new-day'), false);
});

// Works until the first player can do no more, which is at most ten times. Gives back whether all points were used.
async function useAllPoints(page) {
  for (let count = 0; count < 10 && page.actions().length; count += 1) await page.press(page.actions()[0]);
  return / \| 0 of \d+ points? left/.test(page.people()[0]);
}

test('FR44.7 BR37.10 whoever uses their last point sees it large, on a grey board and at their own person, until the next day', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'], { watchers: 1 })).start();
  const { players: [jo, kim], facilitator, watching: [watcher] } = room;
  const isGrey = (page) => page.byId('board').classList.contains('board-spent');
  await room.pass(2.5);
  assert.deepEqual([isGrey(jo), jo.isShown('new-day')], [false, false]);
  assert.ok(await useAllPoints(jo));
  assert.deepEqual([jo.isShown('new-day'), isGrey(jo)], [true, true]);
  assert.match(jo.text('new-day'), /^No points left.*You are finished for today$/);
  assert.equal(jo.text('online-news'), 'No points left. You are finished for today.');
  assert.match(jo.people()[0], /Finished/);
  for (const page of [kim, facilitator, watcher]) assert.deepEqual([page.isShown('new-day'), isGrey(page)], [false, false]);
  await room.pass(2.5);
  assert.deepEqual([jo.isShown('new-day'), isGrey(jo)], [false, true]);
  await jo.press(jo.byId('board').querySelectorAll('.card')[0]); // Going on in the flow says it again.
  assert.equal(jo.isShown('new-day'), true);
  assert.match(jo.text('new-day'), /^No points left/);
  await facilitator.click('lead-end-day');
  assert.match(jo.text('new-day'), /^Day 2/);
  assert.equal(isGrey(jo), false);
  assert.doesNotMatch(jo.people()[0], /Finished/);
});

test('BR37.10 clocking out is a choice, so nothing large says it, but the board is grey', async () => {
  const { players: [jo], pass } = await (await openOnlineGame(['Jo', 'Kim'])).start();
  await pass(2.5);
  await jo.click('pass');
  await jo.click('pass');
  assert.deepEqual([jo.isShown('new-day'), jo.byId('board').classList.contains('board-spent')], [false, true]);
});

test('FR47.5 BR41.6 after the last day everyone pauses for a moment, and then the review fades in', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'], { watchers: 1 })).start();
  const { facilitator, players: [jo] } = room;
  const look = () => room.everyone.map((page) => [page.shownScreen(), page.isShown('round-over')]);
  const all = (screen, isShown) => room.everyone.map(() => [screen, isShown]);
  while (facilitator.isShown('lead-end-day')) {
    assert.deepEqual(look(), all('board-screen', false));
    await facilitator.click('lead-end-day');
    await room.pass(0.25); // Nobody clicks faster.
  }
  assert.deepEqual(look(), all('board-screen', true)); // The board is still there while it fades.
  assert.match(jo.text('round-over'), /^Round 1 complete.*Tabulating results/);
  assert.equal(jo.text('online-news'), 'Round 1 complete. Tabulating results.');
  await room.pass(2);
  assert.deepEqual(look(), all('review-screen', true));
  await room.pass(3);
  assert.deepEqual(look(), all('review-screen', false));
});

test('BR41.6 whoever opens the page during the review sees no pause, and what happens during the pause is not lost', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'])).start();
  const { facilitator, players: [jo] } = room;
  while (facilitator.isShown('lead-end-day')) {
    await facilitator.click('lead-end-day');
    await room.pass(0.25);
  }
  const late = await room.open();
  assert.deepEqual([late.shownScreen(), late.isShown('round-over')], ['review-screen', false]);
  await facilitator.click('show-results');
  assert.deepEqual([jo.shownScreen(), jo.isShown('round-over')], ['board-screen', true]);
  await room.pass(5);
  assert.deepEqual([jo.shownScreen(), jo.isShown('review-results'), jo.isShown('round-over')], ['review-screen', true, false]);
});

// ---- The connection (FR46) ----

test('FR46.1 FR46.2 a lost connection is told and comes back by itself, and nothing was done meanwhile', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'])).start();
  const { players: [jo] } = room;
  const before = jo.text('board');
  jo.setOffline(true);
  await jo.press(jo.actions()[0]);
  await room.pass(5.5);
  assert.equal(jo.text('connection-text'), 'No connection. Trying again... Your place is kept.');
  assert.equal(jo.text('board'), before);
  assert.equal(jo.shownScreen(), 'board-screen');
  jo.setOffline(false);
  await room.pass(12);
  assert.equal(jo.isShown('connection'), false); // "You are connected again" was there for 3 seconds.
  await jo.press(jo.actions()[0]);
  assert.match(jo.text('message-text'), /^Jo spent /);
});

test('FR46.1 BR40.3 without a connection the moves are switched off, and look like it', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'])).start();
  const { players: [jo], facilitator } = room;
  await facilitator.click('lead-clocks'); // So that nobody goes away meanwhile.
  await room.pass(6); // On the board the service asks every 5 seconds, so a page soon notices that nothing comes.
  for (const page of [jo, facilitator]) page.setOffline(true);
  await room.pass(13);
  const isOff = (page) => page.document.body.classList.contains('no-connection');
  assert.deepEqual([isOff(jo), isOff(facilitator)], [true, true]);
  const message = jo.text('message-text');
  await jo.click('pass');
  assert.equal(jo.text('message-text'), message); // No question about points that nobody can answer.
  await facilitator.click('lead-close');
  assert.ok(!facilitator.byId('confirm-window').open);
  await facilitator.click('lead-copy'); // This needs no connection.
  assert.equal(facilitator.copied.length, 1);
  for (const page of [jo, facilitator]) page.setOffline(false);
  await room.pass(12);
  assert.deepEqual([isOff(jo), isOff(facilitator)], [false, false]);
  await jo.press(jo.actions()[0]);
  assert.match(jo.text('message-text'), /^Jo spent /);
});

test('FR46.2 FR46.5 NFR81.6 a page that is opened again gets its own place, and is there within 2 seconds', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'])).start();
  const { players: [jo], facilitator } = room;
  const again = await room.open({ storage: jo.storage });
  assert.ok(again.people()[0].includes('You'));
  assert.deepEqual([jo.text('connection-text'), jo.text('connection-button')], ['This game is open in another window.', 'Use this window']); // (FR46.6)
  await jo.click('connection-button');
  assert.equal(jo.isShown('connection-button'), false);
  assert.match(again.text('connection-text'), /another window/);
  const leader = await room.open({ storage: facilitator.storage });
  assert.deepEqual([leader.shownScreen(), leader.isShown('facilitator-bar')], ['board-screen', true]);
});

test('FR46.4 BR40.6 everyone reads that the game waits for the facilitator, and it goes on by itself', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'])).start();
  const { players: [jo], facilitator } = room;
  await room.pass(6); // On the board the service asks every 5 seconds, so a page soon notices that nothing comes.
  facilitator.sockets.at(-1).close();
  facilitator.setOffline(true);
  await room.pass(11);
  assert.equal(jo.text('connection-text'), 'Waiting for the facilitator to come back. The game goes on by itself.');
  facilitator.setOffline(false);
  await room.pass(12);
  assert.equal(jo.isShown('connection'), false);
});

// ---- Rounds and reviews (FR47) ----

test('FR47.1 to FR47.7 a whole game: the facilitator moves everyone on, and nobody else has those buttons', async () => {
  const room = await openOnlineGame(['Jo', 'Kim'], { watchers: 1 });
  const { facilitator, players: [jo], watching: [watcher] } = room;
  await facilitator.click('start-online');
  assert.deepEqual([jo.shownScreen(), jo.isShown('start-round'), jo.text('intro-wait')], ['intro-screen', false, 'The facilitator starts the round.']);
  assert.ok(jo.isShown('how-to-play-online') && !jo.isShown('how-to-play'));
  await facilitator.click('start-round');
  for (let round = 1; round <= 3; round += 1) {
    if (round === 3) await changeLimits(room);
    await room.playRound();
    for (const page of room.everyone) assert.equal(page.shownScreen(), 'review-screen');
    assert.deepEqual([jo.isShown('show-results'), jo.text('review-wait'), jo.isShown('review-results')], [false, 'The facilitator shows the results.', false]);
    await useTimer(room);
    await facilitator.click('show-results');
    assert.deepEqual([jo.isShown('review-results'), jo.isShown('leave-review'), jo.text('review-wait')], [true, false, 'The facilitator moves on.']);
    assert.equal(jo.text('review-body'), facilitator.text('review-body'));
    await jo.click('toggle-questions');
    assert.deepEqual([jo.isShown('questions'), watcher.isShown('questions')], [true, false]);
    await facilitator.click('leave-review');
    if (round < 3) await fillIn(room, round + 1);
  }
  for (const page of room.everyone) assert.equal(page.shownScreen(), 'results-screen');
  assert.equal(jo.text('results-body'), facilitator.text('results-body'));
  assert.deepEqual([facilitator, jo].map((page) => [page.isShown('results-keep'), page.isShown('results-shared'), page.isShown('play-again')]), [[true, false, false], [false, true, false]]);
  await tryLimits(jo, watcher);
});

async function useTimer({ facilitator, players: [jo], pass }) {
  assert.deepEqual([facilitator, jo].map((page) => page.isShown('timer-main')), [true, false]);
  await facilitator.click('timer-main');
  await pass(2);
  assert.equal(jo.text('timer-time'), '4:58');
  assert.equal(facilitator.text('timer-time'), '4:58');
}

const listsIn = (page, placeId) => page.byId(placeId).querySelectorAll('*').filter(({ tag }) => tag === 'select');

async function fillIn({ facilitator, players: [jo] }, round) {
  assert.equal(jo.shownScreen(), 'intro-screen');
  assert.deepEqual([jo.isShown('choose-limits'), jo.isShown('make-guess')], [false, false]);
  await facilitator.click('start-round');
  assert.notEqual(facilitator.text('intro-message'), ''); // It says what is missing.
  if (round === 3) {
    listsIn(facilitator, 'intro-limits').forEach((list) => { list.value = '2'; });
    await facilitator.change('intro-limits');
    assert.match(jo.text('choices-so-far'), /^Limits so far: Analysis 2, Dev 2, Test 2\./);
  }
  facilitator.byId('guess-same').checked = true;
  await facilitator.change('make-guess');
  assert.match(jo.text('choices-so-far'), /Guess of the group: about the same\.$/);
  await facilitator.click('start-round');
  assert.equal(jo.shownScreen(), 'board-screen');
}

async function changeLimits({ facilitator, players: [jo] }) {
  assert.deepEqual([facilitator, jo].map((page) => page.isShown('lead-limits')), [true, true]); // In the bar, which a player does not have.
  await facilitator.click('lead-limits');
  listsIn(facilitator, 'window-limits').forEach((list) => { list.value = '3'; });
  await facilitator.click('confirm-limits');
  assert.match(jo.text('message-text'), /^Limits changed: Analysis 3, .* Before that, they were 2 for Analysis, 2 for Dev and 2 for Test\.$/); // (FR47.3, BR41.3)
  assert.equal(facilitator.isShown('lead-limits'), false); // Only once.
}

async function tryLimits(jo, watcher) {
  const before = watcher.text('tries-body');
  listsIn(jo, 'try-limits').forEach((list) => { list.value = '4'; });
  await jo.click('try-these-limits');
  assert.match(jo.text('tries-body'), /4/);
  assert.equal(watcher.text('tries-body'), before);
}

// ---- Keeping the results, starting over and closing (FR48, FR49) ----

async function finishGame(names) {
  const room = await (await openOnlineGame(names)).start();
  const { facilitator } = room;
  for (let round = 1; round <= 3; round += 1) {
    await room.playRound();
    await facilitator.click('show-results');
    await facilitator.click('leave-review');
    if (round < 3) await fillIn(room, round + 1);
  }
  return room;
}

test('FR48.1 FR48.3 BR43.1 BR43.3 the facilitator prints and saves the results, also from the window that asks', async () => {
  const { facilitator } = await finishGame(['Josephine', 'Kimberley']);
  await facilitator.click('print-results');
  assert.equal(facilitator.prints, 1);
  assert.match(facilitator.text('print-sheet'), /Agile board game: the results.*Who played/);
  await facilitator.click('save-results');
  await facilitator.click('lead-close');
  assert.match(facilitator.text('confirm-text'), /The results so far cannot be brought back\.$/);
  await facilitator.click('confirm-save');
  assert.equal(facilitator.saved.length, 2);
  const [{ text, type }] = facilitator.saved;
  assert.equal(type, 'text/html');
  for (const name of ['Josephine', 'Kimberley']) assert.ok(text.includes(name), name); // The owner asked for who played.
  for (const secret of [facilitator.location.hash.slice(1), '<script']) assert.ok(!text.includes(secret), secret);
});

test('FR49.1 BR44.1 starting over asks first, and brings everyone back to the lobby with their names', async () => {
  const { facilitator, players: [jo] } = await (await openOnlineGame(['Jo', 'Kim'])).start();
  await facilitator.click('lead-start-over');
  assert.equal(facilitator.text('confirm-text'), 'Start over with the same link? Everyone goes back to the lobby, and the cards are new.');
  assert.equal(facilitator.isShown('confirm-save'), false);
  await facilitator.click('confirm-yes');
  assert.deepEqual([jo.shownScreen(), jo.text('lobby-count')], ['lobby-screen', '2 of 12 players have joined']);
  assert.equal(facilitator.isShown('facilitator-bar'), false);
  await facilitator.click('start-online');
  assert.equal(jo.shownScreen(), 'intro-screen');
});

test('FR49.2 BR44.2 NFR87.6 closing tells everyone, forgets the pass, and leads back to the first page', async () => {
  const { facilitator, players: [jo] } = await (await openOnlineGame(['Jo', 'Kim'])).start();
  await facilitator.click('lead-close');
  await facilitator.click('confirm-yes');
  for (const page of [facilitator, jo]) {
    assert.equal(page.text('connection-text'), 'The facilitator closed the game, and it was deleted.');
    assert.equal(page.storage.size, 0);
    await page.click('connection-button');
    assert.deepEqual([page.shownScreen(), page.isShown('connection'), page.isShown('facilitator-bar'), page.location.hash], ['first-page', false, false, '']);
  }
  await jo.click('play-here');
  await jo.click('start-game');
  await jo.click('start-round');
  assert.ok(jo.isShown('end-day') && jo.isShown('how-to-play') && !jo.isShown('how-to-play-online'));
});

test('FR43.6 FR43.8 BR36.10 someone who comes after the start can only watch, and is told so', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'])).start();
  const late = await room.open();
  assert.equal(late.shownScreen(), 'board-screen');
  assert.match(late.text('message-text'), /^You are watching\./);
  assert.equal(late.actions().length, 0);
});

test('NFR86.1 a name that looks like code stays text in every place where it is', async () => {
  const names = ['<b>Al</b>', '<i id=x>', '"><s>a\'b', '&lt;b&gt;'];
  const room = await (await openOnlineGame(names)).start();
  const { facilitator, players } = room;
  for (const page of room.everyone) names.forEach((name, index) => assert.ok(page.people()[index].includes(name), name));
  await facilitator.click('lead-remove');
  assert.deepEqual(facilitator.byId('remove-names').children.map(({ textContent }) => textContent), names);
  await room.pass(11);
  const alert = players.map((page) => page.text('your-move')).find(Boolean);
  assert.ok(names.some((name) => alert.includes(name)));
  assert.ok(view.describeTimer); // The words of the shared screens are those of the local game.
});

test('FR44.9 FR49.4 nobody can play for someone else or simulate, and the lobby says how long a copy can stay', async () => {
  const room = await (await openOnlineGame(['Jo', 'Kim'], { watchers: 1 })).start();
  for (const page of room.everyone) {
    assert.equal(page.isShown('simulation-controls'), false);
    assert.deepEqual(page.byId('people').children.map(({ tag }) => tag), ['div', 'div']); // Nothing to click.
  }
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), /The recovery copies of our host can hold it for up to 30 more days\./);
});
