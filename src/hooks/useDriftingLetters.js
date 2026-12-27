import { useEffect } from "react";
import { prefersReducedMotion } from "../lib/motion.js";

const DRIFT_SPEEDS = [-0.16, 0.1, -0.06, 0.18, 0, 0.08, -0.2, 0.14, -0.1, 0.2, -0.04, 0.12];
const DRIFT_LIMIT = 500; // the letters stop drifting after this many pixels of scrolling
const PUSH_RADIUS = 190;
const PUSH_HEIGHT = 0.17; // the strongest push, as a share of the letter height

// The letters inside the element drift apart while scrolling and move away from the mouse.
export function useDriftingLetters(ref) {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const name = ref.current;
    const letters = [...name.children];
    let pointer = null;
    let frame = 0;

    const push = (letter, box) => {
      if (!pointer) return 0;
      const half = box.height / 2;
      const centre = box.left + letter.offsetLeft + letter.offsetWidth / 2;
      const distance = Math.hypot(pointer.x - centre, (pointer.y - box.top - half) * 0.8);
      return -Math.max(0, 1 - distance / PUSH_RADIUS) * PUSH_HEIGHT * box.height;
    };

    const move = () => {
      frame = 0;
      const scrolled = Math.min(window.scrollY, DRIFT_LIMIT);
      const box = name.getBoundingClientRect();
      const shifts = letters.map(
        (letter, index) => scrolled * DRIFT_SPEEDS[index % DRIFT_SPEEDS.length] + push(letter, box)
      );
      letters.forEach((letter, index) => letter.style.setProperty("--shift", `${shifts[index].toFixed(1)}px`));
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(move);
    };
    const onPointerMove = (event) => {
      if (event.pointerType !== "mouse") return;
      pointer = { x: event.clientX, y: event.clientY };
      schedule();
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [ref]);
}
