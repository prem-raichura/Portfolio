// How the page answers a mouse or a finger: the whole page is a liquid surface. A quick hand leaves
// waves, a press drops a ring, and loose glass drifts towards the hand. Links and the menu never move.
import * as THREE from "three";
import { clamp, follow, lerp, still } from "./motion.js";
import { layout, onCanvas } from "./layout.js";

// x, y: where the hand is, from -1 to 1. sx, sy: the same, but following slowly. vx, vy: its speed.
// on: 0 away, 1 here. press: a press in exactly this frame, as { x, y }
export const hand = { x: 0, y: 0, sx: 0, sy: 0, vx: 0, vy: 0, on: 0, press: null };

let held = false; // the hand is on the page
let fresh = true; // it has just arrived, so nothing should be dragged there from its last place
let nextPress = null;
let kind = "mouse";

function placeHand(clientX, clientY) {
  if (!held && hand.on < 0.05) fresh = true;
  hand.x = (clientX / layout.width) * 2 - 1;
  hand.y = 1 - (clientY / layout.height) * 2;
  held = true;
}

function press(event) {
  if (event.target.closest?.("nav, a")) return;
  placeHand(event.clientX, event.clientY);
  nextPress = { x: hand.x, y: hand.y };
  if (kind !== "mouse") held = false;
}

const letGo = () => {
  held = false;
};

addEventListener("pointermove", (event) => {
  if (event.pointerType === "mouse") placeHand(event.clientX, event.clientY);
});
document.documentElement.addEventListener("pointerleave", letGo);
addEventListener("pointerdown", (event) => {
  kind = event.pointerType;
  if (kind === "mouse" && event.button === 0) press(event);
});
// A finger that scrolls is no press, so touch waits for the click.
addEventListener("click", (event) => {
  if (kind !== "mouse" && event.detail > 0) press(event);
});
for (const name of ["touchstart", "touchmove"]) {
  addEventListener(
    name,
    (event) => {
      const [touch] = event.touches;
      if (!event.target.closest?.("nav")) placeHand(touch.clientX, touch.clientY);
    },
    { passive: true }
  );
}
for (const name of ["touchend", "touchcancel"]) addEventListener(name, letGo, { passive: true });

// The line from the eye through the hand. Strands of glass lean towards it, as far as pull says.
export const reach = {
  from: { value: new THREE.Vector3() },
  direction: { value: new THREE.Vector3(0, 0, -1) },
  pull: { value: 0 },
};

// Once per frame, before anything is drawn
export function updateHand(dt) {
  hand.press = still ? null : nextPress;
  nextPress = null;
  if (fresh) {
    Object.assign(hand, { sx: hand.x, sy: hand.y, vx: 0, vy: 0 });
    fresh = false;
  }
  hand.on += ((held ? 1 : 0) - hand.on) * follow(held ? 9 : 2.6, dt);
  const { sx, sy } = hand;
  const seconds = Math.max(dt, 0.004);
  hand.sx += (hand.x - hand.sx) * follow(12, dt);
  hand.sy += (hand.y - hand.sy) * follow(12, dt);
  hand.vx += ((hand.sx - sx) / seconds - hand.vx) * follow(16, dt);
  hand.vy += ((hand.sy - sy) / seconds - hand.vy) * follow(16, dt);
  reach.pull.value = lerp(reach.pull.value, still ? 0 : 0.75 * hand.on, follow(4, dt));
}

const toRay = new THREE.Vector3();

// Something that floats freely: the hand draws it near, a press more strongly, and its own place
// calls it back. ray: from the eye through the hand. wide: 0 for drops, more for large pieces
export function floatLoose(object, ray, dt, wide = 0) {
  if (still) return;
  const data = object.userData;
  data.home ??= object.position.clone();
  data.offset ??= new THREE.Vector3();
  data.velocity ??= new THREE.Vector3();
  object.position.x = data.home.x;
  object.position.z = data.home.z;
  object.position.add(data.offset);

  toRay.copy(object.position).sub(ray.origin);
  const depth = toRay.dot(ray.direction);
  if (depth > 0.2 && depth < 13) {
    toRay.addScaledVector(ray.direction, -depth);
    const distance = toRay.length();
    const near = Math.exp(-((distance / (0.42 + (data.size ?? wide))) ** 2)) * hand.on;
    data.velocity.addScaledVector(toRay, -near * dt * 3.4);
    if (hand.press) {
      const force = Math.exp(-((distance / (1.3 + wide)) ** 2)) * (wide ? 0.4 : 1);
      data.velocity.addScaledVector(toRay, -force / (distance + 0.15));
    }
  }
  data.velocity.addScaledVector(data.offset, -dt * 2.6).multiplyScalar(Math.exp(-dt * 0.95));
  data.offset.addScaledVector(data.velocity, dt).clampLength(0, 3.2);
}

// ---- The liquid surface. A small height map holds the waves, they run, meet and fade; the finished
// picture is then drawn once more, bent by them.
const FULL_SCREEN = "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const heights = { now: null, next: null };
let picture = null; // the finished frame, before it is bent
let sizeKey = "";
let awake = 0; // seconds until the surface is calm again; nothing is drawn while it is
let ring = null; // the press whose ring is being dropped

const cell = { value: new THREE.Vector2() };
const aspect = { value: 1 };

