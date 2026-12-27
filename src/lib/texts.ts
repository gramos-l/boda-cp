// Textos de la web editables desde /admin/textos.
//
// content.ts tiene los textos por defecto. Cada texto cambiado en el panel se
// guarda en site_content con la clave `text:<idioma>:<ruta>` (por ejemplo
// `text:es:ceremonia.heading` o `text:en:informacion.items.1.answer`) y aquí
// se mezcla encima. Si en el panel se deja vacío, vuelve el texto por defecto.

import { content, type Lang } from "../data/content";
import { getSiteContent } from "./content";

/** Las mismas formas que content.ts, pero con string en vez de los literales de `as const`. */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? Widen<U>[]
    : T extends object
      ? { -readonly [K in keyof T]: Widen<T[K]> }
      : T;

export type Texts = Widen<(typeof content)["es"]>;

/** Claves que no son texto para personas y no se editan desde el panel. */
const NOT_EDITABLE = new Set(["lang", "weddingDate"]);

/**
 * Textos que son iguales en los dos idiomas (nombres, direcciones, IBAN...):
 * en el panel salen una sola vez y se guardan para ES y EN a la vez.
 */
export const SHARED_PATHS = new Set([
  "hero.couple",
  "hero.eyebrow",
  "ceremonia.venue",
  "ceremonia.address",
  "ceremonia.mapQuery",
  "celebracion.venue",
  "celebracion.address",
  "celebracion.mapQuery",
  "listaBodas.iban",
  "contacto.people.0.name",
  "contacto.people.0.phone",
  "contacto.people.1.name",
  "contacto.people.1.phone",
  "footer.monogram",
  "footer.signature",
]);

export const textKey = (lang: Lang, path: string) => `text:${lang}:${path}`;

export interface TextField {
  path: string;
  es: string;
  en: string;
}

/** Recorre content.ts y devuelve cada texto editable con su ruta y su valor por defecto en ES y EN. */
export function listTextFields(): TextField[] {
  const fields: TextField[] = [];
  const walk = (es: unknown, en: unknown, path: string[]) => {
    if (typeof es === "string") {
      fields.push({ path: path.join("."), es, en: typeof en === "string" ? en : "" });
      return;
    }
    if (es && typeof es === "object") {
      for (const [key, value] of Object.entries(es)) {
        if (NOT_EDITABLE.has(key)) continue;
        walk(value, (en as Record<string, unknown> | undefined)?.[key], [...path, key]);
      }
    }
  };
  walk(content.es, content.en, []);
  return fields;
}

/** Textos de un idioma con los cambios del panel ya aplicados. */
export async function getTexts(locals: App.Locals, lang: Lang): Promise<Texts> {
  const overrides = await getSiteContent(locals);
  // Copia para no tocar el objeto compartido de content.ts. El `unknown` es porque
  // `as const` tipa los textos como literales exactos y Texts los ensancha a string.
  const texts = structuredClone(content[lang]) as unknown as Texts;
  const prefix = `text:${lang}:`;

  for (const [key, value] of Object.entries(overrides)) {
    if (!key.startsWith(prefix) || value.trim() === "") continue;
    setPath(texts, key.slice(prefix.length).split("."), value);
  }
  return texts;
}

/** Escribe `value` en la ruta solo si esa ruta ya existe y es un texto (una clave vieja no crea campos nuevos). */
function setPath(target: unknown, path: string[], value: string) {
  let node = target as Record<string, unknown>;
  for (const key of path.slice(0, -1)) {
    const next = node?.[key];
    if (!next || typeof next !== "object") return;
    node = next as Record<string, unknown>;
  }
  const last = path[path.length - 1];
  if (typeof node?.[last] === "string") node[last] = value;
}

/**
 * Sustituye {fecha} por la fecha límite para confirmar. Si todavía no hay fecha,
 * usa el texto alternativo sin fecha, para no publicar un hueco.
 */
export function withDeadline(template: string, withoutDeadline: string, deadline: string): string {
  if (!template.includes("{fecha}")) return template;
  return deadline.trim() ? template.replace("{fecha}", deadline.trim()) : withoutDeadline;
}
