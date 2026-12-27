import { useCallback, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../lib/motion.js";

const JUMP_OFFSET = 0.14; // a chosen section stops this far down the screen
const READING_LINE = 0.2; // the section nearest to this line is the current one
const JUMP_MS = 1100; // how long a smooth jump may take
const SPOTLIGHT_MS = 1900; // how long the chosen section stands out

const topOf = (id) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;

function nearestSection(ids) {
  let nearest = "";
  let smallest = Infinity;
  for (const id of ids) {
    const top = topOf(id);
    const distance = Math.abs(top - window.innerHeight * READING_LINE);
    if (top < window.innerHeight * 0.6 && distance < smallest - 2) {
      nearest = id;
      smallest = distance;
    }
  }
  return nearest;
}

// Tells which section is being read and jumps to a chosen one.
export function useSectionTabs(ids) {
  const [current, setCurrent] = useState("");
  const [spotlight, setSpotlight] = useState("");
  const chosen = useRef(null); // keeps a clicked tab marked until the visitor scrolls on
  const spotlightTimer = useRef(0);

  useEffect(() => {
    const update = () => {
      const pin = chosen.current;
      if (pin && Date.now() > pin.until && Math.abs(window.scrollY - pin.y) > 90) chosen.current = null;
      setCurrent(chosen.current?.id ?? nearestSection(ids));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [ids]);

  const jumpTo = useCallback((id) => {
    const section = document.getElementById(id);
    if (!section) return;

    const target = topOf(id) + window.scrollY - window.innerHeight * JUMP_OFFSET;
    const lowest = document.documentElement.scrollHeight - window.innerHeight;
    chosen.current = { id, y: Math.max(0, Math.min(target, lowest)), until: Date.now() + JUMP_MS };
    window.scrollTo({ top: target, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    section.focus({ preventScroll: true });

    setCurrent(id);
    setSpotlight(id);
    clearTimeout(spotlightTimer.current);
    spotlightTimer.current = setTimeout(() => setSpotlight(""), SPOTLIGHT_MS);
  }, []);

  // Links such as /#research arrive before the content does, so the jump happens here.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (ids.includes(id)) jumpTo(id);
    return () => clearTimeout(spotlightTimer.current);
  }, [ids, jumpTo]);

  return { current, spotlight, jumpTo };
}
