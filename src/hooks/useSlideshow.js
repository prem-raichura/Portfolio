import { useEffect, useState } from "react";

// Returns the index of the photo to show, moving on every intervalMs.
export function useSlideshow(count, intervalMs) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (count <= 1) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % count), intervalMs);
    return () => clearInterval(timer);
  }, [count, intervalMs]);

  return index;
}
