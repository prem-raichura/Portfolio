// Inside a piece of glass: where the eye is, and what everything there does in this frame.
import * as THREE from "three";
import { sizeGlass } from "./glass.js";
import { floatLoose, hand, reach } from "./hand.js";
import { centreLiquid, colourLiquid, DARK_INK, eye, inkOn } from "./liquid.js";
import { clamp, follow, lerp, smooth, still } from "./motion.js";
import { along, placeOnPath, roomForMenu } from "./parts.js";
import { pixelAt } from "./words.js";
import { onCanvas } from "./layout.js";
import { tallScreen } from "./stage.js";

const SWAY = tallScreen ? 0.3 : 1; // the view follows a hand less on a phone
const alive = still ? 0 : 1;

// The ripple in the picture while the eye breaks through a surface
export const ripple = { value: 0 };

const last = { place: new THREE.Vector3(), turn: new THREE.Euler(0, 0, 0, "YXZ") };
const next = new THREE.Vector3();
const right = new THREE.Vector3();
const angles = new THREE.Euler(0, 0, 0, "YXZ");
const raycaster = new THREE.Raycaster();
const screen = new THREE.Vector2();
let bank = 0;
let turnsSeen = 0;
let glide = null; // from the last place of the eye to its new one

// Moves the eye. x: 0 at the surface, 1 at the first entry. out: 0 to 1 while it leaves the glass
function moveEye(part, x, { t, dt, out, journey, hop }) {
  const { path, stops, live } = part;
  const { speed } = journey;
  placeOnPath(path, x, eye.position);
  let sideways = 0;
  if (hop) sideways = (stops[hop.to].eye.x - stops[hop.from].eye.x) * 0.6 * speed;
  else sideways = ((placeOnPath(path, x + 0.03, next).x - eye.position.x) / 0.03) * speed;
  const turnAt = (list) => (hop ? lerp(list[hop.from + 1], list[hop.to + 1], hop.done) : along(list, x));

  // The words lean only a little towards the hand, so links are easy to press.
  const handX = hand.sx * 0.38 * hand.on;
  const handY = hand.sy * 0.38 * hand.on;
  bank += (clamp(sideways * 0.035, -0.16, 0.16) - bank) * follow(4, dt);
  angles.set(
    turnAt(path.pitch) + Math.sin(t * 0.31) * 0.004 * alive,
    turnAt(path.yaw) - handX * 0.024 * SWAY * alive - bank * 0.35,
    -bank
  );
  eye.quaternion.setFromEuler(angles);
  right.set(1, 0, 0).applyQuaternion(eye.quaternion);
  eye.position.addScaledVector(right, handX * 0.13 * SWAY + Math.sin(t * 0.23) * 0.02 * alive);
  eye.position.y += handY * 0.1 + Math.sin(t * 0.37) * 0.018 * alive;
  eye.translateY(-roomForMenu() * pixelAt(stops[0].distance));
  eye.translateZ(out * 5);
  eye.fov = 30 + clamp(Math.abs(speed) * 1.5) * 5;
  live.moveEye?.(x - 1, eye, out, hop);
  glideOver(journey, dt);
  eye.updateProjectionMatrix();
  eye.updateMatrixWorld();
}

// When a direct flight starts or ends, the eye glides from its last place to the new one.
function glideOver({ turns }, dt) {
  angles.setFromQuaternion(eye.quaternion);
  if (turns !== turnsSeen) {
    turnsSeen = turns;
    glide = {
      seconds: 0,
      place: last.place.clone().sub(eye.position),
      turn: ["x", "y", "z"].map((axis) => last.turn[axis] - angles[axis]),
    };
  }
  if (glide) {
    glide.seconds += dt;
    const rest = 1 - smooth(0, 0.7, glide.seconds);
    const [pitch, yaw, roll] = glide.turn;
    eye.position.addScaledVector(glide.place, rest);
    angles.set(angles.x + pitch * rest, angles.y + yaw * rest, angles.z + roll * rest);
    eye.quaternion.setFromEuler(angles);
    if (rest <= 0) glide = null;
  }
  last.place.copy(eye.position);
  last.turn.copy(angles);
}

