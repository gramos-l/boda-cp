// Cliente mínimo de la API de Google Drive v3, con fetch y sin dependencias.
//
// Solo lo que necesita el álbum: autorizar una cuenta (OAuth), renovar el
// permiso, crear carpetas, abrir subidas reanudables, leer, borrar y consultar
// el espacio. Usa el permiso drive.file: la app solo ve los archivos que ella
// misma ha creado, nunca el resto del Drive de la cuenta.
//
// Ninguna función lee el entorno: reciben credenciales y, opcionalmente, un
// fetch, para poder probarlas sin Google (ver tests/googleDrive.test.mjs).

export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
export const FOLDER_MIME = "application/vnd.google-apps.folder";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const FILES_URL = "https://www.googleapis.com/drive/v3/files";
const UPLOAD_URL = "https://www.googleapis.com/upload/drive/v3/files";
const ABOUT_URL = "https://www.googleapis.com/drive/v3/about";

type FetchFn = typeof fetch;

export interface OAuthClient {
  clientId: string;
  clientSecret: string;
}

/** Error de Google con el código HTTP y el motivo (p. ej. «storageQuotaExceeded»). */
export class DriveError extends Error {
  constructor(
    readonly status: number,
    readonly reason: string | null,
    message: string,
  ) {
    super(message);
    this.name = "DriveError";
  }

  get isQuotaExceeded(): boolean {
    return this.reason === "storageQuotaExceeded";
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }
}

async function failure(response: Response, what: string): Promise<DriveError> {
  let reason: string | null = null;
  let message = `${what}: HTTP ${response.status}`;
  try {
    const body = (await response.json()) as {
      error?: { message?: string; errors?: Array<{ reason?: string }> } | string;
      error_description?: string;
    };
    if (typeof body.error === "object") {
      reason = body.error.errors?.[0]?.reason ?? null;
      if (body.error.message) message = `${what}: ${body.error.message}`;
    } else if (typeof body.error === "string") {
      // Errores de OAuth: { error: "invalid_grant", error_description: "..." }
      reason = body.error;
      if (body.error_description) message = `${what}: ${body.error_description}`;
    }
  } catch {
    // Respuesta sin JSON: se queda el código HTTP.
  }
  return new DriveError(response.status, reason, message);
}

// ── OAuth: conectar una cuenta ─────────────────────────────────────────────

/**
 * Página de Google donde el dueño de la cuenta autoriza la app.
 * access_type=offline pide un refresh token (el permiso que no caduca) y
 * prompt=consent obliga a Google a darlo aunque la cuenta ya hubiera
 * autorizado antes: sin él, solo lo da la primera vez.
 */
export function buildAuthUrl(client: Pick<OAuthClient, "clientId">, redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: client.clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: DRIVE_SCOPE,
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `${AUTH_URL}?${params}`;
}

/** Cambia el código que devuelve Google por el refresh token de la cuenta. */
export async function exchangeCode(
  client: OAuthClient,
  code: string,
  redirectUri: string,
  fetchFn: FetchFn = fetch,
): Promise<{ refreshToken: string; accessToken: string; expiresIn: number }> {
  const response = await fetchFn(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: client.clientId,
      client_secret: client.clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!response.ok) throw await failure(response, "No se pudo conectar la cuenta");
  const body = (await response.json()) as { refresh_token?: string; access_token: string; expires_in: number };
  if (!body.refresh_token) {
    throw new DriveError(400, "no_refresh_token", "Google no ha devuelto el refresh token");
  }
  return { refreshToken: body.refresh_token, accessToken: body.access_token, expiresIn: body.expires_in };
}

// ── Permiso de acceso (access token) ───────────────────────────────────────

interface CachedToken {
  token: string;
  expiresAt: number;
}

// Un access token dura alrededor de una hora. Se guarda en memoria y se
// reutiliza mientras le quede más de un minuto, en vez de pedir uno nuevo por
// cada imagen. Cada instancia de la función tiene su propia caché; no pasa nada
// si dos piden token a la vez.
const tokenCache = new Map<string, CachedToken>();
const EXPIRY_MARGIN_MS = 60_000;

export function clearTokenCache(): void {
  tokenCache.clear();
}

export async function getAccessToken(
  client: OAuthClient,
  refreshToken: string,
  fetchFn: FetchFn = fetch,
  now: () => number = Date.now,
): Promise<string> {
  const cached = tokenCache.get(refreshToken);
  if (cached && cached.expiresAt - EXPIRY_MARGIN_MS > now()) return cached.token;

  const response = await fetchFn(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: client.clientId,
      client_secret: client.clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!response.ok) throw await failure(response, "No se pudo renovar el permiso de Drive");
  const body = (await response.json()) as { access_token: string; expires_in: number };
  tokenCache.set(refreshToken, { token: body.access_token, expiresAt: now() + body.expires_in * 1000 });
  return body.access_token;
}

