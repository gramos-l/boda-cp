import { getDb } from "./db";
import type { GiftItem } from "../data/content";

export async function getOverrides(): Promise<Record<string, string>> {
  const sql = getDb();
  if (!sql) return {};

  try {
    const rows = (await sql`select key, value from site_content`) as Array<{
      key: string;
      value: string;
    }>;
    return Object.fromEntries(rows.map((row) => [row.key, row.value]));
  } catch {
    return {};
  }
}

export async function getGiftItems(lang: "es" | "en"): Promise<GiftItem[]> {
  const sql = getDb();
  if (!sql) return [];

  try {
    const rows = (await sql`
      select category_es, category_en, name_es, name_en, price
      from gift_items
      order by position asc, created_at asc
    `) as Array<{
      category_es: string;
      category_en: string;
      name_es: string;
      name_en: string;
      price: string;
    }>;

    return rows.map((row) => ({
      category: lang === "en" ? row.category_en : row.category_es,
      name: lang === "en" ? row.name_en : row.name_es,
      price: Number(row.price),
    }));
  } catch {
    return [];
  }
}

export interface Photo {
  id: string;
  url: string;
  caption: string | null;
}

export async function getPhotos(): Promise<Photo[]> {
  const sql = getDb();
  if (!sql) return [];

  try {
    return (await sql`
      select id, url, caption from photos order by position asc, created_at asc
    `) as Photo[];
  } catch {
    return [];
  }
}

/**
 * Texto con la fecha límite para confirmar asistencia. La fecha se escribe en
 * /admin/contenido (rsvp_deadline_es / rsvp_deadline_en); mientras esté vacía
 * se usa el texto alternativo sin fecha, para no publicar un hueco.
 */
export function withDeadline(template: string, withoutDeadline: string, deadline: string | undefined): string {
  return deadline ? template.replace("{fecha}", deadline) : withoutDeadline;
}
