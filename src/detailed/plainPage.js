import { entryElement, make, unbroken } from "./entryElement.js";

// Every section as calm, readable text. offerScene: adds the way back to the 3D page.
export function showPlainPage({ name, headline, sections }, { offerScene = false } = {}) {
  const page = make("main", "plain");
  const intro = make("header");
  const line = make("p");
  line.append(...unbroken(headline));
  intro.append(make("h1", "", name), line);
  if (offerScene) {
    const scene = make("a", "", "See it in 3D");
    scene.href = location.pathname;
    const way = make("p", "links");
    way.append(scene);
    intro.append(way);
  }
  page.append(intro, ...sections.map(sectionElement));
  document.body.append(page);
}

function sectionElement({ id, title, entries }) {
  const section = make("section");
  section.id = id;
  section.append(make("h2", "", title));
  for (const entry of entries) {
    const element = entryElement(entry);
    for (const { url, alt } of entry.pictures) {
      const picture = make("img");
      Object.assign(picture, { src: url, alt, loading: "lazy", decoding: "async" });
      element.append(picture);
    }
    section.append(element);
  }
  return section;
}
