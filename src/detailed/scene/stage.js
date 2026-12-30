// The picture itself: canvas, camera, and the scene with the glass tree.
import * as THREE from "three";
import { layout, measure } from "./layout.js";

export const canvas = document.createElement("canvas");
canvas.setAttribute("aria-hidden", "true");
document.body.prepend(canvas);

// Phones and upright tablets get a layout of their own. scene.css uses the same limits.
export const isNarrow = () => matchMedia("(max-width: 759px), (max-aspect-ratio: 4/5)").matches;
export const tallScreen = isNarrow();

// Clear glass reads the picture behind it once per colour. The soft filter reads it eight times,
// which is only worth it for frosted glass.
THREE.ShaderChunk.transmission_pars_fragment = THREE.ShaderChunk.transmission_pars_fragment.replace(
  "return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );",
  `if ( lod < 1. ) return textureLod( transmissionSamplerMap, fragCoord.xy, lod );
    return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );`
);

export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
// Asking for shader errors makes the page wait for the graphics card, so only while developing.
renderer.debug.checkShaderErrors = import.meta.env.DEV;
renderer.transmissionResolutionScale = 0.6;

export const scene = new THREE.Scene();
scene.background = new THREE.Color("#ffffff");
scene.environment = studio();

export const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

// Everything in this group throws a shadow on the wall.
export const casters = new THREE.Group();
scene.add(casters);

// Drawn pixels for every pixel of the page. The levels are for sharpness.js, from full to least.
const SHARPNESS = [1, 0.76, 0.58, 0.45];
const MOST_PIXELS = 9e6; // more than this only costs time, even on a very large screen
export const sharpnessLevels = SHARPNESS.length;
let sharpness = SHARPNESS[0];

function fitPixels() {
  const most = Math.sqrt(MOST_PIXELS / (layout.width * layout.full));
  const full = Math.min(devicePixelRatio, isNarrow() ? 1.5 : 2, most);
  renderer.setPixelRatio(Math.max(full * sharpness, Math.min(full, 0.75)));
}

export function setSharpness(level) {
  sharpness = SHARPNESS[level];
  fitPixels();
}

export function fitCanvas() {
  measure(canvas);
  fitPixels();
  renderer.setSize(layout.width, layout.full, false);
  fitCamera(camera);
}

// The camera sees the layout, and below it the strip that shows when the address bar is away.
export function fitCamera(anyCamera) {
  const { width, height, full } = layout;
  anyCamera.aspect = width / height;
  if (full > height) anyCamera.setViewOffset(width, height, 0, 0, width, full);
  else anyCamera.clearViewOffset();
  anyCamera.updateProjectionMatrix();
}

// A small photo studio that only the glass sees, so it has lamps and dark corners to reflect
function studio() {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#3a3f3e");
  const panels = [
    // colour, brightness, width, height, position
    ["#ffffff", 7, 5, 7, [-7, 5, 5]],
    ["#fff4e2", 3, 1.4, 9, [8, 1, 4]],
    ["#ffffff", 1.6, 14, 3, [0, 9, 1]],
    ["#20242a", 1, 16, 5, [0, -8, 0]],
    ["#14181a", 1, 5, 9, [0, 0, 9]],
    ["#ffffff", 2.2, 1.1, 8, [-3.4, 0, 8.4]],
    ["#e8f0f2", 1.2, 0.8, 8, [4.2, 0, 8]],
  ];
  for (const [colour, brightness, width, height, position] of panels) {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(colour).multiplyScalar(brightness),
        side: THREE.DoubleSide,
      })
    );
    panel.position.set(...position);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  return new THREE.PMREMGenerator(renderer).fromScene(room, 0.03).texture;
}
