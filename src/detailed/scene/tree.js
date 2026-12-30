// The hanging sculpture: thin arms, and one piece of glass for every section. Every arm hangs from the
// one above it by a joint that swings freely.
import * as THREE from "three";
import { findSection } from "../content.js";
import { dropGeometry, glass, SHAPES, softOutline } from "./glass.js";
import { hand } from "./hand.js";
import { onCanvas } from "./layout.js";
import { pointer, still } from "./motion.js";
import { camera, casters, tallScreen } from "./stage.js";

const hasGallery = !!findSection("gallery");

export const wireMaterial = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.4 });

// pieces[k]: { k, mesh, material, size, middle, width, height, onLeft }
export const pieces = [];

export const tree = new THREE.Group();
casters.add(tree);

// How large the whole tree is drawn, and where its top is
export const treeRest = { scale: 1, position: new THREE.Vector3() };

// restingPlaces[k]: where the middle of each piece is while the tree hangs still
export const restingPlaces = [];

const joints = [];

function wire(points, radius = 0.013) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 40, radius, 8), wireMaterial);
}

function addJoint(parent, x, y) {
  const group = new THREE.Group();
  group.position.set(x, y, 0);
  parent.add(group);
  joints.push({ group, yaw: 0, yawSpeed: 0, roll: 0, rollSpeed: 0, seed: joints.length * 2.37 + 0.6 });
  return group;
}

function hangPiece(parent, k, x, y, size) {
  const drop = 0.16;
  const joint = addJoint(parent, x, y);
  const geometry = dropGeometry(softOutline(SHAPES[k]), k ? 0.2 : 0.3, k ? 0.11 : 0.15);
  const material = glass(k);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.setScalar(size);
  mesh.position.y = -drop;
  joint.add(
    wire(
      [
        [0, 0, 0],
        [0.012, -drop / 2, 0],
        [0, -drop - 0.04, 0],
      ],
      0.009
    ),
    mesh
  );
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  pieces[k] = {
    k,
    mesh,
    material,
    size,
    middle: box.getCenter(new THREE.Vector3()),
    width: (box.max.x - box.min.x) * size,
    height: (box.max.y - box.min.y) * size,
    onLeft: x < 0,
  };
}

// The arms from the top down: [reach to the left, reach to the right, piece, its size, its side].
// The next arm hangs from the other end. From the bottom up it is the order of the sections.
function plan() {
  if (tallScreen) {
    const arms = [
      [-0.62, 0.5, 5, 0.6, "left"],
      [-0.5, 0.56, 1, 0.62, "right"],
      [-0.6, 0.5, 2, 0.58, "left"],
      [-0.42, 0.6, 4, 0.62, "right"],
      [-0.55, 0.4, 3, 0.6, "left"],
      [-0.4, 0.5, 7, 0.62, "right"],
      [-0.5, 0.42, 6, 0.7, "left"],
    ];
    if (!hasGallery) return arms;
    // One more arm under the fin. The sides below it swap, so left and right still take turns.
    arms.splice(1, 0, [-0.5, 0.56, 8, 0.6, "right"]);
    return arms.map(([left, right, k, size, side], i) => {
      const wanted = i % 2 ? "right" : "left";
      return side === wanted ? [left, right, k, size, side] : [-right, -left, k, size, wanted];
    });
  }
  return [
    ...(hasGallery
      ? [
          [-2.5, 0.2, 5, 1, "left"],
          [-1.4, 0.95, 8, 0.8, "left"],
        ]
      : [[-2.5, 1.15, 5, 1, "left"]]),
    [-1.25, 1.95, 1, 0.95, "right"],
    [-1.75, 0.95, 2, 0.95, "left"],
    [-0.85, 1.5, 4, 0.85, "right"],
    [-0.95, 0.8, 3, 0.8, "left"],
    [-0.7, 1.1, 7, 0.8, "right"],
    [-1, 0.7, 6, 0.85, "left"],
  ];
}

