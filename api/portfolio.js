import { getPortfolio } from "./_lib/portos.js";

// Vercel answers from its last copy and refreshes it in the background, so pages
// load fast and keep working for a day if PortOS is down.
const CACHE_CONTROL = "s-maxage=1, stale-while-revalidate=86400, stale-if-error=86400";

// GET /api/portfolio
export async function GET() {
  try {
    const data = await getPortfolio();
    return Response.json(data, { headers: { "Cache-Control": CACHE_CONTROL } });
  } catch (error) {
    console.error("[api/portfolio]", error.message);
    return Response.json(
      { error: "portfolio_unavailable" },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
