import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  calcularUnidades,
  calcularConMM,
  calcularPorPiezas,
  calcularTanda,
  compararInventario,
  porcentajeMasa,
} from "../src/calculo.js";

const catalogo = JSON.parse(readFileSync(new URL("../src/recetas.json", import.meta.url)));
const { masasMadres } = catalogo;
const receta = (id) => catalogo.recetas.find((r) => r.id === id);
const cerca = (a, b, tolerancia = 0.01) =>
  assert.ok(Math.abs(a - b) <= tolerancia, `${a} no está cerca de ${b}`);

test("el shokupan de un pullman da 1460 g de masa con su masa madre de partida", () => {
  const r = receta("shokupan");
  const mp = r.mmPct / 100;
  const resultado = calcularUnidades(r, masasMadres, 1);
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  const harinaTotal = 1460 / (1 + 0.834 + (mp * 130) / 230);
  const harinaIntegral = (mp * harinaTotal) / 2.3;

  cerca(v.masaTotal, 1460);
  cerca(v.harinaTotal, harinaTotal);
  cerca(v.liquidoTotal, 0.594 * harinaTotal + harinaIntegral);
  cerca(v.harinaFuerte, harinaTotal - harinaIntegral);
  cerca(v.hidratacionPct, (v.liquidoTotal / harinaTotal) * 100);

  const [dulce] = v.masaMadre;
  assert.equal(dulce.tipo, "dulce");
  cerca(dulce.masa, mp * harinaTotal);
  cerca(dulce.harina, harinaIntegral);
  cerca(dulce.liquido, harinaIntegral);
  cerca(dulce.azucar, harinaIntegral * 0.3);
});

test("dos coreanos son 240 g de masa en dos bollos de 120 con su relleno", () => {
  const resultado = calcularUnidades(receta("coreano"), masasMadres, 2);
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  cerca(v.masaTotal, 240);
  assert.equal(v.piezas.total, 2);
  cerca(v.piezas.gramosPorPieza, 120);

  const crema = v.componentes.find((c) => c.id === "cremaQueso");
  const ajo = v.componentes.find((c) => c.id === "mantequillaAjo");
  cerca(crema.cantidad, 70);
  cerca(ajo.cantidad, 56);
});

test("un paquete de bonetes sale en doce bolitas iguales", () => {
  const resultado = calcularUnidades(receta("bonetes"), masasMadres, 1);
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  cerca(v.masaTotal, 792);
  assert.equal(v.piezas.total, 12);
  cerca(v.piezas.gramosPorPieza, 66);
  cerca(v.piezas.total * v.piezas.gramosPorPieza, v.masaTotal);
});

test("dos manitas son diez deditos de 55 g de masa", () => {
  const resultado = calcularUnidades(receta("manitas"), masasMadres, 2);
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  cerca(v.masaTotal, 550);
  assert.equal(v.piezas.total, 10);
  cerca(v.piezas.gramosPorPieza, 55);
});

test("el pan francés conserva su masa y su porcentaje de partida", () => {
  const r = receta("frances");
  const mp = r.mmPct / 100;
  const resultado = calcularUnidades(r, masasMadres, 1);
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  const harinaTotal = 696 / (1 + 0.64 + mp * 0.5);
  cerca(v.harinaTotal, harinaTotal);
  cerca(v.harinaFuerte, harinaTotal - (mp * harinaTotal) / 2);
  cerca(v.masaTotal, 696);
  cerca(v.masaMadre[0].masa, mp * harinaTotal);
  cerca(v.liquidoTotal, 0.62 * harinaTotal + (mp * harinaTotal) / 2);
});

