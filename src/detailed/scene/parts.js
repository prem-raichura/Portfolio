// Builds every section: its elements on the page, and its place inside a piece of glass with one stop for
// every entry. What is special about a section stands in sections/, and each of those files can have
//   place(entry, i, entries)          where an entry floats, if not on the usual winding path
//   prepareText(entry, element, i, …) changes the text before it is laid out
//   drifting { drops, pieces }        which loose glass floats around; everything if it is not there
//   furnish(part)                     builds the rest, and gives back what to do in every frame
import * as THREE from "three";
import { content } from "../content.js";
import { entryElement, make, unbroken } from "../entryElement.js";
import { forgetGlass, glass } from "./glass.js";
import { eye, fitLiquid, inside } from "./liquid.js";
import { clamp, hash } from "./motion.js";
import { loadPictures } from "./pictures.js";
import { layout } from "./layout.js";
import { camera, renderer, scene, tallScreen } from "./stage.js";
import { dropShape, leadingStrand } from "./strand.js";
import { drawPage, fitThreshold, insideView } from "./threshold.js";
import { pieces, wireMaterial } from "./tree.js";
import { fitSheets, makeSheet, pixelAt, removeSheets } from "./words.js";
import * as awards from "./sections/awards.js";
import * as certificates from "./sections/certificates.js";
import * as contact from "./sections/contact.js";
import * as experience from "./sections/experience.js";
import * as gallery from "./sections/gallery.js";
import * as projects from "./sections/projects.js";
import * as research from "./sections/research.js";
import * as skills from "./sections/skills.js";
import { layAbout } from "./sections/about.js";

const STORIES = { experience, research, projects, awards, certificates, skills, gallery, contact };
const PIECES = {
  about: 0,
  skills: 1,
  certificates: 2,
  projects: 3,
  awards: 4,
  contact: 5,
  experience: 6,
  research: 7,
  gallery: 8,
};
const TAN = Math.tan(Math.PI / 12);
const MENU_HEIGHT = 84; // pixels at the bottom of a phone
const SHEET = tallScreen ? { w: 1.02, h: 1.99, fillWidth: 0.88 } : { w: 2.05, h: 1.52, fillWidth: 0.68 };

await Promise.all([document.fonts.ready, loadPictures()]);

// ---- the page
let openEntry = () => {}; // set by the dive: flies to an entry of a section
export const whenEntryPressed = (open) => {
  openEntry = open;
};

const start = make("div", "start");
const headline = make("p");
headline.append(...unbroken(content.headline));
start.append(headline, make("p", "whole", "Scroll slow"));
export const nameElement = make("h1", "spoken", content.name);
document.body.append(nameElement, start);
export const startElement = start;

export const parts = content.sections.map((section, i) => {
  const { id, title } = section;
  const n = i + 1;
  const story = STORIES[id];
  const part = { ...section, n, k: PIECES[id], story, isWall: !story, hasIndex: !!story?.withIndex };
  part.heading = make("h2", "heading", title);
  document.body.append(part.heading);

  if (part.isWall) {
    // The words are painted on the wall. This says them to screen readers.
    const words = make("div", "spoken");
    words.append(...section.entries.map((entry) => make("p", "", entry.text.join(" "))));
    document.body.append(words);
    part.spoken = words;
    part.count = section.entries.length - 1;
    part.elements = [];
    return part;
  }

  part.elements = section.entries.map(entryElement);
  if (part.hasIndex) {
    for (const element of part.elements) element.append(backLine(title));
    part.elements.unshift(story.indexElement(section.entries, (m) => openEntry(n, m)));
    part.entries = [null, ...section.entries];
    // The title leads back to the list too, while an entry is open.
    part.backButton = make("button", "back", title);
    part.backButton.type = "button";
    part.backButton.setAttribute("aria-label", `All ${title.toLowerCase()}`);
    part.heading.replaceChildren(part.backButton);
  }
  if (section.id === "contact") part.elements.forEach(setApartFirstLink);
  part.count = part.entries.length;
  return part;
});

function backLine(title) {
  const line = make("p", "links all");
  const back = make("button", "back", `All ${title.toLowerCase()}`);
  back.type = "button";
  line.append(back);
  return line;
}

// The address to write to stands large above the other links.
function setApartFirstLink(element) {
  element.classList.add("contact");
  const [first] = element.querySelectorAll(".links a");
  const large = make("h3");
  large.append(first);
  element.prepend(large);
}

