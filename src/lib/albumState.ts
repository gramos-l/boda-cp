import { getSiteContent } from "./content";
import { content } from "../data/content";

// En qué estado está el álbum de fotos. Las fotos y los invitados viven en un
// servidor PocketBase aparte (el Mac de casa, expuesto con un túnel); esta web
// solo sabe su URL y le pregunta.
//
//   cerrado      → todavía no es el día (o los novios lo han cerrado desde el
//                  panel): la página explica cuándo abre y cómo funcionará. No
//                  se pregunta a PocketBase, así que funciona con el Mac apagado.
//   proximamente → debería estar abierto, pero no hay URL de PocketBase o no
//                  responde (Mac apagado, túnel caído): aviso de que vuelva en
//                  un rato, sin errores.
//   abierto      → los invitados suben fotos y cada uno ve (y puede borrar) solo
//                  las suyas.
//   liberado     → los novios liberaron el álbum: ya no se sube nada y todos
//                  ven todas. Lo marca el registro «ajustes» de PocketBase.

export type AlbumStatus = "cerrado" | "proximamente" | "abierto" | "liberado";

/**
 * Interruptor del panel (/admin/album), guardado en site_content:
 *   auto    → cerrado hasta el día de la boda a las 00:00 (hora de la boda) y
 *             abierto desde entonces. Es lo que vale si no hay nada guardado.
 *   abierto → abierto ya, sea el día que sea (pruebas, ensayo general).
 *   cerrado → cerrado, sea el día que sea (si algo va mal).
 */
export type AlbumModo = "auto" | "abierto" | "cerrado";
export const ALBUM_MODO_KEY = "album:modo";

export function cleanModo(raw: string | undefined | null): AlbumModo {
  return raw === "abierto" || raw === "cerrado" ? raw : "auto";
}

/**
 * Las 00:00 del día de la boda, en la zona horaria de la fecha
 * (content.hero.weddingDate, p. ej. "2027-11-27T18:00:00+01:00" → 27/11 00:00 +01:00).
 */
export function albumOpensAt(weddingDate: string): Date {
  const match = /^(\d{4}-\d{2}-\d{2})T[^Z+-]*(Z|[+-]\d{2}:\d{2})$/.exec(weddingDate.trim());
  if (!match) throw new Error(`weddingDate con formato inesperado: ${weddingDate}`);
  return new Date(`${match[1]}T00:00:00${match[2]}`);
}

export const ALBUM_OPENS_AT = albumOpensAt(content.hero.weddingDate);

/** «27 de noviembre de 2027», en hora de Madrid. */
export function formatOpeningDate(date: Date): string {
  return date.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
}

/** ¿Está abierto para los invitados según el interruptor y la fecha? */
export function isOpenNow(input: { modo: AlbumModo; now: Date; opensAt: Date }): boolean {
  if (input.modo === "abierto") return true;
  if (input.modo === "cerrado") return false;
  return input.now.getTime() >= input.opensAt.getTime();
}

/**
 * Clave de site_content con la URL pública de PocketBase. Va en la base de datos
 * y no en una variable de entorno porque la URL del túnel de prueba cambia cada
 * vez que se arranca, y una variable de Vercel obliga a redesplegar.
 * POCKETBASE_URL (entorno) se usa si la clave está vacía.
 */
export const POCKETBASE_URL_KEY = "album:pocketbase_url";

/** Solo HTTPS (o http://localhost para desarrollo), sin barra final. Si no, null. */
export function cleanPocketbaseUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const isLocal = url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1");
  if (url.protocol !== "https:" && !isLocal) return null;
  return url.origin;
}

/** La decisión, sin red, para poder probarla. */
export function resolveAlbumStatus(input: { open: boolean; reachable: boolean; liberado: boolean }): AlbumStatus {
  if (!input.open) return "cerrado";
  if (!input.reachable) return "proximamente";
  return input.liberado ? "liberado" : "abierto";
}

export interface AlbumConfig {
  status: AlbumStatus;
  pocketbaseUrl: string | null;
  modo: AlbumModo;
  opensAt: Date;
}

/** Cuánto se espera a PocketBase antes de dar el álbum por apagado. */
const TIMEOUT_MS = 2500;

/**
 * Estado del álbum para esta petición. `ignorarCierre` es para el panel de los
 * novios: ellos ven y gestionan las fotos aunque el álbum esté cerrado a los
 * invitados.
 */
export async function getAlbumConfig(locals: App.Locals, options: { ignorarCierre?: boolean } = {}): Promise<AlbumConfig> {
  const siteContent = await getSiteContent(locals);
  const modo = cleanModo(siteContent[ALBUM_MODO_KEY]);
  const opensAt = ALBUM_OPENS_AT;
  const open = options.ignorarCierre === true || isOpenNow({ modo, now: new Date(), opensAt });
  const pocketbaseUrl = cleanPocketbaseUrl(siteContent[POCKETBASE_URL_KEY] || process.env.POCKETBASE_URL);
  const base = { modo, opensAt };

  // Cerrado: ni se pregunta a PocketBase (la página no depende de que esté vivo).
  if (!open) return { ...base, status: "cerrado", pocketbaseUrl: null };
  if (!pocketbaseUrl) return { ...base, status: "proximamente", pocketbaseUrl: null };

  try {
    const response = await fetch(`${pocketbaseUrl}/api/collections/ajustes/records?perPage=1`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return { ...base, status: "proximamente", pocketbaseUrl };
    const body = (await response.json()) as { items?: Array<{ liberado?: unknown }> };
    const liberado = body.items?.[0]?.liberado === true;
    return { ...base, status: resolveAlbumStatus({ open: true, reachable: true, liberado }), pocketbaseUrl };
  } catch {
    return { ...base, status: "proximamente", pocketbaseUrl };
  }
}
