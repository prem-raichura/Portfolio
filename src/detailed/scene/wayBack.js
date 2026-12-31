// The way back to the front page: a link at the top left of the start. The tree is pulled up, the light
// goes down, and every letter of the name flies to its place on the front page, which unrolls under them.
// The front page waits in a frame, so nothing changes on the screen when the browser opens it for real.
import * as THREE from "three";
import "@fontsource/ibm-plex-mono/latin-300.css";
import { announceArrival } from "../../lib/arrival.js";
import { make } from "../entryElement.js";
import { FRONT_PAGE, FRONT_PAGE_LABEL } from "../frontPage.js";
import { layout } from "./layout.js";
import { clamp, ease, lerp, smooth, still } from "./motion.js";
import { camera, tallScreen } from "./stage.js";
import { FONT, nameLetters, paintedName } from "./wall.js";

const SECONDS = 3.6;
const LONGEST_WAIT = 4; // seconds for the front page to load. After that it opens without the flight.

// The front page's name. It is blended with what lies behind it, which gives another tone on the desk.
const NAME_INK = "#ebe8e1";
const NAME_ON_DESK = "#c9c3bd";
const HEAD_FONT = '"IBM Plex Mono", ui-monospace, monospace';

// The moments of the flight, from 0 to 1
const WAITS_AT = 0.1; // until the front page has loaded
const DARK_AT = 0.42; // the desk hides the room completely
const UNROLLS_AT = 0.56;
const landed = () => ease(0.76, 0.88, done); // the front page's own name takes over from the letters

const link = make("a", "way-back");
export const linkText = make("span", "", FRONT_PAGE_LABEL);
link.href = FRONT_PAGE;
link.innerHTML = '<svg viewBox="0 0 26 12" aria-hidden="true"><path d="M25 6H1.5M6.5 1 1.5 6l5 5" /></svg>';
link.append(linkText);
document.body.prepend(link);

// What the room does on the way: how high the tree is pulled, and how far the words of the start and the
// painted name are gone, from 0 to 1
export const away = { lift: 0, start: 0, name: 0 };

const desk = make("div", "desk");
let frame = null;
let letters = null;
let isLeaving = false;
let done = 0;
let waited = 0;

// The front page starts to load as soon as the visitor reaches for the link.
function prepare() {
  if (frame || still) return;
  frame = make("iframe", "front-page");
  frame.src = FRONT_PAGE;
  frame.tabIndex = -1;
  frame.setAttribute("aria-hidden", "true");
  document.body.append(desk, frame);
  document.fonts.load(`300 1em ${HEAD_FONT}`).catch(() => {});
}
link.addEventListener("pointerenter", prepare);
link.addEventListener("focus", prepare);

link.addEventListener("click", (event) => {
  const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  if (still || opensElsewhere) return;
  event.preventDefault();
  if (isLeaving) return;
  prepare();
  isLeaving = true;
  document.documentElement.classList.add("leaving");
  scrollTo(0, 0);
});

// seen: how much of the start is to be seen, from 0 to 1
export function showLink(seen) {
  link.style.opacity = seen;
  link.style.visibility = seen > 0.05 ? "visible" : "hidden";
}

const frontPage = () => frame.contentDocument;
const hasLoaded = () => !!frontPage()?.querySelector(".sheet") && frontPage().fonts.status === "loaded";

// Moves the flight on by dt seconds.
export function updateWayBack(dt) {
  if (!isLeaving || done >= 1) return;
  const isReady = !!letters || hasLoaded();
  done = Math.min(isReady ? 1 : WAITS_AT, done + dt / SECONDS);
  if (!isReady) waited += dt;
  if (isReady && !letters) letters = layLetters();

  if (letters && done >= 1) announceArrival(frame);
  if (done >= 1 || waited > LONGEST_WAIT) {
    done = 1;
    location.assign(FRONT_PAGE);
  }
  if (!letters) {
    away.start = ease(0, WAITS_AT, done);
    return;
  }
  away.start = Math.max(away.start, ease(0, WAITS_AT, done));
  away.lift = smooth(0.04, 0.5, done) * (tallScreen ? 9 : 7.5);
  away.name = letters.length ? ease(0.05, WAITS_AT, done) : 0;
  desk.style.opacity = ease(0.05, DARK_AT, done);
  letters.forEach(flyLetter);
  if (done >= DARK_AT) unrollFrontPage();
}

// ---- the letters
const place = new THREE.Vector3();

// From a place on the painted name, 0 to 1 in both directions, to pixels on the page
function onPage(x, y) {
  const { position, scale } = paintedName;
  place.set(position.x + (x - 0.5) * scale.x, position.y + (y - 0.5) * scale.y, position.z).project(camera);
  return { x: ((place.x + 1) / 2) * layout.width, y: ((1 - place.y) / 2) * layout.full };
}

