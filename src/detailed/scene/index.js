// Starts the 3D page. main.js loads this once the content is there.
import { make } from "../entryElement.js";
import { drawDive, journey, layDive } from "./dive.js";
import { updateControls } from "./controls.js";
import { drawWaves, updateHand } from "./hand.js";
import { drawMenu, fitMenuPicture, layMenu } from "./menu.js";
import { layout } from "./layout.js";
import { run } from "./motion.js";
import { fitPicture, parts } from "./parts.js";
import { fitRoom, opening } from "./room.js";
import { watchSpeed } from "./sharpness.js";
import { isNarrow, renderer, setSharpness, sharpnessLevels, tallScreen } from "./stage.js";
import { updateWayBack } from "./wayBack.js";
import "./scene.css";

// The first thing the Tab key and a screen reader reach: the same content as one calm page.
const asText = make("a", "as-text", "Read as text");
asText.href = "?text";
document.body.prepend(asText);

function lay() {
  fitRoom();
  document.documentElement.style.setProperty("--layout-height", `${layout.height}px`);
  layDive();
  layMenu();
}
lay();

// The page remembers its place itself: after a phone has been turned, the browser's scroll height would
// lead somewhere else.
history.scrollRestoration = "manual";

function remember({ isTurned = false } = {}) {
  const place = journey.nearest();
  const { place: known, isTurned: wasTurned } = history.state ?? { place: { n: 0, m: -1 } };
  if (known.n === place.n && known.m === place.m && !wasTurned === !isTurned) return;
  history.replaceState(place.n || isTurned ? { place, isTurned } : null, "");
}

// A page that is loaded again starts where it was, and /detailed#projects in that section.
const asked = parts.find(({ id }) => id === location.hash.slice(1));
const place = history.state?.place ?? (asked && { n: asked.n, m: asked.isWall ? -1 : 0 });
if (place) {
  journey.goTo(place.n, place.m);
  opening.done = 1;
}
journey.arrive();

// Another size needs another layout, but not when a phone only hides or shows its address bar.
const isPhone = matchMedia("(pointer: coarse)").matches;
let timer;

function layAgain() {
  const { height } = layout;
  const scrolled = scrollY;
  lay();
  scrollTo(0, (scrolled * layout.height) / height);
  journey.arrive();
}

addEventListener("resize", () => {
  // A phone that is turned gets the other layout. main.js does not count this as another visit.
  if (isNarrow() !== tallScreen) {
    remember({ isTurned: true });
    location.reload();
    return;
  }
  if (isPhone && innerWidth === layout.width && Math.abs(innerHeight - layout.height) <= 140) return;
  clearTimeout(timer);
  timer = setTimeout(layAgain, 120);
});

const levelFor = watchSpeed(sharpnessLevels);
let level = 0;

function keepSmooth(elapsed) {
  const wanted = levelFor(elapsed);
  if (wanted === level) return;
  level = wanted;
  setSharpness(level);
  fitPicture();
  fitMenuPicture();
}

run(({ t, dt, elapsed }) => {
  keepSmooth(elapsed);
  updateHand(dt);
  journey.travel(dt);
  updateWayBack(dt);
  drawDive({ t, dt });
  updateControls();
  if (journey.isResting) remember();
  drawWaves(renderer, dt);
  drawMenu({ t, dt });
  if (import.meta.env.DEV) window.__ready = true;
});

// For tests in the browser
if (import.meta.env.DEV) Object.assign(window, { __journey: journey, __parts: parts });
