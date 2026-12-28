'use strict';

// The timer for the discussion, with a clock that the test moves. (FR36)

const test = require('node:test');
const assert = require('node:assert/strict');
const timers = require('../js/timer.js');
const view = require('../js/view.js');

const START = 1700000000000; // Any moment, in milliseconds.
const after = (seconds) => START + 1000 * seconds;
const running = (minutes) => timers.start(timers.createTimer(minutes), START);

test('FR36.1 the timer starts ready at 5 minutes, and offers 2, 3, 5 and 10', () => {
  assert.deepEqual(timers.MINUTES, [2, 3, 5, 10]);
  assert.deepEqual(timers.createTimer(), { minutes: 5, state: 'ready', endsAt: null, timeLeft: null });
  for (const minutes of timers.MINUTES) assert.equal(timers.secondsLeft(timers.createTimer(minutes), START), 60 * minutes);
  assert.throws(() => timers.createTimer(4), /No timer of 4 minutes/);
});

test('FR36.1 it counts whole seconds by the clock, rounded up', () => {
  const timer = running(5);
  assert.deepEqual([0, 0.001, 0.999, 1, 1.5, 299, 299.999].map((seconds) => timers.secondsLeft(timer, after(seconds))),
    [300, 300, 300, 299, 299, 1, 1]);
});

test('FR36.1 after a jump of the clock, as in a page in the background, the time left is right at once', () => {
  assert.equal(timers.secondsLeft(timers.check(running(10), after(400)), after(400)), 200);
  const slept = timers.check(running(2), after(5000)); // The computer slept past the end.
  assert.deepEqual([slept.state, timers.secondsLeft(slept, after(5000))], ['up', 0]);
});

test('FR36.1 pausing keeps what is left however long it takes, and continuing goes on from there', () => {
  const paused = timers.pause(running(3), after(30));
  assert.deepEqual([paused.state, paused.timeLeft, paused.endsAt], ['paused', 150, null]);
  assert.equal(timers.secondsLeft(timers.check(paused, after(9000)), after(9000)), 150);
  const goingOn = timers.start(paused, after(9000));
  assert.deepEqual([goingOn.state, goingOn.timeLeft], ['running', null]);
  assert.equal(timers.secondsLeft(goingOn, after(9010)), 140);
});

test('FR36.1 pausing and continuing many times neither wins nor loses time', () => {
  let timer = running(2);
  let now = START;
  for (let turn = 0; turn < 40; turn += 1) {
    now += 333;
    timer = timers.pause(timer, now);
    now += 5000;
    timer = timers.start(timer, now);
  }
  assert.equal(timer.endsAt - now, 120000 - 40 * 333);
});

test('FR36.1 resetting goes back to ready with the same minutes, from every state', () => {
  const ready = timers.createTimer(3);
  const up = timers.check(running(3), after(180));
  for (const timer of [ready, running(3), timers.pause(running(3), after(1)), up]) assert.deepEqual(timers.reset(timer), ready);
});

test('FR36.2 the minutes can only be chosen while it is ready', () => {
  assert.equal(timers.chooseMinutes(timers.createTimer(), 10).minutes, 10);
  for (const timer of [running(5), timers.pause(running(5), after(1)), timers.check(running(5), after(300))]) {
    assert.deepEqual(timers.chooseMinutes(timer, 10), timer);
  }
});

test('FR36.3 it is up exactly when nothing is left, also when it is paused then, and it does not start again by itself', () => {
  assert.equal(timers.check(running(2), after(119.999)).state, 'running');
  const up = timers.check(running(2), after(120));
  assert.deepEqual(up, { minutes: 2, state: 'up', endsAt: null, timeLeft: null });
  assert.deepEqual(timers.pause(running(2), after(121)), up);
  assert.deepEqual(timers.start(up, after(130)), up);
  assert.deepEqual(timers.check(up, after(9999)), up);
});

test('FR36.5 the last minute and the end are each news once, however the clock moves', () => {
  const newsOf = (...seconds) => seconds.slice(1).map((left, index) => timers.findNews(seconds[index], left));
  assert.deepEqual(newsOf(62, 61, 60, 59, 1, 0), [null, 'last-minute', null, null, 'up']);
  assert.deepEqual(newsOf(90, 45, 45, 44), ['last-minute', null, null]); // The clock jumped, and then the timer paused.
  assert.deepEqual(newsOf(300, 0), ['up']); // One thing at a time: the end counts.
});

test('FR36.1 FR36.2 FR36.3 the words of the timer in every state', () => {
  const wordsOf = (timer, now) => {
    const { time, mainText, canReset, canChoose, isUp } = view.describeTimer(timer, timers.secondsLeft(timer, now));
    return [time, mainText, canReset, canChoose, isUp];
  };
  assert.deepEqual(wordsOf(timers.createTimer(10), START), ['10:00', 'Start', false, true, false]);
  assert.deepEqual(wordsOf(running(5), after(1)), ['4:59', 'Pause', true, false, false]);
  assert.deepEqual(wordsOf(timers.pause(running(5), after(295)), START), ['0:05', 'Continue', true, false, false]);
  assert.deepEqual(wordsOf(timers.check(running(5), after(300)), after(300)), ['Time is up', null, true, false, true]);
  assert.equal(view.describeMinutes(2), '2 minutes');
});

test('FR36.5 screen readers hear three announcements', () => {
  assert.deepEqual(['started', 'last-minute', 'up'].map((news) => view.describeTimerNews(news, 5)),
    ['Timer started: 5 minutes.', '1 minute left.', 'Time is up.']);
});
