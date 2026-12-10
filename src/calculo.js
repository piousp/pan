// Cálculo puro de masas. Sin Vue: todo entra por parámetro y sale en gramos.

const TIPOS = ["regular", "dulce"];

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

// Masa que produce una unidad de harina: 1 + añadidos + la parte no harinosa de la MM.
// La harina de la masa madre ya está dentro de la harina total, por eso no se suma aparte.
export function porcentajeMasa(receta, tiposMM) {
  const anadidos = receta.anadidos.reduce((total, a) => total + a.pct, 0);
  const mm = TIPOS.reduce((total, tipo) => {
    const parte = receta.mezclaMm[tipo] ?? 0;
    const t = tiposMM[tipo];
    const noHarina = (t.hidratacionPct + t.azucarPct) / (100 + t.hidratacionPct + t.azucarPct);
    return total + parte * (receta.mmPct / 100) * noHarina;
  }, 0);
  return 1 + anadidos / 100 + mm;
}

function validarMezcla(mezcla) {
  if (!mezcla || !esNumero(mezcla.regular) || !esNumero(mezcla.dulce)) {
    return fallo("mezcla", "La mezcla de masa madre necesita una fracción para cada tipo.");
  }
  if (mezcla.regular < 0 || mezcla.dulce < 0) {
    return fallo("mezcla", "Las fracciones de masa madre no pueden ser negativas.");
  }
  if (Math.abs(mezcla.regular + mezcla.dulce - 1) > 1e-9) {
    return fallo("mezcla", "Las fracciones de masa madre deben sumar 1.");
  }
  return null;
}

function construir(receta, harinaTotal, masaMadre, piezasTotales) {
  const harinaMM = masaMadre.reduce((total, d) => total + d.harina, 0);
  const ingredientes = receta.anadidos.map((a) => ({ id: a.id, cantidad: (a.pct / 100) * harinaTotal }));
  const componentes = (receta.componentes ?? []).map((c) => ({
    id: c.id,
    cantidad: c.cantidadPorPieza * piezasTotales,
    unidad: c.unidad,
  }));
  const liquidosAnadidos = receta.anadidos
    .filter((a) => a.liquido)
    .reduce((total, a) => total + (a.pct / 100) * harinaTotal, 0);
  const liquidoTotal = liquidosAnadidos + masaMadre.reduce((total, d) => total + d.liquido, 0);
  const masaTotal =
    harinaTotal +
    masaMadre.reduce((total, d) => total + d.liquido + d.azucar, 0) +
    ingredientes.reduce((total, i) => total + i.cantidad, 0);
  return {
    recetaId: receta.id,
    harinaTotal,
    harinaFuerte: harinaTotal - harinaMM,
    liquidoTotal,
    hidratacionPct: (liquidoTotal / harinaTotal) * 100,
    masaMadrePct: (masaMadre.reduce((total, d) => total + d.masa, 0) / harinaTotal) * 100,
    masaTotal,
    ingredientes,
    masaMadre,
    componentes,
  };
}

function masaMadreDesde(receta, tiposMM, harinaTotal, mezcla) {
  const masaMMTotal = (receta.mmPct / 100) * harinaTotal;
  return TIPOS.filter((tipo) => (mezcla[tipo] ?? 0) > 0).map((tipo) =>
    desgloseMM(tiposMM, tipo, masaMMTotal * mezcla[tipo]),
  );
}

function gramosPorPieza(receta) {
  return receta.gramosMasaUnidad / receta.piezasPorUnidad;
}

function piezasCompletas(total, gramosObjetivo) {
  return {
    exactas: total / gramosObjetivo,
    completas: total / gramosObjetivo,
    total,
    gramosPorPieza: gramosObjetivo,
    sobrante: 0,
  };
}

export function calcularUnidades(receta, tiposMM, unidades, mezcla = receta.mezclaMm) {
  if (!esNumero(unidades) || unidades <= 0) {
    return fallo("cantidad", "La cantidad de unidades debe ser mayor que cero.");
  }
  const errorMezcla = validarMezcla(mezcla);
  if (errorMezcla) return errorMezcla;
  const masaObjetivo = receta.gramosMasaUnidad * unidades;
  const harinaTotal = masaObjetivo / porcentajeMasa(receta, tiposMM);
  const piezasTotales = receta.piezasPorUnidad * unidades;
  const masaMadre = masaMadreDesde(receta, tiposMM, harinaTotal, mezcla);
  const valor = construir(receta, harinaTotal, masaMadre, piezasTotales);
  return {
    ok: true,
    valor: { ...valor, piezas: piezasCompletas(piezasTotales, masaObjetivo / piezasTotales) },
  };
}

