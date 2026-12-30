// Research: every paper is a cold pane of glass. Mist spreads over it, the words appear in the mist,
// and then the view flies through the pane.
import * as THREE from "three";
import { sea } from "../liquid.js";
import { isDark } from "../light.js";
import { smooth, still } from "../motion.js";
import { tallScreen } from "../stage.js";

const SIZE = tallScreen ? { w: 0.97, h: 1.84, fillWidth: 0.84, fillHeight: 0.78 } : { w: 2, h: 1.52 };

export const place = () => ({ ...SIZE });

const vertexShader = `
  varying vec2 s;
  varying vec3 w;
  void main() {
    s = position.xy;
    vec4 p = modelMatrix * vec4(position, 1.);
    w = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }`;

const fragmentShader = (width, height) => `
  uniform vec3 hi, lo, white;
  uniform float t, breath, seed, near;
  varying vec2 s;
  varying vec3 w;
  const vec2 B = vec2(${(width / 2).toFixed(3)}, ${(height / 2).toFixed(3)});
  float random(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(random(i), random(i + vec2(1., 0.)), f.x), mix(random(i + vec2(0., 1.)), random(i + 1.), f.x), f.y);
  }
  float clouds(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 3.) * .27 + noise(p * 4.3 + 7.) * .15 + noise(p * 9.1) * .08; }
  // what the pane mirrors: the liquid, and two lamps
  vec3 mirrored(vec3 d) {
    float y = d.y * .5 + .5, a = atan(d.x, d.z);
    vec3 c = mix(lo * .5, hi * 1.2, smoothstep(.08, .95, y));
    c += (hi * .5 + .62) * (smoothstep(.9, .965, dot(d, normalize(vec3(-.5, .62, .6))))
      + .7 * smoothstep(.075, .02, abs(a - 1.15)) * smoothstep(-.35, .1, d.y) * smoothstep(.85, .5, d.y)
      + .45 * smoothstep(.95, .985, dot(d, normalize(vec3(.75, -.1, -.6)))));
    return c;
  }
  void main() {
    vec2 b = abs(s) - B + .09;
    float d = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .09;
    if (d > 0.) discard;
    float n = clouds(s * 2.2 + seed), r = length(s * vec2(.72, .95)) + (n - .5) * .5;
    float mist = smoothstep(breath, breath - .55, r) * smoothstep(0., .1, -d);
    // drops that run down and wipe a trail
    float wiped = 0., wet = 0.;
    for (int k = 0; k < 2; k++) {
      float z = k == 0 ? .11 : .17, c = floor(s.x / z), a = random(vec2(c, seed + float(k) * 9.));
      if (a > .8) {
        float x = (fract(s.x / z) - .5) * z + .012 * sin(s.y * 13. + a * 40.), len = B.y * 2.4;
        float y = B.y + .2 - mod(t * (.02 + .03 * a) + a * 7., len), g = s.y - y, wide = .0055 + .005 * a;
        wiped += smoothstep(wide, wide * .35, abs(x)) * step(0., g) * exp(-g * 1.5);
        wet += smoothstep(wide * 1.8, wide * .9, length(vec2(x, g * .75)));
      }
    }
    float grain = .93 + .07 * noise(s * 160.);
    vec3 v = normalize(w - cameraPosition);
    vec3 c = white * (.9 + .14 * n) * grain * (1. + .05 * s.y);
    float alpha = mist * (.86 + .1 * n);
    c = mix(c, mirrored(reflect(v, vec3(0., 0., 1.))), .05);
    c += (.05 * min(1., wiped) + .12 * min(1., wet)) * mist;
    float rim = 1. - smoothstep(.0, .014, -d);
    c = mix(c, hi * .5 + .55, rim);
    alpha = max(alpha, rim * .75);
    alpha = max(alpha, .05 + .1 * pow(clamp(1. - abs(s.x * .5 + s.y - .2) * 1.6, 0., 1.), 2.));
    gl_FragColor = vec4(c, alpha * near);
    #include <colorspace_fragment>
  }`;

export function furnish(part) {
  const width = SIZE.w + (tallScreen ? 0.12 : 0.22);
  const height = SIZE.h + (tallScreen ? 0.2 : 0.22);
  const geometry = new THREE.PlaneGeometry(width, height);
  const white = { value: new THREE.Color() };
  const day = new THREE.Color("#fff4f8");
  const night = new THREE.Color("#dccbd6");
  const panes = part.stops.map((stop, i) => {
    const pane = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          t: sea.t,
          hi: sea.hi,
          lo: sea.lo,
          white,
          breath: { value: 0 },
          seed: { value: i * 3.7 },
          near: { value: 1 },
        },
        vertexShader,
        fragmentShader: fragmentShader(width, height),
      })
    );
    pane.renderOrder = 1;
    pane.frustumCulled = false;
    pane.quaternion.copy(stop.turn);
    pane.position.copy(stop.at).addScaledVector(stop.face, -0.02);
    part.space.add(pane);
    return pane;
  });

  return {
    ink: "#2b0f1c",
    update(at, { eye }) {
      white.value.copy(sea.hi.value).lerp(isDark ? night : day, isDark ? 0.84 : 0.8);
      let breaking = 0;
      panes.forEach((pane, i) => {
        const ahead = i - at;
        pane.visible = ahead > -0.9 && ahead < 2.2;
        if (!pane.visible) return;
        const { breath, near } = pane.material.uniforms;
        const here = Math.abs(ahead) < 0.5 ? 1 : 0;
        breath.value =
          2.4 * (still ? here : (1 - smooth(0.02, 0.85, ahead)) * (1 - smooth(0.05, 0.45, -ahead)));
        const distance = eye.position.distanceTo(pane.position);
        near.value = smooth(0.12, 0.6, distance);
        if (ahead < 0) breaking = Math.max(breaking, Math.exp(-((distance / 0.7) ** 2)));
      });
      return breaking;
    },
  };
}
