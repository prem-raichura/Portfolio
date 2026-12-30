// About, on the wall behind the tree. The big disc leaves its wire, glides over the wall and leaves the
// words behind in paint; the portrait lies in the disc beside the first paragraph.
import * as THREE from "three";
import { content, findSection } from "../../content.js";
import { glass, sizeGlass } from "../glass.js";
import { isDark, receivers } from "../light.js";
import { layout } from "../layout.js";
import { bow, clamp, follow, lerp, smooth, still } from "../motion.js";
import { casters, scene, tallScreen } from "../stage.js";
import { pieces, treeRest } from "../tree.js";
import { FONT, paintedName, paintMaterial, paintTexture, wall, WALL_Z } from "../wall.js";

const TAN = Math.tan(Math.PI / 12);
const Z = WALL_Z + 0.015;
const DISTANCE = 1.34; // from the camera to the wall while reading
const HOME = tallScreen ? new THREE.Vector3(-0.35, 1, Z) : new THREE.Vector3(-1.5, 1.05, Z);
const YAW = tallScreen ? [0.05, -0.05, 0.05] : [0.13, -0.11, 0.1];
const PITCH = [-0.05, 0.04, 0.06];
const DISC_FACE = 0.8; // the flat middle of the disc, where the portrait lies

const texts = findSection("about")?.entries.map((entry) => entry.text.join(" ")) ?? [];

// paragraphs[i]: { paint, wide, high, x, y, lookY, start, rest }. start, rest: where the disc begins to
// write and where it waits
let paragraphs = [];
let discSize = 1;
let position = 0; // which paragraph is being read, with the way to the next

// ---- the disc with the portrait
const disc = new THREE.Group();
const discGlass = glass(0);
const discMesh = new THREE.Mesh(pieces[0].mesh.geometry, discGlass);
discMesh.position.copy(pieces[0].middle).negate();
disc.add(discMesh);
disc.visible = false;
casters.add(disc);

const portrait = await loadPortrait(content.portrait);
if (portrait) {
  portrait.position.z = 0.162;
  portrait.renderOrder = 4;
  disc.add(portrait);
  receivers.add(portrait);
}

async function loadPortrait(url) {
  if (!url) return null;
  try {
    const loader = new THREE.TextureLoader().setCrossOrigin("anonymous");
    const { image } = await loader.loadAsync(
      url.replace("/image/upload/", "/image/upload/w_900,q_auto,f_auto/")
    );
    return new THREE.Mesh(
      new THREE.CircleGeometry(DISC_FACE, 96),
      new THREE.MeshBasicMaterial({ map: paintTexture(squarePhoto(image)), transparent: true })
    );
  } catch {
    return null; // About works without it
  }
}

