import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  calcularPan,
  calcularTanda,
  compararInventario,
  masaMadrePorDefecto,
  harinaDeLinea,
  harinaBaseDesdeTotal,
} from "../src/calculo.js";
import { lineaDeReceta, cambiarHidratacion } from "../src/linea.js";

const catalogo = JSON.parse(readFileSync(new URL("../src/recetas.json", import.meta.url)));
const receta = (id) => catalogo.recetas.find((r) => r.id === id);
const cerca = (a, b, tolerancia = 0.01) =>
  assert.ok(Math.abs(a - b) <= tolerancia, `${a} no está cerca de ${b}`);

function lineaConMm(id, mm, extra = {}) {
  const r = receta(id);
  return {
    recetaId: id,
    cantidad: 1,
    base: "unidades",
    harinaBase: r.harinaTotal,
    hidratacionPct: r.hidratacionPct,
    mm,
    ...extra,
  };
}

function fila(valor, id) {
  return valor.pesaje.find((f) => f.id === id);
}

test("la harina, el líquido, la hidratación y la sal no cambian con los gramos de masa madre", () => {
  const r = receta("frances");
  const con30 = calcularPan(r, catalogo, lineaConMm("frances", { regular: 30, dulce: 0 }));
  const con250 = calcularPan(r, catalogo, lineaConMm("frances", { regular: 250, dulce: 0 }));
  assert.equal(con30.ok, true);
  assert.equal(con250.ok, true);

  for (const valor of [con30.valor, con250.valor]) {
    cerca(valor.harinaTotal, 400);
    cerca(valor.liquidoTotal, 280);
    cerca(valor.hidratacionPct, 70);
    cerca(fila(valor, "sal").cantidad, 8);
  }
  cerca(con30.valor.harinaFuerte, 385);
  cerca(con250.valor.harinaFuerte, 275);
});

test("el pan francés descuenta de la harina y del agua lo que trae la masa madre", () => {
  const resultado = calcularPan(
    receta("frances"),
    catalogo,
    lineaConMm("frances", { regular: 150, dulce: 0 }),
  );
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  const harina = fila(v, "harinaFuerte");
  cerca(harina.cantidad, 325);
  cerca(harina.total, 400);
  cerca(harina.pctPanadero, 100);

  const agua = fila(v, "agua");
  cerca(agua.cantidad, 205);
  cerca(agua.total, 280);
  cerca(agua.pctPanadero, 70);

  const sal = fila(v, "sal");
  cerca(sal.cantidad, 8);
  cerca(sal.total, 8);
  cerca(sal.pctPanadero, 2);
});

test("el reparto entre dos líquidos de balance es proporcional a lo declarado", () => {
  const resultado = calcularPan(
    receta("hamburguesa"),
    catalogo,
    lineaConMm("hamburguesa", { regular: 89, dulce: 0 }),
  );
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  cerca(fila(v, "leche").cantidad, 71, 0.1);
  cerca(fila(v, "agua").cantidad, 71, 0.1);
});

test("la masa madre dulce aporta azúcar y un líquido que la receta no declara", () => {
  const resultado = calcularPan(
    receta("shokupan"),
    catalogo,
    lineaConMm("shokupan", { regular: 0, dulce: 188 }),
  );
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  const leche = fila(v, "leche");
  assert.ok(leche, "falta la fila de leche de la masa madre");
  cerca(leche.cantidad, 0);
  cerca(leche.total, 81.7, 0.2);
  cerca(leche.pctPanadero, 10.9, 0.1);

  cerca(fila(v, "azucar").total, 62, 0.2);
  cerca(fila(v, "agua").pctPanadero + leche.pctPanadero, 68, 0.1);
});

test("el huevo aporta su agua a la hidratación y su masa entera a la masa cruda", () => {
  const resultado = calcularPan(
    receta("brioche"),
    catalogo,
    lineaConMm("brioche", { regular: 0, dulce: 100 }),
  );
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  cerca(v.liquidoTotal, 216);
  cerca(fila(v, "leche").cantidad, 20.1, 0.1);
  cerca(v.masaTotal, 897.4, 0.2);
});

test("el aceite no cuenta como hidratación", () => {
  const resultado = calcularPan(
    receta("focaccia"),
    catalogo,
    lineaConMm("focaccia", { regular: 75, dulce: 0 }),
  );
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  cerca(fila(v, "agua").cantidad, 202.5);
  cerca(fila(v, "agua").total, 240);
  cerca(fila(v, "agua").pctPanadero, 80);

  const aceite = fila(v, "aceite");
  cerca(aceite.cantidad, 12);
  cerca(aceite.total, 12);
  cerca(aceite.pctPanadero, 4);
});

