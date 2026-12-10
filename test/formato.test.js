import test from "node:test";
import assert from "node:assert/strict";
import { formatearNumero, formatearGramos, formatearCantidad } from "../src/formato.js";

test("los números usan punto decimal y no arrastran ceros", () => {
  assert.equal(formatearNumero(1461.7826), "1461.78");
  assert.equal(formatearNumero(1200), "1200");
  assert.equal(formatearNumero(1234.5), "1234.5");
  assert.equal(formatearNumero(0.5), "0.5");
  assert.equal(formatearNumero(0), "0");
});

test("lo que no es número se muestra como raya", () => {
  assert.equal(formatearNumero(Number.NaN), "—");
  assert.equal(formatearNumero(undefined), "—");
});

test("los gramos se muestran enteros", () => {
  assert.equal(formatearGramos(684.63), "685");
  assert.equal(formatearGramos(1460.4), "1460");
  assert.equal(formatearGramos(0.4), "0");
  assert.equal(formatearCantidad(75.4, "g"), "75");
  assert.equal(formatearCantidad(2, "unidad"), "2");
});
