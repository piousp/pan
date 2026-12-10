// Punto decimal, sin separador de miles y sin ceros de relleno.
export function formatearNumero(valor, maximoDecimales = 2) {
  if (!Number.isFinite(valor)) return "—";
  const texto = valor.toFixed(maximoDecimales);
  return texto.includes(".") ? texto.replace(/\.?0+$/, "") : texto;
}

// Los gramos se pesan enteros: no hay balanza para fracciones.
export function formatearGramos(valor) {
  return formatearNumero(valor, 0);
}

export function formatearCantidad(valor, unidad = "g") {
  if (unidad === "unidad") return formatearNumero(Math.round(valor), 0);
  return formatearGramos(valor);
}
