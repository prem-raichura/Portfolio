// Text inside the glass. The browser lays every entry out as normal page text, so links, keyboard and
// screen readers work. Each letter is then drawn as a small plate of its own in the liquid, so glass in
// front of it really bends it, and letters can gather and scatter. The page text stays on top, unseen.
import * as THREE from "three";
import { CSS3DObject, CSS3DRenderer } from "three/examples/jsm/renderers/CSS3DRenderer.js";
import { eye, seconds } from "./liquid.js";
import { hash } from "./motion.js";
import { make } from "../entryElement.js";
import { layout } from "./layout.js";
import { renderer } from "./stage.js";
import { insideView } from "./threshold.js";

const TAN = Math.tan(Math.PI / 12);

// The size of one page pixel on a sheet that is this far away
export const pixelAt = (distance) => (2 * TAN * distance) / layout.height;

const pageRenderer = new CSS3DRenderer();
pageRenderer.domElement.className = "sheets";
const sheetScene = new THREE.Scene();
const measuring = make("div", "measuring"); // outside the screen, where text is laid out
document.body.append(pageRenderer.domElement, measuring);

export const fitSheets = () => pageRenderer.setSize(layout.width, layout.height);

// The page text only needs the layout, not the strip below it.
export function drawSheets() {
  const { view } = eye;
  const isLonger = view?.enabled;
  if (isLonger) {
    view.enabled = false;
    eye.updateProjectionMatrix();
  }
  pageRenderer.render(sheetScene, eye);
  if (!isLonger) return;
  view.enabled = true;
  eye.updateProjectionMatrix();
}

export function hideSheets() {
  for (const sheet of sheetScene.children) sheet.visible = false;
}

export function removeSheets() {
  for (const sheet of [...sheetScene.children]) {
    sheetScene.remove(sheet);
    sheet.element.remove();
  }
}

// How far a part of the text stands in front of the sheet, in pixels. scene.css says the same.
const LAYERS = [
  [".contact", 0],
  ["h3", 60],
  [".links", 30],
  [".flat .stack", 0],
  [".stack", -40],
];
const layerOf = (element) => LAYERS.find(([selector]) => element.closest(selector))?.[1] ?? 0;

const PRESSABLE = "a, .back";
export const pressables = (element) => [...element.querySelectorAll(PRESSABLE)];

const canvas = document.createElement("canvas");
const pen = canvas.getContext("2d");
const drawn = new WeakMap(); // element: its letters, until it gets another size

// Paints the text of an element into one picture and cuts it into letters.
function cutLetters(element, width, height, px) {
  const sharpness = Math.min(2, devicePixelRatio);
  const key = [width, height, element.style.fontSize, sharpness].join();
  const known = drawn.get(element);
  if (known?.key === key) return known;
  known?.map.dispose();
  known?.geometry.dispose();

  const pad = 8;
  canvas.width = Math.ceil((width + pad * 2) * sharpness);
  canvas.height = Math.ceil((height + pad * 2) * sharpness);
  pen.fillStyle = "#000";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = "#fff";
  pen.textBaseline = "alphabetic";

  const box = element.getBoundingClientRect();
  const links = pressables(element);
  const range = document.createRange();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const letters = [];
  const lines = []; // every line of text as a rectangle in pixels
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const host = node.parentElement;
    const style = getComputedStyle(host);
    const size = parseFloat(style.fontSize);
    const link = links.indexOf(host.closest(PRESSABLE));
    const z = layerOf(host);
    pen.font = `${style.fontStyle} ${style.fontWeight} ${size * sharpness}px ${style.fontFamily}`;
    const ascent = pen.measureText("x").fontBoundingBoxAscent / sharpness;
    let line = null;

    const paintLine = () => {
      if (!line) return;
      const x = (line.x + pad) * sharpness;
      const baseline = line.y + ascent + pad;
      pen.fillText(line.text, x, baseline * sharpness);
      if (link >= 0) {
        const underline = (baseline + size * 0.2) * sharpness;
        pen.fillRect(x, underline, (line.right - line.x) * sharpness, Math.max(1, sharpness));
      }
      if (letters.length) letters.at(-1).w += 3; // italics and serifs reach a little further
      const around = link >= 0 ? size * 0.45 : 0; // the area to press is larger than the word
      lines.push({ left: line.x, right: line.right, top: line.y - around, bottom: line.bottom + around });
      line = null;
    };

    for (let i = 0; i < node.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getClientRects()[0];
      if (!rect?.width) continue;
      const x = rect.left - box.left;
      const y = rect.top - box.top;
      const isFirst = !line || Math.abs(line.y - y) > 2;
      if (isFirst) {
        paintLine();
        line = { text: "", x, y };
      }
      line.text += node.data[i];
      line.right = x + rect.width;
      line.bottom = y + rect.height;
      if (!node.data[i].trim() && link < 0) continue;
      const reach = isFirst ? 2 : 0;
      const under = link >= 0 ? size * 0.1 : 0;
      letters.push({ x: x - reach, y, w: rect.width + reach, h: rect.height + under, z, link });
    }
    paintLine();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.format = THREE.RedFormat;
  map.anisotropy = 8;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  renderer.initTexture(map); // the canvas is used again for the next text
  const geometry = letterGeometry(letters, { width, height, px, pad, sharpness });
  geometry.userData.shared = true;
  const result = { key, geometry, map, lines: lines.map((box) => onSheet(box, { width, height, px })) };
  drawn.set(element, result);
  return result;
}