export function calcularPorPiezas(receta, tiposMM, cantidad, mezcla = receta.mezclaMm) {
  if (!esNumero(cantidad) || cantidad <= 0) {
    return fallo("cantidad", "La cantidad de piezas debe ser mayor que cero.");
  }
  const errorMezcla = validarMezcla(mezcla);
  if (errorMezcla) return errorMezcla;
  const masaObjetivo = gramosPorPieza(receta) * cantidad;
  const harinaTotal = masaObjetivo / porcentajeMasa(receta, tiposMM);
  const masaMadre = masaMadreDesde(receta, tiposMM, harinaTotal, mezcla);
  const valor = construir(receta, harinaTotal, masaMadre, cantidad);
  return {
    ok: true,
    valor: { ...valor, piezas: piezasCompletas(cantidad, gramosPorPieza(receta)) },
  };
}

// El pedido manda el tamaño; la masa madre entra por gramos y su porcentaje sale del cálculo.
export function calcularConMM(receta, tiposMM, cantidad, base, gramos) {
  if (!esNumero(cantidad) || cantidad <= 0) {
    return fallo("cantidad", "La cantidad debe ser mayor que cero.");
  }
  if (!gramos || !esNumero(gramos.regular) || !esNumero(gramos.dulce)) {
    return fallo("masaMadre", "Indique los gramos de masa madre de cada tipo.");
  }
  const { regular, dulce } = gramos;
  if (regular < 0 || dulce < 0) {
    return fallo("masaMadre", "Los gramos de masa madre no pueden ser negativos.");
  }
  if (regular + dulce <= 0) {
    return fallo("masaMadre", "Indique al menos un gramo de masa madre.");
  }

  const masaObjetivo =
    base === "piezas" ? gramosPorPieza(receta) * cantidad : receta.gramosMasaUnidad * cantidad;
  const masaMadre = [
    ...(regular > 0 ? [desgloseMM(tiposMM, "regular", regular)] : []),
    ...(dulce > 0 ? [desgloseMM(tiposMM, "dulce", dulce)] : []),
  ];
  const harinaMM = masaMadre.reduce((total, d) => total + d.harina, 0);
  const noHarina = masaMadre.reduce((total, d) => total + d.liquido + d.azucar, 0);
  const pctAnadidos = receta.anadidos.reduce((total, a) => total + a.pct, 0) / 100;
  const harinaTotal = (masaObjetivo - noHarina) / (1 + pctAnadidos);

  if (harinaTotal <= 0) {
    return fallo("masaMadre", "Esa masa madre ocupa toda la masa del pedido.");
  }
  if (harinaMM > harinaTotal) {
    return fallo("masaMadre", "Esa masa madre trae más harina que la que admite el pedido.");
  }

  const piezasTotales = base === "piezas" ? cantidad : receta.piezasPorUnidad * cantidad;
  const valor = construir(receta, harinaTotal, masaMadre, piezasTotales);
  return {
    ok: true,
    valor: { ...valor, piezas: piezasCompletas(piezasTotales, valor.masaTotal / piezasTotales) },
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
    const resultado = linea.mm
      ? calcularConMM(receta, catalogo.masasMadres, linea.cantidad, linea.base, linea.mm)
      : linea.base === "piezas"
        ? calcularPorPiezas(receta, catalogo.masasMadres, linea.cantidad)
        : calcularUnidades(receta, catalogo.masasMadres, linea.cantidad);
    if (!resultado.ok) return fallo(`lineas.${indice}.cantidad`, resultado.errores[0].mensaje);
    panes.push({ receta, valor: resultado.valor });
  }

  const compras = new Map();
  const masaMadre = new Map();
  for (const { valor } of panes) {
    for (const item of [...valor.ingredientes, ...valor.componentes]) {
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
