// The light in the room follows the sun over Gandhinagar: soft noon, golden evening, blue dusk, and a
// lamp at night. It passes through the glass tree before it reaches the wall, so shadows are coloured.
import * as THREE from "three";
import { lightGlass } from "./glass.js";
import { clamp, ease, follow, lerp } from "./motion.js";
import { casters, renderer, scene } from "./stage.js";
import { sunAt, todayAt } from "./sun.js";
import { wireMaterial } from "./tree.js";
import { paintedName, wall, wallLight } from "./wall.js";

const colour = (hex) => new THREE.Color(hex);

const SUN = { noon: colour("#fff8ee"), gold: colour("#ffc27c"), lamp: colour("#ffe6c4") };
const AIR = {
  noon: colour("#f2f7f8"),
  gold: colour("#c9d4e4"),
  dusk: colour("#7f96c9"),
  lamp: colour("#dbe3ea"),
};
const ROOMS = {
  light: { wall: "#e3e9e6", ink: "#1c2321", wire: "#55292a" },
  dark: { wall: "#2c3734", ink: "#eef2ef", wire: "#a8686a" },
};
const LAMP_PLACE = new THREE.Vector3(-2.6, 6.4, 9);

const hemisphere = new THREE.HemisphereLight("#ffffff", "#cfd6d2", 1.7);
const sunLamp = new THREE.DirectionalLight("#fffaf2", 2.9);
scene.add(hemisphere, sunLamp);

// The light right now. It glides towards the light of the hour.
const light = {
  from: new THREE.Vector3(-5, 7, 9),
  sun: new THREE.Color(),
  air: new THREE.Color(),
  blur: 1.7, // how soft the shadows are
  lamp: 0,
  window: 0,
};

// The hour alone decides whether the room is dark.
export let isDark = null;

// 1 takes the shadow of the window away, so words on the wall are easier to read
export const softenWindow = { value: 0 };

// Things that catch light but throw no shadow, such as words on the wall
export const receivers = new Set();

// While building the page: /detailed?at=21 shows the light at 21:00.
const chosenHour = import.meta.env.DEV && new URLSearchParams(location.search).get("at");
const now = () => (chosenHour ? todayAt(Number(chosenHour)) : Date.now());

function lightOfTheHour() {
  const { height, hourAngle } = sunAt(now());
  const day = ease(-3, 5, height);
  const gold = 1 - ease(5, 34, height);
  const lamp = 1 - ease(-8, -1, height);
  const dusk = clamp(1 - day - lamp * 0.8);
  const rise = Math.sin(Math.max(0, height) * THREE.MathUtils.DEG2RAD);
  return {
    from: new THREE.Vector3(9.2 * Math.sin(hourAngle), lerp(3.6, 9, rise), 8.6).lerp(LAMP_PLACE, lamp),
    sun: SUN.noon
      .clone()
      .lerp(SUN.gold, Math.pow(gold, 1.4))
      .multiplyScalar(day * lerp(0.62, 0.82, gold))
      .add(SUN.lamp.clone().multiplyScalar(lamp * 0.95)),
    air: AIR.noon
      .clone()
      .lerp(AIR.gold, gold)
      .multiplyScalar(lerp(0.45, 0.34, gold) * day)
      .add(AIR.dusk.clone().multiplyScalar(0.52 * dusk))
      .add(AIR.lamp.clone().multiplyScalar(0.24 * lamp)),
    blur: lerp(lerp(1.7, 1, gold), 0.75, lamp),
    lamp,
    window: ease(1, 8, height) * (1 - ease(44, 64, height)),
    dark: height < -3,
  };
}

const wanted = new THREE.Color();

function glideTo(goal, k) {
  light.from.lerp(goal.from, k);
  light.sun.lerp(goal.sun, k);
  light.air.lerp(goal.air, k);
  for (const name of ["blur", "lamp", "window"]) light[name] = lerp(light[name], goal[name], k);

  wallLight.sun.value.copy(light.sun);
  wallLight.air.value.copy(light.air);
  wallLight.lamp.value = light.lamp;
  wallLight.window.value = light.window * (1 - softenWindow.value);
  sunLamp.position.copy(light.from);
  sunLamp.color.copy(light.sun);
  hemisphere.color.copy(light.air);
  lightGlass((light.air.g + light.sun.g) / 1.05, light.lamp);

  const name = goal.dark ? "dark" : "light";
  const room = ROOMS[name];
  wall.material.uniforms.tint.value.lerp(wanted.set(room.wall), k);
  paintedName.material.uniforms.tint.value.lerp(wanted.set(room.ink), k);
  wireMaterial.color.lerp(wanted.set(room.wire), k);
  if (isDark === goal.dark) return;
  isDark = goal.dark;
  const { style, dataset } = document.documentElement;
  style.setProperty("--bg", room.wall);
  style.setProperty("--ink", room.ink);
  dataset.room = name;
}
glideTo(lightOfTheHour(), 1);

