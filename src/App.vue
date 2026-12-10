<script setup>
import { computed, ref, watch } from "vue";
import catalogo from "./recetas.json";
import {
  calcularUnidades,
  calcularPorPiezas,
  calcularConMM,
  calcularTanda,
  compararInventario,
} from "./calculo.js";
import Resultado from "./components/Resultado.vue";
import ResultadoTanda from "./components/ResultadoTanda.vue";

const recetas = catalogo.recetas;
const tiposMM = catalogo.masasMadres;
const ingredientes = catalogo.ingredientes;

const modo = ref("pan");
const porId = (id) => recetas.find((r) => r.id === id);

// Gramos de masa madre que pide la receta para ese pedido, con su porcentaje de partida.
function gramosReceta(receta, cantidad, base) {
  const resultado =
    base === "piezas"
      ? calcularPorPiezas(receta, tiposMM, cantidad)
      : calcularUnidades(receta, tiposMM, cantidad);
  if (!resultado.ok) return { regular: 0, dulce: 0 };
  return {
    regular: resultado.valor.masaMadre.find((d) => d.tipo === "regular")?.masa ?? 0,
    dulce: resultado.valor.masaMadre.find((d) => d.tipo === "dulce")?.masa ?? 0,
  };
}

const panId = ref("shokupan");
const panCantidad = ref(1);
const panBase = ref("unidades");
const panMmRegular = ref(0);
const panMmDulce = ref(0);
const panMmTocado = ref(false);
const pan = computed(() => porId(panId.value));

function aplicarDefaultPan() {
  const gramos = gramosReceta(pan.value, Number(panCantidad.value) || 0, panBase.value);
  panMmRegular.value = Math.round(gramos.regular);
  panMmDulce.value = Math.round(gramos.dulce);
  panMmTocado.value = false;
}

watch([panId, panBase], aplicarDefaultPan, { immediate: true });
watch(panCantidad, () => {
  if (!panMmTocado.value) aplicarDefaultPan();
});

const panResultado = computed(() =>
  calcularConMM(pan.value, tiposMM, Number(panCantidad.value), panBase.value, {
    regular: Number(panMmRegular.value) || 0,
    dulce: Number(panMmDulce.value) || 0,
  }),
);

function nuevaLinea(recetaId, cantidad) {
  const receta = porId(recetaId);
  const gramos = gramosReceta(receta, cantidad, "unidades");
  return {
    recetaId,
    cantidad,
    base: "unidades",
    mmRegular: Math.round(gramos.regular),
    mmDulce: Math.round(gramos.dulce),
    tocado: false,
  };
}

const lineas = ref([nuevaLinea("coreano", 2)]);
const conInventario = ref(false);
const inventarioRegular = ref(0);
const inventarioDulce = ref(0);

function recalcularLinea(linea) {
  const gramos = gramosReceta(porId(linea.recetaId), Number(linea.cantidad) || 0, linea.base);
  linea.mmRegular = Math.round(gramos.regular);
  linea.mmDulce = Math.round(gramos.dulce);
  linea.tocado = false;
}

function cambiarPan(linea, evento) {
  linea.recetaId = evento.target.value;
  recalcularLinea(linea);
}

function cambiarCantidad(linea, evento) {
  linea.cantidad = Number(evento.target.value) || 0;
  if (!linea.tocado) recalcularLinea(linea);
}

function cambiarBase(linea, evento) {
  linea.base = evento.target.value;
  if (!linea.tocado) recalcularLinea(linea);
}

function marcarTocado(linea) {
  linea.tocado = true;
}

function agregarLinea() {
  lineas.value.push(nuevaLinea("shokupan", 1));
}

function quitarLinea(indice) {
  lineas.value.splice(indice, 1);
}

const tanda = computed(() =>
  calcularTanda(
    lineas.value.map((linea) => ({
      recetaId: linea.recetaId,
      cantidad: Number(linea.cantidad),
      base: linea.base,
      mm: {
        regular: Number(linea.mmRegular) || 0,
        dulce: Number(linea.mmDulce) || 0,
      },
    })),
    catalogo,
  ),
);

const balance = computed(() => {
  if (!conInventario.value || !tanda.value.ok) return null;
  const resultado = compararInventario(tanda.value.valor.masaMadre, {
    regular: Number(inventarioRegular.value) || 0,
    dulce: Number(inventarioDulce.value) || 0,
  });
  return resultado.ok ? resultado.valor : null;
});
</script>

