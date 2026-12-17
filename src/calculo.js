// Cálculo puro de masas. Sin Vue: todo entra por parámetro y sale en gramos.

const TIPOS = ["regular", "dulce"];
const BASE_PIEZAS = "piezas";

function esNumero(valor) {
  return typeof valor === "number" && Number.isFinite(valor);
}

function fallo(campo, mensaje) {
  return { ok: false, errores: [{ campo, mensaje }] };
}

// Reparte una masa de prefermento entre harina, líquido y azúcar.
export function desgloseMM(tiposMM, tipo, masa) {
  const t = tiposMM[tipo];
  const divisor = 1 + t.hidratacionPct / 100 + t.azucarPct / 100;
  const harina = masa / divisor;
  return {
    tipo,
    masa,
    harina,
    liquido: harina * (t.hidratacionPct / 100),
    liquidoId: t.liquido,
    azucar: harina * (t.azucarPct / 100),
  };
}

export function harinaDeLinea(receta, cantidad, base, harinaBase) {
  const factor = base === BASE_PIEZAS ? cantidad / receta.piezasPorUnidad : cantidad;
  return harinaBase * factor;
}

export function harinaBaseDesdeTotal(receta, cantidad, base, harinaTotalLinea) {
  if (!esNumero(cantidad) || cantidad <= 0) return null;
  const factor = base === BASE_PIEZAS ? cantidad / receta.piezasPorUnidad : cantidad;
  if (!(factor > 0)) return null;
  const total = Number(harinaTotalLinea);
  if (!esNumero(total) || total <= 0) return null;
  return total / factor;
}

// Gramos de masa madre por tipo que pide la receta para una harina total dada.
export function masaMadrePorDefecto(receta, harinaTotal) {
  const masa = (receta.mmPct / 100) * harinaTotal;
  return {
    regular: Math.round(masa * (receta.mezclaMm.regular ?? 0)),
    dulce: Math.round(masa * (receta.mezclaMm.dulce ?? 0)),
  };
}

function aporteAgua(catalogo, id) {
  return (catalogo.ingredientes?.[id]?.aporteAguaPct ?? 0) / 100;
}

function validarMm(mm) {
  if (!mm || !esNumero(mm.regular) || !esNumero(mm.dulce)) {
    return fallo("masaMadre", "Indique los gramos de masa madre de cada tipo.");
  }
  if (mm.regular < 0 || mm.dulce < 0) {
    return fallo("masaMadre", "Los gramos de masa madre no pueden ser negativos.");
  }
  return null;
}

export function calcularPan(receta, catalogo, linea = {}) {
  const { cantidad, base = "unidades", harinaBase, hidratacionPct, mm } = linea;

  if (!esNumero(cantidad) || cantidad <= 0) {
    return fallo("cantidad", "La cantidad debe ser mayor que cero.");
  }
  if (!esNumero(harinaBase) || harinaBase <= 0) {
    return fallo("harinaTotal", "Indique la harina total en gramos.");
  }
  if (!esNumero(hidratacionPct) || hidratacionPct < 0) {
    return fallo("hidratacionPct", "Indique la hidratación en porcentaje.");
  }
  const errorMm = validarMm(mm);
  if (errorMm) return errorMm;

  const factor = base === BASE_PIEZAS ? cantidad / receta.piezasPorUnidad : cantidad;
  const harinaTotal = harinaBase * factor;
  const piezasTotales = base === BASE_PIEZAS ? cantidad : receta.piezasPorUnidad * cantidad;

  const masaMadre = TIPOS.filter((tipo) => mm[tipo] > 0).map((tipo) =>
    desgloseMM(catalogo.masasMadres, tipo, mm[tipo]),
  );
  const harinaMM = masaMadre.reduce((total, d) => total + d.harina, 0);
  if (harinaMM > harinaTotal + 1e-9) {
    return fallo("masaMadre", "Esa masa madre trae más harina que la harina total.");
  }
  const liquidoMM = masaMadre.reduce((total, d) => total + d.liquido, 0);
  const azucarMM = masaMadre.reduce((total, d) => total + d.azucar, 0);

  // Lo que la masa madre aporta con un id del catálogo (el líquido y el azúcar).
  const aportesMM = {};
  for (const d of masaMadre) {
    aportesMM[d.liquidoId] = (aportesMM[d.liquidoId] ?? 0) + d.liquido;
    aportesMM.azucar = (aportesMM.azucar ?? 0) + d.azucar;
  }

  const anadidos = receta.anadidos ?? [];
  const balance = anadidos.filter((a) => a.liquido);
  const proporcionTotal = balance.reduce((total, a) => total + a.pct, 0);

  const cantidades = {};
  let liquidoFijo = liquidoMM;
  for (const a of anadidos) {
    if (a.liquido) continue;
    const cantidadIngrediente = (a.pct / 100) * harinaTotal;
    cantidades[a.id] = (cantidades[a.id] ?? 0) + cantidadIngrediente;
    liquidoFijo += cantidadIngrediente * aporteAgua(catalogo, a.id);
  }

  const liquidoObjetivo = (hidratacionPct / 100) * harinaTotal;
  const restante = liquidoObjetivo - liquidoFijo;
  if (restante < -1e-9) {
    return fallo(
      "hidratacionPct",
      "La hidratación no alcanza para el líquido de los ingredientes fijos y la masa madre.",
    );
  }
  if (restante > 1e-9 && proporcionTotal <= 0) {
    return fallo("hidratacionPct", "La receta no tiene líquidos para completar la hidratación.");
  }
  for (const a of balance) {
    const cantidadIngrediente = (Math.max(restante, 0) * a.pct) / proporcionTotal;
    cantidades[a.id] = (cantidades[a.id] ?? 0) + cantidadIngrediente;
  }

  const pesaje = [
    {
      id: "harinaFuerte",
      cantidad: harinaTotal - harinaMM,
      total: harinaTotal,
      pctPanadero: 100,
    },
  ];
  const idsPesaje = new Set(["harinaFuerte"]);
  for (const a of anadidos) {
    if (idsPesaje.has(a.id)) continue;
    const cantidad = cantidades[a.id] ?? 0;
    const total = cantidad + (aportesMM[a.id] ?? 0);
    pesaje.push({
      id: a.id,
      cantidad,
      total,
      pctPanadero: (total / harinaTotal) * 100,
    });
    idsPesaje.add(a.id);
  }
  // Líquidos o azúcares que sólo vienen de la masa madre.
  for (const [id, deMM] of Object.entries(aportesMM)) {
    if (idsPesaje.has(id) || deMM <= 0) continue;
    pesaje.push({
      id,
      cantidad: 0,
      total: deMM,
      pctPanadero: (deMM / harinaTotal) * 100,
    });
    idsPesaje.add(id);
  }

  const liquidoTotal = liquidoFijo + Math.max(restante, 0);
  const masaTotal =
    harinaTotal +
    anadidos.reduce((total, a) => total + (cantidades[a.id] ?? 0), 0) +
    liquidoMM +
    azucarMM;

  const componentes = (receta.componentes ?? []).map((c) => ({
    id: c.id,
    cantidad: c.cantidadPorPieza * piezasTotales,
    unidad: c.unidad,
  }));

  return {
    ok: true,
    valor: {
      recetaId: receta.id,
      harinaTotal,
      harinaFuerte: harinaTotal - harinaMM,
      liquidoTotal,
      hidratacionPct: (liquidoTotal / harinaTotal) * 100,
      masaMadrePct: (masaMadre.reduce((total, d) => total + d.masa, 0) / harinaTotal) * 100,
      masaTotal,
      pesaje,
      masaMadre,
      componentes,
      piezas: {
        total: piezasTotales,
        gramosPorPieza: masaTotal / piezasTotales,
      },
    },
  };
}

