import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SECTIONS } from "../content/resume.js";
import { useRevealRows } from "../hooks/useRevealRows.js";
import { useSectionTabs } from "../hooks/useSectionTabs.js";
import Contact from "../sections/Contact.jsx";
import EntrySection from "../sections/EntrySection.jsx";
import Intro from "../sections/Intro.jsx";
import Skills from "../sections/Skills.jsx";
import SideTabs from "./SideTabs.jsx";

export default function Sheet({ resume }) {
  const sheetRef = useRef(null);
  const [openId, setOpenId] = useState(""); // one entry is open at a time
  const { sections } = resume;

  // A section without records disappears, together with its tab.
  const tabs = useMemo(() => SECTIONS.filter(({ id }) => sections[id].length > 0), [sections]);
  const ids = useMemo(() => tabs.map(({ id }) => id), [tabs]);
  const { current, spotlight, jumpTo } = useSectionTabs(ids);
  useRevealRows(sheetRef);

  const toggle = useCallback((id) => setOpenId((open) => (open === id ? "" : id)), []);

  useEffect(() => {
    if (!openId) return undefined;
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      sheetRef.current.querySelector("[aria-expanded=true]")?.focus();
      setOpenId("");
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [openId]);

  const section = (id, layout) => {
    const tab = tabs.find((item) => item.id === id);
    return (
      tab && (
        <EntrySection
          id={id}
          title={tab.label}
          layout={layout}
          entries={sections[id]}
          openId={openId}
          onToggle={toggle}
          inSpotlight={spotlight === id}
        />
      )
    );
  };

  return (
    <>
      <SideTabs tabs={tabs} current={current} onChoose={jumpTo} />
      <main
        ref={sheetRef}
        className="sheet"
        data-reading={openId ? "" : undefined}
        data-spotlight={spotlight ? "" : undefined}
      >
        <Intro headline={resume.headline} bio={resume.bio} />
        <Contact resume={resume} />
        <div className="column-wide">
          {section("experience", "timeline")}
          {section("research", "pairs")}
          {section("projects", "pairs")}
        </div>
        <div className="column-narrow">
          {section("awards")}
          {section("certificates")}
          {section("education")}
        </div>
        {sections.skills.length > 0 && <Skills groups={sections.skills} inSpotlight={spotlight === "skills"} />}
      </main>
    </>
  );
}
