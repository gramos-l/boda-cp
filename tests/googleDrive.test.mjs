// Tests del cliente de Google Drive con un fetch simulado: comprueban que cada
// función hace la petición que pide la documentación de Google y que entiende
// sus respuestas y errores. No se conectan a Google.
// Ejecutar con: npm test

import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

let vite, G;
before(async () => {
  vite = await createServer({ configFile: false, logLevel: "error", server: { middlewareMode: true }, appType: "custom" });
  G = await vite.ssrLoadModule("/src/lib/googleDrive.ts");
});
after(() => vite?.close());
beforeEach(() => G.clearTokenCache());

const CLIENT = { clientId: "cliente.apps.googleusercontent.com", clientSecret: "secreto" };

/** fetch falso: guarda las peticiones y responde con la siguiente respuesta de la lista. */
function fakeFetch(...responses) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? "GET", headers: new Headers(init.headers), body: init.body });
    const next = responses.shift();
    if (!next) throw new Error(`petición inesperada: ${url}`);
    return next;
  };
  return { fn, calls };
}

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", ...headers } });

const googleError = (status, reason, message = "error") =>
  json({ error: { code: status, message, errors: [{ reason, message }] } }, status);

test("URL de autorización: drive.file, offline y consent", () => {
  const url = new URL(G.buildAuthUrl(CLIENT, "http://localhost:4321/api/admin/album/google-callback", "estado-123"));
  assert.equal(url.origin + url.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  assert.equal(url.searchParams.get("scope"), "https://www.googleapis.com/auth/drive.file");
  assert.equal(url.searchParams.get("access_type"), "offline");
  assert.equal(url.searchParams.get("prompt"), "consent");
  assert.equal(url.searchParams.get("response_type"), "code");
  assert.equal(url.searchParams.get("state"), "estado-123");
});

test("cambiar el código por el refresh token", async () => {
  const { fn, calls } = fakeFetch(json({ refresh_token: "1//refresh", access_token: "ya29.a", expires_in: 3599 }));
  const result = await G.exchangeCode(CLIENT, "codigo", "http://localhost/cb", fn);
  assert.deepEqual(result, { refreshToken: "1//refresh", accessToken: "ya29.a", expiresIn: 3599 });
  const body = new URLSearchParams(String(calls[0].body));
  assert.equal(calls[0].url, "https://oauth2.googleapis.com/token");
  assert.equal(body.get("grant_type"), "authorization_code");
  assert.equal(body.get("code"), "codigo");
});

test("sin refresh token en la respuesta: error claro", async () => {
  const { fn } = fakeFetch(json({ access_token: "ya29.a", expires_in: 3599 }));
  await assert.rejects(G.exchangeCode(CLIENT, "codigo", "http://localhost/cb", fn), (e) => e.reason === "no_refresh_token");
});

test("access token: se reutiliza mientras le quede más de un minuto", async () => {
  let clock = 1_000_000;
  const now = () => clock;
  const { fn, calls } = fakeFetch(
    json({ access_token: "token-1", expires_in: 3600 }),
    json({ access_token: "token-2", expires_in: 3600 }),
  );
  assert.equal(await G.getAccessToken(CLIENT, "1//r", fn, now), "token-1");
  clock += 58 * 60_000;
  assert.equal(await G.getAccessToken(CLIENT, "1//r", fn, now), "token-1");
  assert.equal(calls.length, 1);
  clock += 2 * 60_000; // le queda menos de un minuto: se renueva
  assert.equal(await G.getAccessToken(CLIENT, "1//r", fn, now), "token-2");
  assert.equal(new URLSearchParams(String(calls[1].body)).get("grant_type"), "refresh_token");
});

test("access token: cada cuenta tiene el suyo", async () => {
  const { fn } = fakeFetch(json({ access_token: "a", expires_in: 3600 }), json({ access_token: "b", expires_in: 3600 }));
  assert.equal(await G.getAccessToken(CLIENT, "1//cuenta1", fn), "a");
  assert.equal(await G.getAccessToken(CLIENT, "1//cuenta2", fn), "b");
});

test("permiso revocado (invalid_grant): el error lo dice", async () => {
  const { fn } = fakeFetch(json({ error: "invalid_grant", error_description: "Token has been expired or revoked." }, 400));
  await assert.rejects(G.getAccessToken(CLIENT, "1//r", fn), (e) => e instanceof G.DriveError && e.reason === "invalid_grant");
});

test("crear carpeta dentro de otra", async () => {
  const { fn, calls } = fakeFetch(json({ id: "carpeta-1" }));
  assert.equal(await G.createFolder("tok", "María López", "raiz", fn), "carpeta-1");
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].headers.get("Authorization"), "Bearer tok");
  assert.deepEqual(JSON.parse(calls[0].body), {
    name: "María López",
    mimeType: "application/vnd.google-apps.folder",
    parents: ["raiz"],
  });
});

