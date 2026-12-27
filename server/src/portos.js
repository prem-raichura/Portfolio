// Thin wrapper around the PortOS public API.
// Holds the secret x-api-key (never exposed to the browser) and caches the
// public payload in memory to keep the client snappy.

const BASE_URL = process.env.PORTOS_BASE_URL || "https://portfolio-admin-pdg8.vercel.app";
const API_KEY = process.env.PORTOS_API_KEY;
// 0 (default for local dev) = no cache → admin edits show on the next page load.
const CACHE_TTL_MS = Number(process.env.CACHE_TTL_MS ?? 0);

if (!API_KEY) {
  console.warn(
    "[portos] PORTOS_API_KEY missing — /api/portfolio will fail until it is set (server/.env locally, project settings on Vercel)"
  );
}

// PortOS analytics events we allow the client to trigger.
export const ALLOWED_EVENTS = new Set([
  "github-click",
  "live-demo-click",
  "resume-download",
  "project-click",
  "contact-submission",
]);

const headers = () => ({
  "x-api-key": API_KEY,
  "Content-Type": "application/json",
});

// --- simple in-memory TTL cache for the public payload ---
let cache = { data: null, at: 0 };

export async function getPublic({ force = false } = {}) {
  const now = Date.now();
  if (!force && cache.data && now - cache.at < CACHE_TTL_MS) {
    return cache.data;
  }

  const res = await fetch(`${BASE_URL}/api/public`, { headers: headers() });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`PortOS /api/public ${res.status}: ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  cache = { data, at: now };
  return data;
}

// Fire-and-forget analytics forwarding. Never throws to the caller.
export async function track(event, body = {}) {
  try {
    await fetch(`${BASE_URL}/api/analytics/${event}`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(body),
    });
  } catch (err) {
    console.warn(`[portos] track(${event}) failed:`, err.message);
  }
}
