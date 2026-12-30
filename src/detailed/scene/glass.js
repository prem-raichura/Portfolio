// Liquid glass: its nine shapes, its colours, and the material that moves like slow water.
import * as THREE from "three";
import { clamp } from "./motion.js";

const shape = (draw) => {
  const outline = new THREE.Shape();
  draw(outline);
  return outline;
};

// Every outline mixes one straight cut with one long curve. The number of a piece is its place here.
export const SHAPES = [
  // 0 big disc
  shape((s) => s.absarc(0, -1.02, 1.02, 0, Math.PI * 2)),
  // 1 shield
  shape((s) => {
    s.moveTo(-0.62, 0);
    s.quadraticCurveTo(0.1, 0.02, 0.62, -0.1);
    s.quadraticCurveTo(0.62, -0.86, 0, -1.12);
    s.quadraticCurveTo(-0.6, -0.8, -0.62, 0);
  }),
  // 2 blade
  shape((s) => {
    s.moveTo(0, 0);
    s.bezierCurveTo(0.5, -0.32, 0.5, -1.1, 0.08, -1.62);
    s.bezierCurveTo(-0.36, -1.1, -0.36, -0.36, 0, 0);
  }),
  // 3 half moon
  shape((s) => {
    s.absarc(0, -0.06, 0.62, Math.PI, Math.PI * 2);
    s.lineTo(-0.62, -0.06);
  }),
  // 4 square
  shape((s) => {
    s.moveTo(-0.34, 0);
    s.lineTo(0.4, -0.08);
    s.quadraticCurveTo(0.56, -0.5, 0.4, -0.96);
    s.lineTo(-0.4, -0.84);
    s.quadraticCurveTo(-0.24, -0.42, -0.34, 0);
  }),
  // 5 fin
  shape((s) => {
    s.moveTo(-0.9, -0.02);
    s.quadraticCurveTo(0, 0.1, 0.9, -0.18);
    s.quadraticCurveTo(0.1, -0.62, -0.9, -0.02);
  }),
  // 6 small disc
  shape((s) => s.absarc(0, -0.38, 0.38, 0, Math.PI * 2)),
  // 7 leaf
  shape((s) => {
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.66, -0.2, 0.74, -0.8);
    s.quadraticCurveTo(0.1, -0.94, -0.26, -0.62);
    s.quadraticCurveTo(-0.3, -0.2, 0, 0);
  }),
  // 8 drop
  shape((s) => {
    s.moveTo(0, 0);
    s.bezierCurveTo(0.16, -0.36, 0.5, -0.5, 0.5, -0.86);
    s.bezierCurveTo(0.5, -1.3, -0.5, -1.3, -0.5, -0.86);
    s.bezierCurveTo(-0.5, -0.5, -0.16, -0.36, 0, 0);
  }),
];

// The petal colours: cream, dusty rose, sky blue, mint, soft beige, lavender, peach, blush pink, and
// a light mocha brown. Same order as the shapes.
export const COLOURS = [
  "#f3cbb8",
  "#8f3a51",
  "#8aa4d3",
  "#b7c6ae",
  "#f1c88f",
  "#9c79aa",
  "#f07c50",
  "#d15f68",
  "#7b4038",
].map((petal, k) => {
  // Glass loses colour in the light, so it starts a little richer and deeper than the petal.
  const hsl = new THREE.Color(petal).getHSL({});
  const [richer, deeper] = k ? [1.42, 0.035] : [1.05, 0.005];
  return new THREE.Color().setHSL(hsl.h, Math.min(0.95, hsl.s * richer), hsl.l - deeper);
});

// An outline as evenly spaced points with softened corners, starting at the top
export function softOutline(outline, count = 260) {
  let points = outline.getSpacedPoints(count);
  points.pop();
  if (THREE.ShapeUtils.area(points) < 0) points.reverse();
  const n = points.length;
  for (let pass = 0; pass < 26 * (count / 260) ** 2; pass++) {
    points = points.map((p, i) => {
      const before = points[(i + n - 1) % n];
      const after = points[(i + 1) % n];
      return new THREE.Vector2((before.x + 2 * p.x + after.x) / 4, (before.y + 2 * p.y + after.y) / 4);
    });
  }
  const middle = middleOf(points);
  let top = 0;
  let steepest = -1;
  points.forEach((p, i) => {
    const up = (p.y - middle.y) / Math.hypot(p.x - middle.x, p.y - middle.y);
    if (up > steepest) {
      steepest = up;
      top = i;
    }
  });
  return [...points.slice(top), ...points.slice(0, top)];
}

const middleOf = (points) =>
  points.reduce((sum, p) => sum.add(p), new THREE.Vector2()).divideScalar(points.length);

