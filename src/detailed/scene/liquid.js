// The space inside a piece of glass: coloured liquid with light in it, fine dust, and everything that
// drifts there. It is a scene of its own, seen through its own camera, the eye.
import * as THREE from "three";
import { COLOURS } from "./glass.js";
import { isDark } from "./light.js";
import { hash } from "./motion.js";
import { scene } from "./stage.js";

export const inside = new THREE.Scene();
export const eye = new THREE.PerspectiveCamera(30, 1, 0.05, 140);
inside.environment = scene.environment;
inside.fog = new THREE.Fog("#ffffff", 9, 44);

const lamp = new THREE.DirectionalLight("#ffffff", 2.4);
lamp.position.set(-3, 6, 5);
const air = new THREE.HemisphereLight("#ffffff", "#b8c0bc", 1.6);
inside.add(lamp, air);

export const seconds = { value: 0 };

// The liquid around the eye. Sections use its time and colours for their own surfaces.
export const sea = {
  t: seconds,
  hi: { value: new THREE.Color() }, // the liquid in the light
  lo: { value: new THREE.Color() }, // and in the shade
  deep: { value: 0 }, // 0 to 1, darker the further a section goes on
};
const eyePlace = { value: new THREE.Vector3() };
const reading = { value: 1 }; // 1 while somebody reads: the middle of the liquid gets calm

const water = new THREE.Mesh(
  new THREE.SphereGeometry(70, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { ...sea, eyePlace, reading },
    vertexShader: `
      varying vec3 d;
      varying vec2 s;
      void main() {
        d = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        s = gl_Position.xy / gl_Position.w;
      }`,
    fragmentShader: `
      uniform vec3 hi, lo, eyePlace;
      uniform float t, reading, deep;
      varying vec3 d;
      varying vec2 s;
      vec2 turn(vec2 p, float a) { float c = cos(a), k = sin(a); return vec2(c * p.x - k * p.y, k * p.x + c * p.y); }
      // the net of light on the bottom of a pool
      float web(vec2 p) {
        float a = 0., w = 1.;
        for (int i = 0; i < 3; i++) {
          p = turn(p, 1.1);
          p += vec2(sin(p.y * 1.3 + t * .23), cos(p.x * 1.1 - t * .19)) * .75;
          a += w * (1. - abs(sin(p.x + sin(p.y * .8 + t * .11))));
          p *= 1.7;
          w *= .55;
        }
        return a / 1.85;
      }
      void main() {
        vec3 e = normalize(d);
        float y = e.y * .5 + .5, l = length(s * vec2(.95, 1.));
        float far = mix(1., .12 + .5 * smoothstep(.7, 1.6, l), reading);
        vec2 q = e.xz / (abs(e.y) + .55) * 2.6 + eyePlace.xz * .11;
        float net = pow(web(q), 5.) * smoothstep(.5, .95, y);
        vec3 L = normalize(vec3(-.45, .85, -.35)), U = normalize(cross(L, vec3(0., 0., 1.))), K = cross(L, U);
        float angle = atan(dot(e, U), dot(e, K)), up = max(0., dot(e, L));
        float ray = (.5 + .5 * sin(angle * 9. + t * .09 + eyePlace.x * .12)) * (.5 + .5 * sin(angle * 22. - t * .07));
        ray *= smoothstep(.05, .95, up);
        float body = .5 + .5 * sin(e.x * 3. + sin(e.y * 4. + t * .12) * 1.2 + eyePlace.z * .05 + t * .07);
        vec3 k = mix(lo, hi, smoothstep(.1, .9, y + .1 * (body - .5) - deep * .16));
        k += hi * (net * .5 + ray * .24) * far;
        k += hi * pow(up, 14.) * .25;
        gl_FragColor = vec4(k, 1.);
        #include <colorspace_fragment>
      }`,
  })
);
water.renderOrder = -5;
water.frustumCulled = false;
inside.add(water);