test("seis bollos de hamburguesa son un paquete completo", () => {
  const porPiezas = calcularPorPiezas(receta("hamburguesa"), masasMadres, 6);
  const porUnidad = calcularUnidades(receta("hamburguesa"), masasMadres, 1);
  assert.equal(porPiezas.ok, true);
  assert.equal(porUnidad.ok, true);

  cerca(porPiezas.valor.masaTotal, porUnidad.valor.masaTotal);
  cerca(porPiezas.valor.harinaTotal, porUnidad.valor.harinaTotal);
  assert.equal(porPiezas.valor.piezas.total, 6);
});

test("el khachapuri escala el queso y el huevo entero por bote", () => {
  const resultado = calcularUnidades(receta("khachapuri"), masasMadres, 2);
  assert.equal(resultado.ok, true);
  const componentes = Object.fromEntries(resultado.valor.componentes.map((c) => [c.id, c]));

  cerca(componentes.mozzarella.cantidad, 150);
  cerca(componentes.feta.cantidad, 76);
  assert.equal(componentes.huevoUnidad.cantidad, 2);
  assert.equal(componentes.huevoUnidad.unidad, "unidad");
  cerca(componentes.mantequilla.cantidad, 20);
});

test("el aceite de bandeja de la focaccia no entra en el porcentaje de masa", () => {
  const resultado = calcularUnidades(receta("focaccia"), masasMadres, 2);
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  cerca(v.harinaTotal, (2 * 693) / porcentajeMasa(receta("focaccia"), masasMadres));
  const aceite = v.componentes.find((c) => c.id === "aceiteBandeja");
  cerca(aceite.cantidad, 74);
});

test("la mezcla 50/50 reparte la masa madre entre los dos tipos", () => {
  const r = receta("shokupan");
  const mp = r.mmPct / 100;
  const resultado = calcularUnidades(r, masasMadres, 1, { regular: 0.5, dulce: 0.5 });
  assert.equal(resultado.ok, true);
  const v = resultado.valor;
  assert.equal(v.masaMadre.length, 2);

  const total = v.masaMadre.reduce((t, d) => t + d.masa, 0);
  cerca(total, mp * v.harinaTotal);
  for (const d of v.masaMadre) cerca(d.masa, (mp * v.harinaTotal) / 2);
});

test("la masa madre entra por gramos y el porcentaje sale del cálculo", () => {
  const resultado = calcularConMM(receta("shokupan"), masasMadres, 1, "unidades", {
    regular: 0,
    dulce: 120,
  });
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  const harinaMM = 120 / 2.3;
  const harinaTotal = (1460 - (120 - harinaMM)) / 1.834;
  cerca(v.masaTotal, 1460);
  cerca(v.harinaTotal, harinaTotal);
  cerca(v.harinaFuerte, harinaTotal - harinaMM);
  cerca(v.masaMadrePct, (120 / harinaTotal) * 100);
});

test("la masa madre de partida da el porcentaje de la receta", () => {
  const r = receta("shokupan");
  const porDefecto = calcularUnidades(r, masasMadres, 1);
  const dulce = Math.round(porDefecto.valor.masaMadre[0].masa);
  const resultado = calcularConMM(r, masasMadres, 1, "unidades", { regular: 0, dulce });
  assert.equal(resultado.ok, true);

  cerca(resultado.valor.masaMadrePct, r.mmPct, 0.2);
  cerca(resultado.valor.masaTotal, 1460);
});

test("una mezcla de gramos reparte la masa madre entre los dos tipos", () => {
  const resultado = calcularConMM(receta("shokupan"), masasMadres, 1, "unidades", {
    regular: 60,
    dulce: 60,
  });
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  cerca(v.masaTotal, 1460);
  assert.equal(v.masaMadre.length, 2);
  const total = v.masaMadre.reduce((t, d) => t + d.masa, 0);
  cerca(total, 120);
  cerca(v.masaMadrePct, (120 / v.harinaTotal) * 100);
});

test("una masa madre que no cabe en el pedido se rechaza", () => {
  const resultado = calcularConMM(receta("coreano"), masasMadres, 1, "unidades", {
    regular: 0,
    dulce: 500,
  });
  assert.equal(resultado.ok, false);
  assert.equal(resultado.errores[0].campo, "masaMadre");
});

