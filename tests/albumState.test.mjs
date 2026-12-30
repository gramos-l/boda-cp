// Tests del estado del álbum (cerrado / próximamente / abierto / liberado), de la
// apertura por fecha e interruptor, y de la URL de PocketBase. Ejecutar con: npm test

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

let vite, S;
before(async () => {
  vite = await createServer({ configFile: false, logLevel: "error", server: { middlewareMode: true }, appType: "custom" });
  S = await vite.ssrLoadModule("/src/lib/albumState.ts");
});
after(() => vite?.close());

test("cerrado gana a todo: no importa si PocketBase responde o está liberado", () => {
  for (const reachable of [true, false]) {
    for (const liberado of [true, false]) {
      assert.equal(S.resolveAlbumStatus({ open: false, reachable, liberado }), "cerrado");
    }
  }
});

test("abierto pero PocketBase no responde: próximamente", () => {
  assert.equal(S.resolveAlbumStatus({ open: true, reachable: false, liberado: false }), "proximamente");
  assert.equal(S.resolveAlbumStatus({ open: true, reachable: false, liberado: true }), "proximamente");
});

test("abierto y responde: abierto hasta que los novios lo liberan", () => {
  assert.equal(S.resolveAlbumStatus({ open: true, reachable: true, liberado: false }), "abierto");
  assert.equal(S.resolveAlbumStatus({ open: true, reachable: true, liberado: true }), "liberado");
});

test("abre a las 00:00 del día de la boda, en la zona horaria de la fecha", () => {
  const opensAt = S.albumOpensAt("2027-11-27T18:00:00+01:00");
  assert.equal(opensAt.toISOString(), "2027-11-26T23:00:00.000Z");
  assert.equal(S.formatOpeningDate(opensAt), "27 de noviembre de 2027");
  assert.equal(S.albumOpensAt("2027-06-05T12:00:00Z").toISOString(), "2027-06-05T00:00:00.000Z");
  assert.throws(() => S.albumOpensAt("27/11/2027"));
});

test("la fecha de la web es la del 27 de noviembre de 2027", () => {
  assert.equal(S.formatOpeningDate(S.ALBUM_OPENS_AT), "27 de noviembre de 2027");
});

test("interruptor: auto depende de la fecha; abierto y cerrado la ignoran", () => {
  const opensAt = new Date("2027-11-26T23:00:00Z");
  const antes = new Date("2027-11-26T22:59:59Z");
  const justo = new Date("2027-11-26T23:00:00Z");
  assert.equal(S.isOpenNow({ modo: "auto", now: antes, opensAt }), false);
  assert.equal(S.isOpenNow({ modo: "auto", now: justo, opensAt }), true);
  assert.equal(S.isOpenNow({ modo: "abierto", now: antes, opensAt }), true);
  assert.equal(S.isOpenNow({ modo: "cerrado", now: justo, opensAt }), false);
});

test("interruptor: cualquier valor desconocido o vacío es auto", () => {
  assert.equal(S.cleanModo("abierto"), "abierto");
  assert.equal(S.cleanModo("cerrado"), "cerrado");
  for (const raw of ["auto", "ABIERTO", "", "sí", undefined, null]) assert.equal(S.cleanModo(raw), "auto", String(raw));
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
