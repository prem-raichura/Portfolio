// The way into the glass. First the piece itself shows the liquid behind its surface, bent by its
// shape; then the view flies through that surface and the liquid fills the page.
import * as THREE from "three";
import { eye, inside, seconds } from "./liquid.js";
import { receivers } from "./light.js";
import { camera, renderer } from "./stage.js";

const pixels = new THREE.Vector2();

// What the eye sees inside, as a picture
export const insideView = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });

const door = new THREE.Mesh(
  new THREE.BufferGeometry(),
  new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { picture: { value: insideView.texture }, size: { value: pixels }, open: { value: 0 } },
    vertexShader: `
      varying vec3 n, e;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        n = normalMatrix * normal;
        e = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform sampler2D picture;
      uniform vec2 size;
      uniform float open;
      varying vec3 n, e;
      void main() {
        vec3 a = normalize(n), b = normalize(e);
        float r = 1. - clamp(dot(a, b), 0., 1.), k = smoothstep(.03, .75, r);
        vec2 v = gl_FragCoord.xy / size, o = -a.xy * k * .22;
        vec3 c = vec3(texture2D(picture, v + o * .9).r, texture2D(picture, v + o).g, texture2D(picture, v + o * 1.1).b);
        c += pow(r, 3.) * .55 * smoothstep(-.2, .9, dot(a.xy, vec2(-.5, .8)));
        gl_FragColor = vec4(c, open);
        #include <colorspace_fragment>
      }`,
  })
);
door.renderOrder = 9;
door.frustumCulled = false;
door.visible = false;
receivers.add(door);

const page = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: true,
    uniforms: {
      picture: { value: insideView.texture },
      alpha: { value: 1 },
      wave: { value: 0 },
      aspect: { value: 1 },
      t: seconds,
    },
    vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `
      uniform sampler2D picture;
      uniform float alpha, wave, aspect, t;
      varying vec2 v;
      void main() {
        vec2 d = (v - .5) * vec2(aspect, 1.);
        float l = length(d);
        vec2 n = d / (l + 1e-4) / vec2(aspect, 1.);
        vec2 o = n * (sin(l * 26. - t * 7.) * .014 * smoothstep(0., .25, l) - l * l * .16) * wave;
        vec3 c = vec3(texture2D(picture, v + o * .86).r, texture2D(picture, v + o).g, texture2D(picture, v + o * 1.14).b);
        gl_FragColor = vec4(c + wave * .05 * smoothstep(.1, .8, l), alpha);
        #include <colorspace_fragment>
      }`,
  })
);
page.frustumCulled = false;
const pageScene = new THREE.Scene().add(page);
const pageCamera = new THREE.Camera();

export function fitThreshold() {
  renderer.getDrawingBufferSize(pixels);
  insideView.setSize(pixels.x, pixels.y);
  page.material.uniforms.aspect.value = camera.aspect;
  return pixels;
}

// Puts the liquid behind the surface of this piece. open: 0 not at all, 1 completely
export function openDoor(piece, open) {
  door.visible = open > 0.001;
  if (!door.visible) return;
  if (door.parent !== piece.mesh) {
    piece.mesh.add(door);
    door.geometry = piece.mesh.geometry;
  }
  door.material.uniforms.open.value = open;
}

export function closeDoor() {
  door.visible = false;
}

export function drawInsideView() {
  renderer.setRenderTarget(insideView);
  renderer.render(inside, eye);
  renderer.setRenderTarget(null);
}

// The liquid fills the page. alpha: how much, wave: a ripple when the eye breaks through a surface
export function drawPage(alpha, wave) {
  if (alpha >= 0.999 && wave <= 0.004) {
    renderer.render(inside, eye);
    return;
  }
  page.material.uniforms.alpha.value = alpha;
  page.material.uniforms.wave.value = wave;
  const { autoClear } = renderer;
  renderer.autoClear = false;
  renderer.render(pageScene, pageCamera);
  renderer.autoClear = autoClear;
}
