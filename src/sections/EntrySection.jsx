import Entry from "../components/Entry.jsx";

// Experience, Research, Projects, Awards, Certificates and Education.
// layout: "timeline" puts the dates in their own column, "pairs" shows two entries per row.
export default function EntrySection({ id, title, layout, entries, openId, onToggle, inSpotlight }) {
  return (
    <section id={id} tabIndex={-1} data-layout={layout} data-chosen={inSpotlight ? "" : undefined}>
      <h2 data-reveal="">{title}</h2>
      <ul>
        {entries.map((entry) => (
          <Entry key={entry.id} entry={entry} isOpen={openId === entry.id} onToggle={onToggle} />
        ))}
      </ul>
    </section>
  );
}