test("la miel del catálogo aporta su agua a la hidratación", () => {
  const recetaMiel = {
    id: "prueba",
    piezasPorUnidad: 1,
    harinaTotal: 100,
    hidratacionPct: 50,
    mmPct: 25,
    mezclaMm: { regular: 1, dulce: 0 },
    anadidos: [
      { id: "agua", pct: 50, liquido: true },
      { id: "miel", pct: 20 },
    ],
    componentes: [],
  };
  const resultado = calcularPan(recetaMiel, catalogo, {
    cantidad: 1,
    base: "unidades",
    harinaBase: 100,
    hidratacionPct: 50,
    mm: { regular: 0, dulce: 0 },
  });
  assert.equal(resultado.ok, true);
  cerca(fila(resultado.valor, "agua").cantidad, 50 - 20 * 0.171);
  cerca(catalogo.ingredientes.miel.aporteAguaPct, 17.1);
});

test("una hidratación por debajo del líquido de los fijos se rechaza", () => {
  const resultado = calcularPan(
    receta("brioche"),
    catalogo,
    lineaConMm("brioche", { regular: 0, dulce: 100 }, { hidratacionPct: 30 }),
  );
  assert.equal(resultado.ok, false);
  assert.equal(resultado.errores[0].campo, "hidratacionPct");
});

test("una masa madre con más harina que la harina total se rechaza", () => {
  const resultado = calcularPan(
    receta("frances"),
    catalogo,
    lineaConMm("frances", { regular: 0, dulce: 1000 }),
  );
  assert.equal(resultado.ok, false);
  assert.equal(resultado.errores[0].campo, "masaMadre");
});

test("sin masa madre la receta se calcula igual", () => {
  const resultado = calcularPan(
    receta("frances"),
    catalogo,
    lineaConMm("frances", { regular: 0, dulce: 0 }),
  );
  assert.equal(resultado.ok, true);
  cerca(resultado.valor.harinaFuerte, 400);
  cerca(fila(resultado.valor, "agua").cantidad, 280);
  assert.equal(resultado.valor.masaMadre.length, 0);
});

test("el karee-pan sale en bollos de 120 g con huevo y masa madre dulce", () => {
  const resultado = calcularPan(
    receta("karee"),
    catalogo,
    lineaConMm("karee", { regular: 0, dulce: 16 }),
  );
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  cerca(v.masaTotal, 120, 0.1);
  cerca(v.piezas.gramosPorPieza, 120, 0.1);
  cerca(fila(v, "huevo").cantidad, 16.1, 0.1);
  cerca(fila(v, "huevo").pctPanadero, 25, 0.1);
});

test("el coreano sube a 140 g por bollo", () => {
  const resultado = calcularPan(
    receta("coreano"),
    catalogo,
    lineaConMm("coreano", { regular: 0, dulce: 18 }),
  );
  assert.equal(resultado.ok, true);
  cerca(resultado.valor.masaTotal, 140, 0.1);
  cerca(resultado.valor.piezas.gramosPorPieza, 140, 0.1);
});

test("pedir por piezas escala la harina por piezasPorUnidad", () => {
  const resultado = calcularPan(
    receta("bonetes"),
    catalogo,
    lineaConMm("bonetes", { regular: 0, dulce: 50 }, { cantidad: 6, base: "piezas" }),
  );
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  cerca(v.harinaTotal, 202.4, 0.1);
  assert.equal(v.piezas.total, 6);
  cerca(v.piezas.gramosPorPieza, 66, 0.5);
});

test("el khachapuri escala el queso y el huevo entero por bote", () => {
  const resultado = calcularPan(
    receta("khachapuri"),
    catalogo,
    lineaConMm("khachapuri", { regular: 74, dulce: 0 }, { cantidad: 2 }),
  );
  assert.equal(resultado.ok, true);
  const componentes = Object.fromEntries(resultado.valor.componentes.map((c) => [c.id, c]));

  cerca(componentes.mozzarella.cantidad, 150);
  cerca(componentes.feta.cantidad, 76);
  assert.equal(componentes.huevoUnidad.cantidad, 2);
  assert.equal(componentes.huevoUnidad.unidad, "unidad");
  cerca(componentes.mantequilla.cantidad, 20);
});

