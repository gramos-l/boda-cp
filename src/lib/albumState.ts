import { getDb } from "./db";
import { getSiteContent } from "./content";

// En qué estado está el álbum de fotos:
//
//   proximamente → aún no hay ninguna cuenta de Drive conectada: no se puede
//                  subir nada. La página explica cómo funcionará.
//   abierto      → los invitados suben fotos y cada uno ve (y puede borrar) solo
//                  las suyas.
//   liberado     → los novios pulsaron «Liberar fotos»: ya no se sube nada y
//                  todos ven todas. Solo los novios pueden borrar.
//
// El paso de abierto a liberado lo guarda el panel en site_content.

export type AlbumStatus = "proximamente" | "abierto" | "liberado";

export const ALBUM_STATE_KEY = "album:state";

/** La decisión, sin base de datos ni entorno, para poder probarla. */
export function resolveAlbumStatus(input: { hasDriveAccount: boolean; storedState: string | undefined }): AlbumStatus {
  if (!input.hasDriveAccount) return "proximamente";
  return input.storedState === "liberado" ? "liberado" : "abierto";
}

/**
 * ¿Hay alguna cuenta de Drive utilizable? Tiene que estar en la tabla Y tener
 * su permiso en GOOGLE_REFRESH_TOKEN_<id>. Si la tabla aún no existe (la
 * migración db/005_album.sql sin aplicar) o no hay base de datos, no hay cuenta.
 */
async function hasDriveAccount(): Promise<boolean> {
  const sql = getDb();
  if (!sql) return false;
  try {
    const rows = (await sql`select id from album_drive_accounts`) as Array<{ id: number }>;
    // process.env y no import.meta.env: el nombre de la variable depende del id,
    // y Vite solo sustituye import.meta.env.NOMBRE cuando el nombre es fijo.
    return rows.some((row) => Boolean(process.env[`GOOGLE_REFRESH_TOKEN_${row.id}`]));
  } catch {
    return false;
  }
}

export async function getAlbumStatus(locals: App.Locals): Promise<AlbumStatus> {
  const [account, content] = await Promise.all([hasDriveAccount(), getSiteContent(locals)]);
  return resolveAlbumStatus({ hasDriveAccount: account, storedState: content[ALBUM_STATE_KEY] });
}
