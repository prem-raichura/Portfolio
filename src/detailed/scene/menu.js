// The menu: small pieces of glass on one long thread that hang and swing, one for every section. On a
// computer the thread hangs down the right side, on a phone a string runs across the bottom.
import * as THREE from "three";
import { make } from "../entryElement.js";
import { journey, view } from "./dive.js";
import { glass, sizeGlass } from "./glass.js";
import { layout } from "./layout.js";
import { DARK_INK, inkOn, LIGHT_INK } from "./liquid.js";
import { isDark } from "./light.js";
import { createName, fitNames, inkNames, paintName, placeName } from "./menuNames.js";
import { clamp, follow, lerp, still } from "./motion.js";
import { parts } from "./parts.js";
import { opening } from "./room.js";
import { renderer, scene, tallScreen } from "./stage.js";
import { pieces, wireMaterial } from "./tree.js";
import { away, linkText } from "./wayBack.js";

// ---- a real list of buttons for mouse, finger, keyboard and screen reader. It comes first on the page.
const nav = make("nav", "menu");
nav.setAttribute("aria-label", "Sections");
const list = make("ul");
nav.append(list);
document.body.prepend(nav);

let hot = null; // the item the mouse, the keyboard or a finger is on
let isSliding = false; // a finger moves along the string

const items = [{ n: 0, k: -1, title: "Home" }, ...parts].map(({ n, k, title }) => {
  const button = make("button");
  const name = make("span", "", title);
  button.type = "button";
  button.append(name);
  const line = make("li");
  line.append(button);
  list.append(line);
  return {
    n,
    k,
    button,
    name,
    grown: 0, // 1 while it is hot
    current: 0, // 1 while its section is open
    roll: 0, // the angle of its thread, and how far the piece has turned
    rollSpeed: 0,
    yaw: 0,
    yawSpeed: 0,
    homeX: 0, // where it hangs at rest. Buttons and names stay there, so nothing moves from under a mouse
    homeY: 0,
    x: 0, // where it is now
    y: 0,
  };
});

function choose(item) {
  hot = null;
  item.yawSpeed += 5;
  journey.visit(item.n);
}

for (const item of items) {
  const { button } = item;
  const enter = () => {
    hot = item;
  };
  const leave = () => {
    if (hot === item && !isSliding) hot = null;
  };
  button.addEventListener("pointerenter", (event) => event.pointerType === "mouse" && enter());
  button.addEventListener("focus", () => button.matches(":focus-visible") && enter());
  button.addEventListener("pointerleave", leave);
  button.addEventListener("blur", leave);
  button.addEventListener("click", () => choose(item));
}

const STEPS = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
list.addEventListener("keydown", (event) => {
  const step = STEPS[event.key];
  const at = items.findIndex(({ button }) => button === document.activeElement);
  if (!step || at < 0) return;
  event.preventDefault();
  items[(at + step + items.length) % items.length].button.focus();
});

// A finger slides along the string: the nearest name shows, and letting go flies there.
function nearestTo({ clientX, clientY }) {
  const distance = ({ homeX, homeY }) => Math.hypot(homeX - clientX, homeY - clientY);
  return items.reduce((a, b) => (distance(b) < distance(a) ? b : a));
}
list.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "mouse") return;
  isSliding = true;
  hot = nearestTo(event);
});
const mouse = { x: 0, y: 0, moved: 0 };
addEventListener("pointermove", (event) => {
  mouse.moved += event.clientX - mouse.x;
  Object.assign(mouse, { x: event.clientX, y: event.clientY });
  if (isSliding) hot = nearestTo(event);
});
addEventListener("pointerup", () => {
  const item = isSliding && hot;
  isSliding = false;
  if (item) choose(item);
});
addEventListener("pointercancel", () => {
  isSliding = false;
  hot = null;
});

// ---- a layer of glass over the page. It takes the finished picture, so the small pieces really bend it.
// One unit is one pixel of the page, counted from the bottom left.
const layer = new THREE.Scene();
layer.environment = scene.environment;
const layerCamera = new THREE.OrthographicCamera(0, 1, 1, 0, 0.1, 4000);
layerCamera.position.z = 2000;
const lamp = new THREE.DirectionalLight("#ffffff", 2.2);
lamp.position.set(-3, 6, 5);
const air = new THREE.HemisphereLight("#ffffff", "#b8c0bc", 1.5);
layer.add(lamp, air);

