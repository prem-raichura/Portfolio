// The only code that talks to PortOS. It adds the secret API key, so it must stay
// on the server. Vercel does not expose files in folders that start with "_".

const DEFAULT_BASE_URL = "https://portfolio-admin-pdg8.vercel.app";
const TIMEOUT_MS = 8000;

export const TRACKED_EVENTS = new Set(["github-click", "live-demo-click", "resume-download"]);

async function callPortos(path, options = {}) {
  const apiKey = process.env.PORTOS_API_KEY;
  if (!apiKey) throw new Error("PORTOS_API_KEY is not set");

  const response = await fetch(`${process.env.PORTOS_BASE_URL || DEFAULT_BASE_URL}${path}`, {
    ...options,
    headers: { "x-api-key": apiKey, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`PortOS ${path} answered ${response.status}`);
  return response;
}

export async function getPortfolio() {
  const response = await callPortos("/api/public");
  return response.json();
}

export async function sendEvent(event, details) {
  await callPortos(`/api/analytics/${event}`, { method: "POST", body: JSON.stringify(details) });
}
