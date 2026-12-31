// The detailed portfolio leads back to the front page with a flight that ends exactly as this page looks.
// It shows the page in a frame first, and then the browser opens it for real. Both times the page must
// stand still from its first moment, so its own opening does not play.
const KEY = "arrival"; // in sessionStorage: the content the visitor has just seen in the frame
const HOLD = "@view-transition { navigation: auto }"; // both pages must ask for it, see motion.css
const LONGEST_WAIT = 400; // ms for the portrait

export const isInFrame = () => window !== window.parent;

// For the frame: leaves the content where the detailed portfolio finds it.
export function showContent(payload) {
  if (isInFrame()) window.shownContent = payload;
}

// For the detailed portfolio, right before it opens the front page.
export function announceArrival(frame) {
  const style = document.createElement("style");
  style.textContent = HOLD;
  document.head.append(style);
  addEventListener("pageshow", () => style.remove(), { once: true }); // if the browser brings the page back
  try {
    sessionStorage.setItem(KEY, JSON.stringify(frame.contentWindow.shownContent));
  } catch {
    // Without storage the front page simply plays its opening.
  }
}

// For the front page: the content if the visitor arrives by that flight, or null. It works only once.
export function takeArrival() {
  try {
    const kept = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return JSON.parse(kept);
  } catch {
    return null;
  }
}

// Gives the portrait time to get ready, so that it is there in the first picture of the page.
export async function portraitReady(url) {
  if (!url) return;
  const image = new Image();
  image.src = url;
  const wait = new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT));
  await Promise.race([image.decode().catch(() => {}), wait]);
}