let picture = null; // the finished page
// Only the glass sees this picture. On the screen the page is already there.
const page = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { picture: { value: null }, isSeen: { value: 1 } },
    vertexShader: `
      uniform float isSeen;
      varying vec2 v;
      void main() { v = uv; gl_Position = isSeen < .5 ? vec4(2., 2., 2., 1.) : vec4(position.xy, 0., 1.); }`,
    fragmentShader: `
      uniform sampler2D picture;
      varying vec2 v;
      void main() {
        gl_FragColor = sRGBTransferEOTF(texture2D(picture, v));
        #include <colorspace_fragment>
      }`,
  })
);
page.frustumCulled = false;
page.renderOrder = -10;
page.onBeforeRender = (_renderer) => {
  page.material.uniforms.isSeen.value = _renderer.getRenderTarget() ? 1 : 0;
  page.material.uniformsNeedUpdate = true;
};
layer.add(page);

const MOST_LINES = 900;
const corners = new Float32Array(MOST_LINES * 18);
const thread = new THREE.Mesh(
  new THREE.BufferGeometry(),
  new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
);
thread.geometry.setAttribute(
  "position",
  new THREE.BufferAttribute(corners, 3).setUsage(THREE.DynamicDrawUsage)
);
thread.frustumCulled = false;
layer.add(thread);
let linesDrawn = 0;

function drawThread(points, radius = 0.8) {
  for (let i = 0; i < points.length - 1 && linesDrawn < MOST_LINES; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const nx = (-(by - ay) / length) * radius;
    const ny = ((bx - ax) / length) * radius;
    const h = layout.height;
    const a = [ax + nx, h - ay - ny, 0];
    const b = [ax - nx, h - ay + ny, 0];
    const c = [bx + nx, h - by - ny, 0];
    const d = [bx - nx, h - by + ny, 0];
    corners.set([...a, ...b, ...c, ...c, ...b, ...d], linesDrawn * 18);
    linesDrawn += 1;
  }
}

function softLine(points) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false,
    "catmullrom",
    0.5
  );
  return curve.getPoints((points.length - 1) * 7).map(({ x, y }) => [x, y]);
}

const nameMeshes = new Map(items.map((item) => [item, createName()]));
layer.add(...nameMeshes.values());

// The words of the way back to the front page, which can hang over glass too
const wayBackName = createName({ onPlate: false });
layer.add(wayBackName);

// The start is a dark pearl, every section a small copy of its piece.
const pearl = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.5 });
const pearlShape = new THREE.IcosahedronGeometry(1, 6);
for (const item of items) {
  const piece = pieces[item.k];
  item.material = piece ? glass(item.k) : null;
  const mesh = new THREE.Mesh(piece ? piece.mesh.geometry : pearlShape, item.material ?? pearl);
  item.height = 2;
  item.span = 3.6; // small and large shapes look equally heavy
  if (piece) {
    const { width, height, size, middle } = piece;
    item.height = height / size;
    item.span = (Math.max(width, height) * 0.45 + Math.sqrt(width * height) * 0.62) / size;
    mesh.position.set(-middle.x, -middle.y - item.height / 2, 0);
  } else mesh.position.y = -1;
  item.group = new THREE.Group().add(mesh);
  layer.add(item.group);
}

// ---- layout
const pixels = new THREE.Vector2();
let gap = 0; // between two pieces
let top = 0; // the middle of the first piece on a computer
let threadX = 0;

// After every change of the number of drawn pixels
export function fitMenuPicture() {
  renderer.getDrawingBufferSize(pixels);
  picture?.dispose();
  picture = new THREE.FramebufferTexture(pixels.x, pixels.y);
  page.material.uniforms.picture.value = picture;
  const ratio = renderer.getPixelRatio();
  fitNames(picture, ratio, tallScreen);
  for (const [item, mesh] of nameMeshes) item.nameWidth = paintName(mesh, item.name, ratio);
  paintName(wayBackName, linkText, ratio);
}

export function layMenu() {
  layerCamera.right = layout.width;
  layerCamera.top = layout.height;
  layerCamera.bottom = layout.height - layout.full;
  layerCamera.updateProjectionMatrix();
  nav.classList.toggle("string", tallScreen);
  fitMenuPicture();
  if (tallScreen) gap = (layout.width - 36) / (items.length - 1);
  else {
    gap = Math.min(56, (layout.height - 170) / (items.length - 1));
    top = Math.max(54, (layout.height - gap * (items.length - 1)) * 0.3) + 14;
  }
  threadX = layout.width - 60;
  items.forEach((item, i) => {
    item.roll = still ? 0 : (i % 2 ? 1 : -1) * 0.06;
    item.rollSpeed = 0;
    item.homeX = tallScreen ? 18 + i * gap : threadX;
    item.homeY = tallScreen ? layout.height - 54 : top + i * gap;
  });
}

