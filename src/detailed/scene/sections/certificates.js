// Certificates in a kaleidoscope: the pieces of the tree turn in rings around the words, mirrored left
// and right, and the picture of the certificate unfolds in the middle.
import * as THREE from "three";
import { make } from "../../entryElement.js";
import { dropGeometry, glass, lightweightGlass, SHAPES, sizeGlass, softOutline } from "../glass.js";
import { hand } from "../hand.js";
import { isDark } from "../light.js";
import { clamp, hash, smooth, still } from "../motion.js";
import { tallScreen } from "../stage.js";

const PICTURE_ROOM = tallScreen ? [1.02, 1.02] : [2, 0.98];
const GAP = 0.1;

export const place = () => (tallScreen ? {} : { w: 2.05, h: 1.64, fillHeight: 0.864 });

// All pictures of a certificate, whole and never cut, in as many rows as make them largest.
// cells[i]: { picture, width, height, x, y } from the middle
function arrange(pictures) {
  const all = pictures.filter((picture) => picture.shape);
  let best = { height: 0, rowHeight: 0, cells: [] };
  for (let rows = 1; rows <= all.length; rows++) {
    const perRow = Math.ceil(all.length / rows);
    const lines = [];
    for (let i = 0; i < all.length; i += perRow) lines.push(all.slice(i, i + perRow));
    const shapeOf = (line) => line.reduce((sum, { shape }) => sum + shape, 0);
    const [roomWidth, roomHeight] = PICTURE_ROOM;
    const rowHeight = Math.min(
      (roomHeight - GAP * (lines.length - 1)) / lines.length,
      ...lines.map((line) => (roomWidth - GAP * (line.length - 1)) / shapeOf(line))
    );
    if (rowHeight <= best.rowHeight) continue;
    const height = rowHeight * lines.length + GAP * (lines.length - 1);
    const cells = lines.flatMap((line, row) => {
      let left = -(shapeOf(line) * rowHeight + GAP * (line.length - 1)) / 2;
      const y = height / 2 - rowHeight / 2 - row * (rowHeight + GAP);
      return line.map((picture) => {
        const width = picture.shape * rowHeight;
        const cell = { picture, width, height: rowHeight, x: left + width / 2, y };
        left += width + GAP;
        return cell;
      });
    });
    best = { height, rowHeight, cells };
  }
  return best;
}

// Keeps free room for the pictures above the words.
export function prepareText(entry, element, i, { px }) {
  const { height } = arrange(entry.pictures);
  element.classList.add("centred");
  element.querySelector(".picture-room")?.remove();
  if (!height) {
    if (!tallScreen) element.style.padding = `0 ${0.16 / px}px`;
    return;
  }
  const room = make("div", "picture-room");
  room.setAttribute("role", "img");
  room.setAttribute("aria-label", `Picture of the certificate ${entry.title}`);
  room.style.height = `${(height + 0.09) / px}px`;
  element.prepend(room);
}