function build() {
  tree.add(
    wire(
      [
        [0, 6, 0],
        [0, 2, 0],
        [0, 0, 0],
      ],
      0.009
    )
  );
  let joint = addJoint(tree, 0, 0);
  const arms = plan();
  arms.forEach(([left, right, k, size, side], i) => {
    joint.add(
      wire([
        [left, -0.2, 0],
        [left * 0.55, -0.03, 0.02],
        [0, 0, 0],
        [right * 0.55, -0.04, -0.02],
        [right, -0.16, 0],
      ])
    );
    const ends = [
      [left, -0.2],
      [right, -0.16],
    ];
    const [end, other] = side === "left" ? ends : ends.reverse();
    hangPiece(joint, k, ...end, size);
    const [x, y] = other;
    if (i === arms.length - 1) {
      hangPiece(joint, 0, x, y, tallScreen ? 0.72 : 0.92);
      return;
    }
    const below = y - (tallScreen ? 0.34 : 0.16) - 0.1 - i * 0.005;
    const next = addJoint(joint, x, below);
    joint.add(
      wire(
        [
          [x, y, 0],
          [x + 0.01, y - 0.1, 0],
          [x, below, 0],
        ],
        0.009
      )
    );
    joint = next;
  });
}
build();

// Hangs the tree still in its place and notes where every piece is.
export function restTree({ scale, x, y }) {
  treeRest.scale = scale * (hasGallery ? 0.92 : 1);
  treeRest.position.set(x, y + (hasGallery ? (tallScreen ? 0.12 : 0.2) : 0), 0);
  tree.position.copy(treeRest.position);
  tree.scale.setScalar(treeRest.scale);
  for (const { group } of joints) group.rotation.set(0, 0, 0);
  tree.updateMatrixWorld(true);
  for (const { k, mesh, middle } of pieces) restingPlaces[k] = mesh.localToWorld(middle.clone());
}

const place = new THREE.Vector3();

// Lets every joint swing: a slow breeze, a mouse that brushes past, and a press nearby.
// calm 1 holds the tree still, so a piece can be flown into.
export function swingTree(t, dt, calm) {
  for (const joint of joints) {
    const { group, seed } = joint;
    if (still) {
      group.rotation.set(0, Math.sin(seed * 3) * 0.4 * (1 - calm), 0);
      continue;
    }
    group.getWorldPosition(place).project(camera);
    const near = pointer.seen
      ? Math.exp(-((place.x - pointer.x) ** 2 + (place.y - onCanvas(pointer.y)) ** 2) * 5)
      : 0;
    const breeze = Math.sin(t * 0.23 + seed) * 0.5 + Math.sin(t * 0.11 + seed * 1.7) * 0.6;
    joint.yawSpeed +=
      ((breeze * 0.75 * (1 - calm) - joint.yaw) * (0.35 + calm * 9) +
        near * pointer.dx * 9 * (1 - calm * 0.8)) *
      dt;
    if (hand.press) {
      const { x, y } = hand.press;
      const force =
        0.25 * Math.exp(-((place.x - x) ** 2 * camera.aspect ** 2 + (place.y - y) ** 2) * 9);
      const side = place.x < x ? -1 : 1;
      joint.yawSpeed += force * side * 7;
      joint.rollSpeed -= force * side * 0.5;
    }
    joint.yawSpeed *= Math.exp(-dt * (0.55 + calm * 5));
    joint.yaw += joint.yawSpeed * dt;
    joint.rollSpeed +=
      (-joint.roll * (1.6 + calm * 6) +
        Math.sin(t * 0.31 + seed * 2) * 0.03 * (1 - calm) +
        near * pointer.dy * 1.3 * (1 - calm)) *
      dt;
    joint.rollSpeed *= Math.exp(-dt * (0.9 + calm * 3));
    joint.roll += joint.rollSpeed * dt;
    group.rotation.set(0, joint.yaw, joint.roll);
  }
}

