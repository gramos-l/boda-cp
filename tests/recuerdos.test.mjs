// Tests de la sección «Compartir recuerdos»: URL del álbum, QR y estructura.
// Ejecutar con: npm test

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

let vite, R, L;
before(async () => {
  vite = await createServer({ configFile: false, logLevel: "error", server: { middlewareMode: true }, appType: "custom" });
  R = await vite.ssrLoadModule("/src/lib/recuerdos.ts");
  L = await vite.ssrLoadModule("/src/lib/pageLayout.ts");
});
after(() => vite?.close());

test("la URL del álbum usa el dominio desde el que se ve la web", () => {
  assert.equal(R.albumUrl("https://boda.example.com"), "https://boda.example.com/album");
  assert.equal(R.albumUrl("http://127.0.0.1:4321"), "http://127.0.0.1:4321/album");
  assert.equal(R.albumUrl(new URL("https://boda.example.com/algo?x=1")), "https://boda.example.com/album");
});

test("el QR es un SVG sin scripts, con fondo opaco y cambia con la URL", async () => {
  const a = await R.qrSvg("https://boda.example.com/album");
  const b = await R.qrSvg("https://otra.example.com/album");
  assert.match(a, /^<svg[\s>]/);
  assert.doesNotMatch(a, /<script|on\w+=/i);
  assert.match(a, /fill="#fffdf9"/, "fondo claro opaco para que se lea sobre una foto");
  assert.notEqual(a, b);
  assert.equal(a, await R.qrSvg("https://boda.example.com/album"), "misma URL, mismo QR");
});

test("Compartir recuerdos es una sección fija, visible y en el menú por defecto", () => {
  const item = L.defaultLayout().find((i) => i.id === "recuerdos");
  assert.deepEqual(item, { id: "recuerdos", visible: true, inMenu: true });
  assert.equal(L.BUILTIN_LABELS.recuerdos, "Compartir recuerdos");
});

test("en una estructura ya guardada sin ella, aparece al final y oculta", () => {
  // Así está producción: la estructura guardada en el panel no la conoce, y no
  // debe salir en la web hasta que los novios la activen en /admin/estructura.
  const layout = L.normalizeLayout([
    { id: "inicio", visible: true },
    { id: "ceremonia", visible: true, inMenu: true },
  ]);
  const item = layout.find((i) => i.id === "recuerdos");
  assert.equal(item.visible, false);
});
