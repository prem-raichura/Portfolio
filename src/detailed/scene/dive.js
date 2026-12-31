// The flight: from the whole tree to a piece, through its surface, and on to the next one.
import * as THREE from "three";
import { sizeGlass } from "./glass.js";
import { moveInside, ripple } from "./inside.js";
import { createJourney } from "./journey.js";
import { inkOn, seconds } from "./liquid.js";
import { softenWindow } from "./light.js";
import { bow, clamp, ease, lerp, pointer, smooth } from "./motion.js";
import { buildParts, parts, startElement, whenEntryPressed } from "./parts.js";
import { drawRoom, opening, start } from "./room.js";
import { aboutTurn, drawAbout, placeAboutView, readAbout } from "./sections/about.js";
import { layout } from "./layout.js";
import { camera, tallScreen } from "./stage.js";
import { closeDoor, drawInsideView, drawPage, openDoor } from "./threshold.js";
import { pieces, restingPlaces, treeRest, wireMaterial } from "./tree.js";
import { paintedName } from "./wall.js";
import { away, showLink } from "./wayBack.js";
import { drawSheets, hideSheets } from "./words.js";

const TAN = Math.tan(Math.PI / 12);
const NAME_ALPHA = 0.93;

export const journey = createJourney(parts);
whenEntryPressed((n, m) => journey.open(n, m));

const isAbout = (n) => !!parts[n - 1]?.isWall;

// For the menu. section: where the visitor is. inside: how much of the picture is inside the glass.
// start: how much of the words of the start is to be seen
export const view = { section: 0, inside: 0, start: 0 };

// ---- where the camera stands in front of a section, with room for its title beside the piece
function standBefore(n, target) {
  if (!n) return target.set(0, 0, start.distance);
  if (isAbout(n)) return placeAboutView(target);
  const { k } = parts[n - 1];
  const { x, y } = restingPlaces[k];
  const width = pieces[k].width * treeRest.scale;
  const height = pieces[k].height * treeRest.scale;
  const [wide, high] = tallScreen ? [0.62, 0.3] : [0.4, 0.6]; // how much of the picture the piece fills
  const distance = Math.max(height / (high * 2 * TAN), width / (wide * 2 * TAN * camera.aspect));
  if (tallScreen) return target.set(x, y - 0.24 * 2 * TAN * distance, distance);
  const aside = 0.25 * 2 * TAN * distance * camera.aspect;
  return target.set(x + (pieces[k].onLeft ? -aside : aside), y, distance);
}

// Where a title starts, as a part of the window: beside its piece, and small in the corner inside it
const besidePiece = ({ k }) => (tallScreen ? [0.07, 0.5] : [pieces[k].onLeft ? 0.09 : 0.6, 0.46]);
const CORNER = tallScreen ? [0.06, 0.022] : [0.035, 0.035];

// Pieces that would hang behind a title step aside while it is there.
function findCovering(part) {
  part.covering = new Set();
  if (part.isWall) return;
  const from = standBefore(part.n, new THREE.Vector3());
  const height = 2 * TAN * from.z;
  const width = height * camera.aspect;
  const left = from.x + ((tallScreen ? 0.05 : besidePiece(part)[0]) - 0.5) * width;
  const right = left + (tallScreen ? 0.6 : 0.3) * width;
  const middle = from.y - (tallScreen ? 0.03 : 0) * height;
  const high = height * (tallScreen ? 0.06 : 0.12);
  for (const piece of pieces) {
    if (!piece || piece.k === part.k) continue;
    const { x, y } = restingPlaces[piece.k];
    const halfWidth = (piece.width * treeRest.scale) / 2;
    const halfHeight = (piece.height * treeRest.scale) / 2;
    if (x + halfWidth > left && x - halfWidth < right && Math.abs(y - middle) < high + halfHeight) {
      part.covering.add(piece.k);
    }
  }
}

export function layDive() {
  buildParts();
  parts.forEach(findCovering);
  document.body.style.height = `${journey.pageHeight}px`;
}

// ---- one frame
const at = new THREE.Vector3();
const goal = new THREE.Vector3();

