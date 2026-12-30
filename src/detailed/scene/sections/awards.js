// Awards: a drop falls into still liquid, and for every award the liquid rises as a crown around the
// words. Surface and crown are drawn with the same light, so no seam shows.
import * as THREE from "three";
import { lightweightGlass } from "../glass.js";
import { isDark } from "../light.js";
import { sea } from "../liquid.js";
import { bow, lerp, smooth, still } from "../motion.js";
import { tallScreen } from "../stage.js";
import { dropShape } from "../strand.js";

const LOOK_DOWN = tallScreen ? 0.42 : 0.55;

const random = (n) => {
  const x = Math.sin(n * 57.3 + 2.7) * 43758.5453;
  return x - Math.floor(x);
};

export function place(entry, i) {
  return {
    at: new THREE.Vector3(Math.sin(i * 1.9 + 0.6) * (tallScreen ? 1.2 : 2.2), 0, -8 * i),
    yaw: Math.sin(i * 1.9 + 2.1) * (tallScreen ? 0.1 : 0.2),
    pitch: -LOOK_DOWN,
    rise: 2.4,
    look: 0.1,
  };
}

export function prepareText(entry, element, i, { px }) {
  element.classList.add("centred");
  if (tallScreen) element.style.paddingBottom = `${0.78 / px}px`;
  else element.style.padding = `0 ${0.16 / px}px`;
}

const LIQUID = `
  uniform float t, night;
  uniform vec3 hi, lo;
  vec2 turn(vec2 p, float a) { float c = cos(a), k = sin(a); return vec2(c * p.x - k * p.y, k * p.x + c * p.y); }
  float web(vec2 p) {
    float a = 0., w = 1.;
    for (int i = 0; i < 3; i++) {
      p = turn(p, 1.1);
      p += vec2(sin(p.y * 1.3 + t * .3), cos(p.x * 1.1 - t * .24)) * .75;
      a += w * (1. - abs(sin(p.x + sin(p.y * .8 + t * .15))));
      p *= 1.7;
      w *= .55;
    }
    return a / 1.85;
  }
  vec3 bed(vec2 p) {
    float net = pow(web(p * .5), 4.5), d = .5 + .5 * sin(p.x * .33 + sin(p.y * .41 + t * .06) * 1.3 + t * .05);
    return mix(mix(lo, hi, .38), mix(lo, hi, .8), d) + hi * net * .2;
  }
  vec3 sky(vec3 d) {
    vec3 c = mix(lo, hi * 1.06, smoothstep(-.35, .8, d.y));
    c += (hi * .45 + .55) * (smoothstep(.9, .975, dot(d, normalize(vec3(-.55, .62, .45))))
      + .55 * smoothstep(.93, .985, dot(d, normalize(vec3(.62, .5, -.6)))));
    return c;
  }
  // The liquid at w. n: its surface, high: 0 on the lake, 1 at the top of a crown
  vec3 shade(vec3 w, vec3 n, float high) {
    vec3 v = normalize(w - cameraPosition);
    if (dot(n, v) > 0.) n = normalize(n - v * dot(n, v) * 1.02);
    float f = .03 + .97 * pow(1. - clamp(-dot(v, n), 0., 1.), 5.), steep = 1. - smoothstep(.55, .99, n.y);
    vec3 r = refract(v, n, .74), k = bed(w.xz + r.xz / max(.25, -r.y) * .5);
    vec3 bright = mix(hi, vec3(1.), .22) * (.72 + .5 * max(0., dot(n, normalize(vec3(-.5, .7, .5)))));
    k = mix(k, bright, steep * .5 * (1. - night * .35));
    k *= 1. - .34 * steep * smoothstep(.1, -.9, dot(n, normalize(vec3(-.6, .5, .5))));
    k += hi * .22 * high;
    k = mix(k, sky(reflect(v, n)), min(.85, f * 1.05));
    float shine = pow(max(dot(n, normalize(normalize(vec3(-.5, .8, .42)) - v)), 0.), 160.) * .9;
    shine += pow(max(dot(n, normalize(normalize(vec3(.7, .6, .2)) - v)), 0.), 60.) * .22 * steep;
    k += (hi * .35 + .65) * shine;
    return mix(k, mix(lo, hi, .52), smoothstep(7., 26., length(w - cameraPosition))) * (1. - .12 * night);
  }`;

const lakeVertexShader = `
  varying vec3 w;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.);
    w = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }`;
