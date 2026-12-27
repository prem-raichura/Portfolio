// Client-side calls to OUR server (never PortOS directly — the key lives server-side).
// Hosted builds call /api on the same site; local dev uses the server on port 5050.
const BASE =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5050" : "");

export async function fetchPortfolio() {
  const res = await fetch(`${BASE}/api/portfolio`);
  if (!res.ok) throw new Error(`portfolio ${res.status}`);
  return res.json();
}

// Best-effort analytics. Never throws, never blocks the UI.
export function track(event, data = {}) {
  try {
    const body = JSON.stringify({
      path: typeof location !== "undefined" ? location.pathname : "/",
      source: typeof document !== "undefined" && document.referrer ? "referral" : "direct",
      ...data,
    });
    fetch(`${BASE}/api/track/${event}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* ignore */
  }
}
