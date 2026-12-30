// Projects: glass stones on still water, one for every project, with all names in sight at once. The
// first stop looks down on the whole pond; a press on a stone takes the view down to it, where it opens
// into a sheet with all details.
import * as THREE from "three";
import { make } from "../../entryElement.js";
import { hand, reach } from "../hand.js";
import { isDark } from "../light.js";
import { sea } from "../liquid.js";
import { bow, clamp, ease, follow, lerp, smooth, still } from "../motion.js";
import { tallScreen } from "../stage.js";

const DOWN = Math.PI / 2;
// Metres: a stone with its name, the same stone opened, and the space each one takes on the water
const STONE = tallScreen ? [1.5, 0.76] : [2.3, 1.5];
const SHEET = tallScreen ? [1.14, 2.04] : [2.3, 1.78];
const CELL = tallScreen ? [1.62, 0.88] : [2.54, 1.76];

// An open stone leans towards the eye. A long one has to rise further, or its lower end is under water.
const RISE = tallScreen ? 0.26 : 0;
const CORNER = tallScreen ? 0.24 : 0.4; // how round it is

const columnsFor = (count) => (tallScreen ? 2 : Math.max(3, Math.round(Math.sqrt(count * 1.7))));
const random = (n) => {
  const x = Math.sin(n * 73.3 + 9.1) * 43758.5453;
  return x - Math.floor(x);
};

// Where stone i of count lies. Rows run to and fro, so each stone is beside the one before it.
function placeOfStone(i, count) {
  const columns = columnsFor(count);
  const row = Math.floor(i / columns);
  const inRow = Math.min(columns, count - row * columns);
  const column = row % 2 ? inRow - 1 - (i % columns) : i % columns;
  const rows = Math.ceil(count / columns);
  const uneven = tallScreen ? 0.04 : 0.12;
  return [
    (column - (inRow - 1) / 2) * CELL[0] + (random(i + 1) - 0.5) * uneven,
    (row - (rows - 1) / 2) * CELL[1] + (random(i + 21) - 0.5) * uneven,
  ];
}

// The section starts with a list of all names.
export const withIndex = true;

export function indexElement(entries, open) {
  const element = make("article", "entry index");
  entries.forEach((entry, i) => {
    const button = make("button", "", entry.title);
    button.type = "button";
    button.addEventListener("click", () => open(i + 1));
    element.append(button);
  });
  element.append(make("p", "tip", "Press a project"));
  return element;
}

export function place(entry, i, entries) {
  const count = entries.length - 1;
  if (!entry) {
    const columns = columnsFor(count);
    return {
      at: new THREE.Vector3(0, 0.2, 0),
      yaw: 0,
      pitch: -DOWN,
      w: columns * CELL[0],
      h: Math.ceil(count / columns) * CELL[1],
      fillWidth: tallScreen ? 0.95 : 0.82,
      fillHeight: tallScreen ? 0.76 : 0.8,
    };
  }
  const [x, z] = placeOfStone(i - 1, count);
  return {
    at: new THREE.Vector3(x, 0.35 + RISE, z),
    yaw: 0,
    pitch: -DOWN + 0.26,
    w: tallScreen ? 0.94 : 1.9,
    h: tallScreen ? 1.86 : 1.57,
    fillWidth: tallScreen ? 0.84 : 0.68,
    fillHeight: tallScreen ? 0.8 : 0.86,
  };
}

// Puts every name on its stone, and the hint on the free water beside the last row.
export function prepareText(entry, element, i, { px, w, h, entries }) {
  element.classList.add("flat");
  if (entry) return;
  const count = entries.length - 1;
  const box = (x, y, width, height) => ({
    left: `${(x + w / 2) / px}px`,
    top: `${(y + h / 2) / px}px`,
    width: `${width / px}px`,
    height: `${height / px}px`,
  });
  element.querySelectorAll("button").forEach((button, stone) => {
    const [x, z] = placeOfStone(stone, count);
    Object.assign(button.style, box(x - STONE[0] / 2, z - STONE[1] / 2, ...STONE));
  });
  const columns = columnsFor(count);
  const inLastRow = count % columns || columns;
  const lastRow = ((Math.ceil(count / columns) - 1) / 2) * CELL[1];
  const free = ((columns - inLastRow) * CELL[0]) / 2;
  const middle = -((columns + inLastRow) * CELL[0]) / 4; // of the free water left of the last row
  const { style } = element.querySelector(".tip");
  if (free) {
    Object.assign(style, box(middle - free * 0.46, lastRow - STONE[1] / 2, free * 0.92, STONE[1]));
  } else {
    Object.assign(style, box(-w / 2, lastRow + CELL[1] / 2, w, 0), { height: "auto" });
  }
}