const lakeFragmentShader = `
  ${LIQUID}
  varying vec3 w;
  void main() {
    vec3 n = normalize(vec3(sin(w.x * 1.7 + t * .5 + sin(w.z * 1.1)) * .012, 1.,
      cos(w.z * 1.9 - t * .45 + sin(w.x * .9)) * .012));
    gl_FragColor = vec4(shade(w, n, 0.), 1. - smoothstep(12., 34., length(w - cameraPosition)));
    #include <colorspace_fragment>
  }`;

// crown(): u is -1 in the middle, 0 on the rim and 1 far outside, a the angle around.
// how: grown 0 to 1, number of points, seed, height
const crownVertexShader = `
  attribute vec4 how;
  uniform float t;
  varying vec3 w, n;
  varying float high;
  vec3 crown(float u, float a) {
    float grown = how.x, tip = pow(.5 + .5 * cos(how.y * a + .5 * sin(a * 2. + how.z)), 2.4);
    float h = how.w * grown * (.4 + .6 * tip) * (1. + .16 * sin(a * 3. + how.z * 2.));
    float R = .62 + .38 * grown, b = abs(u), y = h * pow(1. - b, 2.3);
    float c = R * (1. + .2 * pow(y / max(how.w, 1e-3), 1.4) + .012 * sin(a * 5. + t * 1.1) * grown);
    float e = .014 * sqrt(min(1., b * 9.)) + .05 * b;
    float r = u < 0. ? mix(c - e, 0., pow(b, 3.4)) : mix(c + e, 1.95, pow(b, 3.4));
    y += .016 * grown * sin(r * 17. - t * 1.6) * exp(-pow((r - 1.) * 1.6, 2.)) * b * (1. - pow(b, 6.));
    return vec3(cos(a) * r, y, sin(a) * r);
  }
  void main() {
    float u = position.x, a = position.y;
    const float e = .004;
    vec3 o = crown(u, a);
    vec3 du = crown(min(1., u + e), a) - crown(max(-1., u - e), a), da = crown(u, a + e) - crown(u, a - e);
    mat4 M = modelMatrix * instanceMatrix;
    vec3 N = cross(da, du);
    if (dot(N, N) < 1e-16) N = vec3(0., 1., 0.);
    w = (M * vec4(o, 1.)).xyz;
    n = normalize(mat3(M) * normalize(N));
    high = o.y / max(how.w, 1e-3);
    w.y += .004;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
  }`;
const crownFragmentShader = `
  ${LIQUID}
  varying vec3 w, n;
  varying float high;
  void main() {
    gl_FragColor = vec4(shade(w, normalize(n), clamp(high, 0., 1.)), 1.);
    #include <colorspace_fragment>
  }`;

