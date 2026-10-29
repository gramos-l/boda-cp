import type { APIRoute } from "astro";
import { getDb } from "../../../lib/db";

export const prerender = false;

const KEYS = [
  "nosotros_body_es",
  "nosotros_body_en",
  "ceremonia_time",
  "ceremonia_body_es",
  "ceremonia_body_en",
  "preboda_venue_es",
  "preboda_venue_en",
  "preboda_time",
  "preboda_body_es",
  "preboda_body_en",
  "preboda_status_es",
  "preboda_status_en",
  "recepcion_venue_es",
  "recepcion_venue_en",
  "recepcion_city_es",
  "recepcion_city_en",
  "recepcion_time",
  "recepcion_body_es",
  "recepcion_body_en",
  "recepcion_status_es",
  "recepcion_status_en",
  "iban",
];

export const POST: APIRoute = async ({ request, redirect }) => {
  const form = await request.formData();
  const sql = getDb();

  if (sql) {
    for (const key of KEYS) {
      const value = String(form.get(key) ?? "").trim();
      await sql`
        insert into site_content (key, value, updated_at)
        values (${key}, ${value}, now())
        on conflict (key) do update set value = excluded.value, updated_at = now()
      `;
    }
  }

  return redirect("/admin/contenido?saved=1");
};
