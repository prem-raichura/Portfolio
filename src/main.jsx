import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/ibm-plex-mono/latin-300.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource-variable/newsreader/opsz.css";
import App from "./App.jsx";
import { isInFrame, portraitReady, takeArrival } from "./lib/arrival.js";
import { buildResume } from "./lib/buildResume.js";
import "./styles/index.css";

// Whoever comes back from the detailed portfolio has seen this page already: see lib/arrival.js.
const arrival = isInFrame() ? null : takeArrival();
const known = arrival && buildResume(arrival);
document.documentElement.classList.toggle("settled", isInFrame() || !!known);
if (known) await portraitReady(known.photo);

document.getElementById("text").remove();
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App known={known} />
  </StrictMode>
);