// ---- water and stones
const WATER = `
  vec2 turn(vec2 p, float a) { float c = cos(a), k = sin(a); return vec2(c * p.x - k * p.y, k * p.x + c * p.y); }
  float web(vec2 p, float t) {
    float a = 0., w = 1.;
    for (int i = 0; i < 4; i++) {
      p = turn(p, 1.1);
      p += vec2(sin(p.y * 1.3 + t * .35), cos(p.x * 1.1 - t * .29)) * .75;
      a += w * (1. - abs(sin(p.x + sin(p.y * .8 + t * .17))));
      p *= 1.7;
      w *= .55;
    }
    return a / 2.02;
  }
  vec3 water(vec2 p, float t, vec3 lo, vec3 hi) {
    float net = pow(web(p * .62, t), 4.5);
    float d = .5 + .5 * sin(p.x * .33 + sin(p.y * .41 + t * .06) * 1.3 + t * .05);
    return mix(mix(lo, hi, .3), mix(lo, hi, .78), d) + hi * net * .42;
  }`;

const worldPlace = `
  varying vec3 w;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.);
    w = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }`;

// stones: x, z, how far it is lifted, how much it stirs the water. size: half its width and depth
const lakeShader = (count) => `
  uniform float t;
  uniform vec3 hi, lo;
  uniform vec4 stones[${count}], touch;
  uniform vec2 size[${count}];
  varying vec3 w;
  ${WATER}
  float box(vec2 p, vec2 b) {
    float r = min(b.x, b.y) * .45;
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
  }
  void main() {
    vec2 p = w.xz;
    float dark = 0., ring = 0.;
    for (int i = 0; i < ${count}; i++) {
      vec2 c = p - stones[i].xy;
      if (dot(c, c) > 16.) continue;
      float d = box(c, size[i]), up = stones[i].z;
      ring += exp(-max(d, 0.) * 1.7) * sin(d * 13. - t * 1.5 - float(i)) * (.35 + 2.4 * stones[i].w) * step(0., d);
      float shadow = box(c - vec2(.1, .13) * (1. + up * 2.), size[i]);
      dark = max(dark, (1. - smoothstep(-.12, .26 + up * .3, shadow)) * (1. - up * .25));
    }
    float h = length(p - touch.xy);
    ring += exp(-h * 1.6) * sin(h * 15. - t * 5.) * touch.z * 1.6;
    vec3 k = water(p + ring * .05, t, lo, hi);
    k += hi * ring * .075;
    k *= 1. - .42 * dark;
    vec3 v = normalize(cameraPosition - w);
    vec3 n = normalize(vec3(ring * .12 + sin(p.x * 2.1 + t * .6) * .05, 1., cos(p.y * 2.4 - t * .5) * .05));
    k += (hi * .5 + .4) * pow(max(dot(n, normalize(v + normalize(vec3(-.5, .8, -.35)))), 0.), 90.) * .5;
    gl_FragColor = vec4(k, 1.);
    #include <colorspace_fragment>
  }`;

const stoneVertexShader = `
  varying vec3 w, n;
  varying vec2 l;
  void main() {
    l = position.xz;
    vec4 p = modelMatrix * vec4(position, 1.);
    w = p.xyz;
    n = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * p;
  }`;