const waves = new THREE.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    heights: { value: null },
    cell,
    aspect,
    from: { value: new THREE.Vector2() },
    to: { value: new THREE.Vector2() },
    push: { value: 0 },
    drop: { value: new THREE.Vector3() },
  },
  vertexShader: FULL_SCREEN,
  fragmentShader: `
    uniform sampler2D heights;
    uniform vec2 cell, from, to;
    uniform float aspect, push;
    uniform vec3 drop;
    varying vec2 v;
    void main() {
      vec2 h = texture2D(heights, v).rg; // now, and one step ago
      float around = texture2D(heights, v + vec2(cell.x, 0.)).r + texture2D(heights, v - vec2(cell.x, 0.)).r
        + texture2D(heights, v + vec2(0., cell.y)).r + texture2D(heights, v - vec2(0., cell.y)).r;
      float next = (h.r + (h.r - h.g) * .984 + .3 * (around - 4. * h.r)) * .9975;
      // the hand moved along a line, and a press falls on one point
      vec2 k = vec2(aspect, 1.), p = v * k, a = from * k, way = to * k - a;
      float l = length(p - a - way * clamp(dot(p - a, way) / max(dot(way, way), 1e-7), 0., 1.));
      next -= push * exp(-l * l / .0011);
      l = length(p - drop.xy * k);
      next -= drop.z * exp(-l * l / .0012);
      gl_FragColor = vec4(clamp(next, -2., 2.), h.r, 0., 1.);
    }`,
});

const bend = new THREE.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: { heights: { value: null }, picture: { value: null }, cell, aspect },
  vertexShader: FULL_SCREEN,
  fragmentShader: `
    uniform sampler2D heights, picture;
    uniform vec2 cell;
    uniform float aspect;
    varying vec2 v;
    float height(float x, float y) { return texture2D(heights, v + vec2(x, y) * cell).r; }
    void main() {
      vec2 slope = vec2(
        height(1., 0.) - height(-1., 0.) + .5 * (height(2., 0.) - height(-2., 0.)),
        height(0., 1.) - height(0., -1.) + .5 * (height(0., 2.) - height(0., -2.)));
      slope /= 1. + 1.4 * length(slope);
      vec2 o = slope * vec2(1. / aspect, 1.) * .075;
      vec3 c = vec3(texture2D(picture, v + o * .9).r, texture2D(picture, v + o).g, texture2D(picture, v + o * 1.1).b);
      float light = dot(slope, vec2(-.5, .86));
      c += c * (max(light, 0.) * .55 - max(-light, 0.) * .4) + min(pow(max(light, 0.), 2.) * .5, .22);
      gl_FragColor = vec4(c, 1.);
    }`,
});

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), waves);
quad.frustumCulled = false;
const quadScene = new THREE.Scene().add(quad);
const quadCamera = new THREE.Camera();
const pixels = new THREE.Vector2();

const handOnSurface = (target) => target.set(hand.sx, onCanvas(hand.sy)).addScalar(1).multiplyScalar(0.5);

function fitSurface() {
  const key = `${pixels.x} ${pixels.y}`;
  if (key === sizeKey) return;
  sizeKey = key;
  const rows = layout.width < layout.height ? 230 : 170;
  const columns = Math.round((rows * pixels.x) / pixels.y);
  const options = { type: THREE.HalfFloatType, depthBuffer: false };
  for (const old of [heights.now, heights.next, picture]) old?.dispose();
  heights.now = new THREE.WebGLRenderTarget(columns, rows, options);
  heights.next = new THREE.WebGLRenderTarget(columns, rows, options);
  picture = new THREE.FramebufferTexture(pixels.x, pixels.y);
  cell.value.set(1 / columns, 1 / rows);
  aspect.value = pixels.x / pixels.y;
  handOnSurface(waves.uniforms.from.value);
}

// Draws the waves over the finished frame.
export function drawWaves(renderer, dt) {
  if (still) return;
  renderer.getDrawingBufferSize(pixels);
  fitSurface();
  const { from, to, push, drop } = waves.uniforms;
  handOnSurface(to.value);
  const force = clamp(Math.hypot(hand.vx * aspect.value, hand.vy) / 5) * 0.05 * hand.on;
  if (hand.press) ring = { ...hand.press, step: 0 };
  if (force > 0.0015 || ring) awake = 3.6;
  awake -= dt;
  if (awake <= 0) {
    from.value.copy(to.value);
    return;
  }

  const { autoClear } = renderer;
  renderer.autoClear = false;
  quad.material = waves;
  for (const strength of [force, 0]) {
    push.value = strength;
    drop.value.set(0, 0, 0);
    if (ring) {
      ring.step += 0.5;
      const depth = layout.width < layout.height ? 0.042 : 0.066;
      const now = depth * Math.sin(Math.PI * Math.min(1, ring.step / 6));
      drop.value.set(ring.x * 0.5 + 0.5, onCanvas(ring.y) * 0.5 + 0.5, now);
      if (ring.step >= 6) ring = null;
    }
    waves.uniforms.heights.value = heights.now.texture;
    renderer.setRenderTarget(heights.next);
    renderer.render(quadScene, quadCamera);
    [heights.now, heights.next] = [heights.next, heights.now];
  }
  from.value.copy(to.value);

  renderer.setRenderTarget(null);
  renderer.copyFramebufferToTexture(picture);
  quad.material = bend;
  bend.uniforms.heights.value = heights.now.texture;
  bend.uniforms.picture.value = picture;
  renderer.render(quadScene, quadCamera);
  renderer.autoClear = autoClear;
}