test("cantidades no positivas se rechazan en unidades y en piezas", () => {
  assert.equal(calcularUnidades(receta("coreano"), masasMadres, 0).ok, false);
  assert.equal(calcularPorPiezas(receta("coreano"), masasMadres, -2).ok, false);
});

test("una mezcla que no suma uno se rechaza", () => {
  const resultado = calcularUnidades(receta("shokupan"), masasMadres, 1, { regular: 0.5, dulce: 0.4 });
  assert.equal(resultado.ok, false);
  assert.equal(resultado.errores[0].campo, "mezcla");
});

test("el pedido típico consolida el pesaje y la masa madre por tipo", () => {
  const mp = receta("shokupan").mmPct / 100;
  const resultado = calcularTanda(
    [
      { recetaId: "coreano", cantidad: 2, base: "unidades" },
      { recetaId: "shokupan", cantidad: 1, base: "unidades" },
      { recetaId: "frances", cantidad: 1, base: "unidades" },
    ],
    catalogo,
  );
  assert.equal(resultado.ok, true);
  const v = resultado.valor;

  cerca(v.masaTotal, 240 + 1460 + 696);
  assert.equal(v.panes.length, 3);

  const leche = v.compras.filter((c) => c.id === "leche");
  assert.equal(leche.length, 1);

  const harinaCoreano = 240 / (1 + 0.828 + (mp * 130) / 230);
  const harinaShokupan = 1460 / (1 + 0.834 + (mp * 130) / 230);
  const harinaFrances = 696 / (1 + 0.64 + mp * 0.5);

  const dulce = v.masaMadre.find((d) => d.tipo === "dulce");
  const regular = v.masaMadre.find((d) => d.tipo === "regular");
  cerca(dulce.masa, mp * (harinaCoreano + harinaShokupan));
  cerca(regular.masa, mp * harinaFrances);
});

test("una tanda vacía no devuelve un resultado neutro", () => {
  const resultado = calcularTanda([], catalogo);
  assert.equal(resultado.ok, false);
  assert.equal(resultado.errores[0].campo, "lineas");
});

test("la tanda respeta los gramos de masa madre de cada línea", () => {
  const resultado = calcularTanda(
    [
      {
        recetaId: "shokupan",
        cantidad: 1,
        base: "unidades",
        mm: { regular: 0, dulce: 120 },
      },
    ],
    catalogo,
  );
  assert.equal(resultado.ok, true);
  cerca(resultado.valor.masaTotal, 1460);
  const dulce = resultado.valor.masaMadre.find((d) => d.tipo === "dulce");
  cerca(dulce.masa, 120);
});

test("el faltante y el sobrante se calculan por separado", () => {
  const tanda = calcularTanda(
    [
      { recetaId: "coreano", cantidad: 2, base: "unidades" },
      { recetaId: "shokupan", cantidad: 1, base: "unidades" },
      { recetaId: "frances", cantidad: 1, base: "unidades" },
    ],
    catalogo,
  );
  const balance = compararInventario(tanda.valor.masaMadre, { regular: 50, dulce: 300 });
  assert.equal(balance.ok, true);

  const regular = balance.valor.find((b) => b.tipo === "regular");
  const dulce = balance.valor.find((b) => b.tipo === "dulce");
  assert.ok(regular.requerida > 50);
  cerca(regular.faltante, regular.requerida - 50);
  cerca(regular.sobrante, 0);
  assert.ok(dulce.requerida > 150);
  cerca(dulce.sobrante, 300 - dulce.requerida);
  cerca(dulce.faltante, 0);
});

test("el inventario negativo se rechaza", () => {
  const resultado = compararInventario([], { regular: -1, dulce: 0 });
  assert.equal(resultado.ok, false);
});