// ── Archivos ───────────────────────────────────────────────────────────────

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Crea una carpeta (dentro de parentId, si se da) y devuelve su id. */
export async function createFolder(
  token: string,
  name: string,
  parentId: string | null,
  fetchFn: FetchFn = fetch,
): Promise<string> {
  const response = await fetchFn(`${FILES_URL}?fields=id`, {
    method: "POST",
    headers: { ...auth(token), "Content-Type": "application/json" },
    body: JSON.stringify({ name, mimeType: FOLDER_MIME, ...(parentId ? { parents: [parentId] } : {}) }),
  });
  if (!response.ok) throw await failure(response, "No se pudo crear la carpeta");
  return ((await response.json()) as { id: string }).id;
}

export interface UploadRequest {
  name: string;
  mimeType: string;
  size: number;
  parentId: string;
  /**
   * Origen de la web (p. ej. «https://boda.example»). Se manda como cabecera
   * Origin al abrir la sesión para que el navegador pueda subir directamente a
   * la URL que devuelve Google. Pendiente de comprobar con credenciales reales.
   */
  origin: string;
}

/**
 * Abre una subida reanudable y devuelve la URL de la sesión, donde el navegador
 * hará el PUT con los bytes. La URL vale una semana y no lleva el access token:
 * quien la tenga puede subir ESE archivo, y nada más.
 */
export async function startResumableUpload(
  token: string,
  upload: UploadRequest,
  fetchFn: FetchFn = fetch,
): Promise<string> {
  const response = await fetchFn(`${UPLOAD_URL}?uploadType=resumable&fields=id,size`, {
    method: "POST",
    headers: {
      ...auth(token),
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": upload.mimeType,
      "X-Upload-Content-Length": String(upload.size),
      Origin: upload.origin,
    },
    body: JSON.stringify({ name: upload.name, mimeType: upload.mimeType, parents: [upload.parentId] }),
  });
  if (!response.ok) throw await failure(response, "No se pudo abrir la subida");
  const location = response.headers.get("Location");
  if (!location) throw new DriveError(502, null, "Google no ha devuelto la URL de la subida");
  return location;
}

/** Datos de un archivo ya subido: para comprobar que existe y que mide lo que dice el navegador. */
export async function getFileInfo(
  token: string,
  fileId: string,
  fetchFn: FetchFn = fetch,
): Promise<{ id: string; size: number; parents: string[]; mimeType: string }> {
  const response = await fetchFn(`${FILES_URL}/${encodeURIComponent(fileId)}?fields=id,size,parents,mimeType`, {
    headers: auth(token),
  });
  if (!response.ok) throw await failure(response, "No se encontró el archivo");
  const body = (await response.json()) as { id: string; size?: string; parents?: string[]; mimeType: string };
  return { id: body.id, size: Number(body.size ?? 0), parents: body.parents ?? [], mimeType: body.mimeType };
}

/** Descarga el contenido de un archivo. Devuelve la respuesta tal cual para pasarla en streaming. */
export async function downloadFile(token: string, fileId: string, fetchFn: FetchFn = fetch): Promise<Response> {
  const response = await fetchFn(`${FILES_URL}/${encodeURIComponent(fileId)}?alt=media`, { headers: auth(token) });
  if (!response.ok) throw await failure(response, "No se pudo leer el archivo");
  return response;
}

/** Borra un archivo para siempre. Si ya no existía, no es un error. */
export async function deleteFile(token: string, fileId: string, fetchFn: FetchFn = fetch): Promise<void> {
  const response = await fetchFn(`${FILES_URL}/${encodeURIComponent(fileId)}`, {
    method: "DELETE",
    headers: auth(token),
  });
  if (response.ok || response.status === 404) return;
  throw await failure(response, "No se pudo borrar el archivo");
}

/**
 * Espacio de la cuenta en bytes. limit es null si la cuenta no tiene límite.
 * usage cuenta Drive, Gmail y Google Fotos juntos.
 */
export async function getStorageQuota(
  token: string,
  fetchFn: FetchFn = fetch,
): Promise<{ limit: number | null; usage: number }> {
  const response = await fetchFn(`${ABOUT_URL}?fields=storageQuota`, { headers: auth(token) });
  if (!response.ok) throw await failure(response, "No se pudo leer el espacio de la cuenta");
  const { storageQuota } = (await response.json()) as { storageQuota: { limit?: string; usage?: string } };
  return {
    limit: storageQuota.limit ? Number(storageQuota.limit) : null,
    usage: Number(storageQuota.usage ?? 0),
  };
}
