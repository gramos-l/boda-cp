// Tests del estado del álbum (próximamente / abierto / liberado) y de la URL
// de PocketBase. Ejecutar con: npm test

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

let vite, S;
before(async () => {
  vite = await createServer({ configFile: false, logLevel: "error", server: { middlewareMode: true }, appType: "custom" });
  S = await vite.ssrLoadModule("/src/lib/albumState.ts");
});
after(() => vite?.close());

test("si PocketBase no responde: próximamente, diga lo que diga «liberado»", () => {
  assert.equal(S.resolveAlbumStatus({ reachable: false, liberado: false }), "proximamente");
  assert.equal(S.resolveAlbumStatus({ reachable: false, liberado: true }), "proximamente");
});

test("si responde: abierto hasta que los novios lo liberan", () => {
  assert.equal(S.resolveAlbumStatus({ reachable: true, liberado: false }), "abierto");
  assert.equal(S.resolveAlbumStatus({ reachable: true, liberado: true }), "liberado");
});

test("URL de PocketBase: solo https (o localhost) y sin barra final", () => {
  assert.equal(S.cleanPocketbaseUrl("https://algo.trycloudflare.com/"), "https://algo.trycloudflare.com");
  assert.equal(S.cleanPocketbaseUrl("  https://pb.example/ruta?x=1 "), "https://pb.example");
  assert.equal(S.cleanPocketbaseUrl("http://127.0.0.1:8090"), "http://127.0.0.1:8090");
  assert.equal(S.cleanPocketbaseUrl("http://localhost:8090"), "http://localhost:8090");
  for (const bad of ["http://pb.example", "javascript:alert(1)", "no es una url", "", undefined, null]) {
    assert.equal(S.cleanPocketbaseUrl(bad), null, String(bad));
  }
});