// A rectangle in pixels as { x, y, halfWidth, halfHeight } in metres from the middle of the sheet
const onSheet = ({ left, right, top, bottom }, { width, height, px }) => ({
  x: ((left + right - width) / 2) * px,
  y: ((height - top - bottom) / 2) * px,
  halfWidth: ((right - left) / 2) * px,
  halfHeight: ((bottom - top) / 2) * px,
});

function letterGeometry(letters, { width, height, px, pad, sharpness }) {
  const count = letters.length;
  const position = new Float32Array(count * 12);
  const uv = new Float32Array(count * 8);
  const middle = new Float32Array(count * 8);
  const seed = new Float32Array(count * 12);
  const info = new Float32Array(count * 8); // place in the text from 0 to 1, number of its link or -1
  const index = [];
  letters.forEach((letter, i) => {
    const { x, y, w, h, z, link } = letter;
    const centre = [(x + w / 2 - width / 2) * px, (height / 2 - y - h / 2) * px];
    const random = [hash(i + 1), hash(i * 3.3 + 5), hash(i * 7.7 + 9)];
    const corners = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    corners.forEach(([right, down], corner) => {
      const j = i * 4 + corner;
      const cx = x + right * w;
      const cy = y + down * h;
      position.set([(cx - width / 2) * px, (height / 2 - cy) * px, z * px], j * 3);
      uv.set(
        [((cx + pad) * sharpness) / canvas.width, 1 - ((cy + pad) * sharpness) / canvas.height],
        j * 2
      );
      middle.set(centre, j * 2);
      seed.set(random, j * 3);
      info.set([i / count, link], j * 2);
    });
    const a = i * 4;
    index.push(a, a + 2, a + 1, a, a + 3, a + 2);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute("mid", new THREE.BufferAttribute(middle, 2));
  geometry.setAttribute("seed", new THREE.BufferAttribute(seed, 3));
  geometry.setAttribute("info", new THREE.BufferAttribute(info, 2));
  geometry.setIndex(index);
  return geometry;
}

// Letters gather out of the current one after another (come 0 to 1) and scatter again (gone 0 to 1).
const vertexShader = `
  attribute vec2 mid, info;
  attribute vec3 seed;
  uniform float come, gone, t, hot, on;
  varying vec2 v;
  varying float a;
  mat3 spin(vec3 x, float r) {
    float c = cos(r), s = sin(r), k = 1. - c;
    return mat3(k * x.x * x.x + c, k * x.x * x.y + s * x.z, k * x.x * x.z - s * x.y,
      k * x.x * x.y - s * x.z, k * x.y * x.y + c, k * x.y * x.z + s * x.x,
      k * x.x * x.z + s * x.y, k * x.y * x.z - s * x.x, k * x.z * x.z + c);
  }
  float even(float k) { k = clamp(k, 0., 1.); return k * k * k * (k * (k * 6. - 15.) + 10.); }
  void main() {
    v = uv;
    float c = even(come * 1.7 - info.x * .7), g = even(gone * 1.45 - seed.x * .45), w = 1. - c;
    vec3 m = vec3(mid, position.z), q = position - m, axis = normalize(seed - .5 + .001);
    float s = 6.283 * (seed.y * .35 + w * .55 + info.x * .4);
    vec3 o = w * vec3(cos(s) * (1.1 + seed.z * 1.5), sin(s) * (.7 + seed.x) - .7, -3.2 * (.35 + seed.y));
    o += g * vec3(normalize(mid + .001) * (.7 + seed.z * 1.4) + vec2(0., .3 * seed.y), 1.6 * seed.y);
    float r = w * 4.5 * (seed.x - .5) + g * 2.6 * (seed.y - .5);
    if (info.y < 0.) o.z += .004 * sin(t * .8 + seed.x * 6.283);
    else if (abs(info.y - hot) < .5) o.z += .07; // a link comes nearer under the hand
    a = smoothstep(0., .55, c) * (1. - smoothstep(.25, 1., g)) * on;
    vec4 e = modelViewMatrix * vec4(m + spin(axis, r) * q + o, 1.);
    a *= smoothstep(.3, 1., -e.z);
    gl_Position = on * a < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * e;
  }`;
const fragmentShader = `
  uniform sampler2D map;
  uniform vec3 ink;
  uniform float thin;
  varying vec2 v;
  varying float a;
  void main() {
    gl_FragColor = vec4(ink, pow(texture2D(map, v, -.4).r, thin) * a);
    #include <colorspace_fragment>
  }`;

// The letters are drawn twice: once only into the picture that glass bends, and once for the eye.
function lettersInSpace({ geometry, map }) {
  const uniforms = {
    map: { value: map },
    ink: { value: new THREE.Color() },
    thin: { value: 1 },
    come: { value: 0 },
    gone: { value: 0 },
    hot: { value: -1 },
    t: seconds,
  };
  const common = { vertexShader, fragmentShader, depthWrite: false, side: THREE.DoubleSide };
  const bent = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      ...common,
      uniforms: { ...uniforms, on: { value: 1 } },
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    })
  );
  bent.onBeforeRender = (_renderer) => {
    const target = _renderer.getRenderTarget();
    bent.material.uniforms.on.value = target && target !== insideView ? 1 : 0;
    bent.material.uniformsNeedUpdate = true;
  };
  const seen = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({ ...common, uniforms: { ...uniforms, on: { value: 1 } }, transparent: true })
  );
  const group = new THREE.Group();
  for (const mesh of [bent, seen]) {
    mesh.renderOrder = 2;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return { group, uniforms };
}

