// The pictures of Certificates and the gallery. They have to be here before the scene is built, because
// the shape of a picture decides how it is laid out.
import * as THREE from "three";
import { content } from "../content.js";
import { loadPicture } from "../downloads.js";
import { renderer } from "./stage.js";

// Gives a picture its map and shape (width divided by height). One that failed stays without them.
async function prepare(picture) {
  const image = await loadPicture(picture.url);
  const map = new THREE.Texture(image);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.needsUpdate = true;
  renderer.initTexture(map);
  picture.map = map;
  picture.shape = image.width / image.height;
}

export function loadPictures() {
  const pictures = content.sections.flatMap(({ entries }) => entries.flatMap((entry) => entry.pictures));
  return Promise.allSettled(pictures.map(prepare));
}
