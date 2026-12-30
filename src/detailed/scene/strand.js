// Strands of liquid glass: tubes whose thickness is decided while they are drawn, so they have a living
// head and can grow. One of them leads the way through most sections.
import * as THREE from "three";
import { flow, glass } from "./glass.js";
import { reach } from "./hand.js";
import { tallScreen } from "./stage.js";

export const dropShape = new THREE.IcosahedronGeometry(1, 6);
dropShape.userData.shared = true;

// Every point of a tube knows the middle line it belongs to (position), the way out from it (normal),
// the way along it (tang), and how far along it is.
export function tubeGeometry(curve, segments, sides) {
  const frames = curve.computeFrenetFrames(segments, false);
  const count = (segments + 1) * (sides + 1);
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const tangent = new Float32Array(count * 3);
  const along = new Float32Array(count);
  const index = [];
  const length = curve.getLength();
  const middle = new THREE.Vector3();
  const out = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    curve.getPointAt(i / segments, middle);
    for (let j = 0; j <= sides; j++) {
      const point = i * (sides + 1) + j;
      const angle = (j / sides) * Math.PI * 2;
      out.copy(frames.normals[i]).multiplyScalar(-Math.cos(angle));
      out.addScaledVector(frames.binormals[i], Math.sin(angle));
      middle.toArray(position, point * 3);
      out.toArray(normal, point * 3);
      frames.tangents[i].toArray(tangent, point * 3);
      along[point] = (i / segments) * length;
      if (i < segments && j < sides) {
        const next = point + sides + 1;
        index.push(point, next, point + 1, next, next + 1, point + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute("tang", new THREE.BufferAttribute(tangent, 3));
  geometry.setAttribute("along", new THREE.BufferAttribute(along, 1));
  geometry.setIndex(index);
  return geometry;
}

// thick: the radius at s metres along the tube, with the head at head. pull: how much it leans to the hand
const KINDS = {
  leading: {
    thick: `float d = head - s, k = clamp(d / .13, 0., 1.), b = (d - .2) / .16;
      return girth * (1. + .3 * sin(s * 4.1 - flow * .9) + .2 * sin(s * 1.7 + flow * .5) + .14 * sin(s * 9. - flow * 1.7))
        * (1. + .8 * exp(-b * b)) * sqrt(max(0., 1. - (1. - k) * (1. - k))) * smoothstep(0., 1.4, s);`,
    pull: "1.",
  },
  writing: {
    thick: `float d = head - s, k = clamp(d / .07, 0., 1.), b = (d - .07) / .06;
      return girth * (1. + .2 * sin(s * 2.6 - flow * .5)) * (1. + .95 * exp(-b * b))
        * sqrt(max(0., 1. - (1. - k) * (1. - k))) * smoothstep(-.02, .22, s);`,
    pull: ".12",
  },
};

export function strandGlass(k, kind, girth) {
  const material = glass(k);
  const { thick, pull } = KINDS[kind];
  const compileGlass = material.onBeforeCompile;
  material.head = { value: 0 };
  material.onBeforeCompile = (shader) => {
    compileGlass(shader);
    Object.assign(shader.uniforms, {
      flow,
      head: material.head,
      girth: { value: girth },
      handFrom: reach.from,
      handWay: reach.direction,
      handPull: reach.pull,
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        "uniform float flow,seed;",
        `uniform float flow, seed, head, girth, handPull;
        uniform vec3 handFrom, handWay;
        attribute vec3 tang;
        attribute float along;
        float thick(float s) { ${thick} }`
      )
      .replace(
        "#include <beginnormal_vertex>",
        `float radius = thick(along), slope = (thick(along + .012) - thick(along - .012)) / .024;
        vec3 objectNormal = normalize(normal - tang * clamp(slope, -4., 4.));`
      )
      .replace(
        "#include <begin_vertex>",
        `vec3 transformed = position + normal * radius;
        vec3 toHand = handFrom + handWay * max(0., dot(position - handFrom, handWay)) - position;
        transformed += (toHand - tang * dot(toHand, tang)) * exp(-dot(toHand, toHand) * 3.2)
          * handPull * smoothstep(0., .5, along) * ${pull};`
      );
  };
  material.customProgramCacheKey = () => `strand-${kind}`;
  return material;
}

// The strand that leads through a section: it flows in under the words, rises beside them and waits
// there, and swims ahead when the visitor goes on.
export function leadingStrand(k, stops, beadGlass) {
  const points = [];
  const waits = []; // the points where its head rests: before the first entry, then at every entry
  const put = (stop, x, y, z) =>
    points.push(
      stop.at
        .clone()
        .addScaledVector(stop.side, x)
        .addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(stop.turn), y)
        .addScaledVector(stop.face, z)
    );
  stops.forEach((stop, i) => {
    const side = i % 2 ? -1 : 1;
    const low = -stop.h / 2;
    if (!i) put(stop, -side * 3, low - 1.6, 4.4);
    if (tallScreen) {
      put(stop, -side, low - 0.7, 1.8);
      if (!i) waits.push(1);
      put(stop, -side * 0.45, low - 0.3, 0.6);
      put(stop, 0, low - 0.19, 0.05);
      put(stop, side * 0.34, low - 0.2, -0.1);
      put(stop, side * 0.3, low - 0.36, -0.5);
    } else {
      put(stop, -side * 1.7, low - 0.55, 1.7);
      if (!i) waits.push(1);
      put(stop, -side * 0.95, low - 0.24, 0.5);
      put(stop, 0, low - 0.17, 0);
      put(stop, side * 0.92, low - 0.16, -0.05);
      const out = side * (side > 0 ? 1.2 : 1.46); // the menu hangs on the right
      put(stop, out, low + 0.32, -0.2);
      put(stop, out, low + 0.98, -0.35);
    }
    waits.push(points.length - 1);
    if (i === stops.length - 1) put(stop, side * 1.2, 1.2, -1.6);
  });

  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  curve.arcLengthDivisions = (points.length - 1) * 50;
  const lengths = curve.getLengths();
  const material = strandGlass(k, "leading", 0.062);
  const mesh = new THREE.Mesh(tubeGeometry(curve, points.length * 84, 26), material);
  mesh.frustumCulled = false;
  const beads = [0.045, 0.03, 0.022].map((size) => {
    const bead = new THREE.Mesh(dropShape, beadGlass);
    bead.scale.setScalar(size);
    return bead;
  });
  const group = new THREE.Group().add(mesh, ...beads);
  return { group, material, curve, beads, length: curve.getLength(), heads: waits.map((i) => lengths[i * 50]) };
}
