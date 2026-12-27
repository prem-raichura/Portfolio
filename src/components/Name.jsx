import { useRef } from "react";
import { NAME } from "../content/resume.js";
import { useDriftingLetters } from "../hooks/useDriftingLetters.js";

// How far above or below its place each letter starts, in % of its height.
const START_HEIGHTS = [-120, 70, -60, 110, 0, -130, 60, -90, 120, -50, 90, -110];

export default function Name() {
  const ref = useRef(null);
  useDriftingLetters(ref);

  return (
    <h1 ref={ref} className="name" aria-label={NAME}>
      {[...NAME].map((letter, index) => (
        <span
          key={index}
          aria-hidden="true"
          style={{ "--letter": index, "--from": `${START_HEIGHTS[index % START_HEIGHTS.length]}%` }}
        >
          {letter}
        </span>
      ))}
    </h1>
  );
}
