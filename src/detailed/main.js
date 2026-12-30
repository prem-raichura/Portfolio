import "@fontsource/libre-caslon-display/latin.css";
import "@fontsource/libre-caslon-text/latin.css";
import { fetchPortfolio, track } from "../services/portfolioApi.js";
import { buildSections } from "./buildSections.js";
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
  showPlainPage(content);
  status.replaceChildren();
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

track("visit");
start();
