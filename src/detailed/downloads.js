// The fonts and pictures the 3D page needs before it can be laid out. main.js starts them together with
// the code of the scene, so nothing waits in a row. The scene then asks for the same pictures again.
const LONGEST_WAIT = 6000;
const PORTRAIT_WIDTH = 900;
const PICTURE_WIDTH = innerWidth < 760 ? 900 : 1400;

const images = new Map(); // address: promise of the image

// Cloudinary sends a picture in the size and format that suits this device.
const sized = (url, width) => url.replace("/image/upload/", `/image/upload/w_${width},q_auto,f_auto/`);

function loadImage(url, width, priority) {
  const address = sized(url, width);
  if (!images.has(address)) images.set(address, download(address, priority));
  return images.get(address);
}

// Fails when the picture is missing or takes too long. The page works without it.
function download(address, priority) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous"; // or the scene may not draw it
    image.fetchPriority = priority;
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`No picture at ${address}`));
    setTimeout(() => reject(new Error(`Too slow: ${address}`)), LONGEST_WAIT);
    image.src = address;
  });
}

export const loadPortrait = (url) => loadImage(url, PORTRAIT_WIDTH, "auto");
export const loadPicture = (url) => loadImage(url, PICTURE_WIDTH, "low");

export function startDownloads({ name, portrait, sections }) {
  const pictures = sections.flatMap(({ entries }) => entries.flatMap((entry) => entry.pictures));
  const all = [
    document.fonts.load('400 100px "Libre Caslon Display"', name),
    ...(portrait ? [loadPortrait(portrait)] : []),
    ...pictures.map(({ url }) => loadPicture(url)),
  ];
  return Promise.allSettled(all);
}
