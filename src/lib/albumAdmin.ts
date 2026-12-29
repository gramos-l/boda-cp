// Acceso de los novios al álbum, desde el servidor de la web (nunca desde el
// navegador): la web inicia sesión en PocketBase como un superusuario propio
// (POCKETBASE_ADMIN_EMAIL / POCKETBASE_ADMIN_PASSWORD), que salta las reglas de
// acceso y puede ver y borrar cualquier foto y liberar el álbum.
//
// Las rutas /admin/* ya están protegidas por el login del panel (middleware),
// así que esto solo se ejecuta para los novios.

export interface FotoAdmin {
  id: string;
  autor: string;
  propietario: string;
  original: string;
  vista: string;
  miniatura: string;
  nombre_archivo: string;
  created: string;
}

export type CampoArchivo = "original" | "vista" | "miniatura";

export class AlbumAdminError extends Error {}

/** Si faltan las credenciales en las variables de entorno, devuelve null. */
export function credencialesAdmin(): { email: string; password: string } | null {
  const email = process.env.POCKETBASE_ADMIN_EMAIL;
  const password = process.env.POCKETBASE_ADMIN_PASSWORD;
  return email && password ? { email, password } : null;
}

// El token de superusuario dura días en PocketBase; se guarda unos minutos en
// la memoria de la función para no iniciar sesión (bcrypt) en cada petición.
let cache: { pb: string; token: string; hasta: number } | null = null;
const CACHE_MS = 10 * 60 * 1000;

async function pedir(pb: string, ruta: string, init: RequestInit & { token?: string } = {}) {
  const headers = new Headers(init.headers);
  if (init.token) headers.set("Authorization", init.token);
  if (init.body && typeof init.body === "string") headers.set("Content-Type", "application/json");
  const res = await fetch(`${pb}${ruta}`, { ...init, headers, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new AlbumAdminError(`PocketBase respondió ${res.status} en ${ruta}`);
  return res.status === 204 ? null : res.json();
}

async function tokenSuperusuario(pb: string): Promise<string> {
  if (cache && cache.pb === pb && cache.hasta > Date.now()) return cache.token;
  const cred = credencialesAdmin();
  if (!cred) throw new AlbumAdminError("Faltan POCKETBASE_ADMIN_EMAIL / POCKETBASE_ADMIN_PASSWORD");
  const data = await pedir(pb, "/api/collections/_superusers/auth-with-password", {
    method: "POST",
    body: JSON.stringify({ identity: cred.email, password: cred.password }),
  });
  cache = { pb, token: data.token, hasta: Date.now() + CACHE_MS };
  return data.token;
}

/** Hace la petición como superusuario; si el token guardado ya no vale, reintenta una vez con uno nuevo. */
async function comoAdmin(pb: string, ruta: string, init: RequestInit = {}) {
  try {
    return await pedir(pb, ruta, { ...init, token: await tokenSuperusuario(pb) });
  } catch (error) {
    if (!cache) throw error;
    cache = null;
    return pedir(pb, ruta, { ...init, token: await tokenSuperusuario(pb) });
  }
}

export async function resumenAlbum(pb: string) {
  const [fotos, invitados, ajustes] = await Promise.all([
    comoAdmin(pb, "/api/collections/fotos/records?sort=-created&perPage=500&skipTotal=1"),
    comoAdmin(pb, "/api/collections/invitados/records?perPage=1&fields=id"),
    comoAdmin(pb, "/api/collections/ajustes/records?perPage=1"),
  ]);
  return {
    fotos: fotos.items as FotoAdmin[],
    totalInvitados: invitados.totalItems as number,
    ajustesId: ajustes.items[0]?.id as string,
    liberado: ajustes.items[0]?.liberado === true,
  };
}

export async function cambiarLiberado(pb: string, liberado: boolean) {
  const ajustes = await comoAdmin(pb, "/api/collections/ajustes/records?perPage=1");
  const id = ajustes.items[0]?.id;
  if (!id) throw new AlbumAdminError("No existe el registro de ajustes");
  await comoAdmin(pb, `/api/collections/ajustes/records/${id}`, { method: "PATCH", body: JSON.stringify({ liberado }) });
}

export async function borrarFotoAdmin(pb: string, id: string) {
  if (!/^[a-z0-9]{15}$/.test(id)) throw new AlbumAdminError("Id de foto no válido");
  await comoAdmin(pb, `/api/collections/fotos/records/${id}`, { method: "DELETE" });
}

/** Token de archivos del superusuario: abre los archivos protegidos durante unos minutos. */
export async function tokenArchivosAdmin(pb: string): Promise<string> {
  const data = await comoAdmin(pb, "/api/files/token", { method: "POST" });
  return data.token;
}

export function urlArchivoAdmin(pb: string, foto: Pick<FotoAdmin, "id" | CampoArchivo>, campo: CampoArchivo, fileToken: string) {
  const url = new URL(`${pb}/api/files/fotos/${foto.id}/${encodeURIComponent(foto[campo])}`);
  url.searchParams.set("token", fileToken);
  if (campo === "original") url.searchParams.set("download", "1");
  return url.toString();
}

export async function fotoAdmin(pb: string, id: string): Promise<FotoAdmin> {
  if (!/^[a-z0-9]{15}$/.test(id)) throw new AlbumAdminError("Id de foto no válido");
  return comoAdmin(pb, `/api/collections/fotos/records/${id}`);
}