function claveLinea(item) {
  return `${item.id}|${item.unidad ?? "g"}`;
}

export function calcularTanda(lineas, catalogo) {
  if (!Array.isArray(lineas) || lineas.length === 0) {
    return fallo("lineas", "Agregue al menos un pan a la tanda.");
  }
  const panes = [];
  for (const [indice, linea] of lineas.entries()) {
    const receta = catalogo.recetas.find((r) => r.id === linea.recetaId);
    if (!receta) return fallo(`lineas.${indice}.recetaId`, "El pan elegido no existe.");
    const resultado = calcularPan(receta, catalogo, linea);
    if (!resultado.ok) {
      return fallo(`lineas.${indice}.${resultado.errores[0].campo}`, resultado.errores[0].mensaje);
    }
    panes.push({ receta, valor: resultado.valor });
  }

  const compras = new Map();
  const masaMadre = new Map();
  for (const { valor } of panes) {
    for (const item of [...valor.pesaje, ...valor.componentes]) {
      const clave = claveLinea(item);
      const actual = compras.get(clave) ?? { id: item.id, unidad: item.unidad ?? "g", cantidad: 0 };
      actual.cantidad += item.cantidad;
      compras.set(clave, actual);
    }
    for (const d of valor.masaMadre) {
      const actual = masaMadre.get(d.tipo) ?? {
        tipo: d.tipo,
        masa: 0,
        harina: 0,
        liquido: 0,
        liquidoId: d.liquidoId,
        azucar: 0,
      };
      actual.masa += d.masa;
      actual.harina += d.harina;
      actual.liquido += d.liquido;
      actual.azucar += d.azucar;
      masaMadre.set(d.tipo, actual);
    }
  }

  return {
    ok: true,
    valor: {
      panes,
      compras: [...compras.values()],
      masaMadre: [...masaMadre.values()],
      harinaTotal: panes.reduce((t, p) => t + p.valor.harinaTotal, 0),
      harinaFuerte: panes.reduce((t, p) => t + p.valor.harinaFuerte, 0),
      harinaIntegral: [...masaMadre.values()].reduce((t, d) => t + d.harina, 0),
      liquidoTotal: panes.reduce((t, p) => t + p.valor.liquidoTotal, 0),
      masaTotal: panes.reduce((t, p) => t + p.valor.masaTotal, 0),
      piezas: panes.reduce((t, p) => t + p.valor.piezas.total, 0),
    },
  };
}

export function compararInventario(masaMadreRequerida, disponible) {
  if (!disponible || !esNumero(disponible.regular) || !esNumero(disponible.dulce)) {
    return fallo("disponible", "Indique los gramos de masa madre de cada tipo.");
  }
  if (disponible.regular < 0 || disponible.dulce < 0) {
    return fallo("disponible", "Los gramos de masa madre no pueden ser negativos.");
  }
  const balance = TIPOS.map((tipo) => {
    const requerida = masaMadreRequerida.find((d) => d.tipo === tipo)?.masa ?? 0;
    const tengo = tipo === "regular" ? disponible.regular : disponible.dulce;
    return {
      tipo,
      requerida,
      disponible: tengo,
      faltante: Math.max(requerida - tengo, 0),
      sobrante: Math.max(tengo - requerida, 0),
    };
  });
  return { ok: true, valor: balance };
}
