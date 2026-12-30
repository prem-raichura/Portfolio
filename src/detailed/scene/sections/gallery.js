// The gallery: pictures printed on silk that floats in the liquid. The silk is calm where it is looked
// at, blows while the visitor moves, and lifts up over them when they go on. PortOS decides which
// pictures there are; without any, the section is not on the page.
import * as THREE from "three";
import { sea } from "../liquid.js";
import { isDark } from "../light.js";
import { smooth, still } from "../motion.js";
import { tallScreen } from "../stage.js";

const MOST = tallScreen ? [1.08, 1.6] : [2.55, 1.62];

// Every picture is shown whole, as large as it fits.
export function place(entry, i) {
  const [picture] = entry.pictures;
  const w = Math.min(MOST[0], MOST[1] * (picture.shape ?? 1.4));
  const side = i % 2 ? -1 : 1;
  return {
    w,
    h: w / (picture.shape ?? 1.4),
    fillWidth: tallScreen ? 0.88 : 0.68,
    at: new THREE.Vector3(
      -side * (tallScreen ? 0.2 : 0.9),
      tallScreen ? side * 0.75 : Math.sin(i * 2.1) * 0.5,
      -7 * i
    ),
    yaw: side * (tallScreen ? 0.06 : 0.14),
    pitch: 0,
  };
}

const vertexShader = `
  uniform float t, wind, lift, seed;
  uniform vec2 size;
  varying vec2 q;
  varying vec3 w, n;
  // The silk hangs from its upper edge. s: the way down from there
  vec3 silk(vec2 p) {
    float s = 1. - p.y, x = (p.x - .5) * size.x, y = 0., z = 0.;
    const int N = 10;
    float d = s * size.y / float(N);
    for (int i = 0; i < N; i++) {
      float r = (float(i) + .5) / float(N) * s;
      float a = lift * (2.75 * smoothstep(0., .75, r) + .35) * (1. - .16 * cos((p.x - .5) * 3.1));
      y -= cos(a) * d;
      z -= sin(a) * d;
    }
    float k = wind * (.25 + .75 * s);
    float f = sin(x * 2.1 + s * 2.6 - t * 1.5 + seed) * .17 + sin(x * 4.3 - s * 3.4 - t * 2.1 + seed * 2.) * .06
      + sin(x * .9 + s * 5.2 - t * 1.1) * .12;
    z += f * k;
    x += sin(s * 3.3 - t * 1.2 + seed) * .1 * k * s - x * .1 * wind * s;
    y += sin(x * 3. + t * 1.3 + seed) * .05 * k + size.y * .5;
    return vec3(x, y, z);
  }
  void main() {
    q = uv;
    const float e = .006;
    vec3 a = silk(uv + vec2(e, 0.)) - silk(uv - vec2(e, 0.)), b = silk(uv + vec2(0., e)) - silk(uv - vec2(0., e));
    vec4 p = modelMatrix * vec4(silk(uv), 1.);
    w = p.xyz;
    n = normalize(mat3(modelMatrix) * cross(a, b));
    gl_Position = projectionMatrix * viewMatrix * p;
  }`;
const fragmentShader = `
  uniform sampler2D map;
  uniform vec3 hi;
  uniform float wind, lift, dim;
  varying vec2 q;
  varying vec3 w, n;
  void main() {
    vec3 v = normalize(w - cameraPosition), N = normalize(n);
    float back = step(0., dot(N, v));
    if (back > .5) N = -N;
    float moving = clamp(wind * 1.3 + lift * 2., 0., 1.), z = max(0., -dot(v, N));
    vec3 c = texture2D(map, q).rgb;
    c = mix(c, mix(c, hi, .45), back);
    c *= mix(1., .6 + .5 * max(0., dot(N, normalize(vec3(-.5, .55, .68)))) + .08 * N.x, moving);
    c = mix(c, hi * 1.05, moving * .55 * pow(1. - z, 2.6));
    vec3 R = reflect(v, N);
    c += moving * (hi * .4 + .6) * .26 * pow(max(dot(R, normalize(vec3(-.45, .6, .66))), 0.), 9.);
    gl_FragColor = vec4(c * dim, 1. - .16 * moving - smoothstep(.72, 1., lift) * .84);
    #include <colorspace_fragment>
  }`;

export const drifting = { drops: 26, pieces: false };

export function furnish(part) {
  const geometry = new THREE.PlaneGeometry(1, 1, 90, 90);
  const veils = part.stops.map((stop, i) => {
    const [picture] = part.entries[i].pictures;
    const veil = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        uniforms: {
          t: sea.t,
          hi: sea.hi,
          map: { value: picture.map ?? null },
          size: { value: new THREE.Vector2(stop.w, stop.h) },
          wind: { value: 0 },
          lift: { value: 0 },
          dim: { value: 1 },
          seed: { value: i * 1.9 },
        },
        vertexShader,
        fragmentShader,
      })
    );
    veil.quaternion.copy(stop.turn);
    veil.frustumCulled = false;
    veil.renderOrder = -i;
    part.space.add(veil);
    return veil;
  });

  return {
    isPictures: true,
    update(at, { t, busy }) {
      veils.forEach((veil, i) => {
        const ahead = i - at;
        const far = Math.abs(ahead);
        veil.visible = ahead > -0.75 && ahead < 3.4 && !(still && far > 0.5);
        if (!veil.visible) return;
        const { wind, lift, dim } = veil.material.uniforms;
        wind.value = still ? 0 : Math.min(1.25, smooth(0.04, 0.7, far) * 1.1 + 0.15 + busy * 0.1);
        lift.value = still || ahead > 0 ? 0 : smooth(0.03, 0.56, -ahead);
        dim.value = isDark ? 0.86 : 1;
        veil.position.copy(part.stops[i].at);
        veil.position.y += (still ? 0 : Math.sin(t * 0.5 + i) * 0.02) + lift.value * 0.55;
      });
      return 0;
    },
  };
}
