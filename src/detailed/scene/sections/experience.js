// Experience in layers of liquid: every role is a layer, and the deeper it lies, the earlier it was.
// The view sinks through a real water surface from one to the next.
import * as THREE from "three";
import { mixTone, sea } from "../liquid.js";
import { tallScreen } from "../stage.js";

export function place(entry, i) {
  const side = i % 2 ? -1 : 1;
  return {
    at: new THREE.Vector3(side * (tallScreen ? 0.1 : 0.7), -i * 3.7, -i * 5.4),
    yaw: -side * 0.12 * (tallScreen ? 0.5 : 1),
    pitch: -0.02,
  };
}

const vertexShader = `
  varying vec3 w;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.);
    w = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }`;
// A: the layer above the surface, B: the one below it
const fragmentShader = `
  uniform vec3 hiA, loA, hiB, loB;
  uniform float t, stir, deep;
  varying vec3 w;
  float body;
  vec3 liquid(vec3 lo, vec3 hi, float y) { return mix(lo, hi, smoothstep(.1, .9, y * .5 + .5 + .1 * (body - .5) - deep * .16)); }
  void main() {
    vec3 way = w - cameraPosition;
    float far = length(way);
    vec3 v = way / far;
    body = .5 + .5 * sin(v.x * 3. + sin(v.y * 4. + t * .12) * 1.2 + cameraPosition.z * .05 + t * .07);
    bool above = cameraPosition.y > w.y;
    vec2 p = w.xz;
    float soft = 1. / (1. + far * .12);
    vec2 g = .085 * vec2(cos(p.x * 1.3 + p.y * .7 + t * .6), cos(p.y * 1.7 - p.x * .6 - t * .5))
      + .05 * vec2(cos(p.x * 3.9 - p.y * 2. + t * 1.1), cos(p.y * 4.7 + p.x * 1.6 + t * .9))
      + .026 * vec2(cos(p.x * 9. + p.y * 5. - t * 1.7), cos(p.y * 11. - p.x * 4. + t * 1.5));
    g *= soft * (1. + stir * 1.6);
    vec3 n = normalize(vec3(-g.x, 1., -g.y));
    if (!above) n = -n;
    float c = clamp(-dot(v, n), 0., 1.), f = pow(1. - c, 2.6);
    vec3 R = reflect(v, n), k;
    if (above) {
      float net = smoothstep(.2, 1., sin(p.x * 2.2 + sin(p.y * 1.8 + t * .4) * 1.5) * .5 + .5);
      vec3 under = mix(loB, hiB, .42 + .35 * net * soft);
      k = mix(under, liquid(loA, hiA, abs(R.y)), f * .75);
      k += hiA * pow(max(dot(R, normalize(vec3(-.35, .5, -.75))), 0.), 90.) * .7;
    } else {
      vec3 through = liquid(loA, hiA, .75);
      k = mix(through, liquid(loB, hiB, -abs(R.y)) * 1.06, smoothstep(.0, .55, f));
      k += hiB * pow(max(dot(R, normalize(vec3(.2, -.4, -.85))), 0.), 26.) * .55;
      float net = sin(p.x * 3.1 + sin(p.y * 2.3 + t * .7) * 1.8) * sin(p.y * 2.7 + sin(p.x * 1.9 - t * .6) * 1.7);
      k += hiB * smoothstep(.75, 1., net) * .5 * soft * c;
    }
    vec3 air = above ? liquid(loA, hiA, v.y) : liquid(loB, hiB, v.y);
    gl_FragColor = vec4(mix(k, air, smoothstep(9., 46., far)), 1.);
    #include <colorspace_fragment>
  }`;

export function furnish(part) {
  const last = Math.max(1, part.stops.length - 1);
  const layers = part.stops.map((_, i) => ({
    hi: new THREE.Color(),
    lo: new THREE.Color(),
    deep: (i / last) * 0.9,
    lift: 1.16 - (0.36 * i) / last,
  }));
  const levels = part.stops.slice(1).map((_, i) => part.stops[i].at.y - (tallScreen ? 1.5 : 1.32));
  const lakes = levels.map((y, i) => {
    const lake = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: {
          t: sea.t,
          deep: sea.deep,
          hiA: { value: layers[i].hi },
          loA: { value: layers[i].lo },
          hiB: { value: layers[i + 1].hi },
          loB: { value: layers[i + 1].lo },
          stir: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      })
    );
    lake.position.y = y;
    lake.renderOrder = -4;
    lake.frustumCulled = false;
    part.space.add(lake);
    return lake;
  });

  return {
    hasStrand: true,
    // the colour of the layer the eye is in, as [depth, light]
    tone(eye) {
      const below = levels.findIndex((y) => eye.position.y >= y);
      const { deep, lift } = layers[below < 0 ? levels.length : below];
      return [deep, lift];
    },
    update(at, { busy, eye }) {
      for (const { deep, lift, hi, lo } of layers) mixTone(part.k, deep, lift, hi, lo);
      let breaking = 0;
      lakes.forEach((lake, i) => {
        lake.position.x = eye.position.x;
        lake.position.z = eye.position.z;
        const distance = Math.abs(eye.position.y - levels[i]);
        lake.material.uniforms.stir.value = Math.exp(-distance * distance * 1.2) * busy;
        lake.visible = distance < 9;
        breaking = Math.max(breaking, Math.exp(-((distance / 0.3) ** 2)) * 0.9);
      });
      return breaking;
    },
  };
}
