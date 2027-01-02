import "@fontsource/libre-caslon-display/latin.css";
import "@fontsource/libre-caslon-text/latin.css";
import { fetchPortfolio, track } from "../services/portfolioApi.js";
import { buildSections } from "./buildSections.js";
import { setContent } from "./content.js";
import { startDownloads } from "./downloads.js";
import { make } from "./entryElement.js";
import { showPlainPage } from "./plainPage.js";
import "./detailed.css";

document.querySelector("#text").remove();
const status = document.querySelector("#status");
const wantsText = new URLSearchParams(location.search).has("text"); // /detailed?text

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

// The 3D page, or calm text for visitors who asked for it and devices that can't draw it fast enough
async function show(content) {
  if (wantsText) {
    showPlainPage(content, { offerScene: canDraw() });
    return;
  }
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

// A turned phone (see scene/index.js) and the way to the text and back are still the same visit.
const cameFromHere = document.referrer.split("?")[0] === location.origin + location.pathname;
if (!history.state?.isTurned && !cameFromHere) track("visit");
start();
