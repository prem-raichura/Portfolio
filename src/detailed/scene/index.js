// Starts the 3D page. main.js loads this once the content is there.
import { drawDive, journey, layDive } from "./dive.js";
import { updateControls } from "./controls.js";
import { drawWaves, updateHand } from "./hand.js";
import { drawMenu, layMenu } from "./menu.js";
import { run } from "./motion.js";
import { parts } from "./parts.js";
import { opening } from "./room.js";
import { isNarrow, renderer, tallScreen } from "./stage.js";
import "./scene.css";

function lay() {
  layDive();
  layMenu();
}
lay();

// /detailed#projects starts in that section, and a turned phone where it was before.
const asked = parts.find(({ id }) => id === location.hash.slice(1));
const place = history.state?.place ?? (asked && { n: asked.n, m: asked.isWall ? -1 : 0 });
if (place) {
  journey.goTo(place.n, place.m);
  opening.done = 1;
  history.replaceState(null, "");
}
journey.arrive();

// Phones hide and show their address bar while scrolling. That is no reason to build everything again.
let size = [innerWidth, innerHeight];
addEventListener("resize", () => {
  // A phone that is turned gets the other layout. main.js does not count this as another visit.
  if (isNarrow() !== tallScreen) {
    history.replaceState({ place: journey.nearest() }, "");
    location.reload();
    return;
  }
  const [width, height] = size;
  if (innerWidth === width && Math.abs(innerHeight - height) <= 140) return;
  const scrolled = (scrollY * innerHeight) / height;
  size = [innerWidth, innerHeight];
  lay();
  scrollTo(0, scrolled);
  journey.arrive();
});

run(({ t, dt }) => {
  updateHand(dt);
  journey.travel(dt);
  updateControls();
  drawDive({ t, dt });
  drawWaves(renderer, dt);
  drawMenu({ t, dt });
  if (import.meta.env.DEV) window.__ready = true;
});

// For tests in the browser
if (import.meta.env.DEV) Object.assign(window, { __journey: journey, __parts: parts });
