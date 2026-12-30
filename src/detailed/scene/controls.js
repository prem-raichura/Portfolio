// What a press and the keyboard do inside the glass. An open project closes with the water beside it,
// the title at the top left, the line under its links, or the Escape key.
import { journey } from "./dive.js";
import { rayFromEye } from "./inside.js";
import { nameElement, parts } from "./parts.js";
import { layout } from "./layout.js";
import { pressables } from "./words.js";

const isControl = (target) => !!target.closest?.("a, button, nav");

function isBesideEntry({ n, m }, { clientX, clientY }) {
  const ray = rayFromEye((clientX / layout.width) * 2 - 1, 1 - (clientY / layout.height) * 2);
  return parts[n - 1].live.isBeside(ray, m);
}

addEventListener("click", (event) => {
  const open = journey.reading();
  if (!open) return;
  const { hop } = journey;
  // During a flight a press anywhere on the page turns back, but only if it was on its way to the list.
  const isBack = hop ? !hop.to : isBesideEntry(open, event);
  if (event.target.closest?.(".back") || (!isControl(event.target) && isBack)) journey.open(open.n, 0);
});

addEventListener("keydown", (event) => {
  if (event.key === "Home") journey.goHomeSoon();
  if (event.key !== "Escape") return;
  const open = journey.reading();
  if (!open) return;
  document.activeElement?.blur?.();
  leaving = open;
  journey.open(open.n, 0);
});

// After a choice with the keyboard the focus follows the view, so the next Tab goes on from there and a
// screen reader reads what has opened.
let leaving = null; // the place the visitor chose to leave, until the view has arrived

addEventListener(
  "click",
  (event) => {
    const isKeyboard = event.detail === 0;
    if (isKeyboard && event.target.closest?.("nav, .index, .back")) leaving = journey.nearest();
  },
  true
);

function placeToFocus() {
  const { n, m } = journey.nearest();
  const part = parts[n - 1];
  if (!part) return nameElement;
  const isBackAtList = part.hasIndex && m === 0 && leaving.n === n && leaving.m > 0;
  if (isBackAtList) return part.elements[0].querySelectorAll("button")[leaving.m - 1];
  return part.spoken ?? part.elements[Math.max(0, m)];
}

function focusArrival() {
  const target = placeToFocus();
  if (target.tagName !== "BUTTON") target.tabIndex = -1;
  target.focus({ preventScroll: true });
  leaving = null;
}

addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse") return;
  const open = !journey.hop && !isControl(event.target) && journey.reading();
  document.documentElement.style.cursor = open && isBesideEntry(open, event) ? "pointer" : "";
});

export function updateControls() {
  if (leaving && journey.isResting) focusArrival();
  // The title is only a button while an entry is open.
  const open = journey.reading();
  for (const { n, backButton } of parts) {
    if (!backButton) continue;
    const isOn = open?.n === n;
    if (backButton.disabled === isOn) backButton.disabled = !isOn;
  }
}

// A link comes a little nearer while the mouse or the keyboard is on it.
for (const part of parts) {
  part.elements.forEach((element, m) => {
    const lift = (target) => {
      const { uniforms } = part.stops[m];
      uniforms.hot.value = target ? pressables(element).indexOf(target.closest("a, .back")) : -1;
    };
    for (const name of ["pointerover", "focusin"]) {
      element.addEventListener(name, (event) => lift(event.target));
    }
    for (const name of ["pointerleave", "focusout"]) element.addEventListener(name, () => lift(null));
  });
}