export function drawDive({ t, dt }) {
  seconds.value = t;
  const { from, to, isCrossing, crossing, open, isEntering, at: entry, sinceFront } = journey.where();
  const part = parts[from - 1];
  const next = parts[to - 1];
  const isInside = !!part && !part.isWall;
  const leaving = smooth(0, 0.58, crossing);
  const inward = isInside ? open * (1 - leaving) : 0;
  const through = smooth(0.06, 0.4, inward); // the liquid shows behind the surface of the piece
  const filled = smooth(0.78, 0.95, inward); // the liquid fills the page
  const over = smooth(0.22, 1, crossing); // the way over to the next piece
  const goesToStart = isCrossing && to === 0 && from > 0;
  const goesToAbout = isCrossing && isAbout(to);
  let atWall = 0;
  if (isAbout(from)) atWall = 1 - over;
  else if (goesToAbout) atWall = over;

  view.section = crossing > 0.5 ? to : from;
  view.inside = through;
  if (isAbout(from)) readAbout(sinceFront + 1);
  else readAbout(0);
  softenWindow.value = atWall * 0.55;
  const nameLeft = nameSeen({ from, to, isCrossing, crossing }) * (1 - away.name);
  paintedName.material.uniforms.alpha.value = NAME_ALPHA * nameLeft;

  function moveTree() {
    for (const piece of pieces) {
      if (!piece) continue;
      const { k, mesh, material, size } = piece;
      const hiddenHere = part?.covering.has(k) ? 1 - smooth(0.1, 0.7, crossing) : 0;
      const hiddenNext = crossing && next?.covering.has(k) ? smooth(0.3, 0.85, crossing) : 0;
      const shown = 1 - Math.max(hiddenHere, hiddenNext);
      mesh.visible = shown > 0.004;
      mesh.scale.setScalar(size * Math.max(0.001, shown));
      material.visible = !(isInside && k === part.k && through > 0.999 && filled < 0.999);
      sizeGlass(material);
    }
    fadeWires({ from, to, isCrossing, crossing });
    drawAbout({
      inSight: isAbout(from) || goesToAbout,
      arrive: isAbout(from) ? 1 : crossing,
      leave: isAbout(from) ? crossing : 0,
      t,
      dt,
    });
    if (!isInside || filled >= 0.999) {
      closeDoor();
      return;
    }
    openDoor(pieces[part.k], through);
    if (through > 0.001) pieces[part.k].mesh.scale.multiplyScalar(1 + 0.5 * smooth(0.45, 1, inward));
  }

  function shoot() {
    camera.rotation.set(0, 0, 0);
    hideSheets();
    standBefore(from, at);
    const near = smooth(0, 0.96, inward);
    if (near > 0) flyInto(part, near);
    if (crossing > 0) flyOver({ from, to, over, crossing, atWall });
    // the start and the end of the tree's own view blend into the flight
    let held = 1;
    if (goesToStart) held = Math.min(1, (1 - crossing) * 4);
    else if (!from) held = Math.min(1, crossing * 4);
    camera.position.lerp(at, held);
    if (atWall) {
      camera.rotation.y = camera.rotation.y * 0.3 + aboutTurn.yaw * atWall;
      camera.rotation.x = -aboutTurn.pitch * atWall;
    }
    if (from) {
      const sway = (1 - near * 0.8) * (1 - atWall * 0.8) * held;
      camera.position.x += (pointer.x * 0.1 + Math.sin(t * 0.23) * 0.015) * sway;
      camera.position.y += (pointer.y * 0.05 + Math.sin(t * 0.31) * 0.012) * sway;
    }
    camera.updateMatrixWorld();

    for (const { space, n } of parts) if (space) space.visible = n === from && through > 0;
    if (through > 0) {
      const x = isEntering ? smooth(0, 1, open) : entry + 1;
      moveInside(part, x, { t, dt, out: leaving, journey });
      if (filled < 0.999 || ripple.value > 0.004) drawInsideView();
    } else ripple.value = 0;
    placeHeadings({ from, to, isCrossing, crossing, open, through });
    drawSheets();
  }

  let calm = ease(0.35, 0.9, crossing);
  if (goesToStart) calm = 1 - ease(0.1, 0.65, crossing);
  else if (from) calm = 1 - bow(crossing) * 0.5;
  drawRoom({
    t,
    dt,
    hurry: scrollY > 4,
    calm: calm * (1 - atWall * 0.75),
    prepare: moveTree,
    shoot,
    covered: () => filled >= 0.999,
    after: () => filled > 0.001 && drawPage(filled, ripple.value),
  });

  let startSeen = 1 - ease(0.04, 0.2, crossing);
  if (from) startSeen = goesToStart ? ease(0.8, 0.96, crossing) : 0;
  view.start = Math.min(ease(0.8, 1, opening.done), startSeen) * (1 - away.start);
  startElement.style.opacity = view.start;
  showLink(view.start);
}