// ---- movement
let lastScroll = scrollY;
let scrollSpeed = 0;

// How the threads of the two layouts swing. chain: pieces pull each other along
const SWING = tallScreen
  ? { chain: 0, back: 11, slow: 0.95, breeze: 0.2, scroll: 2, flight: 1, mouse: 1.5, most: 0.42 }
  : { chain: 6, back: 7, slow: 1.25, breeze: 0.1, scroll: 0.42, flight: 0.25, mouse: 0.3, most: 0.11 };

// Every thread is a pendulum: wind, a mouse passing by, scrolling and flying set it swinging.
function swing(t, dt) {
  if (journey.leapt) {
    lastScroll = scrollY;
    journey.leapt = false;
  }
  scrollSpeed += ((scrollY - lastScroll) / Math.max(dt, 0.004) - scrollSpeed) * follow(10, dt);
  lastScroll = scrollY;
  const push = clamp(scrollSpeed / 1500, -1, 1);
  const flick = clamp(mouse.moved / 30, -1, 1);
  mouse.moved = 0;
  if (still) return;

  const steps = Math.max(1, Math.ceil(dt / 0.012));
  const h = Math.min(dt, 0.05) / steps;
  const { chain, back, slow, breeze, scroll, flight, mouse: byMouse, most } = SWING;
  const flying = journey.isTravelling ? flight : 0;
  items.forEach((item, i) => {
    const above = items[i - 1];
    const near = Math.exp(-((item.x - mouse.x) ** 2 + (item.y - mouse.y) ** 2) / 5200);
    item.rollSpeed += flick * near * byMouse;
    item.yawSpeed += flick * near * 7;
    if (hot) item.rollSpeed *= Math.exp(-dt * (item === hot ? 7 : 2.5));
    for (let step = 0; step < steps; step++) {
      const wind = Math.sin(t * 0.7 + i * 0.55) + 0.6 * Math.sin(t * 1.13 + i * 1.3);
      const force =
        wind * breeze +
        push * scroll * (chain ? 1 : Math.cos(i * 1.9)) +
        flying * Math.sin(t * 2.4 + i * 0.4);
      const pulled = above ? (above.roll - item.roll) * chain : 0;
      item.rollSpeed += (-back * Math.sin(item.roll) + pulled - slow * item.rollSpeed + force) * h;
      item.roll = clamp(item.roll + item.rollSpeed * h, -most, most);
      const rest = Math.sin(t * 0.35 + i * 1.3) * 0.5;
      item.yawSpeed += ((rest - item.yaw) * 5 - item.yawSpeed * 1.1) * h;
      item.yaw = clamp(item.yaw + item.yawSpeed * h, -0.95, 0.95);
      if (Math.abs(item.yaw) >= 0.95) item.yawSpeed *= -0.3; // it never shows only its edge
    }
  });
}

function scaleOf({ current, grown, span }) {
  const [size, more] = tallScreen ? [18, 9] : [Math.min(26, gap * 0.62), Math.min(13, gap * 0.3)];
  return (size + current * more + grown * 10) / span;
}

// Half the height a piece is drawn with now
function halfOf(item) {
  return (item.height * scaleOf(item)) / 2;
}

// x, y: where the top of the piece hangs
function hangItem(item, x, y, roll) {
  const scale = scaleOf(item);
  const half = halfOf(item);
  item.group.position.set(x, layout.height - y, 30);
  item.group.scale.setScalar(scale);
  item.group.rotation.set(0, still ? 0.3 : item.yaw, roll);
  item.x = x + Math.sin(roll) * half;
  item.y = y + Math.cos(roll) * half;
  if (item.material) sizeGlass(item.material, 1.15 * scale);
}

// down: how far the thread still has to come down at the start of the page
function hangFromTop(down) {
  let x = threadX;
  let y = -12;
  const points = items.map((item, i) => {
    const length = i ? gap : top + 12;
    x += Math.sin(item.roll) * length;
    y += Math.cos(item.roll) * length;
    return [x, y + down];
  });
  // The middle of every piece is level with its name, however flat or tall it is.
  const tops = items.map((item, i) => {
    const roll = item.roll * 0.8;
    const half = halfOf(item);
    return [points[i][0] - Math.sin(roll) * half, points[i][1] - Math.cos(roll) * half];
  });
  drawThread(softLine([[threadX, -12], ...points.slice(0, -1), tops.at(-1)]));
  items.forEach((item, i) => hangItem(item, ...tops[i], item.roll * 0.8));
}

