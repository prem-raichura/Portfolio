// The curves everything moves with, the pointer, and the drawing loop.
import { layout } from "./layout.js";

// Visitors who ask for less motion get a scene that stands still: no swinging, no flights, no waves.
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const lerp = (a, b, k) => a + (b - a) * k;

// 0 before a, 1 after b, and a soft way between them. smooth starts and stops even softer than ease.
export const ease = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * k * (k * (k * 6 - 15) + 10);
};

// 0 at both ends, 1 in the middle
export const bow = (x) => Math.sin(Math.PI * clamp(x));

// How far something catches up with its goal in dt seconds. The same at every frame rate.
export const follow = (speed, dt) => 1 - Math.exp(-dt * speed);

// A number between 0 and 1 that looks random but is the same on every visit
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

// The mouse from -1 to 1, and how far it moved lately
export const pointer = { x: 0, y: 0, dx: 0, dy: 0, seen: false };
addEventListener("pointermove", (event) => {
  const x = (event.clientX / layout.width) * 2 - 1;
  const y = 1 - (event.clientY / layout.height) * 2;
  if (pointer.seen) {
    pointer.dx += x - pointer.x;
    pointer.dy += y - pointer.y;
  }
  Object.assign(pointer, { x, y, seen: true });
});

// Calls draw({ t, dt, elapsed }) for every frame. The browser pauses it while the page is hidden, and dt
// never gets long, so nothing jumps when a visitor comes back. elapsed is the true time since the last frame.
export function run(draw) {
  const start = performance.now();
  let last = start;
  const tick = (now) => {
    const elapsed = (now - last) / 1000;
    const dt = clamp(elapsed, 0, 0.05);
    last = now;
    draw({ t: still ? 0 : Math.max(0, now - start) / 1000, dt, elapsed });
    pointer.dx *= Math.exp(-dt * 5);
    pointer.dy *= Math.exp(-dt * 5);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
