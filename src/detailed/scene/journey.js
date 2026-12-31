// The way through the page. Scrolling moves along a row of stops: the start, the front of every piece of
// glass, and every entry inside it. A press flies straight to an entry, and the menu goes from one piece
// to another the way scrolling does. Nothing is drawn here; this only knows where the view is.
import { clamp, follow, smooth, still } from "./motion.js";
import { layout } from "./layout.js";

const STEP = 0.75; // scrolling this much of the window's height moves to the next stop

const stepLength = () => layout.height * STEP;

// parts[i]: { count, hasIndex, isWall }. count: the stops inside a section, after the one in front of it.
// hasIndex: its first entry lists all others. Scrolling stops only there, the others open by a press.
// isWall: it is read on the wall, not inside a piece.
//
// A place is { n, m }: n is the section, 0 for the start and 1 for the first one, m the entry in it,
// -1 for the front.
export function createJourney(parts) {
  const row = [{ n: 0, m: -1 }];
  const fronts = parts.map(({ count, hasIndex }, i) => {
    const front = row.length;
    for (let m = -1; m < (hasIndex ? 1 : count); m++) row.push({ n: i + 1, m });
    return front;
  });
  const last = row.length - 1;

  const indexPart = parts.findIndex((part) => part.hasIndex);
  const indexStop = indexPart < 0 ? -1 : fronts[indexPart] + 1;
  let opened = 0; // the entry a press has opened, 0 for none

  // Three ways to move. All are the same heavy spring that leads, and a view that follows it, so
  // nothing starts or stops with a jerk.
  const walk = { done: 0, lead: 0, speed: 0 }; // along the row, by scrolling
  let hop = null; // straight from entry to entry: { n, from, to } and done from 0 to 1
  let trip = null; // from section to section: { from, to, length, next } and done from 0 to length
  let pressed = 0; // an entry pressed while the trip to its section was still coming to rest
  let wish = null; // a trip that waits until the view is through a piece: { n, at }
  let glide = null; // back to the first entry of the same section, past the texts between: { n, from }

  let speed = 0; // stops per second, smoothed
  let closing = false; // the open entry is closing because the visitor scrolled back
  let goHome = false;

  const placeAt = (stop) => (opened && stop === indexStop ? { n: indexPart + 1, m: opened } : row[stop]);

  function scrolledTo() {
    const x = clamp(scrollY / stepLength(), 0, last);
    const stop = Math.floor(x);
    return stop + smooth(0.06, 0.94, x - stop);
  }

  function pull(way, goal, top, dt) {
    const before = way.done;
    way.speed = clamp(way.speed + ((goal - way.lead) * 6.4 - way.speed * 5.06) * dt, -top, top);
    way.lead += way.speed * dt;
    way.done += (way.lead - way.done) * follow(5.5, dt);
    if (dt > 0) speed += ((way.done - before) / dt - speed) * follow(12, dt);
  }

  const journey = {
    length: last,
    // How often the view changed its way since the start. The eye then glides over from its last place.
    turns: 0,
    // The page itself has scrolled, not the visitor. The menu resets this once it has seen it.
    leapt: false,

    get speed() {
      return speed;
    },
    get hop() {
      return hop;
    },
    get isTravelling() {
      return !!trip;
    },
    get isResting() {
      return !hop && !trip && !wish && Math.abs(speed) < 0.004 && Math.abs(scrolledTo() - walk.done) < 0.004;
    },
    get pageHeight() {
      return last * stepLength() + layout.full;
    },

    // Scrolls the page to a place; the view follows.
    goTo(n, m = -1) {
      const { hasIndex } = parts[n - 1] ?? {};
      opened = hasIndex && m > 0 ? m : 0;
      const stop = n ? fronts[n - 1] + 1 + (hasIndex ? Math.min(m, 0) : m) : 0;
      scrollTo(0, stop * stepLength());
      journey.leapt = true;
    },

    // Puts the view where the page is, without a movement.
    arrive() {
      walk.done = walk.lead = scrolledTo();
      walk.speed = speed = 0;
      hop = trip = wish = glide = null;
      pressed = 0;
    },

    // A press on an entry: flies straight there and passes nothing in between.
    open(n, m) {
      if (trip) {
        if (n === trip.to && trip.next === null && trip.done > 1) pressed = m;
        return;
      }
      if (hop) {
        if (m === hop.from) {
          const { from, to, done, lead, speed: hopSpeed } = hop;
          journey.goTo(n, m);
          journey.arrive();
          hop = { n, from: to, to: from, done: 1 - done, lead: 1 - lead, speed: -hopSpeed };
          return;
        }
        if (hop.done < 0.9) return;
      }
      const { hasIndex, count } = parts[n - 1];
      const x = walk.done - fronts[n - 1] - 1 + (hasIndex ? opened : 0);
      const from = Math.round(clamp(x, 0, count - 1));
      const isBetween = Math.abs(x - from) > 0.45;
      journey.goTo(n, hasIndex && isBetween ? 0 : m);
      if (still || from === m || isBetween) return;
      journey.arrive();
      hop = { n, from, to: m, done: 0, lead: 0, speed: 0 };
      journey.turns += 1;
    },

    // The menu: out of this glass, over to the chosen piece, and into it.
    visit(n) {
      if (still) {
        land(n);
        journey.arrive();
        return;
      }
      if (trip) {
        if (trip.done >= 1 && n !== trip.to) depart(n, { n: trip.to, m: -1, open: trip.done - 1 });
        else trip.next = n === trip.to ? null : n;
        return;
      }
      const stop = Math.min(Math.floor(walk.done), last - 1);
      const way = walk.done - stop;
      const [a, b] = [placeAt(stop), placeAt(stop + 1)];
      if (a.n !== b.n && way > 0.02 && way < 0.98) {
        wish = { n, at: way < 0.5 ? stop : stop + 1 };
        return;
      }
      const here = way >= 0.98 ? b : a;
      if (here.n !== n) setOff(n);
      else if (!parts[n - 1]?.count || parts[n - 1].isWall) journey.goTo(n);
      else if (parts[n - 1].hasIndex && here.m > 0) journey.open(n, 0);
      else {
        glide = here.m > 1 ? { n, from: here.m } : null;
        journey.goTo(n, 0);
      }
    },

    // The open entry of the section with the list, or null
    reading() {
      const place = placeAt(Math.round(walk.done));
      return place.n === indexPart + 1 && place.m > 0 && !trip ? place : null;
    },

    // The stop the view is at, or the next one to it
    nearest() {
      return placeAt(Math.round(walk.done));
    },

    // The Home key pressed while an entry is open
    goHomeSoon() {
      if (opened) goHome = true;
    },

    // How far entry m of section n is ahead of the view: 0 while it is read, 1 one stop ahead.
    // During a direct flight only the two entries it connects are there.
    ahead(n, m, at) {
      const hidden = m < at ? -9 : 9;
      if (hop?.n === n) {
        if (m === hop.to) return 1 - hop.done;
        return m === hop.from ? -hop.done : hidden;
      }
      const isSkipped = glide?.n === n && m > 0 && m < glide.from;
      if (isSkipped && m !== Math.round(scrolledTo() - fronts[n - 1] - 1)) return hidden;
      return m - at;
    },

    // Moves the view on by dt seconds.
    travel(dt) {
      closeOnScrollBack();
      if (opened && !hop && !trip && Math.abs(walk.done - indexStop) > 0.7) opened = 0;
      const goal = Math.max(opened ? indexStop : 0, wish ? wish.at : scrolledTo());
      const isElsewhere = Math.abs(goal - walk.done) > 0.02;
      if (glide && (trip || !isElsewhere)) glide = null;

      if (trip) {
        moveTrip(dt, isElsewhere);
        return;
      }
      if (wish && Math.abs(goal - walk.done) < 0.03 && !hop) {
        walk.done = walk.lead = goal;
        setOff(wish.n);
        return;
      }
      if (hop) {
        pull(hop, 1, 0.66, dt);
        if (hop.done > 0.9995 || (hop.done > 0.97 && isElsewhere)) {
          hop = null;
          journey.turns += 1;
        }
        return;
      }
      if (still) {
        walk.done = walk.lead = goal;
        walk.speed = speed = 0;
        return;
      }
      const far = Math.abs(goal - walk.lead);
      const top = 0.66 + (glide ? Math.max(0, far - 1) * 0.6 : Math.max(0, far - 1.5) * 0.3);
      pull(walk, goal, top, dt);
      if (opened) {
        walk.lead = Math.max(walk.lead, indexStop);
        walk.done = Math.max(walk.done, indexStop);
      }
    },

    // Where the view is between two places.
    // from, to: sections. crossing: 0 to 1 on the way from one to the other, or 0. open: how far the view
    // is into the glass, from its front to the first entry. at: the entry being read, with the way to
    // the next one. sinceFront: the same, but from -1 at the front
    where() {
      const stop = Math.min(Math.floor(walk.done), last - 1);
      let way = walk.done - stop;
      let from = placeAt(stop);
      let to = placeAt(stop + 1);
      let isCrossing = from.n !== to.n;
      if (trip) {
        isCrossing = trip.done < 1;
        way = isCrossing ? trip.done : Math.min(1, trip.done - 1);
        from = isCrossing ? trip.from : { n: trip.to, m: -1 };
        to = { n: trip.to, m: isCrossing ? -1 : 0 };
      }
      const further = isCrossing ? 0 : way;
      let open = 1;
      if (from.m < 0) open = isCrossing ? (from.open ?? 0) : way;
      return {
        from: from.n,
        to: to.n,
        isCrossing,
        crossing: isCrossing ? way : 0,
        open,
        isEntering: from.m < 0,
        at: Math.max(0, from.m + (from.m < 0 ? 0 : further)),
        sinceFront: from.m + further,
      };
    },
  };

  // Scrolls the page to where a trip ends, and says how long the trip is.
  function land(n) {
    const part = parts[n - 1];
    const goesInside = !!part && !part.isWall;
    journey.goTo(n, goesInside ? 0 : -1);
    walk.lead = walk.done = scrolledTo();
    walk.speed = 0;
    return goesInside ? 2 : 1;
  }

  function depart(n, from, start = {}) {
    trip = { from, to: n, length: land(n), done: 0, lead: 0, speed: 0, next: null, ...start };
    wish = null;
    pressed = 0;
  }

  function setOff(n) {
    const stop = Math.min(Math.floor(walk.done), last - 1);
    const way = walk.done - stop;
    const [a, b] = [placeAt(stop), placeAt(stop + 1)];
    if (a.n !== b.n) depart(n, way > 0.5 ? { ...b, m: -1, open: 0 } : { ...a, open: a.m < 0 ? 0 : 1 });
    else if (a.m < 0 && !parts[a.n - 1].isWall) depart(n, { ...a, open: way });
    else depart(n, { n: a.n, m: a.m + way, open: a.m < 0 ? 0 : 1 });
  }

  function moveTrip(dt, isElsewhere) {
    const wasCrossing = trip.done < 1;
    pull(trip, trip.length, 0.66 + Math.max(0, trip.length - trip.lead - 1.5) * 0.3, dt);
    const { done, lead, length, next, to } = trip;
    if (wasCrossing && done >= (length > 1 ? 1 : 0.99)) {
      hop = null;
      if (next !== null) {
        const start = { done: Math.max(0, done - 1), lead: Math.max(0, lead - 1), speed: trip.speed };
        depart(next, { n: to, m: -1, open: 0 }, start);
        return;
      }
    }
    const isAlmostThere = done > length - 0.03;
    if (done <= length - 0.0005 && !(isAlmostThere && (isElsewhere || pressed))) return;
    trip = hop = null;
    const m = isElsewhere ? 0 : pressed;
    pressed = 0;
    if (m) journey.open(to, m);
  }

  // Scrolling back from an open entry closes it first, and only then goes on.
  function closeOnScrollBack() {
    if (indexStop < 0) return;
    const wantsBack = scrolledTo() < indexStop && walk.done < indexStop + 0.03;
    if (opened && !trip && !wish && wantsBack) {
      journey.open(indexPart + 1, 0);
      closing = true;
    }
    if (!closing) return;
    if (hop) {
      if (scrollY < indexStop * stepLength() - 1) scrollTo(0, indexStop * stepLength());
      return;
    }
    closing = false;
    if (goHome) journey.goTo(0);
    goHome = false;
  }

  return journey;
}
