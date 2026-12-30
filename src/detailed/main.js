import "@fontsource/libre-caslon-display/latin.css";
import "@fontsource/libre-caslon-text/latin.css";
import { fetchPortfolio, track } from "../services/portfolioApi.js";
import { buildSections } from "./buildSections.js";
import { setContent } from "./content.js";
import { startDownloads } from "./downloads.js";
import { make } from "./entryElement.js";
import { showPlainPage } from "./plainPage.js";
import "./detailed.css";

const status = document.querySelector("#status");

async function start() {
  status.replaceChildren(make("p", "waiting", "Loading the portfolio"));
  let content;
  try {
    content = buildSections(await fetchPortfolio());
  } catch (error) {
    console.error(error);
    showLoadError();
    return;
  }
  await show(content);
  status.replaceChildren();
}

// The 3D page, or calm text where a device can't draw it fast enough
async function show(content) {
  if (canDraw()) {
    try {
      setContent(content);
      startDownloads(content);
      await import("./scene/index.js");
      return;
    } catch (error) {
      console.error(error);
      document.body.replaceChildren(status);
    }
  }
  showPlainPage(content);
}

function canDraw() {
  const options = { failIfMajorPerformanceCaveat: true };
  return !!document.createElement("canvas").getContext("webgl2", options);
}

function showLoadError() {
  const retry = make("button", "", "Try again");
  retry.type = "button";
  retry.addEventListener("click", start);
  status.replaceChildren(
    make("p", "", "The portfolio couldn't load."),
    make("p", "", "Check your connection, then try again."),
    retry
  );
}

if (!history.state?.place) track("visit"); // see the end of scene/index.js
start();
