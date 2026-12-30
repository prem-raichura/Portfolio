// The size the page is laid out for, in pixels. Phones hide and show their address bar while scrolling,
// so innerHeight keeps changing there. height stays as it was at the last layout, and nothing moves.
// The canvas is always as tall as the window can get: full. What is more than height lies below.
export const layout = { width: innerWidth, height: innerHeight, full: innerHeight };

export function measure(canvas) {
  // For tests: ?bars=80 behaves as if an address bar of 80 pixels had just gone away.
  const bars = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get("bars")) : 0;
  layout.width = innerWidth;
  layout.height = innerHeight - bars;
  layout.full = Math.max(innerHeight, canvas.clientHeight);
}

// A height from -1 to 1 in the layout, as a height from -1 to 1 on the canvas
export const onCanvas = (y) => 1 - ((1 - y) * layout.height) / layout.full;
