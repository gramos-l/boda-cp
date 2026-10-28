import type { APIRoute } from "astro";
import { getDb } from "../../lib/db";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "invalid_json" }), { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const attending = body.attending === "yes" || body.attending === "no" ? body.attending : null;

  if (!name || !attending) {
    return new Response(JSON.stringify({ error: "missing_fields" }), { status: 400 });
  }

  const sql = getDb();
  if (!sql) {
    return new Response(JSON.stringify({ error: "storage_not_configured" }), { status: 503 });
  }

  const lang = body.lang === "en" ? "en" : "es";
  const bus = body.bus === "yes" || body.bus === "no" ? body.bus : null;
  const preboda = body.preboda === "yes" || body.preboda === "no" ? body.preboda : null;
  const allergies = typeof body.allergies === "string" ? body.allergies.trim() || null : null;
  const message = typeof body.message === "string" ? body.message.trim() || null : null;

  try {
    await sql`
      insert into rsvps (lang, name, attending, bus, preboda, allergies, message)
      values (${lang}, ${name}, ${attending}, ${bus}, ${preboda}, ${allergies}, ${message})
    `;
  } catch {
    return new Response(JSON.stringify({ error: "insert_failed" }), { status: 500 });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