// One element for every letter, which holds it in both fonts, and the way it flies: from its place on the
// wall to its place on the front page. None if the two pages do not have the same name.
function layLetters() {
  const goals = [...frontPage().querySelectorAll(".name span")];
  const isSameName = nameLetters.map(({ letter }) => letter).join("") === goals.map((goal) => goal.textContent).join("");
  if (!isSameName) return [];
  const size = parseFloat(frame.contentWindow.getComputedStyle(goals[0]).fontSize);
  const width = onPage(1, 0).x - onPage(0, 0).x;
  const line = baselineOf(goals[0]);
  const faces = [
    ["before", spaceBelow(`400 100px "${FONT}"`)],
    ["after", spaceBelow(`300 100px ${HEAD_FONT}`)],
  ];
  const flying = nameLetters.map(({ letter, x, y, size: painted }, i) => {
    const element = make("span", "flying");
    element.style.fontSize = `${size}px`;
    const [before, after] = faces.map(([name, below]) => {
      const face = make("span", name, letter);
      face.style.marginBottom = `${-below}em`; // so its baseline lies on the element's upper edge
      return face;
    });
    element.append(before, after);
    const from = { ...onPage(x, y), size: painted * width };
    const to = { x: goals[i].getBoundingClientRect().left, y: line, size };
    return { i, letter, from, to, element, before, after };
  });
  const seen = flying.filter(({ letter }) => letter !== " ");
  document.body.append(...seen.map(({ element }) => element));
  return seen;
}

function baselineOf(element) {
  const mark = document.createElement("i");
  mark.style.cssText = "display: inline-block; width: 0; height: 0";
  element.append(mark);
  const { bottom } = mark.getBoundingClientRect();
  mark.remove();
  return bottom;
}

// How much of a line of this font lies below its baseline, in parts of the letter size
function spaceBelow(font) {
  const pen = document.createElement("canvas").getContext("2d");
  pen.font = font;
  const { fontBoundingBoxAscent: above, fontBoundingBoxDescent: below } = pen.measureText("H");
  return (1 - (above + below) / 100) / 2 + below / 100;
}

function flyLetter({ i, from, to, element, before, after }) {
  const way = smooth(0, 1, clamp((done - WAITS_AT - i * 0.011) / 0.5));
  const arc = Math.sin(Math.PI * way) * (i % 2 ? 1 : -1);
  const size = lerp(from.size, to.size, way);
  const middle = size * 0.25; // of the letter, which it turns around
  const x = lerp(from.x, to.x, way) + middle;
  const y = lerp(from.y, to.y, way) + arc * layout.height * 0.05;
  element.style.transform =
    `translate(${x}px, ${y}px) perspective(900px) rotateY(${arc * 70}deg) ` +
    `translateX(${-middle}px) scale(${size / to.size})`;
  const changed = ease(0.4, 0.6, way);
  before.style.opacity = 1 - changed;
  after.style.opacity = changed;

  const isDark = done >= DARK_AT;
  const ink = (1 - ease(0.26, 0.34, done)) * 100; // they turn light while the room gets dark
  element.style.color = isDark ? NAME_INK : `color-mix(in srgb, var(--ink) ${ink}%, ${NAME_ON_DESK})`;
  element.style.mixBlendMode = isDark ? "difference" : "normal";
  element.style.opacity = away.name * (1 - landed());
}

// ---- the front page under them
function unrollFrontPage() {
  const page = frontPage();
  const sheet = page.querySelector(".sheet");
  const tabs = page.querySelector(".tabs");
  const isOpen = done >= 1;
  const reach = (layout.full - sheet.getBoundingClientRect().top) * smooth(UNROLLS_AT, 1, done);
  frame.style.opacity = 1;
  sheet.style.visibility = done > UNROLLS_AT ? "" : "hidden";
  sheet.style.clipPath = isOpen ? "" : `inset(0 0 ${Math.max(0, sheet.offsetHeight - reach)}px)`;
  page.querySelector(".name").style.opacity = letters.length ? landed() : "";
  if (tabs) tabs.style.opacity = isOpen ? "" : ease(0.86, 1, done);
}

// The browser can bring this page back as it was left.
addEventListener("pageshow", ({ persisted }) => {
  if (!persisted || !frame) return;
  letters?.forEach(({ element }) => element.remove());
  frame.remove();
  desk.remove();
  document.documentElement.classList.remove("leaving");
  Object.assign(away, { lift: 0, start: 0, name: 0 });
  frame = letters = null;
  isLeaving = false;
  done = waited = 0;
});
