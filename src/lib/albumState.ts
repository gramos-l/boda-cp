import { getSiteContent } from "./content";

// En qué estado está el álbum de fotos. Las fotos y los invitados viven en un
// servidor PocketBase aparte (el Mac de casa, expuesto con un túnel); esta web
// solo sabe su URL y le pregunta.
//
//   proximamente → no hay URL de PocketBase, o no responde (Mac apagado, túnel
//                  caído): la página explica cómo funcionará, sin errores.
//   abierto      → los invitados suben fotos y cada uno ve (y puede borrar) solo
//                  las suyas.
//   liberado     → los novios liberaron el álbum: ya no se sube nada y todos
//                  ven todas. Lo marca el registro «ajustes» de PocketBase.

export type AlbumStatus = "proximamente" | "abierto" | "liberado";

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
export function resolveAlbumStatus(input: { reachable: boolean; liberado: boolean }): AlbumStatus {
  if (!input.reachable) return "proximamente";
  return input.liberado ? "liberado" : "abierto";
}

export interface AlbumConfig {
  status: AlbumStatus;
  pocketbaseUrl: string | null;
}

/** Cuánto se espera a PocketBase antes de dar el álbum por apagado. */
const TIMEOUT_MS = 2500;

export async function getAlbumConfig(locals: App.Locals): Promise<AlbumConfig> {
  const content = await getSiteContent(locals);
  const pocketbaseUrl = cleanPocketbaseUrl(content[POCKETBASE_URL_KEY] || process.env.POCKETBASE_URL);
  if (!pocketbaseUrl) return { status: "proximamente", pocketbaseUrl: null };

  try {
    const response = await fetch(`${pocketbaseUrl}/api/collections/ajustes/records?perPage=1`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return { status: "proximamente", pocketbaseUrl };
    const body = (await response.json()) as { items?: Array<{ liberado?: unknown }> };
    const liberado = body.items?.[0]?.liberado === true;
    return { status: resolveAlbumStatus({ reachable: true, liberado }), pocketbaseUrl };
  } catch {
    return { status: "proximamente", pocketbaseUrl };
  }
}