// ---- the space inside a piece
const usualPlace = (i) => ({
  at: new THREE.Vector3(
    Math.sin(i * 1.9 + 0.6) * (tallScreen ? 1.75 : 2.5),
    -i * 0.55 + Math.sin(i * 1.3) * 0.35,
    -8 * i
  ),
  yaw: Math.sin(i * 1.9 + 2.1) * (tallScreen ? 0.204 : 0.34),
  pitch: Math.sin(i * 1.1) * 0.07,
});

// How much of the window's height is free on a phone, between the title and the menu
const freeHeight = () => (layout.height - MENU_HEIGHT - 64) / layout.height;

// Where entry i stands, and where the eye stops to read it
function makeStop(part, i) {
  const { story, entries, elements } = part;
  const stop = { fillHeight: 0.8, ...SHEET, ...usualPlace(i), ...story.place(entries[i], i, entries) };
  if (tallScreen) stop.fillHeight = Math.min(stop.fillHeight, freeHeight());
  const { w, h, fillWidth, fillHeight } = stop;
  stop.distance = Math.max(h / (fillHeight * 2 * TAN), w / (fillWidth * 2 * TAN * camera.aspect));
  stop.turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(stop.pitch, stop.yaw, 0, "YXZ"));
  stop.face = new THREE.Vector3(0, 0, 1).applyQuaternion(stop.turn);
  stop.side = new THREE.Vector3(1, 0, 0).applyQuaternion(stop.turn);
  stop.eye = stop.at.clone().addScaledVector(stop.face, stop.distance);
  if (part.id === "gallery") return stop; // only pictures

  const element = elements[i];
  story.prepareText?.(entries[i], element, i, { px: pixelAt(stop.distance), w, h, entries });
  // On a phone held sideways 24.8 would be too large.
  const least = Math.min(24.8, layout.height / 24);
  const fontSize = tallScreen
    ? 23.5 * clamp(layout.width / 390, 1, 1.25)
    : clamp(layout.height / 30.7, least, 36.5);
  Object.assign(stop, { element }, makeSheet(element, { width: w, height: h, distance: stop.distance, fontSize }));
  for (const object of [stop.letters, stop.page]) {
    object.position.copy(stop.at);
    object.quaternion.copy(stop.turn);
  }
  part.space.add(stop.letters);
  return stop;
}

// In a short window texts would reach down into the menu. The view moves them up by this many pixels.
export const roomForMenu = () =>
  tallScreen ? Math.max(0, MENU_HEIGHT - (layout.height * (1 - Math.min(0.8, freeHeight()))) / 2) : 0;

// A soft line through all values: 0 is the first one, 1 the second
export function along(values, x) {
  const i = clamp(Math.floor(x), 0, values.length - 2);
  const f = x - i;
  const b = values[i];
  const c = values[i + 1];
  const a = values[i - 1] ?? 2 * b - c;
  const d = values[i + 2] ?? 2 * c - b;
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}

// The path of the eye: 0 is where it comes in, 1 the first entry
function makePath({ stops }) {
  const [first] = stops;
  const entrance = first.eye.clone().addScaledVector(first.face, 6.5);
  entrance.add(new THREE.Vector3(-0.8, first.rise ?? 1.1, 0));
  const line = [
    { eye: entrance, yaw: first.yaw - 0.16, pitch: first.pitch - (first.look ?? 0.14) },
    ...stops,
  ];
  return {
    x: line.map((stop) => stop.eye.x),
    y: line.map((stop) => stop.eye.y),
    z: line.map((stop) => stop.eye.z),
    yaw: line.map((stop) => stop.yaw),
    pitch: line.map((stop) => stop.pitch),
  };
}

export const placeOnPath = (path, x, target) =>
  target.set(along(path.x, x), along(path.y, x), along(path.z, x));

// ---- loose glass: round drops, and large pieces in the shape of the section
const toStop = new THREE.Vector3();

// Nothing may stand in front of or behind the words.
function covers(stops, position, radius) {
  return stops.some(({ eye: from, face, side, distance, w, h }) => {
    toStop.copy(position).sub(from);
    const depth = -toStop.dot(face);
    if (depth < -radius) return false;
    const nearer = distance / Math.max(depth, 0.35);
    const reach = (radius + 0.16) * nearer;
    return (
      Math.abs(toStop.dot(side) * nearer) < w / 2 + reach && Math.abs(toStop.y * nearer) < h / 2 + reach
    );
  });
}

