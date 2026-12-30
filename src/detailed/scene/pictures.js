// Loads the pictures of Certificates and the gallery. This happens before the scene is built, because
// the shape of a picture decides how it is laid out.
import * as THREE from "three";
import { content } from "../content.js";
import { renderer } from "./stage.js";

const LONGEST_WAIT = 6000;
const loader = new THREE.TextureLoader().setCrossOrigin("anonymous");

// Cloudinary sends a picture in the size and format that suits this device.
const sized = (url) => url.replace("/image/upload/", "/image/upload/w_1400,q_auto,f_auto/");

async function load(picture) {
  const map = await loader.loadAsync(sized(picture.url));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  renderer.initTexture(map);
  picture.map = map;
  picture.shape = map.image.width / map.image.height;
}

// Gives every picture its map and shape (width divided by height). One that fails or takes too long
// stays without them, and the page works without it.
export async function loadPictures() {
  const pictures = content.sections.flatMap(({ entries }) => entries.flatMap((entry) => entry.pictures));
  const tooLong = new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT));
  await Promise.race([Promise.allSettled(pictures.map(load)), tooLong]);
}