// Fine dust gives the liquid depth while the eye moves. It repeats around the eye, so it never ends.
const dustSize = { value: 1 };
const dust = new THREE.Points(
  dustGeometry(320),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: seconds, eyePlace, size: dustSize },
    vertexShader: `
      attribute float s;
      uniform vec3 eyePlace;
      uniform float t, size;
      varying float a;
      void main() {
        vec3 b = vec3(12., 8., 16.);
        vec3 drift = vec3(sin(t * .1 + s * 9.) * .4, t * .06 * s, cos(t * .08 + s * 7.) * .4);
        vec3 p = mod(position * b + drift - eyePlace, b) - b * .5 + eyePlace;
        vec4 m = viewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * m;
        float z = -m.z;
        gl_PointSize = min(size * .03, size * (.004 + .012 * s) / max(z, .3));
        a = smoothstep(.3, 1.6, z) * (1. - smoothstep(5., 8., z)) * .55;
      }`,
    fragmentShader: `
      varying float a;
      void main() {
        float l = length(gl_PointCoord - .5) * 2.;
        gl_FragColor = vec4(vec3(1.), a * smoothstep(1., .1, l));
        #include <colorspace_fragment>
      }`,
  })
);
dust.frustumCulled = false;
dust.renderOrder = 3;
inside.add(dust);

function dustGeometry(count) {
  const places = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    places.set([hash(i), hash(i + 500), hash(i + 900)], i * 3);
    sizes[i] = hash(i + 1300) ** 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(places, 3));
  geometry.setAttribute("s", new THREE.BufferAttribute(sizes, 1));
  return geometry;
}

// pictureHeight: in real pixels
export function fitLiquid(aspect, pictureHeight) {
  eye.aspect = aspect;
  eye.updateProjectionMatrix();
  dustSize.value = pictureHeight * 1.9;
}

// The liquid follows the eye. busy: 0 while the eye rests, 1 in full flight
export function centreLiquid(busy) {
  water.position.copy(eye.position);
  eyePlace.value.copy(eye.position);
  reading.value = 1 - busy;
}

// ---- Colours. The liquid takes the colour of its piece; the words on it are light or dark to match.
const SHIELD = 1;
const MOON = 3;
const SQUARE = 4;
const FIN = 5;
const SMALL_DISC = 6;
const LEAF = 7;
const isRich = (k) => [SHIELD, FIN, LEAF].includes(k);
const isPale = (k) => k === 0 || k === 8;

export const DARK_INK = "#241513";
export const LIGHT_INK = "#fffaf5";
export const inkOn = (k) => (isDark || isRich(k) ? LIGHT_INK : DARK_INK);

const hsl = {};

// Mixes the colours of the liquid in piece k. deep: 0 to 1, lift: more or less light
export function mixTone(k, deep, lift, hi, lo) {
  COLOURS[k].getHSL(hsl);
  let lightness = 0.71;
  if (isDark) lightness = k === MOON ? 0.205 : 0.25;
  else if (isRich(k)) lightness = 0.3;
  else if (k === SMALL_DISC) lightness = 0.62;
  if (isPale(k)) Object.assign(hsl, { h: 0.06, s: 0.28 });
  let saturation = hsl.s * 0.82;
  if (isRich(k)) saturation = hsl.s * 0.86;
  else if (k === SMALL_DISC) saturation = hsl.s * 1.15;
  const hue = hsl.h + deep * 0.02;
  hi.setHSL(hue, saturation, Math.min(0.92, lightness * lift * (isDark ? 0.8 : 1.14)));
  lo.setHSL(
    hue,
    Math.min(1, saturation * 1.1),
    lightness * lift * (isDark ? 0.34 : 0.7) * (1 - deep * 0.14)
  );
}

export function colourLiquid(k, deep, lift = 1) {
  const { hi, lo } = sea;
  mixTone(k, deep, lift, hi.value, lo.value);
  if (isDark && k === SQUARE) {
    // gold at night, dark enough for small words
    hi.value.multiplyScalar(0.88);
    lo.value.multiplyScalar(0.88);
  }
  sea.deep.value = deep;
  inside.fog.color.copy(hi.value).lerp(lo.value, 0.45);
  lamp.intensity = isDark ? 1.3 : 2.4;
  air.intensity = isDark ? 0.9 : 1.6;
}
