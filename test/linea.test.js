import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  lineaDeReceta,
  elegirReceta,
  cambiarCantidad,
  cambiarBase,
  cambiarHarinaTotal,
  cambiarHidratacion,
  cambiarMm,
  intercambiarMm,
} from "../src/linea.js";

const catalogo = JSON.parse(readFileSync(new URL("../src/recetas.json", import.meta.url)));
const receta = (id) => catalogo.recetas.find((r) => r.id === id);
const cerca = (a, b, tolerancia = 0.01) =>
  assert.ok(Math.abs(a - b) <= tolerancia, `${a} no está cerca de ${b}`);

test("la línea nueva toma la harina, la hidratación y la masa madre de la receta", () => {
  const linea = lineaDeReceta(receta("frances"));
  cerca(linea.harinaBase, 400);
  cerca(linea.hidratacionPct, 70);
  assert.deepEqual(linea.mm, { regular: 100, dulce: 0 });
  assert.equal(linea.mmTocado, false);
});

test("cambiar de receta resetea la harina, la hidratación y la masa madre", () => {
  const tocada = {
    ...lineaDeReceta(receta("frances")),
    harinaBase: 300,
    hidratacionPct: 55,
    mm: { regular: 40, dulce: 40 },
    mmTocado: true,
  };
  const nueva = elegirReceta(receta("shokupan"), tocada);
  cerca(nueva.harinaBase, 750);
  cerca(nueva.hidratacionPct, 68);
  assert.deepEqual(nueva.mm, { regular: 0, dulce: 188 });
  assert.equal(nueva.mmTocado, false);
});

test("editar la harina total guarda la harina por unidad y recalcula la masa madre", () => {
  const linea = cambiarHarinaTotal(receta("frances"), lineaDeReceta(receta("frances")), 800);
  cerca(linea.harinaBase, 800);
  assert.deepEqual(linea.mm, { regular: 200, dulce: 0 });
});

test("con la masa madre tocada, editar la harina total no la cambia", () => {
  const linea = {
    ...lineaDeReceta(receta("frances")),
    mm: { regular: 30, dulce: 0 },
    mmTocado: true,
  };
  const nueva = cambiarHarinaTotal(receta("frances"), linea, 800);
  cerca(nueva.harinaBase, 800);
  assert.deepEqual(nueva.mm, { regular: 30, dulce: 0 });
});

test("por piezas, la harina total editada se reparte entre las piezas de la unidad", () => {
  const linea = lineaDeReceta(receta("bonetes"), 6, "piezas");
  const nueva = cambiarHarinaTotal(receta("bonetes"), linea, 202.4);
  cerca(nueva.harinaBase, 404.8);
});

test("con cantidad cero la edición de la harina total no se aplica", () => {
  const linea = lineaDeReceta(receta("bonetes"), 0);
  const nueva = cambiarHarinaTotal(receta("bonetes"), linea, 200);
  assert.equal(nueva, linea);
  cerca(nueva.harinaBase, 404.8);
});

test("cambiar la cantidad recalcula la masa madre mientras no esté tocada", () => {
  const linea = cambiarCantidad(receta("frances"), lineaDeReceta(receta("frances")), 2);
  assert.deepEqual(linea.mm, { regular: 200, dulce: 0 });
});

test("cambiar de base recalcula la masa madre por piezas", () => {
  const linea = cambiarBase(receta("bonetes"), lineaDeReceta(receta("bonetes")), "piezas");
  assert.equal(linea.base, "piezas");
  assert.deepEqual(linea.mm, { regular: 0, dulce: 8 });
});

test("intercambiar los tipos de masa madre marca la masa madre como tocada", () => {
  const linea = intercambiarMm({
    ...lineaDeReceta(receta("frances")),
    mm: { regular: 100, dulce: 0 },
    mmTocado: false,
  });
  assert.deepEqual(linea.mm, { regular: 0, dulce: 100 });
  assert.equal(linea.mmTocado, true);
});

test("cambiar la hidratación no toca la masa madre", () => {
  const original = lineaDeReceta(receta("frances"));
  const nueva = cambiarHidratacion(original, 75);
  cerca(nueva.hidratacionPct, 75);
  assert.deepEqual(nueva.mm, original.mm);
  assert.equal(nueva.mmTocado, original.mmTocado);
});

test("las funciones de edición devuelven una línea nueva", () => {
  const original = lineaDeReceta(receta("frances"));
  const copia = JSON.parse(JSON.stringify(original));

  cambiarHarinaTotal(receta("frances"), original, 800);
  cambiarCantidad(receta("frances"), original, 3);
  cambiarMm(original, "regular", 40);
  intercambiarMm(original);

  assert.deepEqual(original, copia);
});
