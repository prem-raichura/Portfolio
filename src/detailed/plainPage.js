import { entryElement, make, unbroken } from "./entryElement.js";
import { FRONT_PAGE, FRONT_PAGE_LABEL } from "./frontPage.js";

// Every section as calm, readable text. offerScene: adds the way back to the 3D page.
export function showPlainPage({ name, headline, sections }, { offerScene = false } = {}) {
  const page = make("main", "plain");
  const intro = make("header");
  const line = make("p");
  line.append(...unbroken(headline));
  const ways = make("p", "links");
  const front = make("a", "", FRONT_PAGE_LABEL);
  front.href = FRONT_PAGE;
  ways.append(front);
  if (offerScene) {
    const scene = make("a", "", "See it in 3D");
    scene.href = location.pathname;
    ways.append(scene);
  }
  intro.append(make("h1", "", name), line, ways);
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
