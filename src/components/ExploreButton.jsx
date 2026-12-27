import { useEffect, useRef, useState } from "react";
import { CLOSING } from "../content/resume.js";

const TAG_MS = 3200;

// Opens the detailed portfolio. Until it has an address, a click lets a "Coming soon" tag
// drop from the button instead.
export default function ExploreButton() {
  const [clicks, setClicks] = useState(0); // 0 hides the tag
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const { button, comingSoon, fullPortfolioUrl } = CLOSING;
  if (fullPortfolioUrl) {
    return (
      <a className="button" href={fullPortfolioUrl}>
        {button} →
      </a>
    );
  }

  const showTag = () => {
    setClicks((count) => count + 1);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setClicks(0), TAG_MS);
  };

  return (
    <div className="explore">
      <button type="button" className="button" onClick={showTag}>
        {button} →
      </button>
      <span role="status">
        {/* The key replays the drop on every click */}
        {clicks > 0 && (
          <span key={clicks} className="tag">
            {comingSoon}
          </span>
        )}
      </span>
    </div>
  );
}
