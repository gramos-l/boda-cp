import type { APIRoute } from "astro";
import { getSupabase } from "../../lib/supabase";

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

  const supabase = getSupabase();
  if (!supabase) {
    return new Response(JSON.stringify({ error: "storage_not_configured" }), { status: 503 });
  }

  const { error } = await supabase.from("rsvps").insert({
    lang: body.lang === "en" ? "en" : "es",
    name,
    attending,
    bus: body.bus === "yes" || body.bus === "no" ? body.bus : null,
    preboda: body.preboda === "yes" || body.preboda === "no" ? body.preboda : null,
    allergies: typeof body.allergies === "string" ? body.allergies.trim() || null : null,
    message: typeof body.message === "string" ? body.message.trim() || null : null,
  });

  if (error) {
    return new Response(JSON.stringify({ error: "insert_failed" }), { status: 500 });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
