// What the page shows. main.js fills it before it loads the scene, so every part of the scene can read it.
export const content = { name: "", headline: "", portrait: "", sections: [] };

export function setContent(loaded) {
  Object.assign(content, loaded);
}

export const findSection = (id) => content.sections.find((section) => section.id === id);