function hangFromString() {
  const sag = (x) => layout.height - 78 + 11 * (1 - ((x / layout.width) * 2 - 1) ** 2);
  const string = Array.from({ length: 27 }, (_, i) => (layout.width * i) / 26);
  drawThread(string.map((x) => [x, sag(x)]));
  items.forEach((item, i) => {
    const x = 18 + i * gap;
    const length = 8 + (i % 2) * 9;
    const end = [x + Math.sin(item.roll) * length, sag(x) + Math.cos(item.roll) * length];
    drawThread([[x, sag(x)], end]);
    hangItem(item, ...end, item.roll);
  });
}

function placeButton(item, named, ready) {
  const { button, name, homeX, homeY, grown, current, nameWidth } = item;
  const width = tallScreen ? Math.max(gap, 36) : 72;
  const height = tallScreen ? 60 : Math.max(44, gap);
  const left = Math.min(homeX - width / 2, layout.width - width);
  const upper = tallScreen ? layout.height - 84 : homeY - height / 2;
  Object.assign(button.style, {
    width: `${width}px`,
    height: `${height}px`,
    transform: `translate(${left.toFixed(1)}px,${upper.toFixed(1)}px)`,
  });
  let nameLeft = homeX - 34 - nameWidth;
  let nameMiddle = homeY;
  if (tallScreen) {
    const middle = clamp(item.x, nameWidth / 2 + 20, layout.width - nameWidth / 2 - 20);
    nameLeft = middle - nameWidth / 2;
    nameMiddle = upper - 23;
  }
  const shift = `${(nameLeft - left).toFixed(1)}px,${(nameMiddle - upper).toFixed(1)}px`;
  name.style.transform = `translate(${shift}) translateY(-50%)`;
  placeName(nameMeshes.get(item), {
    left: nameLeft,
    middle: nameMiddle,
    pageHeight: layout.height,
    ratio: renderer.getPixelRatio(),
    seen: ready * Math.max(grown, tallScreen ? 0 : named),
    strength: lerp(0.88, 1, Math.max(grown, current)),
    line: current,
  });
}

function placeWayBack() {
  const { left, top: upper, height } = linkText.getBoundingClientRect();
  placeName(wayBackName, {
    left,
    middle: upper + height / 2,
    pageHeight: layout.height,
    ratio: renderer.getPixelRatio(),
    seen: view.start,
    strength: 1,
    line: 1,
  });
}

let named = 0; // 1 while all names show

// Draws the menu over the finished page.
export function drawMenu({ t, dt }) {
  const ready = clamp((opening.done - 0.8) * 5) * (1 - away.start);
  const here = items.find(({ n }) => n === view.section);
  const isInside = view.inside > 0.5 && here?.k > 0;
  let ink = isDark ? LIGHT_INK : "#1f2724";
  if (isInside) ink = inkOn(here.k);
  nav.style.setProperty("--menu-ink", ink);
  const isLight = tallScreen ? isDark : ink === LIGHT_INK;
  inkNames({ light: LIGHT_INK, dark: isInside ? DARK_INK : "#1f2724", isLight });
  nav.style.opacity = ready;
  nav.style.visibility = ready > 0.01 ? "visible" : "hidden";
  if (ready <= 0.01) return;

  named += ((hot ? 1 : 0) - named) * follow(8, dt);
  nav.classList.toggle("named", named > 0.4 && !tallScreen);
  // On a phone the name shows where the start has its lines, so they step back.
  document.body.classList.toggle("choosing", !!hot && tallScreen);
  lamp.intensity = isDark ? 1.2 : 2.2;
  air.intensity = isDark ? 0.8 : 1.5;
  thread.material.color.copy(wireMaterial.color);
  pearl.color.copy(wireMaterial.color);
  for (const item of items) {
    const isHere = item === here;
    item.grown += ((item === hot ? 1 : 0) - item.grown) * follow(9, dt);
    item.current += ((isHere ? 1 : 0) - item.current) * follow(6, dt);
    if (isHere) item.button.setAttribute("aria-current", "true");
    else item.button.removeAttribute("aria-current");
  }
  swing(t, dt);
  linesDrawn = 0;
  if (tallScreen) hangFromString();
  else hangFromTop((1 - ready) ** 2 * -160);
  thread.geometry.attributes.position.needsUpdate = true;
  thread.geometry.setDrawRange(0, linesDrawn * 6);
  for (const item of items) placeButton(item, named, ready);
  placeWayBack();

  renderer.copyFramebufferToTexture(picture);
  const { autoClear } = renderer;
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.render(layer, layerCamera);
  renderer.autoClear = autoClear;
}

