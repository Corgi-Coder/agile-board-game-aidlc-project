'use strict';

// The facilitator guide: whether it can be found, works without a network, and says what the game really does.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engine = require('../js/engine.js');
const faces = require('../js/faces.js');
const words = require('../js/online-words.js');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replaceAll('\r\n', '\n');
const GUIDE = read('guide.html');
const INDEX = read('index.html');
const TEXT = GUIDE.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const says = (text) => assert.ok(TEXT.includes(text), `The guide does not say: ${text}`);

test('the first page has a link that is called "Facilitator guide"', () => {
  const link = INDEX.match(/<section id="first-page".*?<\/section>/s)[0].match(/<a [^>]*href="guide\.html"[^>]*>.*?<\/a>/s);
  assert.ok(link);
  assert.match(link[0], /<strong>Facilitator guide<\/strong>/);
  assert.match(GUIDE, /<a [^>]*href="index\.html"[^>]*>To the game<\/a>/);
});

test('the guide needs no network, and all its links lead somewhere', () => {
  // But for the link to who made it, which loads nothing.
  for (const file of ['guide.html', 'css/guide.css']) assert.doesNotMatch(read(file).replace(/<footer class="credit".*<\/footer>|<meta property="og:image"[^>]*>/g, ''), /https?:|@import|\burl\((?!#)/);
  assert.doesNotMatch(GUIDE, /<script/); // A preview that runs no scripts shows everything too.
  const ids = [...GUIDE.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, target] of GUIDE.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(target), target);
  for (const [, file] of GUIDE.matchAll(/(?:href|src)="(?!https:)([^"#]+)"/g)) assert.ok(fs.existsSync(path.join(__dirname, '..', file)), file);
});

test('every section of the guide is in its contents, in the same order', () => {
  const contents = GUIDE.match(/<nav.*?<\/nav>/s)[0];
  const sections = [...GUIDE.matchAll(/<section id="([^"]+)">\s*<h2>([^<]+)<\/h2>/g)].map(([, id, title]) => [id, title]);
  assert.deepEqual([...contents.matchAll(/<a href="#([^"]+)">([^<]+)<\/a>/g)].map(([, id, title]) => [id, title]), sections);
});

test('the faces in the guide are drawn as in the game, in all three moods', () => {
  const draw = ([tag, attributes]) => `<${tag} ${Object.entries(attributes).map(([name, value]) => `${name}="${value}"`).join(' ')}/>`;
  const drawings = [...GUIDE.matchAll(/<svg class="face face-(\w+)"[^>]* data-face="(\w+)" data-mood="(\w+)">(.*?)<\/svg>/g)];
  assert.deepEqual(drawings.filter(([, size]) => size === 'mood').map(([, , , mood]) => mood).sort(), [...faces.MOODS].sort());
  assert.equal(drawings.length, GUIDE.match(/data-face=/g).length);
  for (const [, , name, mood, drawing] of drawings) {
    const { head, marks } = faces.describeFace(name, mood);
    assert.equal(drawing, `<g clip-path="url(#face-circle)">${head.map(draw).join('')}</g>${marks.map(draw).join('')}`);
  }
  assert.match(GUIDE, /<clipPath id="face-circle">/);
});

test('every idea is compared to the coffee shop', () => {
  const ideas = [...GUIDE.match(/<section id="ideas">.*?<\/section>/s)[0].matchAll(/<dd>(.*?)<\/dd>/gs)];
  assert.equal(ideas.length, 5);
  for (const [, idea] of ideas) assert.match(idea, /In the shop: /);
});

test('the numbers in the guide are those of the game', () => {
  const { urgentDay, urgentWorth, planChangeDay } = engine.NUMBERS;
  says(`Each round is ${engine.ROUND_DAYS} days`);
  says(`In batches of ${engine.ROUND_POLICIES[0].batchSize}.`);
  says(`Day ${urgentDay}: an urgent request comes in. It is worth ${urgentWorth} coins`);
  says(`Day ${planChangeDay}: the customer changes their mind.`);
  says(`For ${engine.TEAM_SIZES[0]} to ${engine.TEAM_SIZES.at(-1)} players`);
  const [, mostWatchers] = read('service/worker.mjs').match(/const MOST_WATCHERS = (\d+);/);
  says(`Up to ${mostWatchers} more people can watch.`);
});

test('the times for someone who does nothing are those of the game', () => {
  const alertAt = (seconds) => words.describeAlert('Kim', seconds);
  assert.deepEqual([alertAt(9.9), alertAt(10).isCountdown, alertAt(19.9).isCountdown, alertAt(20).isCountdown], [null, false, false, true]);
  assert.match(read('service/online-room.js'), /const AWAY_AFTER = 30 \* 1000;/);
  assert.match(read('service/online-room.js'), /const GONE_AFTER = 10 \* 1000;/);
  says('10 seconds The player sees "Your move"');
  says('20 seconds A countdown starts');
  says('30 seconds Everyone sees "Away"');
  says('After 10 seconds without you, the game waits');
});

test('the typical results are those of the README, which the balance check supports', () => {
  const rowsOf = (label) => read('README.md').match(new RegExp(`^\\| ${label} \\| (.+) \\|$`, 'm'))[1].split(' | ');
  for (const label of ['Value delivered', 'Average time per card', 'Started but not finished', 'Team busy']) says(`${label} ${rowsOf(label).join(' ')}`);
});

test('the buttons that the guide names are in the game', () => {
  const game = [INDEX, read('js/view.js'), read('js/screens.js'), read('js/online-page.js')].join('\n');
  for (const name of ['Start an online game', 'Play here', 'Copy the link', 'Start the game', 'Start the round', 'End day', 'Clock out', 'Pause the clocks',
    'Change the limits', 'Remove a player', 'Start over', 'Close the game', 'Show the results', 'Show questions for the group', 'More details',
    'Print the results', 'Save as a file']) {
    says(name);
    assert.ok(game.includes(name), `The game has no ${name}`);
  }
});
