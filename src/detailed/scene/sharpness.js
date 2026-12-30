// Weaker graphics cards can't draw this page smoothly at full sharpness. This watches the time between
// frames and takes some sharpness away when the movement isn't smooth.
const FRAMES = 40; // looked at together
const TOO_SLOW = 1 / 45; // seconds for one frame
const HELPED = 0.88; // a step helped when a frame takes less than this part of the time before

const middle = (times) => [...times].sort((a, b) => a - b)[times.length >> 1];

// Gives back a function for every frame: it takes the seconds since the last one and returns the level,
// 0 for full sharpness and up to levels - 1. Screens only show a frame every 17 or 33 milliseconds, so one
// step may change nothing yet. When two don't help either, both are taken back, and that is the end of it:
// then something else holds the page up, for example a phone that saves its battery.
export function watchSpeed(levels) {
  let level = 0;
  let times = [];
  let skip = FRAMES; // the first frames after a change say nothing
  let before = null; // { level, time } from before the last steps, until they have helped
  let slowInARow = 0;
  let isOver = false;

  function stepDown() {
    level += 1;
    skip = 10;
    slowInARow = 0;
  }

  function judge(time) {
    if (before && time >= before.time * HELPED) {
      if (level - before.level < 2 && level < levels - 1) stepDown();
      else {
        level = before.level;
        isOver = true;
      }
      return;
    }
    before = null;
    slowInARow = time > TOO_SLOW ? slowInARow + 1 : 0;
    if (slowInARow < 2 || level === levels - 1) return;
    before = { level, time };
    stepDown();
  }

  return (seconds) => {
    const wasAway = seconds > 0.5; // another tab, or a page that was asleep
    if (isOver || wasAway) return level;
    if (skip > 0) skip -= 1;
    else if (times.push(seconds) === FRAMES) {
      judge(middle(times));
      times = [];
    }
    return level;
  };
}