const stoneShader = `
  uniform float t, night;
  uniform vec3 hi, lo;
  varying vec3 w, n;
  varying vec2 l;
  ${WATER}
  void main() {
    vec3 N = normalize(n), v = normalize(w - cameraPosition);
    float side = 1. - smoothstep(.72, .995, N.y), f = pow(1. - clamp(-dot(v, N), 0., 1.), 3.);
    vec2 h = abs(l) - vec2(${(SHEET[0] / 2).toFixed(3)}, ${(SHEET[1] / 2).toFixed(3)}) + .4;
    float rim = smoothstep(-.34, -.02, length(max(h, 0.)) + min(max(h.x, h.y), 0.) - .4);
    vec2 q = w.xz - N.xz * .42 + v.xz * .12 - normalize(l + 1e-4) * rim * rim * .3;
    vec3 k = water(q * 1.04, t, lo, hi);
    k = mix(k, mix(lo, hi, .3), night * .7);
    k = mix(k, mix(hi, vec3(1.), .55), mix(.5, .05, night) * (1. - side * .6) * (1. - rim * .6));
    k *= 1. - .2 * side * smoothstep(.2, -.6, dot(N.xz, vec2(-.6, -.7)));
    float shine = smoothstep(.55, .95, dot(N, normalize(vec3(-.62, .52, -.58))));
    k += (hi * .4 + .6) * (shine * side * .75 + f * .35);
    gl_FragColor = vec4(k, 1.);
    #include <colorspace_fragment>
  }`;

// A flat pebble with softly squared corners, as large as an open sheet
function stoneGeometry() {
  const outline = new THREE.Shape();
  const a = SHEET[0] / 2 - 0.05;
  const b = SHEET[1] / 2 - 0.05;
  for (let i = 0; i <= 120; i++) {
    const angle = (i / 120) * Math.PI * 2;
    const x = a * Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** CORNER;
    const y = b * Math.sign(Math.sin(angle)) * Math.abs(Math.sin(angle)) ** CORNER;
    if (i) outline.lineTo(x, y);
    else outline.moveTo(x, y);
  }
  return new THREE.ExtrudeGeometry(outline, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 8,
    curveSegments: 1,
  }).rotateX(-DOWN);
}

export const drifting = { drops: false, pieces: false };

