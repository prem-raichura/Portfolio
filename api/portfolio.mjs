// Hosted version of GET /api/portfolio (server/src/index.js serves it locally).
import { getPublic } from "../server/src/portos.js";

export default async function handler(_req, res) {
  try {
    const data = await getPublic();
    // Vercel answers from its last copy and refreshes it in the background, so
    // pages load fast and keep working for a day if the admin is down.
    res.setHeader(
      "Cache-Control",
      "s-maxage=1, stale-while-revalidate=86400, stale-if-error=86400"
    );
    res.status(200).json(data);
  } catch (err) {
    console.error("[api/portfolio]", err.message);
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "upstream_unavailable" });
  }
}