export const updateLight = (dt) => glideTo(lightOfTheHour(), follow(5, dt));

// ---- Shadows. The tree is drawn once more as the light sees it: wires block the light, glass colours
// it and gathers it near its rim. That picture, blurred, is what lights the wall.
const target = () => new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType });
const beam = target();
const blurred = target();
wallLight.beam.value = beam.texture;

const beamCamera = new THREE.OrthographicCamera(-6.5, 6.5, 6.5, -6.5, 1, 30);
const white = new THREE.Color(1, 1, 1);
const blocking = new THREE.MeshBasicMaterial({ color: 0 });
const colouring = new WeakMap(); // glass material: the material that colours the light

function shadowMaterial(material) {
  if (!material.attenuationColor) return blocking;
  if (!colouring.has(material)) {
    colouring.set(
      material,
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.ZeroFactor,
        blendDst: THREE.SrcColorFactor,
        uniforms: { tint: { value: material.attenuationColor } },
        vertexShader: `
          varying float k;
          void main() {
            k = abs(normal.z);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }`,
        fragmentShader: `
          uniform vec3 tint;
          varying float k;
          void main() {
            float edge = smoothstep(.15, .8, k), bright = exp(-pow((k - .82) / .09, 2.));
            gl_FragColor = vec4(tint * mix(.22, .92, edge) + tint * bright * .75, 1.);
          }`,
      })
    );
  }
  return colouring.get(material);
}

const blurPass = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({
    depthTest: false,
    uniforms: { picture: { value: null }, reach: { value: new THREE.Vector2() } },
    vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `
      uniform sampler2D picture;
      uniform vec2 reach;
      varying vec2 v;
      void main() {
        vec4 c = vec4(0.);
        float sum = 0.;
        for (int i = -10; i <= 10; i++) {
          float x = float(i) / 10., k = exp(-x * x * 3.2);
          c += texture2D(picture, v + reach * x) * k;
          sum += k;
        }
        gl_FragColor = c / sum;
      }`,
  })
);
blurPass.frustumCulled = false;
const blurScene = new THREE.Scene().add(blurPass);
const blurCamera = new THREE.Camera();

function blur(from, to, x, y) {
  blurPass.material.uniforms.picture.value = from.texture;
  blurPass.material.uniforms.reach.value.set(x, y);
  renderer.setRenderTarget(to);
  renderer.render(blurScene, blurCamera);
}

export function castShadows() {
  beamCamera.position.copy(light.from).setLength(14);
  beamCamera.lookAt(0, 0, 0);
  beamCamera.position.x += 0.7;
  beamCamera.position.y -= 0.2;
  beamCamera.updateMatrixWorld();
  wallLight.toBeam.value.multiplyMatrices(beamCamera.projectionMatrix, beamCamera.matrixWorldInverse);

  const hidden = [wall, paintedName, ...receivers].filter((object) => object.visible);
  for (const object of hidden) object.visible = false;
  const dressed = [];
  casters.traverse((object) => {
    if (!object.isMesh || !object.visible) return;
    dressed.push([object, object.material]);
    object.material = shadowMaterial(object.material);
  });
  const { background, environment } = scene;
  scene.background = white;
  scene.environment = null;
  renderer.setRenderTarget(beam);
  renderer.render(scene, beamCamera);
  Object.assign(scene, { background, environment });
  for (const [object, material] of dressed) object.material = material;
  for (const object of hidden) object.visible = true;

  const reach = light.blur / 130;
  for (const part of [1, 0.45]) {
    blur(beam, blurred, reach * part, 0);
    blur(blurred, beam, 0, reach * part);
  }
  renderer.setRenderTarget(null);
}
