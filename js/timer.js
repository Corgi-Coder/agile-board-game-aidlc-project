// The timer for the discussion in a review. It never touches the page and has no clock of its own: every
// function that needs the time gets it passed in, in milliseconds. A timer is never changed, only replaced.
(function () {
  'use strict';

  const MINUTES = [2, 3, 5, 10]; // To choose from. (FR36.2)
  const DEFAULT_MINUTES = 5;
  const LAST_MINUTE = 60; // In seconds.

  // Its state is 'ready', 'running', 'paused' or 'up'. The end is known only while it runs, so that what is
  // left is always worked out from the clock. The time left is known only while it is paused. (FR36.1)
  function createTimer(minutes = DEFAULT_MINUTES) {
    if (!MINUTES.includes(minutes)) throw new Error(`No timer of ${minutes} minutes`);
    return { minutes, state: 'ready', endsAt: null, timeLeft: null };
  }

  // In whole seconds, rounded up. (FR36.1)
  function secondsLeft({ minutes, state, endsAt, timeLeft }, now) {
    switch (state) {
      case 'ready': return 60 * minutes;
      case 'running': return Math.max(0, Math.ceil((endsAt - now) / 1000));
      case 'paused': return Math.ceil(timeLeft);
      default: return 0;
    }
  }

  // The same timer, or one that is up when nothing is left. (FR36.3)
  function check(timer, now) {
    const isUp = timer.state === 'running' && secondsLeft(timer, now) === 0;
    return isUp ? { ...timer, state: 'up', endsAt: null } : timer;
  }

  // Starts, or goes on after a pause. (FR36.1)
  function start(timer, now) {
    if (timer.state !== 'ready' && timer.state !== 'paused') return timer;
    const seconds = timer.state === 'paused' ? timer.timeLeft : 60 * timer.minutes;
    return { ...timer, state: 'running', endsAt: now + Math.round(1000 * seconds), timeLeft: null };
  }

  function pause(timer, now) {
    const checked = check(timer, now);
    if (checked.state !== 'running') return checked;
    return { ...checked, state: 'paused', endsAt: null, timeLeft: (checked.endsAt - now) / 1000 };
  }

  // Ready again, with the same minutes. (FR36.1, FR36.4)
  function reset({ minutes }) {
    return createTimer(minutes);
  }

  // (FR36.2)
  function chooseMinutes(timer, minutes) {
    return timer.state === 'ready' ? createTimer(minutes) : timer;
  }

  // What to announce when so many seconds are left, and so many were just before, or null. It is told apart by
  // the seconds, so that pausing and continuing never announce it again. (FR36.5)
  function findNews(secondsBefore, seconds) {
    if (seconds === 0) return secondsBefore > 0 ? 'up' : null;
    return secondsBefore > LAST_MINUTE && seconds <= LAST_MINUTE ? 'last-minute' : null;
  }

  const timer = { MINUTES, createTimer, secondsLeft, check, start, pause, reset, chooseMinutes, findNews };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = timer;
  } else {
    window.BoardGameTimer = timer;
  }
})();