// Turns an outline into a drop: the edge swells up round over this radius, the middle stays calm.
export function dropGeometry(points, radius, height, rings = 30) {
  const n = points.length;
  const middle = middleOf(points);
  const position = [];
  const index = [];

  // Runs millions of times while the page starts, so it compares squares and takes one root at the end.
  const toEdge = (x, y) => {
    let nearest = 81;
    for (let i = 0; i < n; i++) {
      const a = points[i];
      const b = points[(i + 1) % n];
      const ux = b.x - a.x;
      const uy = b.y - a.y;
      const k = clamp(((x - a.x) * ux + (y - a.y) * uy) / (ux * ux + uy * uy));
      const dx = x - a.x - ux * k;
      const dy = y - a.y - uy * k;
      nearest = Math.min(nearest, dx * dx + dy * dy);
    }
    return Math.sqrt(nearest);
  };
  const swell = (distance) => {
    const k = 1 - Math.min(1, distance / radius);
    return height * Math.pow(1 - Math.pow(k, 2.3), 1 / 2.3);
  };

  for (let ring = 0; ring < rings; ring++) {
    const out = 1 - (1 - ring / rings) ** 2;
    for (const p of points) {
      const x = middle.x + (p.x - middle.x) * out;
      const y = middle.y + (p.y - middle.y) * out;
      position.push(x, y, swell(toEdge(x, y)));
    }
  }
  // The back is the front, mirrored.
  const front = position.length;
  for (let i = 0; i < front; i += 3) position.push(position[i], position[i + 1], -position[i + 2]);
  const rim = position.length / 3;
  for (const p of points) position.push(p.x, p.y, 0);

  const at = (side, ring, i) => (ring === rings ? rim : (side * rings + ring) * n) + (i % n);
  for (let ring = 0; ring < rings; ring++) {
    for (let i = 0; i < n; i++) {
      for (const side of [0, 1]) {
        const a = at(side, ring, i);
        const b = at(side, ring, i + 1);
        const c = at(side, ring + 1, i);
        const d = at(side, ring + 1, i + 1);
        if (side) index.push(a, d, c, a, b, d);
        else index.push(a, c, d, a, d, b);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  for (let i = 0; i < n; i++) {
    geometry.attributes.normal.setXYZ(i, 0, 0, 1);
    geometry.attributes.normal.setXYZ(rings * n + i, 0, 0, -1);
  }
  return geometry;
}

// Seconds since the start: moves the surface of every piece of glass
export const flow = { value: 0 };

const materials = new Set();
let seeds = 0;

// Glass in the colour of piece k
export function glass(k) {
  const material = new THREE.MeshPhysicalMaterial({
    transmission: 1,
    thickness: 1.1,
    ior: 1.42,
    roughness: 0.03,
    metalness: 0,
    dispersion: 2.2,
    specularIntensity: 1,
  });
  const seed = { value: seeds++ * 1.9 };
  Object.assign(material, {
    attenuationColor: COLOURS[k].clone(),
    attenuationDistance: k ? 0.98 / 1.28 : 1.25,
    glow: k ? 0.1 : 0.04, // how much it shines by itself in daylight
    lampGlow: k ? 0.42 : 0.12, // and in the light of the lamp at night
  });
  material.depth = material.attenuationDistance;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { flow, seed });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float flow,seed;")
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        objectNormal=normalize(objectNormal+vec3(
          .085*sin(position.y*5.2+flow*.8+seed)+.05*sin(position.x*8.+position.y*3.-flow*1.1),
          .085*sin(position.x*5.6-flow*.7+seed)+.05*sin(position.y*7.-position.x*4.+flow*.9),0.));`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        transformed.xy+=.012*vec2(sin(position.y*4.+flow*.9+seed),sin(position.x*4.-flow*.8+seed));`
      );
  };
  material.customProgramCacheKey = () => "glass";
  materials.add(material);
  return material;
}

export function forgetGlass(material) {
  materials.delete(material);
  material.dispose();
}

// The colour of glass depends on how thick it is. size: how large the piece is drawn
export function sizeGlass(material, size = 0.76) {
  material.attenuationDistance = (material.depth * size) / 0.76;
}

// Glass shines with the light of the room. brightness: of the daylight, lamp: of the lamp, both 0 to 1
export function lightGlass(brightness, lamp) {
  for (const material of materials) {
    material.envMapIntensity = 0.55 + brightness * 0.65;
    material.emissive.copy(material.attenuationColor);
    material.emissiveIntensity = lamp * material.lampGlow + material.glow * Math.min(1, brightness);
  }
}

// Coloured glass that does not bend what is behind it: far cheaper to draw
export function lightweightGlass(k, opacity) {
  const material = glass(k);
  Object.assign(material, { transmission: 0, transparent: true, opacity, depthWrite: true });
  material.color.multiply(material.attenuationColor);
  return material;
}

