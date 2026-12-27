export default function Skills({ groups, inSpotlight }) {
  return (
    <section id="skills" tabIndex={-1} className="skills" data-chosen={inSpotlight ? "" : undefined}>
      <h2 data-reveal="">Skills</h2>
      <ul>
        {groups.map(({ id, title, meta }) => (
          <li key={id} data-reveal="">
            <h3>{title}</h3>
            <p className="quiet">{meta}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
