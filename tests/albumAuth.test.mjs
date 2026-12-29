// Tests de la identidad de los invitados del álbum: nombre, PIN, límite de
// intentos y cookie firmada.
// Ejecutar con: npm test   (sin base de datos ni variables de entorno)

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

let vite, A;
before(async () => {
  vite = await createServer({ configFile: false, logLevel: "error", server: { middlewareMode: true }, appType: "custom" });
  A = await vite.ssrLoadModule("/src/lib/albumAuth.ts");
});
after(() => vite?.close());

const SECRET = "secreto-de-prueba";

test("nombre: limpia espacios y la clave ignora tildes y mayúsculas", () => {
  assert.equal(A.cleanName("  María   López "), "María López");
  assert.equal(A.nameKey("  María   López "), "maria lopez");
  assert.equal(A.nameKey("MARÍA LÓPEZ"), A.nameKey("maria lopez"));
  assert.equal(A.nameKey("Íñigo"), "inigo");
});

test("nombre: entre 2 y 60 caracteres", () => {
  assert.equal(A.isValidName("A"), false);
  assert.equal(A.isValidName("Al"), true);
  assert.equal(A.isValidName("x".repeat(60)), true);
  assert.equal(A.isValidName("x".repeat(61)), false);
});

test("PIN: exactamente 4 cifras", () => {
  for (const ok of ["0000", "1234", "9876"]) assert.equal(A.isValidPin(ok), true, ok);
  for (const bad of ["123", "12345", "12a4", " 1234", "", "١٢٣٤"]) assert.equal(A.isValidPin(bad), false, bad);
});

test("PIN: el hash verifica el PIN correcto y rechaza los demás", async () => {
  const hash = await A.hashPin("4821");
  assert.match(hash, /^scrypt\$[^$]+\$[^$]+$/);
  assert.equal(hash.includes("4821"), false);
  assert.equal(await A.verifyPin("4821", hash), true);
  assert.equal(await A.verifyPin("4822", hash), false);
  assert.equal(await A.verifyPin("4821", "basura"), false);
});

test("PIN: el mismo PIN da hashes distintos (sal aleatoria)", async () => {
  const a = await A.hashPin("1111");
  const b = await A.hashPin("1111");
  assert.notEqual(a, b);
  assert.equal(await A.verifyPin("1111", a), true);
  assert.equal(await A.verifyPin("1111", b), true);
});

test("intentos: bloquea al quinto fallo durante 15 minutos", () => {
  const now = new Date("2027-11-27T22:00:00Z");
  let state = null;
  for (let i = 1; i < A.MAX_FAILURES; i++) {
    state = A.registerFailure(state, now);
    assert.equal(state.failures, i);
    assert.equal(A.isLocked(state, now), false);
  }
  state = A.registerFailure(state, now);
  assert.equal(A.isLocked(state, now), true);
  assert.equal(A.isLocked(state, new Date(now.getTime() + 14 * 60_000)), true);
  assert.equal(A.isLocked(state, new Date(now.getTime() + 15 * 60_000 + 1)), false);
});

test("intentos: tras el bloqueo vuelve a contar desde cero", () => {
  const now = new Date("2027-11-27T22:00:00Z");
  const later = new Date(now.getTime() + 16 * 60_000);
  const locked = { failures: 0, lockedUntil: new Date(now.getTime() + 15 * 60_000) };
  assert.deepEqual(A.registerFailure(locked, later), { failures: 1, lockedUntil: null });
});

test("cookie: la firma valida al invitado y no se puede falsificar", () => {
  const id = "3f2b6c1e-0000-4000-8000-000000000001";
  const token = A.createGuestToken(id, SECRET);
  assert.equal(A.readGuestToken(token, SECRET), id);

  // Otro id con la firma del primero, otro secreto, o basura: todo rechazado.
  const otherId = "3f2b6c1e-0000-4000-8000-000000000002";
  assert.equal(A.readGuestToken(`${otherId}.${token.split(".")[1]}`, SECRET), null);
  assert.equal(A.readGuestToken(token, "otro-secreto"), null);
  for (const bad of [undefined, "", "sin-punto", ".firma", `${id}.`]) {
    assert.equal(A.readGuestToken(bad, SECRET), null, String(bad));
  }
});
