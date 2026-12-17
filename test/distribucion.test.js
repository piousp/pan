import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const dist = new URL("../dist/", import.meta.url);
const html = readFileSync(new URL("index.html", dist), "utf8");

test("el build entrega un solo archivo", () => {
  const archivos = readdirSync(dist).filter((nombre) => nombre !== ".gitkeep");
  assert.deepEqual(archivos, ["index.html"]);
});

test("el HTML no carga nada de la red", () => {
  assert.equal(/<script[^>]+src=/.test(html), false, "hay un script externo");
  assert.equal(/<link[^>]+rel=["']stylesheet/.test(html), false, "hay una hoja externa");
  assert.equal(/@import/.test(html), false, "hay un import de CSS");
  assert.equal(/url\(\s*["']?https?:/.test(html), false, "hay un url() remoto");
  assert.equal(/<(img|iframe|video|audio)[^>]+src=["']https?:/.test(html), false, "hay un recurso remoto");
});

test("el HTML trae viewport y monta la app", () => {
  assert.match(html, /name="viewport"/);
  assert.match(html, /id="app"/);
});

test("el HTML publicado trae los campos nuevos", () => {
  assert.match(html, /Harina total/);
  assert.match(html, /Hidratación/);
  assert.match(html, /Intercambiar/);
});
