export default function Intro({ headline, bio }) {
  return (
    <section className="intro" aria-label="About">
      <p className="headline">{headline}</p>
      {bio.map((paragraph) => (
        <p key={paragraph} className="quiet">
          {paragraph}
        </p>
      ))}
    </section>
  );
}
