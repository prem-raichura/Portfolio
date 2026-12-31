// The gallery room with the hanging glass tree, and the opening of the page.
import * as THREE from "three";
import { flow } from "./glass.js";
import { castShadows, updateLight } from "./light.js";
import { clamp, ease, lerp, pointer, still } from "./motion.js";
import { camera, fitCanvas, renderer, scene, tallScreen } from "./stage.js";
import { pieces, restTree, swingTree, tree, treeRest } from "./tree.js";
import { paintedName, placeName, WALL_Z } from "./wall.js";
import { away } from "./wayBack.js";

const OPENING_SECONDS = 4.8;

// How far the camera stands from the tree at the start of the page
export const start = { distance: 0 };

export function fitRoom() {
  fitCanvas();
  start.distance = tallScreen ? 11.4 : Math.max(9.6, 15.6 / camera.aspect);
  placeName(start.distance - WALL_Z - 0.01, camera.aspect);
  restTree(tallScreen ? { scale: 0.66, x: 0, y: 3 } : { scale: 0.8, x: 0.98, y: 2.5 });
}

// ---- The opening. The big disc glides over the wall like a lens and leaves the name behind in paint,
// then the view pulls back to the whole tree. done: 0 at the start, 1 when it is over
const skip = still || (import.meta.env.DEV && new URLSearchParams(location.search).has("skip"));
export const opening = { done: skip ? 1 : 0 };

const lens = { near: 0, x: 0, y: 0, z: 0, viewX: 0 };
const place = new THREE.Vector3();
const middle = new THREE.Vector3();

function moveLens(dt, hurry) {
  if (opening.done >= 1) return;
  opening.done = Math.min(1, opening.done + (dt / OPENING_SECONDS) * (hurry ? 4 : 1));
  const { done } = opening;
  const { position, scale, material } = paintedName;
  const pullBack = ease(0, 1, ease(0.56, 1, done));
  const left = position.x - scale.x / 2;
  lens.near = 1 - pullBack;
  lens.z = tallScreen ? 6.2 : 4.1;
  lens.y = position.y;
  lens.x = lerp(left - 0.5, left + scale.x + 0.15, ease(0, 0.62, done));
  lens.viewX = tallScreen ? position.x : lerp(lens.x, position.x, 0.25);
  // the name appears where the disc has been, as seen from the camera
  const seen = lens.viewX + ((lens.x - lens.viewX) * (lens.z - WALL_Z - 0.01)) / lens.z + 0.1;
  material.uniforms.visibleTo.value = done < 0.62 ? seen : 1e5;
}

// Holds the tree so that its big disc hangs right in front of the lens position.
function hangDiscInFront() {
  const disc = pieces[0];
  disc.mesh.localToWorld(middle.copy(disc.middle)).sub(tree.position);
  tree.position.lerp(place.set(lens.x, lens.y, 0).sub(middle), lens.near);
  scene.updateMatrixWorld();
}

// Draws one frame.
// calm: 1 holds the tree still. hurry: the visitor scrolls already, so the opening speeds up.
// prepare(): before the tree swings. shoot(): places the camera. covered(): the room is not visible
// at all, so it is not drawn. after(): draws on top of it.
export function drawRoom({ t, dt, calm = 0, hurry = false, prepare, shoot, covered, after }) {
  moveLens(dt, hurry);
  tree.position.copy(treeRest.position);
  tree.position.y += away.lift;
  tree.scale.setScalar(treeRest.scale * lerp(1, tallScreen ? 1.75 : 1.12, lens.near));
  prepare?.();
  swingTree(t, dt, calm);
  scene.updateMatrixWorld();
  if (lens.near) hangDiscInFront();
  pieces[0].material.thickness = 1.1 + lens.near * 0.5;

  camera.rotation.set(0, 0, 0);
  camera.position.set(Math.sin(t * 0.1) * 0.12 + pointer.x * 0.12, 0, start.distance);
  camera.position.lerp(place.set(lens.viewX, lens.y, lens.z), clamp(lens.near));
  shoot?.();
  camera.updateMatrixWorld();

  flow.value = t;
  updateLight(dt);
  if (!covered?.()) {
    castShadows();
    renderer.render(scene, camera);
  }
  after?.();
}
