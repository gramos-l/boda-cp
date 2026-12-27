import type { APIRoute } from "astro";
import { getDb } from "../../../lib/db";
import { listTextFields, SHARED_PATHS, textKey } from "../../../lib/texts";

export const prerender = false;

// Guarda los textos de /admin/textos. Solo se aceptan rutas que existen en
// content.ts, así un formulario manipulado no puede meter claves arbitrarias.
// Un campo vacío o igual al texto por defecto borra el cambio guardado.
export const POST: APIRoute = async ({ request, redirect }) => {
  const sql = getDb();
  if (!sql) return redirect("/admin/textos");

  const form = await request.formData();
  const upserts: Array<[string, string]> = [];
  const deletes: string[] = [];

  for (const field of listTextFields()) {
    for (const lang of ["es", "en"] as const) {
      const name = SHARED_PATHS.has(field.path) ? `shared:${field.path}` : `${lang}:${field.path}`;
      const value = String(form.get(name) ?? "").trim();
      const key = textKey(lang, field.path);
      if (value === "" || value === field[lang].trim()) deletes.push(key);
      else upserts.push([key, value]);
    }
  }

  await sql.transaction((tx) => [
    tx`delete from site_content where key = any(${deletes})`,
    ...upserts.map(
      ([key, value]) => tx`
        insert into site_content (key, value, updated_at)
        values (${key}, ${value}, now())
        on conflict (key) do update set value = excluded.value, updated_at = now()
      `,
    ),
  ]);

  return redirect("/admin/textos?saved=1");
};