// A net of (u, angle) pairs for crown(), finest at the rim
function crownGeometry(rings, sides) {
  const position = new Float32Array((rings + 1) * (sides + 1) * 3);
  const index = [];
  for (let i = 0; i <= rings; i++) {
    for (let j = 0; j <= sides; j++) {
      const point = i * (sides + 1) + j;
      const s = (i / rings) * 2 - 1;
      position.set([Math.sign(s) * Math.abs(s) ** 1.35, (j / sides) * Math.PI * 2, 0], point * 3);
      if (i === rings || j === sides) continue;
      const next = point + sides + 1;
      index.push(point, point + 1, next, point + 1, next + 1, next);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
}

export const drifting = { drops: false, pieces: false };

export function furnish(part) {
  const { stops } = part;
  const night = { value: 0 };
  const uniforms = { t: sea.t, hi: sea.hi, lo: sea.lo, night };
  const alive = still ? 0 : 1;

  // The text floats above the liquid, high enough that its last line stays dry.
  const level = -((tallScreen ? 1.05 : 0.62) * Math.cos(LOOK_DOWN) + 0.12);
  const lake = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      vertexShader: lakeVertexShader,
      fragmentShader: lakeFragmentShader,
    })
  );
  lake.position.y = level;
  lake.frustumCulled = false;
  lake.renderOrder = -4;
  part.space.add(lake);

  // Every crown stands on the lake where it surrounds its text in the picture.
  const crowns = stops.map((stop, i) => {
    const behind = new THREE.Vector3(0, tallScreen ? -0.74 : 0, 0).applyQuaternion(stop.turn).add(stop.at);
    const way = behind.sub(stop.eye).normalize();
    const at = stop.eye.clone().addScaledVector(way, (level - stop.eye.y) / way.y);
    const radius = ((tallScreen ? 0.36 : 1.13) * at.distanceTo(stop.eye)) / stop.distance;
    const points = 11 + ((i * 2) % 7);
    return { at, radius, points, height: (tallScreen ? 0.5 : 0.3) * radius, seed: i * 2.3 };
  });

  const geometry = crownGeometry(84, 260);
  const how = new THREE.InstancedBufferAttribute(new Float32Array(crowns.length * 4), 4);
  how.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("how", how);
  const crownMesh = new THREE.InstancedMesh(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.DoubleSide,
      vertexShader: crownVertexShader,
      fragmentShader: crownFragmentShader,
    }),
    crowns.length
  );
  crownMesh.renderOrder = -3;

  // The drop that falls, and a bead on every point of the crown
  const beadCount = crowns.reduce((sum, crown) => sum + 1 + crown.points, 0);
  const beads = new THREE.InstancedMesh(dropShape, lightweightGlass(part.k, 0.86), beadCount);
  for (const mesh of [crownMesh, beads]) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    part.space.add(mesh);
  }

  const matrix = new THREE.Matrix4();
  const upright = new THREE.Quaternion();
  const size = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const put = (mesh, i, position, scale) => {
    mesh.setMatrixAt(i, matrix.compose(position, upright, size.setScalar(scale)));
  };

  // Crown points sit where the cosine in crown() is 1.
  function angleOfPoint(crown, q) {
    let angle = (q / crown.points) * Math.PI * 2;
    for (let i = 0; i < 5; i++) {
      angle = (q * Math.PI * 2 - 0.5 * Math.sin(angle * 2 + crown.seed)) / crown.points;
    }
    return angle;
  }

  return {
    // Between two awards the gaze lifts, so the next one is always in sight, never only water.
    moveEye(at, eye) {
      if (still || at <= 0 || at >= stops.length - 1) return;
      const way = at % 1;
      const lift = (tallScreen ? 0.8 : 0.72) * LOOK_DOWN;
      eye.rotateX(lift * smooth(0, 0.3, way) * (1 - smooth(0.42, 1, way)));
    },

    update(at, { t }) {
      night.value = isDark ? 1 : 0;
      let bead = 0;
      let standing = 0;
      crowns.forEach((crown, i) => {
        const { at: spotOnLake, radius, points, height, seed } = crown;
        const ahead = i - at;
        const fallen = smooth(0.92, 0.5, ahead);
        const here = Math.abs(ahead) < 0.5 ? 1 : 0;
        const grown = still ? here : smooth(0.5, 0.1, ahead) * (1 - smooth(0.08, 0.5, -ahead));
        const overshoot = ahead > 0 ? 1 + 0.22 * bow((0.42 - ahead) / 0.34) : 1;
        if (grown > 0.001) {
          put(crownMesh, standing, spotOnLake, radius);
          const tall = (height / radius) * overshoot * (1 + 0.02 * Math.sin(t * 0.9) * alive);
          how.setXYZW(standing, grown, points, seed, tall);
          standing += 1;
        }

        const drop = 0.11 * radius * (tallScreen ? 1.2 : 0.8);
        const isFalling = ahead > 0 && ahead < 1.05 && fallen < 0.995;
        spot.set(spotOnLake.x, level + lerp(3.2, -drop, fallen ** 1.7), spotOnLake.z);
        put(beads, bead++, spot, isFalling ? drop : 0);

        for (let q = 0; q < points; q++) {
          const angle = angleOfPoint(crown, q);
          const tip = height * overshoot * grown * (1 + 0.16 * Math.sin(angle * 3 + seed * 2));
          const out = radius * (0.62 + 0.38 * grown) * (1 + 0.2 * (tip / height) ** 1.4);
          const round = (0.02 + 0.017 * random(q + i * 9)) * radius * smooth(0.35, 0.95, grown);
          const jump = ahead > 0 ? 0.1 * radius * bow((0.3 - ahead) / 0.28) * random(q * 3 + i) : 0;
          const bob = Math.sin(t * 0.9 + q) * 0.004 * alive;
          spot.set(
            spotOnLake.x + Math.cos(angle) * out,
            level + tip + round * 0.5 + jump + bob,
            spotOnLake.z + Math.sin(angle) * out
          );
          put(beads, bead++, spot, grown > 0.05 ? round : 0);
        }
      });
      crownMesh.count = standing;
      crownMesh.visible = standing > 0;
      how.needsUpdate = true;
      crownMesh.instanceMatrix.needsUpdate = true;
      beads.instanceMatrix.needsUpdate = true;
      return 0;
    },
  };
}

