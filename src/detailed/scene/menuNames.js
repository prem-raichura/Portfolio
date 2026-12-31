// The names in the menu. They are drawn into the picture, because their colour can change in the middle of
// a letter: white where dark glass hangs behind it, dark where the light wall shows. The buttons keep the
// same names as unseen page text, for the mouse and for screen readers.
import * as THREE from "three";

const PAD = 14; // empty pixels around the letters
const BOLDER = 0.035; // how much every stroke grows, as a part of the letter size

// The colour of letters on both sides, the finished page behind them, and its size in drawn pixels
const shared = {
  picture: { value: null },
  size: { value: new THREE.Vector2(1, 1) },
  reach: { value: 1 },
  light: { value: new THREE.Color() },
  dark: { value: new THREE.Color() },
  limit: { value: 0.17 }, // darker than this counts as dark
  usual: { value: 0 }, // 1 when the letters are light in this place
  plate: { value: 0 }, // 1 when every name lies on a small plate of its own
};

const shape = new THREE.PlaneGeometry(1, 1);

// onPlate false: a name that never gets a plate (see fitNames)
export function createName({ onPlate = true } = {}) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...shared,
      plate: onPlate ? shared.plate : { value: 0 },
      letters: { value: null },
      seen: { value: 0 },
      strength: { value: 1 },
      line: { value: 0 },
      box: { value: new THREE.Vector3() },
    },
    vertexShader: `
      varying vec2 v;
      void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    // Many points around the pixel vote whether it is dark there. The edge of the glass stays sharp, and
    // a thin shine on the glass is outvoted.
    fragmentShader: `
      uniform sampler2D letters, picture;
      uniform vec2 size;
      uniform vec3 light, dark, box;
      uniform float reach, limit, usual, plate, seen, strength, line;
      varying vec2 v;
      void main() {
        vec2 drawn = texture2D(letters, v).rg;
        float letter = max(drawn.r, drawn.g * line);
        // box: width and height of the picture of the name, and half the height of its plate
        vec2 away = abs(v - .5) * box.xy - vec2(box.x * .5 - 2. - box.z, 0.);
        float back = plate * (1. - smoothstep(-1., .5, length(max(away, 0.)) - box.z));
        if (max(letter, back) * seen < .004) discard;
        float votes = 0.;
        for (int i = 0; i < 32; i++) {
          float a = float(i) * 2.39996;
          vec2 p = gl_FragCoord.xy + vec2(cos(a), sin(a)) * reach * sqrt((float(i) + .5) / 32.);
          vec3 c = sRGBTransferEOTF(texture2D(picture, p / size)).rgb;
          votes += 1. - smoothstep(limit - .015, limit + .015, dot(c, vec3(.2126, .7152, .0722)));
        }
        float isLight = mix(smoothstep(.42, .58, votes / 32.), usual, plate);
        // the part in the other colour is always at full strength
        letter *= mix(strength, 1., abs(isLight - usual));
        float alpha = max(letter, back);
        vec3 behind = mix(light, dark, isLight);
        vec3 ink = mix(dark, light, isLight);
        gl_FragColor = vec4(plate > .5 ? mix(behind, ink, letter) : ink, alpha * seen);
      }`,
  });
  const mesh = new THREE.Mesh(shape, material);
  mesh.renderOrder = 10;
  mesh.frustumCulled = false;
  return mesh;
}

// picture: a texture of the finished page. ratio: drawn pixels for every pixel of the page.
// onPlates: every name gets a plate, because it shows over the words of the page
export function fitNames(picture, ratio, onPlates) {
  shared.picture.value = picture;
  shared.size.value.set(picture.image.width, picture.image.height);
  shared.reach.value = 4.5 * ratio;
  shared.plate.value = onPlates ? 1 : 0;
}

// The colours are written to the screen as they are.
const asWritten = (colour, value) => colour.setStyle(value, THREE.LinearSRGBColorSpace);

// isLight: the letters are light in this place, and only dark over something bright.
// They only change where they would be hard to read, so no word gets patchy on half-bright glass.
export function inkNames({ light, dark, isLight }) {
  asWritten(shared.light.value, light);
  asWritten(shared.dark.value, dark);
  shared.limit.value = isLight ? 0.3 : 0.17;
  shared.usual.value = isLight ? 1 : 0;
}

// Paints the text of the page element: the letters in red, and in green a line under them that leaves out
// letters reaching down. Gives back the width of the text.
export function paintName(mesh, element, ratio) {
  const { width } = element.getBoundingClientRect();
  const { fontSize, fontFamily } = getComputedStyle(element);
  const px = parseFloat(fontSize);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((width + PAD * 2) * ratio);
  canvas.height = Math.ceil((px * 1.9 + PAD * 2) * ratio);
  const pen = canvas.getContext("2d");
  pen.scale(ratio, ratio);
  pen.font = `400 ${px}px ${fontFamily}`;
  const { fontBoundingBoxAscent: above, fontBoundingBoxDescent: below } = pen.measureText(element.textContent);
  const height = canvas.height / ratio;
  const base = Math.round((height / 2 + (above - below) / 2) * ratio) / ratio;
  pen.fillStyle = "#0f0";
  pen.fillRect(PAD, base + px * 0.26, width, Math.max(1, px / 18));
  pen.globalCompositeOperation = "destination-out";
  pen.lineWidth = px * 0.2;
  pen.strokeText(element.textContent, PAD, base);
  pen.globalCompositeOperation = "source-over";
  pen.fillStyle = "#f00";
  pen.fillText(element.textContent, PAD, base);
  pen.strokeStyle = "#f00";
  pen.lineJoin = "round";
  pen.lineWidth = px * BOLDER;
  pen.strokeText(element.textContent, PAD, base);
  pen.globalCompositeOperation = "destination-over";
  pen.fillStyle = "#000";
  pen.fillRect(0, 0, width + PAD * 2 + 1, height + 1);

  const { letters, box } = mesh.material.uniforms;
  box.value.set(canvas.width / ratio, height, px * 0.9);
  letters.value?.dispose();
  letters.value = new THREE.CanvasTexture(canvas);
  letters.value.generateMipmaps = false;
  letters.value.minFilter = THREE.LinearFilter;
  mesh.scale.set(canvas.width / ratio, height, 1);
  return width;
}

// left: where the first letter starts, middle: of the line. Both in pixels from the top left of the page
// seen: 0 to 1 while it appears, strength: 1 for the name that is pressed or read, less for the others
export function placeName(mesh, { left, middle, pageHeight, ratio, seen, strength, line }) {
  const { x: width, y: height } = mesh.scale;
  const snap = (value) => Math.round(value * ratio) / ratio; // on whole drawn pixels letters stay sharp
  mesh.position.set(snap(left - PAD) + width / 2, pageHeight - snap(middle - height / 2) - height / 2, 60);
  mesh.visible = seen > 0.004;
  const { uniforms } = mesh.material;
  uniforms.seen.value = seen;
  uniforms.strength.value = strength;
  uniforms.line.value = line;
}