// The line from the eye through a place in the layout, from -1 to 1
export function rayFromEye(x, y) {
  raycaster.setFromCamera(screen.set(x, onCanvas(y)), eye);
  return raycaster.ray;
}

function floatGlass({ loose }, ray, t, dt) {
  for (const object of loose) {
    const { isDrop, y, size, angle } = object.userData;
    if (isDrop) {
      const wobble = 0.05 * Math.sin(t * 0.9 + angle * 3) * alive;
      object.position.y = y + Math.sin(t * 0.35 + angle) * 0.1 * alive;
      object.scale.set(size * (1 + wobble), size * (1.05 - wobble), size);
    } else {
      object.position.y = y + Math.sin(t * 0.2 + angle) * 0.12 * alive;
      object.rotation.set(
        Math.sin(t * 0.13 + angle) * 0.35,
        angle + t * 0.06 * alive,
        Math.sin(t * 0.1 + angle * 2) * 0.3
      );
    }
    floatLoose(object, ray, dt, isDrop ? 0 : 0.9);
  }
}

const aroundHead = new THREE.Vector3();

function swimAhead({ strand, count }, x, t) {
  const { material, heads, curve, length, beads } = strand;
  const head = along(heads, clamp(x, 0, count)) + Math.sin(t * 0.5) * 0.05 * alive;
  material.head.value = head;
  sizeGlass(material, 1.7);
  curve.getPointAt(clamp((head - 0.2) / length), aroundHead);
  beads.forEach((bead, i) => {
    const angle = t * (0.5 + i * 0.17) * alive + i * 2.2;
    const far = 0.17 + i * 0.035;
    bead.position.set(
      aroundHead.x + Math.cos(angle) * far,
      aroundHead.y + Math.sin(angle) * far,
      aroundHead.z + Math.sin(angle * 1.3) * far * 0.7
    );
  });
}

// ahead: 0 while the entry is read, 1 one stop before it, negative after it
function showWords({ letters, uniforms, page, element }, ahead, ink, out) {
  uniforms.come.value = still ? Number(ahead < 0.5) : 1 - clamp((ahead - 0.04) / 0.8);
  uniforms.gone.value = still ? Number(ahead < -0.5) : clamp((-ahead - 0.06) / 0.52);
  uniforms.ink.value.set(ink.colour);
  uniforms.thin.value = ink.isDark ? 1.4 : 1.05; // dark letters look heavier than light ones
  letters.visible = uniforms.come.value > 0.001 && uniforms.gone.value < 0.999;

  const here = (1 - clamp(Math.abs(ahead) * 5)) * (1 - clamp(out * 6));
  page.visible = here > 0.02;
  element.style.opacity = here > 0.9 ? 1 : here.toFixed(3);
  element.style.pointerEvents = here > 0.6 ? "auto" : "none";
  element.style.setProperty("--focus", ink.colour);
}

// Moves everything inside this piece to where it is now.
export function moveInside(part, x, { t, dt, out, journey }) {
  const { k, n, count, stops, live, glass, largeGlass, strand } = part;
  const at = x - 1;
  const hop = journey.hop?.n === n ? journey.hop : null;
  const busy = clamp(Math.abs(journey.speed) * 1.5);
  const read = hop ? lerp(hop.from, hop.to, smooth(0, 1, hop.done)) : at;
  moveEye(part, x, { t, dt, out, journey, hop });
  colourLiquid(k, ...(live.tone?.(eye) ?? [clamp(read / Math.max(1, count - 1)) * 0.9]));
  centreLiquid(busy);
  sizeGlass(glass, 1.6);
  if (largeGlass) sizeGlass(largeGlass, 6);

  const ray = rayFromEye(hand.sx, hand.sy);
  reach.from.value.copy(ray.origin);
  reach.direction.value.copy(ray.direction);
  floatGlass(part, ray, t, dt);
  if (strand) swimAhead(part, x, t);
  const breaking = live.update(at, { t, dt, busy, eye, hop });
  ripple.value += (breaking * busy - ripple.value) * follow(14, dt);
  if (live.isPictures) return;

  const colour = live.ink ?? inkOn(k);
  const ink = { colour, isDark: !!live.ink || colour === DARK_INK };
  stops.forEach((stop, m) => showWords(stop, journey.ahead(n, m, at), ink, out));
}