const holdsItsText = (button) =>
  button.scrollWidth <= button.clientWidth && button.scrollHeight <= button.clientHeight;

// Lays an element out on a sheet of this size and distance, as large as it fits, and cuts its letters.
// fontSize: the largest that long texts get; short ones may be larger
export function makeSheet(element, { width, height, distance, fontSize }) {
  const px = pixelAt(distance);
  const pageWidth = width / px;
  const pageHeight = height / px;
  measuring.append(element);
  // The second line takes back what the renderer has set, for a text that was laid out before.
  Object.assign(element.style, { opacity: 1, width: `${pageWidth}px`, height: "auto", color: "" });
  Object.assign(element.style, { display: "", position: "", transform: "" });
  const { length } = element.textContent;
  let size = fontSize;
  // A short text gets larger letters, but not beside links to a store: those stand side by side.
  if (!element.querySelector(".stores")) {
    if (length < 130) size *= 1.4;
    else if (length < 230) size *= 1.18;
  }
  for (; size > 11; size -= 0.5) {
    element.style.fontSize = `${size}px`;
    const fits =
      [...element.children].every((child) => child.scrollWidth <= pageWidth + 1) &&
      [...element.querySelectorAll(".index button")].every(holdsItsText);
    if (fits && element.scrollHeight <= pageHeight) break;
  }
  element.style.height = `${pageHeight}px`;
  const cut = cutLetters(element, pageWidth, pageHeight, px);
  const letters = lettersInSpace(cut);
  const page = new CSS3DObject(element);
  page.scale.setScalar(px);
  sheetScene.add(page);
  element.style.color = "transparent";
  return { page, letters: letters.group, uniforms: letters.uniforms, lines: cut.lines };
}
