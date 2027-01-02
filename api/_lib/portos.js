// The only code that talks to PortOS. It adds the secret API key, so it must stay
// on the server. Vercel does not expose files in folders that start with "_".

const DEFAULT_BASE_URL = "https://portfolio-admin-pdg8.vercel.app";
const TIMEOUT_MS = 8000;

// What this site can report, and the PortOS counters each event raises.
export const EVENTS = {
  visit: ["portfolio-visit"],
  "github-click": ["github-click"],
  "live-demo-click": ["live-demo-click"],
  "project-click": ["project-click"],
  "resume-download": ["resume-download"],
  "email-click": ["contact-submission"], // the site has no contact form
};

async function callPortos(path, { timeout = TIMEOUT_MS, ...options } = {}) {
  const apiKey = process.env.PORTOS_API_KEY;
  if (!apiKey) throw new Error("PORTOS_API_KEY is not set");

  const response = await fetch(`${process.env.PORTOS_BASE_URL || DEFAULT_BASE_URL}${path}`, {
    ...options,
    headers: { "x-api-key": apiKey, "Content-Type": "application/json", ...options.headers },
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) throw new Error(`PortOS ${path} answered ${response.status}`);
  return response;
}

export async function getPortfolio({ timeout } = {}) {
  // PortOS would count every request as a visit, but the answer is cached and shared.
  // The page reports its visits itself, through /api/track.
  const response = await callPortos("/api/public", { headers: { "x-track-visit": "false" }, timeout });
  return response.json();
}

export async function sendEvent(endpoint, details) {
  await callPortos(`/api/analytics/${endpoint}`, { method: "POST", body: JSON.stringify(details) });
}
