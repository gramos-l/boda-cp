import type { APIRoute } from "astro";
import { getDb } from "../../../lib/db";

export const prerender = false;

export const POST: APIRoute = async ({ request, redirect }) => {
  const form = await request.formData();
  const sql = getDb();
  const action = String(form.get("action") ?? "");

  if (sql) {
    if (action === "create") {
      const categoryEs = String(form.get("category_es") ?? "").trim();
      const categoryEn = String(form.get("category_en") ?? "").trim();
      const nameEs = String(form.get("name_es") ?? "").trim();
      const nameEn = String(form.get("name_en") ?? "").trim();
      const price = Number(form.get("price") ?? 0) || 0;

      if (nameEs && nameEn) {
        const [{ next_position }] = (await sql`
          select coalesce(max(position), -1) + 1 as next_position from gift_items
        `) as Array<{ next_position: number }>;

        await sql`
          insert into gift_items (position, category_es, category_en, name_es, name_en, price)
          values (${next_position}, ${categoryEs}, ${categoryEn}, ${nameEs}, ${nameEn}, ${price})
        `;
      }
    }

    if (action === "update") {
      const id = String(form.get("id") ?? "");
      const categoryEs = String(form.get("category_es") ?? "").trim();
      const categoryEn = String(form.get("category_en") ?? "").trim();
      const nameEs = String(form.get("name_es") ?? "").trim();
      const nameEn = String(form.get("name_en") ?? "").trim();
      const price = Number(form.get("price") ?? 0) || 0;

      if (id) {
        await sql`
          update gift_items
          set category_es = ${categoryEs},
              category_en = ${categoryEn},
              name_es = ${nameEs},
              name_en = ${nameEn},
              price = ${price}
          where id = ${id}
        `;
      }
    }

    if (action === "delete") {
      const id = String(form.get("id") ?? "");
      if (id) {
        await sql`delete from gift_items where id = ${id}`;
      }
    }
  }

  return redirect("/admin/lista-bodas?saved=1");
};
