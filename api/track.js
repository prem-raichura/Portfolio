import { createHmac } from "node:crypto";
import { EVENTS, sendEvent } from "./_lib/portos.js";

const MAX_LENGTH = 200;
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|curl|wget|python|^node/i;

const text = (value) => (typeof value === "string" ? value.slice(0, MAX_LENGTH) : undefined);

// POST /api/track  { event, path, source, projectSlug, title }
export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!Object.hasOwn(EVENTS, body?.event ?? "")) {
    return Response.json({ error: "unknown_event" }, { status: 400 });
  }

  // Only people on the live site count: no test links, local runs or bots.
  const userAgent = request.headers.get("user-agent") ?? "";
  const isVisitor = process.env.VERCEL_ENV === "production" && userAgent && !BOTS.test(userAgent);
  if (isVisitor) {
    const title = text(body.title);
    const details = {
      path: text(body.path),
      source: text(body.source),
      project_slug: text(body.projectSlug),
      metadata: title ? { title } : undefined,
      user_agent: userAgent,
      country: request.headers.get("x-vercel-ip-country") ?? undefined,
      visitor_id: visitorId(request, userAgent),
    };
    const results = await Promise.allSettled(EVENTS[body.event].map((endpoint) => sendEvent(endpoint, details)));
    // Losing an event must never affect the visitor.
    for (const { reason } of results) if (reason) console.warn("[api/track]", reason.message);
  }
  return new Response(null, { status: 204 });
}

// Tells visitors apart without cookies. The IP address goes into a one-way hash with the
// secret key and is never stored or sent.
function visitorId(request, userAgent) {
  const ip = request.headers.get("x-real-ip");
  if (!ip) return undefined;
  return createHmac("sha256", process.env.PORTOS_API_KEY ?? "").update(`${ip}|${userAgent}`).digest("hex");
}
