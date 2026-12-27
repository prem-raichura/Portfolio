import { useEffect, useRef } from "react";

// Tabs on the right edge of the sheet; a row at the bottom of the screen on phones.
export default function SideTabs({ tabs, current, onChoose }) {
  const navRef = useRef(null);

  // On phones the row is wider than the screen, so it follows the current section.
  useEffect(() => {
    const nav = navRef.current;
    const tab = nav.querySelector("[aria-current]");
    if (!tab || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({ left: tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  }, [current]);

  return (
    <nav ref={navRef} className="tabs" aria-label="Sections">
      <div>
        {tabs.map(({ id, label }, index) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={current === id ? "location" : undefined}
            style={{ "--tab": index }}
            onClick={(event) => {
              event.preventDefault();
              onChoose(id);
            }}
          >
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}