// The photo may come with an empty border: this keeps only the photo, as a square.
function squarePhoto(image) {
  const n = 120;
  const small = document.createElement("canvas");
  small.width = small.height = n;
  const pen = small.getContext("2d", { willReadFrequently: true });
  pen.drawImage(image, 0, 0, n, n);
  const { data } = pen.getImageData(0, 0, n, n);
  let [left, right, top, bottom] = [n, 0, n, 0];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (data[(y * n + x) * 4 + 3] <= 200) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right <= left) [left, right, top, bottom] = [0, n - 1, 0, n - 1];
  const kx = image.width / n;
  const ky = image.height / n;
  const width = (right - left - 1) * kx;
  const height = (bottom - top - 1) * ky;
  const side = Math.min(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.round(side);
  const x = (left + 1) * kx + (width - side) / 2;
  const y = (top + 1) * ky + (height - side) * 0.2; // a face is nearer the top
  canvas.getContext("2d").drawImage(image, x, y, side, side, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// ---- the words
function wrap(pen, words, width) {
  const lines = [""];
  for (const word of words) {
    const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (lines.at(-1) && pen.measureText(longer).width > width) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

// Paints one paragraph and gives back the picture and its size in page pixels.
function paintParagraph(text, { size, lineHeight, most, pad, sharpness }) {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");
  const font = `400 ${size * sharpness}px "${FONT}", Georgia, serif`;
  const words = text.split(/\s+/);
  pen.font = font;
  const wrapAt = (width) => wrap(pen, words, width * sharpness);
  // as narrow as the same number of lines allows, so no last word stands alone
  let width = most;
  const count = wrapAt(width).length;
  while (width > most * 0.72 && wrapAt(width - 6).length === count) width -= 6;
  const lines = wrapAt(width);
  const wide = Math.max(...lines.map((line) => pen.measureText(line).width / sharpness));
  const high = lines.length * lineHeight;
  canvas.width = Math.ceil((wide + pad * 2) * sharpness);
  canvas.height = Math.ceil((high + pad * 2) * sharpness);
  pen.fillStyle = "#fff";
  pen.font = font;
  lines.forEach((line, i) => {
    pen.fillText(line, pad * sharpness, (pad + lineHeight * (i + 0.5) + size * 0.32) * sharpness);
  });
  return { canvas, wide, high };
}

// Lays the paragraphs out under each other on the wall, one stop of the view for each.
export function layAbout() {
  for (const { paint } of paragraphs) {
    paint.removeFromParent();
    receivers.delete(paint);
    paint.material.uniforms.map.value.dispose();
    paint.material.dispose();
    paint.geometry.dispose();
  }
  const px = (2 * TAN * DISTANCE) / layout.height;
  const size = tallScreen ? clamp(layout.width * 0.068, 23.5, 44) * 1.06 : clamp(layout.height / 18, 34, 62);
  const pad = Math.round(size * 1.5);
  const look = {
    size,
    pad,
    lineHeight: size * 1.32,
    most: tallScreen ? layout.width * 0.87 : Math.min(layout.width * (layout.width < 1200 ? 0.57 : 0.62), size * 21.5),
    sharpness: Math.min(2, devicePixelRatio),
  };
  const painted = texts.map((text) => paintParagraph(text, look));
  const tallest = Math.max(...painted.map((p) => p.high));
  discSize = Math.min(tallest * 0.53, layout.width * (tallScreen ? 0.36 : 0.098)) * px;
  const left = HOME.x - (tallScreen ? 0.435 : 0.385) * layout.width * px;
  const under = tallScreen ? 2 * discSize + 26 * px : 0; // on phones the disc rests under the words

  let y = HOME.y;
  paragraphs = painted.map(({ canvas, wide: widePx, high: highPx }, i) => {
    const wide = widePx * px;
    const high = highPx * px;
    if (i) {
      const above = (painted[i - 1].high * px) / 2 + under;
      y -= above + (tallScreen ? 44 : 96) * px + high / 2;
    }
    const x = left + wide / 2;
    const paint = new THREE.Mesh(
      new THREE.PlaneGeometry(wide + pad * 2 * px, high + pad * 2 * px),
      paintMaterial(paintTexture(canvas), 0.93)
    );
    paint.material.uniforms.edge.value.set(discSize * 0.55, discSize * 0.1);
    paint.position.set(x, y, Z);
    paint.renderOrder = -1;
    paint.visible = false;
    paint.frustumCulled = false;
    scene.add(paint);
    receivers.add(paint);
    const rest = tallScreen
      ? new THREE.Vector3(
          left + Math.min(layout.width * 0.87 * px - discSize, discSize * 1.25),
          y - high / 2 - 18 * px - discSize,
          Z
        )
      : new THREE.Vector3(
          Math.min(left + wide + discSize * 1.3, HOME.x + layout.width * 0.405 * px - discSize),
          y - high * 0.12,
          Z
        );
    const start = new THREE.Vector3(left - discSize * 1.1, y, Z);
    return { paint, wide, high, x, y, lookY: y - under / 2, start, rest };
  });
}

// ---- the view. turn: how it looks at the wall, a little from the side
export const aboutTurn = { yaw: 0, pitch: 0 };

export function readAbout(at) {
  position = at;
}

function between(list, x) {
  const i = clamp(Math.floor(x), 0, list.length - 1);
  return lerp(list[i], list[Math.min(list.length - 1, i + 1)], x - i);
}

export function placeAboutView(target) {
  const lookY = between(
    paragraphs.map((p) => p.lookY),
    position
  );
  const yaw = between(YAW, position);
  const pitch = between(PITCH, position);
  Object.assign(aboutTurn, { yaw, pitch });
  const distance = DISTANCE * (1 + bow(position % 1) * 0.1);
  return target.set(
    HOME.x + Math.sin(yaw) * distance,
    lookY + Math.sin(pitch) * distance,
    Z + Math.cos(yaw) * Math.cos(pitch) * distance
  );
}

// ---- the movement
const wire = new THREE.Vector3(); // where the disc hangs in the tree
const goal = new THREE.Vector3();
const last = new THREE.Vector3();
let tilt = 0;

// The right end of a paragraph, where the disc has passed all its words
const endOf = (p) => p.x + p.wide / 2 + discSize * 0.7;

// Moves the disc to its place for this moment. written(i): how far paragraph i is written, 0 to 1
function moveDisc(i, way, written) {
  const now = paragraphs[i];
  const next = paragraphs[i + 1];
  const onTheWay = way > 0 && next;
  if (!onTheWay) goal.lerpVectors(now.start, now.rest, i ? 1 : written(0));
  else {
    const back = smooth(0, 0.46, way);
    goal.lerpVectors(now.rest, next.start, back);
    if (written(i + 1) > 0) goal.lerpVectors(next.start, next.rest, written(i + 1));
    goal.z += bow(back) * 0.22 * (1 - written(i + 1));
  }
  if (tallScreen) {
    // over the words first, then down to its rest under them
    const p = onTheWay ? next : now;
    const done = onTheWay ? written(i + 1) : i ? 1 : written(0);
    if (done > 0) {
      const down = smooth(0.7, 1, done);
      goal.x = lerp(lerp(p.start.x, endOf(p), clamp(done / 0.74)), p.rest.x, down);
      goal.y = lerp(p.y, p.rest.y, down);
    }
  }
  goal.z += discSize * 0.15 + 0.05;
}

// How far along the wall the words of paragraph p can be seen
function writtenTo(p, done) {
  if (done >= 0.985) return 1e5;
  if (!tallScreen) return goal.x;
  return lerp(p.start.x, endOf(p), clamp(done / 0.74)) + (done > 0.74 ? 9 : 0);
}

// Draws the wall for this moment. arrive: 0 to 1 on the way from the start of the page, leave: 0 to 1
// on the way to the next section. Without either, About is not in sight.
export function drawAbout({ inSight, arrive, leave, t, dt }) {
  const { grain } = wall.material.uniforms;
  if (!inSight) {
    grain.value = 0;
    for (const { paint } of paragraphs) paint.visible = false;
    disc.visible = false;
    return;
  }
  grain.value = 0.62 * smooth(0.35, 0.9, arrive) * (1 - smooth(0.1, 0.7, leave));
  const stay = 1 - smooth(0.05, 0.6, leave);
  const i = Math.min(paragraphs.length - 1, Math.floor(position));
  const way = position - i;
  const alive = still ? 0 : 1;
  const written = (k) => {
    if (k === 0) return smooth(0.52, 1, arrive);
    if (k <= i) return 1;
    return k === i + 1 ? smooth(0.34, 1, way) : 0;
  };

  const piece = pieces[0];
  piece.mesh.localToWorld(wire.copy(piece.middle));
  const out = smooth(0.02, 0.62, arrive) * (1 - smooth(0.1, 0.85, leave));
  moveDisc(i, way, written);
  goal.y += Math.sin(t * 0.6) * 0.003 * alive;
  const speed = dt > 0 ? (goal.x - last.x) / dt : 0;
  last.copy(goal);
  tilt += (clamp(speed * 0.9, -0.5, 0.5) - tilt) * follow(5, dt);
  disc.visible = out > 0;
  piece.mesh.visible = !disc.visible;
  disc.position.lerpVectors(wire, goal, out);
  disc.position.z += bow(out) * 0.1;
  disc.scale.setScalar(lerp(piece.size * treeRest.scale, discSize, out));
  disc.rotation.x = Math.sin(t * 0.5) * 0.05 * alive;
  disc.rotation.y = (tilt + Math.sin(t * 0.37) * 0.07 * alive) * out;
  sizeGlass(discGlass, disc.scale.x * 1.15);

  paragraphs.forEach((p, k) => {
    const { alpha, tint, visibleTo } = p.paint.material.uniforms;
    alpha.value = 0.94 * stay * (1 - smooth(0.22, 0.9, position - k));
    tint.value.copy(paintedName.material.uniforms.tint.value);
    visibleTo.value = writtenTo(p, written(k));
    p.paint.visible = written(k) > 0 && alpha.value >= 0.004;
  });

  if (portrait) {
    const seen = i === 0 ? smooth(0.86, 1, arrive) * (1 - smooth(0, 0.2, way)) * stay : 0;
    portrait.visible = seen > 0.004;
    portrait.material.opacity = seen;
    portrait.material.color.setScalar(isDark ? 0.84 : 1);
  }
}