export function furnish(part) {
  const count = part.stops.length - 1;
  const alive = still ? 0 : 1;
  const spots = Array.from({ length: count }, (_, i) => {
    const [x, z] = placeOfStone(i, count);
    return new THREE.Vector4(x, z, 0, 0);
  });
  const sizes = spots.map(() => new THREE.Vector2(STONE[0] / 2, STONE[1] / 2));
  const touch = new THREE.Vector4();
  const water = { t: sea.t, hi: sea.hi, lo: sea.lo };

  const lake = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90).rotateX(-DOWN),
    new THREE.ShaderMaterial({
      uniforms: { ...water, stones: { value: spots }, size: { value: sizes }, touch: { value: touch } },
      vertexShader: worldPlace,
      fragmentShader: lakeShader(count),
    })
  );
  lake.frustumCulled = false;
  lake.renderOrder = -4;
  part.space.add(lake);

  const night = { value: 0 };
  const geometry = stoneGeometry();
  const material = new THREE.ShaderMaterial({
    uniforms: { ...water, night },
    vertexShader: stoneVertexShader,
    fragmentShader: stoneShader,
  });
  const stones = spots.map((spot, i) => {
    const mesh = new THREE.Mesh(geometry, material);
    const group = new THREE.Group().add(mesh);
    group.position.set(spot.x, 0.03, spot.y);
    part.space.add(group);
    return { group, mesh, stop: part.stops[i + 1], lifted: 0 };
  });

  const eyes = part.stops.map((stop) => stop.eye.clone());
  const above = eyes[0];
  const view = new THREE.Vector3();
  const point = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const flat = new THREE.Quaternion();
  const standUp = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), DOWN);
  const sheet = new THREE.Plane();
  let wake = 0;

  // The way between the pond (0) and a stone, with the same speed in the picture all the way down
  function descend(stone, k) {
    const low = eyes[stone];
    const y = Math.exp(lerp(Math.log(above.y), Math.log(low.y), k));
    view.lerpVectors(low, above, (y - low.y) / (above.y - low.y));
  }

  return {
    // Places the eye. hop: a press takes it straight from stop hop.from to stop hop.to. out: 0 to 1
    // while the view leaves the section
    moveEye(at, eye, out, hop) {
      const from = hop ? hop.from : clamp(Math.floor(at), 0, count);
      const to = hop ? hop.to : Math.min(count, from + 1);
      const way = hop ? hop.done : at - from;
      const rising = hop && !hop.to;
      let sway = 1; // high above the water the hand moves the view more
      if (!hop && at < 0) {
        view.copy(above).setY(above.y * (1 + 0.3 * smooth(0, 1, -at)));
        sway = 5;
      } else if (!from || rising) {
        const down = ease(0, 1, rising ? 1 - way : way);
        descend(rising ? from : to, down);
        sway = lerp(5, 1, down);
      } else {
        view.lerpVectors(eyes[from], eyes[to], ease(0, 1, way));
        view.y += bow(way) * 0.16 * eyes[from].distanceTo(eyes[to]);
      }
      view.x += hand.sx * hand.on * 0.06 * sway;
      view.z -= hand.sy * hand.on * 0.05 * sway;
      view.y += out * 5;
      eye.position.copy(view);
    },

    // Does this ray pass beside the open stone i?
    isBeside(ray, i) {
      const { face, at, turn: stopTurn } = part.stops[i];
      sheet.setFromNormalAndCoplanarPoint(face, at);
      if (!ray.intersectPlane(sheet, point)) return true;
      point.sub(at).applyQuaternion(turn.copy(stopTurn).invert());
      return Math.abs(point.x) > SHEET[0] / 2 || Math.abs(point.y) > SHEET[1] / 2;
    },

    update(at, { t, dt, busy, hop }) {
      let x = at; // 0 above the pond, 1 or more at a stone
      if (hop) x = hop.to ? (hop.from ? 1 : hop.done) : 1 - hop.done;
      night.value = isDark ? 1 : 0;

      // where the hand touches the water
      const { from, direction } = reach;
      const far = direction.value.y < -0.05 ? -from.value.y / direction.value.y : 0;
      const handX = from.value.x + direction.value.x * far;
      const handZ = from.value.z + direction.value.z * far;
      wake += (hand.on * alive - wake) * follow(3, dt);
      touch.set(handX, handZ, wake * (x < 0.5 ? 1 : 0.45), 0);
      const isNear = (spot) =>
        Math.abs(handX - spot.x) < STONE[0] / 2 && Math.abs(handZ - spot.y) < STONE[1] / 2;
      const near = hand.on > 0.1 && x < 0.4 && x > -0.3 ? spots.findIndex(isNear) : -1;

      // While nobody points at a stone, one after another lifts a little: they can be pressed.
      const beat = t / 2.6;
      const isIdle = alive && near < 0 && Math.abs(x) < 0.02 && !hop;
      const calling = isIdle ? (Math.floor(beat) * (count % 7 ? 7 : 5)) % count : -1;
      const call = bow(beat % 1);

      stones.forEach((stone, i) => {
        const { group, mesh, stop } = stone;
        const number = i + 1;
        let away = Math.abs(number - x);
        if (hop) away = { [hop.from]: hop.done, [hop.to]: 1 - hop.done }[number] ?? 9;
        const open = x > 0.01 ? 1 - smooth(0.12, 0.85, away) : 0;
        let lift = i === calling ? 0.45 * call : 0;
        if (i === near || number === hop?.to) lift = 0.55;
        stone.lifted += (Math.max(open, lift) - stone.lifted) * follow(still ? 60 : 5, dt);

        turn.copy(stop.turn).multiply(standUp);
        group.quaternion.copy(flat).slerp(turn, open);
        const wide = lerp(STONE[0] / SHEET[0], 1, open);
        const deep = lerp(STONE[1] / SHEET[1], 1, open);
        mesh.scale.set(wide, 1, deep);
        sizes[i].set((SHEET[0] / 2) * wide, (SHEET[1] / 2) * deep);
        const bob = Math.sin(t * 0.7 + i * 2) * 0.012 * alive;
        group.position.set(stop.at.x, 0.03 + stone.lifted * 0.12 + open * (0.06 + RISE) + bob, stop.at.z);
        group.rotateX(Math.sin(t * 0.6 + i) * 0.012 * alive * (1 - open));
        group.rotateZ(Math.cos(t * 0.5 + i * 1.4) * 0.01 * alive * (1 - open));

        let stir = i === calling ? 0.3 * call : 0;
        if (i === near) stir = 0.3;
        spots[i].z = stone.lifted;
        spots[i].w = open * 0.25 + stir + busy * open * 0.3;
      });
      return 0;
    },
  };
}
