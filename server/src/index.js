import express from "express";
import cors from "cors";
import { ALLOWED_EVENTS, getPublic, track } from "./portos.js";

const PORT = Number(process.env.PORT ?? 5000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Public portfolio data — proxies PortOS /api/public with the secret key.
app.get("/api/portfolio", async (_req, res) => {
  try {
    const data = await getPublic();
    res.json(data);
  } catch (err) {
    console.error("[api/portfolio]", err.message);
    // 502 → the client silently falls back to its bundled default content.
    res.status(502).json({ error: "upstream_unavailable" });
  }
});

// Optional analytics passthrough.
app.post("/api/track/:event", async (req, res) => {
  const { event } = req.params;
  if (!ALLOWED_EVENTS.has(event)) {
    return res.status(400).json({ error: "unknown_event" });
  }
  // fire-and-forget: don't block the response on the upstream call
  track(event, req.body ?? {});
  res.status(204).end();
});

app.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT} (client: ${CLIENT_ORIGIN})`);
  console.log(`[server] upstream: ${process.env.PORTOS_BASE_URL} | key ...${(process.env.PORTOS_API_KEY || "").slice(-6)}`);
});
