import { useEffect } from "react";

const OPENING_MS = 500;
const OPENING_DELAY = 0.75; // seconds; rows on the first screen wait until the sheet lies down
const STAGGER = 0.075; // seconds between two rows of the same section

// Plays the entrance of every [data-reveal] element when it comes on screen.
// styles/motion.css does the moving; this hook sets data-seen, --delay and --row.
export function useRevealRows(ref) {
  useEffect(() => {
    const rows = [...ref.current.querySelectorAll("[data-reveal]")];
    const startedAt = performance.now();

    const observer = new IntersectionObserver(
      (changes) => {
        const opening = performance.now() - startedAt < OPENING_MS ? OPENING_DELAY : 0;
        const rowsPerSection = new Map();
        changes
          .filter((change) => change.isIntersecting)
          .sort((a, b) => rows.indexOf(a.target) - rows.indexOf(b.target))
          .forEach(({ target }) => {
            const section = target.closest("section");
            const row = rowsPerSection.get(section) ?? 0;
            rowsPerSection.set(section, row + 1);
            target.style.setProperty("--row", Math.min(row, 4));
            target.style.setProperty("--delay", `${opening + row * STAGGER}s`);
            target.dataset.seen = "";
            observer.unobserve(target);
          });
      },
      { rootMargin: "0px 0px -9% 0px" }
    );

    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [ref]);
}