test("abrir subida reanudable: cabeceras y URL de la sesión", async () => {
  const session = "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=XYZ";
  const { fn, calls } = fakeFetch(new Response(null, { status: 200, headers: { Location: session } }));
  const url = await G.startResumableUpload(
    "tok",
    { name: "IMG_0001.jpg", mimeType: "image/jpeg", size: 4_200_000, parentId: "carpeta-1", origin: "https://boda.example" },
    fn,
  );
  assert.equal(url, session);
  const call = calls[0];
  assert.match(call.url, /^https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files\?uploadType=resumable/);
  assert.equal(call.headers.get("X-Upload-Content-Type"), "image/jpeg");
  assert.equal(call.headers.get("X-Upload-Content-Length"), "4200000");
  assert.equal(call.headers.get("Origin"), "https://boda.example");
  assert.deepEqual(JSON.parse(call.body).parents, ["carpeta-1"]);
});

test("Drive lleno: el error se reconoce como storageQuotaExceeded", async () => {
  const { fn } = fakeFetch(googleError(403, "storageQuotaExceeded", "The user's Drive storage quota has been exceeded."));
  await assert.rejects(
    G.startResumableUpload("tok", { name: "a.jpg", mimeType: "image/jpeg", size: 1, parentId: "p", origin: "https://x" }, fn),
    (e) => e.isQuotaExceeded && e.status === 403,
  );
});

test("información de archivo: el tamaño llega como texto y se convierte", async () => {
  const { fn } = fakeFetch(json({ id: "f1", size: "4200000", parents: ["carpeta-1"], mimeType: "image/jpeg" }));
  assert.deepEqual(await G.getFileInfo("tok", "f1", fn), { id: "f1", size: 4_200_000, parents: ["carpeta-1"], mimeType: "image/jpeg" });
});

test("descargar: alt=media y error si no existe", async () => {
  const ok = fakeFetch(new Response("bytes", { status: 200 }));
  const response = await G.downloadFile("tok", "f1", ok.fn);
  assert.equal(await response.text(), "bytes");
  assert.equal(ok.calls[0].url, "https://www.googleapis.com/drive/v3/files/f1?alt=media");

  const missing = fakeFetch(googleError(404, "notFound"));
  await assert.rejects(G.downloadFile("tok", "f1", missing.fn), (e) => e.isNotFound);
});

test("borrar: un archivo que ya no existe no es un error", async () => {
  const gone = fakeFetch(googleError(404, "notFound"));
  await G.deleteFile("tok", "f1", gone.fn);
  assert.equal(gone.calls[0].method, "DELETE");

  const denied = fakeFetch(googleError(403, "insufficientFilePermissions"));
  await assert.rejects(G.deleteFile("tok", "f1", denied.fn), (e) => e.status === 403);
});

test("espacio de la cuenta: números y cuenta sin límite", async () => {
  const limited = fakeFetch(json({ storageQuota: { limit: "16106127360", usage: "2147483648" } }));
  assert.deepEqual(await G.getStorageQuota("tok", limited.fn), { limit: 16_106_127_360, usage: 2_147_483_648 });

  const unlimited = fakeFetch(json({ storageQuota: { usage: "10" } }));
  assert.deepEqual(await G.getStorageQuota("tok", unlimited.fn), { limit: null, usage: 10 });
});