<template>
  <div class="app">
    <header class="cabecera">
      <h1>Recetas</h1>
      <p>Gramos por pedido, con la masa madre adentro</p>
      <nav class="tabs">
        <button :class="{ activo: modo === 'pan' }" @click="modo = 'pan'">Un pan</button>
        <button :class="{ activo: modo === 'tanda' }" @click="modo = 'tanda'">Pedido</button>
      </nav>
    </header>

    <section v-if="modo === 'pan'" class="panel">
      <div class="card">
        <label class="campo">
          <span>Pan</span>
          <select v-model="panId">
            <option v-for="r in recetas" :key="r.id" :value="r.id">{{ r.nombre }}</option>
          </select>
        </label>

        <label class="campo">
          <span>Cantidad</span>
          <input type="number" min="0" step="1" inputmode="numeric" v-model.number="panCantidad" />
        </label>

        <div class="campo">
          <span>Se pide en</span>
          <div class="medida">
            <button :class="{ activo: panBase === 'unidades' }" @click="panBase = 'unidades'">
              {{ pan.unidad.plural }}
            </button>
            <button :class="{ activo: panBase === 'piezas' }" @click="panBase = 'piezas'">
              {{ pan.pieza.plural }}
            </button>
          </div>
        </div>

        <div class="campo">
          <span>Masa madre (g)</span>
          <div class="gramos">
            <label class="campo">
              <span>Regular</span>
              <input
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                v-model.number="panMmRegular"
                @input="panMmTocado = true"
              />
            </label>
            <label class="campo">
              <span>Dulce</span>
              <input
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                v-model.number="panMmDulce"
                @input="panMmTocado = true"
              />
            </label>
          </div>
        </div>

        <p class="muted">
          Deje un tipo en cero para usar sólo el otro. Los gramos mandan: el porcentaje de masa madre
          se calcula solo. Cada {{ pan.unidad.singular }} pesa unos {{ pan.pesoFinalReferencia }} g al
          final y lleva {{ pan.piezasPorUnidad }}
          {{ pan.piezasPorUnidad === 1 ? pan.pieza.singular : pan.pieza.plural }}.
        </p>
      </div>

      <Resultado :resultado="panResultado" :receta="pan" :ingredientes="ingredientes" />
    </section>

    <section v-else class="panel">
      <div class="card">
        <h2>Pedido</h2>

        <div class="linea" v-for="(linea, indice) in lineas" :key="indice">
          <div class="fila con-quitar">
            <select
              v-model="linea.recetaId"
              aria-label="Pan"
              @change="cambiarPan(linea, $event)"
            >
              <option v-for="r in recetas" :key="r.id" :value="r.id">{{ r.nombre }}</option>
            </select>
            <button class="boton quitar" @click="quitarLinea(indice)">Quitar</button>
          </div>

          <div class="fila tres">
            <input
              type="number"
              min="0"
              step="1"
              inputmode="numeric"
              v-model.number="linea.cantidad"
              aria-label="Cantidad"
              @change="cambiarCantidad(linea, $event)"
            />
            <select v-model="linea.base" aria-label="Medida" @change="cambiarBase(linea, $event)">
              <option value="unidades">Unidades</option>
              <option value="piezas">Piezas</option>
            </select>
          </div>

          <div class="fila dos">
            <label class="campo">
              <span>MM regular (g)</span>
              <input
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                v-model.number="linea.mmRegular"
                @input="marcarTocado(linea)"
              />
            </label>
            <label class="campo">
              <span>MM dulce (g)</span>
              <input
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                v-model.number="linea.mmDulce"
                @input="marcarTocado(linea)"
              />
            </label>
          </div>
        </div>

        <button class="boton" @click="agregarLinea">Agregar pan</button>

        <label class="campo" style="margin-top: 14px">
          <span>Comparar con la masa madre que tengo</span>
          <input type="checkbox" v-model="conInventario" class="check" />
        </label>

        <div v-if="conInventario" class="inventario">
          <label class="campo">
            <span>Regular (g)</span>
            <input type="number" min="0" inputmode="numeric" v-model.number="inventarioRegular" />
          </label>
          <label class="campo">
            <span>Dulce (g)</span>
            <input type="number" min="0" inputmode="numeric" v-model.number="inventarioDulce" />
          </label>
        </div>
      </div>

      <ResultadoTanda :resultado="tanda" :catalogo="catalogo" :balance="balance" />
    </section>
  </div>
</template>
