import { sendEvent, TRACKED_EVENTS } from "./_lib/portos.js";

const MAX_LENGTH = 200;
const text = (value) => (typeof value === "string" ? value.slice(0, MAX_LENGTH) : undefined);

// POST /api/track  { event, path, source, projectSlug, title }
export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!TRACKED_EVENTS.has(body?.event)) {
    return Response.json({ error: "unknown_event" }, { status: 400 });
  }

  const title = text(body.title);
  try {
    await sendEvent(body.event, {
      path: text(body.path),
      source: text(body.source),
      project_slug: text(body.projectSlug),
      metadata: title ? { title } : undefined,
    });
  } catch (error) {
    // Losing a click must never affect the visitor.
    console.warn("[api/track]", error.message);
  }
  return new Response(null, { status: 204 });
}
