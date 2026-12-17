// Reglas puras de edición de una línea de receta. Ninguna función muta la línea recibida.

import { harinaDeLinea, harinaBaseDesdeTotal, masaMadrePorDefecto } from "./calculo.js";

function refrescarMm(receta, linea) {
  if (linea.mmTocado) return linea;
  const harina = harinaDeLinea(receta, linea.cantidad, linea.base, linea.harinaBase);
  const mm = harina > 0 ? masaMadrePorDefecto(receta, harina) : { regular: 0, dulce: 0 };
  return { ...linea, mm };
}

export function lineaDeReceta(receta, cantidad = 1, base = "unidades") {
  const linea = {
    recetaId: receta.id,
    cantidad,
    base,
    harinaBase: receta.harinaTotal,
    hidratacionPct: receta.hidratacionPct,
    mm: { regular: 0, dulce: 0 },
    mmTocado: false,
  };
  return refrescarMm(receta, linea);
}

export function elegirReceta(receta, linea) {
  return lineaDeReceta(receta, linea.cantidad, linea.base);
}

export function cambiarCantidad(receta, linea, cantidad) {
  return refrescarMm(receta, { ...linea, cantidad });
}

export function cambiarBase(receta, linea, base) {
  return refrescarMm(receta, { ...linea, base });
}

export function cambiarHarinaTotal(receta, linea, total) {
  const harinaBase = harinaBaseDesdeTotal(receta, linea.cantidad, linea.base, total);
  if (harinaBase === null) return linea;
  return refrescarMm(receta, { ...linea, harinaBase });
}

export function cambiarHidratacion(linea, pct) {
  return { ...linea, hidratacionPct: pct };
}

export function cambiarMm(linea, tipo, gramos) {
  return { ...linea, mm: { ...linea.mm, [tipo]: gramos }, mmTocado: true };
}

export function intercambiarMm(linea) {
  return {
    ...linea,
    mm: { regular: linea.mm.dulce, dulce: linea.mm.regular },
    mmTocado: true,
  };
}
