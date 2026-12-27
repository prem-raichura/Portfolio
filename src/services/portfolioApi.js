// Calls this site's own /api functions. The browser never contacts PortOS itself,
// because that would expose the API key.

const TIMEOUT_MS = 15000;

export async function fetchPortfolio() {
  const response = await fetch("/api/portfolio", { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`/api/portfolio answered ${response.status}`);
  return response.json();
}

// Records a click in the PortOS analytics. Failures are ignored on purpose.
export function track(event, project) {
  fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      event,
      path: window.location.pathname,
      source: document.referrer ? "referral" : "direct",
      projectSlug: project?.slug,
      title: project?.title,
    }),
    keepalive: true, // lets the request finish when the click leaves the page
  }).catch(() => {});
}
