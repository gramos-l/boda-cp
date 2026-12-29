// Tests del estado del álbum (próximamente / abierto / liberado).
// Ejecutar con: npm test

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

let vite, S;
before(async () => {
  vite = await createServer({ configFile: false, logLevel: "error", server: { middlewareMode: true }, appType: "custom" });
  S = await vite.ssrLoadModule("/src/lib/albumState.ts");
});
after(() => vite?.close());

test("sin cuenta de Drive: próximamente, aunque el panel diga otra cosa", () => {
  for (const storedState of [undefined, "", "abierto", "liberado"]) {
    assert.equal(S.resolveAlbumStatus({ hasDriveAccount: false, storedState }), "proximamente", String(storedState));
  }
});

test("con cuenta: abierto hasta que los novios lo liberan", () => {
  assert.equal(S.resolveAlbumStatus({ hasDriveAccount: true, storedState: undefined }), "abierto");
  assert.equal(S.resolveAlbumStatus({ hasDriveAccount: true, storedState: "abierto" }), "abierto");
  assert.equal(S.resolveAlbumStatus({ hasDriveAccount: true, storedState: "liberado" }), "liberado");
});

test("un valor raro guardado no libera el álbum por error", () => {
  for (const storedState of ["Liberado", "liberado ", "true", "1"]) {
    assert.equal(S.resolveAlbumStatus({ hasDriveAccount: true, storedState }), "abierto", storedState);
  }
});
