// The gallery wall and everything painted on it. The wall is lit by hand: its light has passed
// through the glass tree first (see light.js), so shadows are coloured and the window lies across it.
import * as THREE from "three";
import { content } from "../content.js";
import { layout } from "./layout.js";
import { scene, tallScreen } from "./stage.js";

export const FONT = "Libre Caslon Display";
export const WALL_Z = -1.7;

// Without the font, for example on a bad connection, the name is painted in the next best one.
await document.fonts.load(`400 100px "${FONT}"`, content.name).catch(() => {});

// The light on the wall, shared by every painted surface. light.js sets it for each frame.
export const wallLight = {
  beam: { value: null }, // the sun after the glass, as a picture
  toBeam: { value: new THREE.Matrix4() }, // from a place in the room to a place in that picture
  sun: { value: new THREE.Color() },
  air: { value: new THREE.Color() },
  lamp: { value: 0 }, // 1: the round light of the lamp at night
  window: { value: 0 }, // 1: the window's frame throws its shadow
};

// Paint on the wall in the colours of a picture. tint colours it, alpha fades it. visibleTo and edge
// show it only up to a place on the wall, for words that are still being written.
// grain 1: a bare wall, seen from so close that its plaster shows.
export function paintMaterial(map, alpha) {
  const solid = alpha === 1;
  return new THREE.ShaderMaterial({
    depthWrite: solid,
    blending: solid ? THREE.NormalBlending : THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    uniforms: {
      ...wallLight,
      map: { value: map },
      tint: { value: new THREE.Color() },
      alpha: { value: alpha },
      cut: { value: 1 },
      visibleTo: { value: 1e5 },
      edge: { value: new THREE.Vector2(0.22, 0.06) },
      grain: { value: 0 },
    },
    vertexShader: `
      uniform mat4 toBeam;
      varying vec2 v;
      varying vec3 b;
      varying float x;
      void main() {
        v = uv;
        vec4 w = modelMatrix * vec4(position, 1.);
        x = w.x;
        b = (toBeam * w).xyz * .5 + .5;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform sampler2D map, beam;
      uniform vec3 tint, sun, air;
      uniform float alpha, lamp, window, cut, visibleTo, grain;
      uniform vec2 edge;
      varying vec2 v;
      varying vec3 b;
      varying float x;
      float random(vec2 p) {
        p = fract(p * vec2(.1031, .103));
        p += dot(p, p.yx + 33.33);
        return fract((p.x + p.y) * p.x);
      }
      float rough(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3. - 2. * f);
        return mix(mix(random(i), random(i + vec2(1., 0.)), f.x),
          mix(random(i + vec2(0., 1.)), random(i + 1.), f.x), f.y);
      }
      float bar(float x, float at, float w, float s) { return 1. - smoothstep(w, w + s, abs(x - at)); }
      float inside(float x, float w, float s) { return 1. - smoothstep(w, w + s, abs(x)); }
      void main() {
        vec4 paint = texture2D(map, vec2(v.x, v.y * cut));
        paint.a *= 1. - smoothstep(visibleTo - edge.x, visibleTo + edge.y, x);
        vec3 light = texture2D(beam, b.xy).rgb;
        vec2 q = b.xy - .5;
        float pool = mix(1., 1. - .8 * smoothstep(.12, .46, length(q * vec2(1., 1.15) - vec2(.0, -.03))), lamp);
        float s = .014, frame = inside(q.x - .03, .27, s) * inside(q.y + .02, .25, s);
        frame *= 1. - max(max(bar(q.x, -.06, .007, s), bar(q.x, .12, .007, s)),
          max(bar(q.y, .09, .006, s), bar(q.y, -.10, .006, s)));
        pool *= mix(1., frame, window);
        float plaster = 1.;
        if (grain > 0.) {
          light = mix(vec3(1.), light, 1. - .42 * grain);
          vec2 w = v * vec2(24., 12.) * 46., o = vec2(-.35, .4);
          float here = rough(w) * .6 + rough(w * 2.7) * .4;
          float beside = rough(w + o) * .6 + rough(w * 2.7 + o) * .4;
          plaster = 1. + ((here - beside) * .13 + (random(gl_FragCoord.xy) - .5) * .012) * grain;
        }
        gl_FragColor = vec4(tint * paint.rgb * plaster * (air + sun * light * pool), paint.a * alpha);
        #include <colorspace_fragment>
      }`,
  });
}