test("el aceite de bandeja se escala por piezas y no entra en la masa", () => {
  const resultado = calcularPan(
    receta("focaccia"),
    catalogo,
    lineaConMm("focaccia", { regular: 150, dulce: 0 }, { cantidad: 2 }),
  );
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  const aceite = v.componentes.find((c) => c.id === "aceiteBandeja");
  cerca(aceite.cantidad, 74);
  cerca(v.masaTotal, 1119, 0.5);
});

test("cantidad no positiva y harina cero se rechazan", () => {
  const porCantidad = calcularPan(
    receta("frances"),
    catalogo,
    lineaConMm("frances", { regular: 100, dulce: 0 }, { cantidad: 0 }),
  );
  assert.equal(porCantidad.ok, false);
  assert.equal(porCantidad.errores[0].campo, "cantidad");

  const porHarina = calcularPan(
    receta("frances"),
    catalogo,
    lineaConMm("frances", { regular: 100, dulce: 0 }, { harinaBase: 0 }),
  );
  assert.equal(porHarina.ok, false);
  assert.equal(porHarina.errores[0].campo, "harinaTotal");
});

test("la harina de la línea escala con la cantidad y con las piezas", () => {
  cerca(harinaDeLinea(receta("hamburguesa"), 2, "unidades", 355.3), 710.6);
  cerca(harinaDeLinea(receta("bonetes"), 6, "piezas", 404.8), 202.4);
});

test("editar la harina total devuelve la harina por unidad", () => {
  cerca(harinaBaseDesdeTotal(receta("bonetes"), 6, "piezas", 202.4), 404.8);
  cerca(harinaBaseDesdeTotal(receta("hamburguesa"), 2, "unidades", 710.6), 355.3);
  assert.equal(harinaBaseDesdeTotal(receta("bonetes"), 0, "unidades", 200), null);
});

test("los gramos de masa madre por defecto son su porcentaje de la harina", () => {
  assert.deepEqual(masaMadrePorDefecto(receta("frances"), 400), { regular: 100, dulce: 0 });
  assert.deepEqual(masaMadrePorDefecto(receta("shokupan"), 750), { regular: 0, dulce: 188 });
});

test("el pedido consolida el pesaje y la masa madre por tipo", () => {
  const resultado = calcularTanda(
    [
      lineaDeReceta(receta("coreano"), 2),
      lineaDeReceta(receta("shokupan"), 1),
      lineaDeReceta(receta("frances"), 1),
    ],
    catalogo,
  );
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  const leche = v.compras.filter((c) => c.id === "leche");
  assert.equal(leche.length, 1);
  cerca(leche[0].cantidad, 63.8, 0.1);

  const dulce = v.masaMadre.find((d) => d.tipo === "dulce");
  const regular = v.masaMadre.find((d) => d.tipo === "regular");
  cerca(dulce.masa, 224, 0.5);
  cerca(regular.masa, 100, 0.5);
  cerca(v.harinaTotal, 1292.2, 0.1);
  cerca(v.masaTotal, 2432.6, 0.5);
  assert.equal(v.piezas, 4);
});

test("una tanda vacía no devuelve un resultado neutro", () => {
  const resultado = calcularTanda([], catalogo);
  assert.equal(resultado.ok, false);
  assert.equal(resultado.errores[0].campo, "lineas");
});

test("una línea con hidratación imposible se rechaza con su número de línea", () => {
  const brioche = cambiarHidratacion(lineaDeReceta(receta("brioche")), 20);
  const resultado = calcularTanda([brioche], catalogo);
  assert.equal(resultado.ok, false);
  assert.equal(resultado.errores[0].campo, "lineas.0.hidratacionPct");
});

test("el faltante y el sobrante se calculan por separado", () => {
  const tanda = calcularTanda(
    [
      lineaDeReceta(receta("coreano"), 2),
      lineaDeReceta(receta("shokupan"), 1),
      lineaDeReceta(receta("frances"), 1),
    ],
    catalogo,
  );
  const balance = compararInventario(tanda.valor.masaMadre, { regular: 50, dulce: 300 });
  assert.equal(balance.ok, true);

  const regular = balance.valor.find((b) => b.tipo === "regular");
  const dulce = balance.valor.find((b) => b.tipo === "dulce");
  cerca(regular.faltante, regular.requerida - 50);
  cerca(regular.sobrante, 0);
  cerca(dulce.sobrante, 300 - dulce.requerida);
  cerca(dulce.faltante, 0);
});

test("el inventario negativo se rechaza", () => {
  const resultado = compararInventario([], { regular: -1, dulce: 0 });
  assert.equal(resultado.ok, false);
});