// Looks for a free place near x on the path. Gives false if there is none.
function settle(part, object, x, radius, { angle, out, wider }) {
  for (let i = 0; i < 70; i++) {
    placeOnPath(part.path, clamp(x + (i % 5) * 0.11, 0, part.stops.length + 0.5), object.position);
    const a = angle + i * 0.83;
    const far = out + (i % 9) * wider;
    object.position.x += Math.cos(a) * far * 1.2;
    object.position.y += Math.sin(a) * far * 0.8;
    object.position.z -= 1.2;
    if (!covers(part.stops, object.position, radius)) return true;
  }
  return false;
}

function addDrops(part, count) {
  for (let i = 0; i < count; i++) {
    const size = 0.05 + hash(i + 40) ** 3 * 0.5;
    const x = (i / count) * (part.stops.length + 0.6) + 0.2;
    const drop = new THREE.Mesh(dropShape, part.glass);
    const angle = i * 2.4;
    if (!settle(part, drop, x, size, { angle, out: 1.2 + hash(i + 70) * 1.6, wider: 0.5 })) continue;
    drop.scale.setScalar(size);
    drop.userData = { isDrop: true, y: drop.position.y, size, angle };
    part.space.add(drop);
    part.loose.push(drop);
  }
}

function addPieces(part) {
  const { mesh, size, middle, width, height } = pieces[part.k];
  const n = part.stops.length;
  const count = Math.min(9, n + 2);
  const span = Math.max(width, height) / size;
  part.largeGlass = glass(part.k);
  for (let i = 0; i < count; i++) {
    const scale = (1.5 + hash(i + 7) * 1.5) / span;
    const piece = new THREE.Mesh(mesh.geometry, part.largeGlass);
    piece.position.set(-middle.x, -middle.y, 0);
    const group = new THREE.Group().add(piece);
    group.scale.setScalar(scale);
    const place = { angle: i * 2.1 + 0.5, out: 2.6, wider: 0.6 };
    if (!settle(part, group, (i * n) / count + 0.75, scale * span * 0.5, place)) continue;
    group.userData = { y: group.position.y, angle: i * 1.7 };
    part.space.add(group);
    part.loose.push(group);
  }
}

function build(part) {
  part.space = new THREE.Group();
  part.space.visible = false;
  inside.add(part.space);
  part.glass = glass(part.k);
  part.loose = [];
  part.largeGlass = null;
  part.stops = part.entries.map((_, i) => makeStop(part, i));
  part.path = makePath(part);
  const { drops = true, pieces: large = true } = part.story.drifting ?? {};
  if (drops) addDrops(part, drops === true ? Math.min(70, 16 + part.count * 5) : drops);
  if (large) addPieces(part);
  part.live = part.story.furnish(part);
  part.strand = part.live.hasStrand ? leadingStrand(part.k, part.stops, part.glass) : null;
  if (part.strand) part.space.add(part.strand.group);
}

function removeAll() {
  for (const { space } of parts) {
    if (!space) continue;
    space.removeFromParent();
    space.traverse(({ geometry, material }) => {
      if (geometry && !geometry.userData.shared) geometry.dispose();
      if (!material || material === wireMaterial) return;
      if (material.attenuationColor) forgetGlass(material);
      else material.dispose();
    });
  }
  removeSheets();
}

// Lays everything out for the size of the window.
export function buildParts() {
  removeAll();
  fitSheets();
  for (const part of parts) {
    if (part.isWall) layAbout();
    else build(part);
  }
  fitPicture();
  warmUp();
}

// After every change of the number of drawn pixels
export function fitPicture() {
  const { y } = fitThreshold();
  fitLiquid(y);
}

// Draws everything once now, so nothing has to be prepared in the middle of a movement.
function warmUp() {
  renderer.compile(scene, camera);
  const culled = [];
  inside.traverse((object) => {
    if (object.frustumCulled) culled.push(object);
    object.frustumCulled = false;
  });
  const spaces = parts.flatMap(({ space }) => space ?? []);
  for (const space of spaces) space.visible = true;
  for (const target of [insideView, null]) {
    renderer.setRenderTarget(target);
    renderer.render(inside, eye);
  }
  drawPage(1, 0.01);
  for (const space of spaces) space.visible = false;
  for (const object of culled) object.frustumCulled = true;
}
