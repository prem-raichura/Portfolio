// Contact, the last thing a visitor sees: the glass strand that led the way signs the name.
import * as THREE from "three";
import { sizeGlass } from "../glass.js";
import { hand } from "../hand.js";
import { isDark } from "../light.js";
import { clamp, still } from "../motion.js";
import { tallScreen } from "../stage.js";
import { strandGlass, tubeGeometry } from "../strand.js";

const SECONDS = 3.6; // to write the whole name

export const place = () => ({
  at: new THREE.Vector3(),
  yaw: 0,
  pitch: 0,
  rise: 1.1,
  w: tallScreen ? 1.04 : 2.9,
  h: tallScreen ? 1.72 : 1.56,
});

export function prepareText(entry, element, i, { px }) {
  element.classList.add("flat");
  element.style.paddingTop = `${(tallScreen ? 0.54 : 0.98) / px}px`;
}

// "Prem" as a pen writes it: first the P, then the rest in one line. The letters stand on y 0 and small
// ones are 1 high.
const P = [
  0.62, 2.02, 0.5, 1.5, 0.36, 0.8, 0.22, 0.1, 0.1, -0.22, -0.02, -0.06, 0.1, 0.5, 0.26, 1.2, 0.42, 1.86, 0.7,
  2.28, 1.14, 2.36, 1.52, 2.08, 1.5, 1.6, 1.14, 1.26, 0.7, 1.16, 0.44, 1.28,
];
const REM = [
  1.3, 0.06, 1.5, 0.4, 1.7, 0.82, 1.8, 1.1, 1.96, 0.95, 2.18, 0.94, 2.26, 0.62, 2.26, 0.22, 2.42, 0.02, 2.68,
  0.16, 2.98, 0.5, 3.14, 0.86, 3, 1.06, 2.78, 0.92, 2.7, 0.52, 2.82, 0.14, 3.1, 0.02, 3.4, 0.24, 3.62, 0.72,
  3.78, 1, 3.92, 0.84, 3.94, 0.36, 3.96, 0.04, 4.04, 0.44, 4.22, 0.88, 4.42, 1, 4.56, 0.82, 4.58, 0.36, 4.6,
  0.04, 4.68, 0.44, 4.86, 0.88, 5.06, 1, 5.21, 0.8, 5.23, 0.34, 5.27, 0.02, 5.24, -0.26, 4.9, -0.46, 4, -0.5,
  2.9, -0.42, 1.8, -0.38, 0.9, -0.5,
];

function strokeCurve(numbers, stroke) {
  const size = tallScreen ? 0.164 : 0.33;
  const points = [];
  for (let i = 0; i < numbers.length; i += 2) {
    const [x, y] = [numbers[i], numbers[i + 1]];
    points.push(
      new THREE.Vector3(
        (x + y * 0.16 - 2.85) * size, // slanted a little, and centred
        (y - 0.9) * size + (tallScreen ? 0.5 : 0.42),
        Math.sin((i / 2) * 0.62 + stroke) * 0.3 * size // the line passes in front of itself where it crosses
      )
    );
  }
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  curve.arcLengthDivisions = 1200;
  return curve;
}

export function furnish(part) {
  const [stop] = part.stops;
  const group = new THREE.Group();
  group.position.copy(stop.at);
  group.quaternion.copy(stop.turn);
  part.space.add(group);

  let length = 0;
  const strokes = [P, REM].map((numbers, i) => {
    const curve = strokeCurve(numbers, i);
    const material = strandGlass(0, "writing", tallScreen ? 0.0135 : 0.027);
    Object.assign(material, { glow: 0.4, lampGlow: 0.34 });
    const mesh = new THREE.Mesh(tubeGeometry(curve, i ? 900 : 320, 18), material);
    mesh.frustumCulled = false;
    group.add(mesh);
    const from = length;
    length += curve.getLength() + 0.12;
    return { mesh, material, from, to: length - 0.12 };
  });

  let written = still ? 1 : 0;
  return {
    tone: () => [0.55, isDark ? 1 : 0.78],
    update(at, { t, dt }) {
      if (!still) written = clamp(written + (at > -0.3 ? dt / SECONDS : -dt / 1.1));
      const eased = written < 0.5 ? 2 * written * written : 1 - 2 * (1 - written) ** 2;
      const pen = eased * (length + 0.02);
      for (const { mesh, material, from, to } of strokes) {
        material.head.value = clamp(pen - from, 0, to - from + 0.02);
        mesh.visible = pen > from + 0.004;
        sizeGlass(material, 1.2);
      }
      group.rotation.y = Math.sin(t * 0.4) * 0.05 + hand.sx * hand.on * 0.07;
      group.rotation.x = Math.sin(t * 0.31) * 0.025 - hand.sy * hand.on * 0.04;
      return 0;
    },
  };
}