// The name on the wall stays for About and fades on the way to every other section.
function nameSeen({ from, to, isCrossing, crossing }) {
  const isThere = (n) => n === 0 || isAbout(n);
  if (!isCrossing) return isThere(from) ? 1 : 0;
  if (isThere(from) && isThere(to)) return 1;
  if (isThere(to)) return ease(0.4, 0.9, crossing);
  if (!isThere(from)) return 0;
  return 1 - (from ? ease(0.1, 0.6, crossing) : ease(0.45, 0.95, crossing));
}

// On a phone a title stands in front of the wires, so they fade behind it.
function fadeWires({ from, to, isCrossing, crossing }) {
  const isTitled = (n) => n > 0 && !isAbout(n);
  let titled = 0;
  if (isTitled(from)) titled = isCrossing && !isTitled(to) ? 1 - smooth(0.1, 0.6, crossing) : 1 - bow(crossing);
  else if (isCrossing && isTitled(to)) titled = smooth(0.4, 0.9, crossing);
  const opacity = tallScreen ? 1 - 0.88 * titled : 1;
  wireMaterial.opacity = opacity;
  if (wireMaterial.transparent === opacity < 1) return;
  wireMaterial.transparent = opacity < 1;
  wireMaterial.needsUpdate = true;
}

// near: 0 in front of the piece, 1 at its surface
function flyInto({ k }, near) {
  const { x, y } = restingPlaces[k];
  const { width, height } = pieces[k];
  const fits = Math.min((width * 0.24) / (TAN * camera.aspect), (height * 0.24) / TAN) * treeRest.scale;
  const close = clamp(fits, 0.24, 1.2) + 0.1;
  const z = Math.exp(lerp(Math.log(at.z), Math.log(close), near));
  const rest = (z - close) / (at.z - close);
  at.set(x + (at.x - x) * rest, y + (at.y - y) * rest, z);
}

function flyOver({ from, to, over, crossing, atWall }) {
  standBefore(to, goal);
  const dx = goal.x - at.x;
  const far = Math.hypot(dx, goal.y - at.y);
  const { isTravelling } = journey;
  const isByWall = atWall || (parts[0]?.isWall && (from < 2 || to < 2));
  if (isByWall) {
    // From far away the wall comes nearer at an even speed.
    const a = at.z + 1.69;
    const b = goal.z + 1.69;
    const k = (Math.exp(lerp(Math.log(a), Math.log(b), over)) - a) / (b - a);
    // For a long way over the wall the view rises first, then crosses.
    const aside = isTravelling ? Math.max(0, far - 0.9) : 0;
    at.lerp(goal, lerp(k, over, clamp(aside)));
    at.z += bow(smooth(0.12, 0.95, crossing)) * Math.min(1.7, aside * 1.1);
  } else {
    at.lerp(goal, over);
    at.z += bow(over) * (from ? 0.5 + (isTravelling ? Math.min(far, 1.3) : far) * 0.45 : 0.2);
  }
  camera.rotation.z = bow(over) * dx * -0.03;
  camera.rotation.y = bow(over) * -dx * 0.05;
}

function placeHeadings({ from, to, isCrossing, crossing, open, through }) {
  const comesBack = isCrossing && to === from && crossing > 0.5;
  for (const part of parts) {
    const { n, k, heading, isWall } = part;
    const isHere = n === from && !comesBack;
    let seen = 0;
    if (isHere) seen = 1 - ease(0.03, 0.25, crossing);
    else if (n === to && isCrossing) seen = ease(0.74, 0.96, crossing);
    const { style } = heading;
    style.visibility = seen > 0.01 ? "visible" : "hidden";
    style.opacity = seen;
    if (seen <= 0.01) continue;
    let inCorner = isHere ? smooth(0.1, 0.8, open) : 0;
    if (isWall) inCorner = 1;
    const [x, y] = besidePiece(part);
    const left = lerp(x, CORNER[0], inCorner) * layout.width;
    const top = lerp(y, CORNER[1], inCorner) * layout.height;
    const scale = lerp(1, tallScreen ? 0.6 : 0.5, inCorner);
    style.transform = `translate(${left}px,${top}px) scale(${scale})`;
    style.color = n === from && through > 0.5 ? inkOn(k) : "";
  }
}
