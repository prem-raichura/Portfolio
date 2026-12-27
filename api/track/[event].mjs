// Hosted version of POST /api/track/:event (server/src/index.js serves it locally).
import { ALLOWED_EVENTS, track } from "../../server/src/portos.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method_not_allowed" });
  }

  const { event } = req.query;
  if (!ALLOWED_EVENTS.has(event)) {
    return res.status(400).json({ error: "unknown_event" });
  }

  let body = {};
  try {
    body = req.body ?? {}; // Vercel throws here when the JSON is malformed
  } catch {
    return res.status(400).json({ error: "invalid_json" });
  }

  // Wait for it: a hosted function can be paused once the response is sent.
  await track(event, body);
  return res.status(204).end();
}
