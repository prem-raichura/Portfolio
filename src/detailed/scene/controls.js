// What a press and the keyboard do inside the glass. An open project closes with the water beside it,
// the title at the top left, the line under its links, or the Escape key.
import { journey } from "./dive.js";
import { rayFromEye } from "./inside.js";
import { parts } from "./parts.js";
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
  journey.open(open.n, 0);
});

addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse") return;
  const open = !journey.hop && !isControl(event.target) && journey.reading();
  document.documentElement.style.cursor = open && isBesideEntry(open, event) ? "pointer" : "";
});

// The title is only a button while an entry is open.
export function updateControls() {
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