// ---- the picture on a thin plate of glass
const pictureVertexShader = `
  varying vec2 v;
  void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// open 0: not there. While it opens, mirrored rays unfold into the picture.
const pictureFragmentShader = `
  uniform sampler2D map;
  uniform float open, dim;
  uniform vec2 size;
  varying vec2 v;
  void main() {
    vec2 p = (v - .5) * size;
    float l = length(p), R = length(size) * .5, part = 3.14159 / 7.;
    float b = abs(mod(atan(p.y, p.x) + .7 * (1. - open), 2. * part) - part);
    vec2 mirrored = fract(vec2(cos(b), sin(b)) * l * (.6 + .4 * open) * .6 / size + .5);
    float clear = smoothstep(.35, 1., open);
    vec2 q = mix(mirrored, v, clear), e = min(v, 1. - v) * size;
    float alpha = smoothstep(R * open * 1.7 + .02, R * open * 1.7 - .12, l) * smoothstep(0., .006, min(e.x, e.y));
    vec3 seams = vec3(.25 * (1. - clear) * smoothstep(.02, 0., b * l) * smoothstep(.0, .3, open));
    vec3 c = texture2D(map, clamp(q, .001, .999), -.6).rgb;
    gl_FragColor = vec4((c + seams) * dim, alpha);
    #include <colorspace_fragment>
  }`;

function plateGeometry(width, height) {
  const outline = new THREE.Shape();
  const r = 0.03;
  const x = width / 2 + 0.03;
  const y = height / 2 + 0.03;
  outline.moveTo(-x + r, -y);
  outline.lineTo(x - r, -y);
  outline.quadraticCurveTo(x, -y, x, -y + r);
  outline.lineTo(x, y - r);
  outline.quadraticCurveTo(x, y, x - r, y);
  outline.lineTo(-x + r, y);
  outline.quadraticCurveTo(-x, y, -x, y - r);
  outline.lineTo(-x, -y + r);
  outline.quadraticCurveTo(-x, -y, -x + r, -y);
  return new THREE.ExtrudeGeometry(outline, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 5,
  }).translate(0, 0, -0.036);
}

function hangPicture({ picture, width, height }, material) {
  const uniforms = {
    map: { value: picture.map },
    size: { value: new THREE.Vector2(width, height) },
    open: { value: 0 },
    dim: { value: 1 },
  };
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      uniforms,
      vertexShader: pictureVertexShader,
      fragmentShader: pictureFragmentShader,
    })
  );
  face.position.z = 0.012;
  face.renderOrder = 1;
  const plate = new THREE.Mesh(plateGeometry(width, height), material);
  const group = new THREE.Group().add(plate, face);
  const show = (open) => {
    uniforms.open.value = open;
    uniforms.dim.value = isDark ? 0.86 : 1;
    group.visible = open > 0.003;
    plate.scale.setScalar(Math.max(0.001, smooth(0.25, 0.8, open)));
  };
  return { group, show };
}

// ---- the rings, from the inside out: [half width, half height, size of a piece, turned by half a piece]
const RINGS = tallScreen
  ? [
      [0.6, 0.86, 0.1, 0],
      [0.66, 1.02, 0.17, 0.5],
      [0.74, 1.2, 0.24, 0],
    ]
  : [
      [1.13, 0.77, 0.095, 0],
      [1.24, 0.92, 0.17, 0.5],
      [1.42, 1.1, 0.27, 0],
      [1.72, 1.36, 0.4, 0.5],
    ];
const WIDER = tallScreen ? [1, 1.16] : [1.16, 1.36]; // around a picture
const piecesInRing = (i) => 14 + i * 2;

// On a phone the menu and the heading need free room too.
const PHONE_CORNERS = [
  { x: 0, y: -1.04, halfWidth: 1, halfHeight: 0.09 },
  { x: -0.4, y: 1.13, halfWidth: 0.16, halfHeight: 0.05 },
];

export const drifting = { drops: false, pieces: false };

export function furnish(part) {
  const pictures = [];
  // Everything on the sheet that no piece may cover
  const taken = part.stops.map((stop, i) => {
    const { height, cells } = arrange(part.entries[i].pictures);
    const room = stop.element.querySelector(".picture-room");
    const px = stop.w / stop.element.offsetWidth;
    const middle = room ? (stop.element.offsetHeight / 2 - room.offsetTop) * px - height / 2 : 0;
    for (const cell of cells) {
      const { group, show } = hangPicture(cell, part.glass);
      group.position.set(cell.x, middle + cell.y, 0).applyQuaternion(stop.turn).add(stop.at);
      group.quaternion.copy(stop.turn);
      part.space.add(group);
      pictures.push({ show, i });
    }
    const frames = cells.map(({ x, y, width, height: high }) => ({
      x,
      y: middle + y,
      halfWidth: width / 2 + 0.05,
      halfHeight: high / 2 + 0.05,
    }));
    return [...stop.lines, ...frames, ...(tallScreen ? PHONE_CORNERS : [])];
  });
  const [wider, higher] = pictures.length ? WIDER : [1, 1];

  // Every shape twice: clear glass for the inner ring, lighter glass for the rings behind it
  const count = SHAPES.length;
  const most = Math.max(...part.stops.map((_, i) => piecesInRing(i))) * 3 * RINGS.length;
  const packs = [...SHAPES, ...SHAPES].map((shape, pack) => {
    const k = pack % count;
    const material = pack < count ? glass(k) : lightweightGlass(k, 0.6);
    if (pack < count) material.dispersion = 0;
    const geometry = dropGeometry(softOutline(shape, 84), k ? 0.2 : 0.3, k ? 0.11 : 0.15, 12);
    geometry.computeBoundingBox();
    const middle = geometry.boundingBox.getCenter(new THREE.Vector3());
    const size = geometry.boundingBox.getSize(new THREE.Vector3());
    geometry.translate(-middle.x, -middle.y, 0);
    const scale = 2 / Math.max(size.x, size.y);
    geometry.scale(scale, scale, scale);
    geometry.computeBoundingSphere();
    const mesh = new THREE.InstancedMesh(geometry, material, most);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    part.space.add(mesh);
    return { mesh, material, radius: geometry.boundingSphere.radius, used: 0 };
  });

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const angles = new THREE.Euler(0, 0, 0, "ZXY");
  const size = new THREE.Vector3();
  const alive = still ? 0 : 1;

  const freeRoom = (boxes, x, y) =>
    boxes.reduce((least, box) => {
      const dx = Math.max(0, Math.abs(x - box.x) - box.halfWidth);
      const dy = Math.max(0, Math.abs(y - box.y) - box.halfHeight);
      return Math.min(least, Math.hypot(dx, dy));
    }, 9);

  function drawRing(stop, i, ring, ahead, born, { t, busy }) {
    const [halfWidth, halfHeight, pieceSize, half] = RINGS[ring];
    const n = piecesInRing(i);
    const open = 1 + 1.1 * smooth(0.02, 0.8, -ahead) - 0.3 * smooth(0.1, 0.9, ahead);
    const pack = packs[((part.k + i * 2 + ring * 3 + (ring > 1 ? 1 : 0)) % count) + (ring ? count : 0)];
    const turned =
      (t * 0.035 * alive + ahead * (1.1 + ring * 0.3) + hand.sx * 0.1 * hand.on) * (ring % 2 ? -1 : 1);
    const back = 0.12 + ring * 0.16;
    for (let piece = 0; piece < n && pack.used < most; piece++) {
      const angle = ((piece + half) / n) * Math.PI * 2 + turned + Math.PI / 2;
      const arrived = smooth(0, 1, born * 1.5 - 0.5 * hash((piece % Math.ceil(n / 2)) + ring * 7));
      const x = Math.cos(angle) * halfWidth * wider * open;
      const y = Math.sin(angle) * halfHeight * higher * open;
      const inPicture = tallScreen
        ? 1
        : 1 - smooth(1.12, 1.36 + pieceSize * 0.4, Math.abs(x)) * smooth(0.75, 1, open);
      // pieces shrink where they would cover words or a picture
      const nearer = stop.distance / (stop.distance + back);
      const room = (freeRoom(taken[i], x * nearer, y * nearer) - 0.02) / nearer;
      const fits = clamp((room / (pieceSize * pack.radius)) * 1.06);
      const float = Math.sin(t * 0.7 + ring * 2) * 0.03 * alive;
      position
        .set(x, y, -back + float - (1 - arrived) * 1.4)
        .applyQuaternion(stop.turn)
        .add(stop.at);
      const mirrored = piece % 2 ? -1 : 1;
      angles.set(
        0.25 * Math.sin(t * 0.5 + ring),
        mirrored * (0.35 * Math.sin(t * 0.42 + ring * 1.3) * alive + 0.2 + ahead * 2.6 + busy * 0.3),
        angle - Math.PI / 2
      );
      size.setScalar(Math.max(1e-5, pieceSize * arrived * inPicture * (fits < 0.16 ? 0 : fits)));
      matrix.compose(position, turn.setFromEuler(angles).premultiply(stop.turn), size);
      pack.mesh.setMatrixAt(pack.used++, matrix);
    }
  }

  return {
    update(at, { t, busy }) {
      for (const pack of packs) {
        pack.used = 0;
        sizeGlass(pack.material, 1.6);
      }
      for (const { show, i } of pictures) {
        const ahead = i - at;
        const here = Math.abs(ahead) < 0.5 ? 1 : 0;
        if (still) show(here);
        else show(ahead > 0 ? 1 - smooth(0.03, 0.62, ahead) : 1 - smooth(0.08, 0.6, -ahead));
      }
      part.stops.forEach((stop, i) => {
        const ahead = i - at;
        if (ahead > 1 || ahead < -0.95) return;
        const here = Math.abs(ahead) < 0.5 ? 1 : 0;
        const born = still ? here : smooth(0.98, 0.45, ahead);
        if (born < 0.01) return;
        RINGS.forEach((_, ring) => drawRing(stop, i, ring, ahead, born, { t, busy }));
      });
      for (const { mesh, used } of packs) {
        mesh.count = used;
        mesh.visible = used > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
      return 0;
    },
  };
}