export function paintTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function newCanvas(width, height) {
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width, height });
  return canvas;
}

// The wall is a little lighter towards the window.
export const wall = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), paintMaterial(wallTexture(), 1));
wall.position.z = WALL_Z;
wall.renderOrder = -2;
scene.add(wall);

function wallTexture() {
  const canvas = newCanvas(1024, 512);
  const pen = canvas.getContext("2d");
  const shade = pen.createRadialGradient(330, 130, 40, 420, 220, 620);
  shade.addColorStop(0, "#ffffff");
  shade.addColorStop(0.55, "#eeeeee");
  shade.addColorStop(1, "#d2d2d2");
  pen.fillStyle = shade;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  return paintTexture(canvas);
}

// The name, painted as wide as its picture; phones get one line for each word.
export const paintedName = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paintMaterial(null, 0.93));
paintedName.position.z = WALL_Z + 0.01;
paintedName.renderOrder = -1;
scene.add(paintedName);

// Where every letter of it stands, for the way back to the front page. x and y: from 0 to 1 over the
// painted picture, at the left of the letter and on its baseline. size: as a part of the picture's width
export const nameLetters = [];

const nameRatio = paintName(tallScreen ? content.name.split(" ") : [content.name]);

function paintName(lines) {
  const size = 4096;
  const canvas = newCanvas(size, size);
  const pen = canvas.getContext("2d");
  pen.font = `400 100px "${FONT}", Georgia, serif`;
  const widest = Math.max(...lines.map((line) => pen.measureText(line).width));
  const px = (100 * 4030) / widest;
  const lineHeight = px * 0.88;
  pen.font = `400 ${px}px "${FONT}", Georgia, serif`;
  pen.fillStyle = "#ffffff";
  const height = (i) => px * 0.05 + (lines.length - 1 - i) * lineHeight; // of a line over the lower edge
  lines.forEach((line, i) => pen.fillText(line, 12, size - height(i)));
  const capitals = pen.measureText("Ph").actualBoundingBoxAscent;
  const ratio = Math.ceil(capitals + lineHeight * (lines.length - 1) + px * 0.06) / size;
  paintedName.material.uniforms.map.value = paintTexture(canvas);
  paintedName.material.uniforms.cut.value = ratio;
  lines.forEach((line, i) => {
    const y = height(i) / (ratio * size);
    if (i) nameLetters.push({ letter: " ", x: 0, y, size: 0 }); // where the name was broken into lines
    [...line].forEach((letter, j, all) => {
      const x = (12 + pen.measureText(all.slice(0, j).join("")).width) / size;
      nameLetters.push({ letter, x, y, size: px / size });
    });
  });
  return ratio;
}

// Puts the name low on the left. distance: from the camera to the wall
export function placeName(distance, aspect) {
  const viewHeight = 2 * Math.tan(Math.PI / 12) * distance;
  const viewWidth = viewHeight * aspect;
  const width = viewWidth * (tallScreen ? 0.7 : 0.56);
  const height = width * nameRatio;
  paintedName.scale.set(width, height, 1);
  paintedName.position.x = -viewWidth * 0.45 + width / 2;
  // On a short phone it stands higher, so the two lines of .start fit between it and the menu.
  const room = 0.5 - (Math.min(104, layout.height * 0.138) + 64) / layout.height;
  paintedName.position.y = -viewHeight * (tallScreen ? Math.min(0.3, room) : 0.325) + height / 2;
}
