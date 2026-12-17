<script setup>
import { computed, ref } from "vue";
import catalogo from "./recetas.json";
import { calcularPan, calcularTanda, compararInventario, harinaDeLinea } from "./calculo.js";
import {
  lineaDeReceta,
  elegirReceta,
  cambiarCantidad,
  cambiarBase,
  cambiarHarinaTotal,
  cambiarHidratacion,
  cambiarMm,
  intercambiarMm,
} from "./linea.js";
import Resultado from "./components/Resultado.vue";
import ResultadoTanda from "./components/ResultadoTanda.vue";

const recetas = catalogo.recetas;
const ingredientes = catalogo.ingredientes;
const porId = (id) => recetas.find((r) => r.id === id);

function redondear2(valor) {
  return Number(valor.toFixed(2));
}

const modo = ref("pan");
const panLinea = ref(lineaDeReceta(porId("shokupan")));
const pan = computed(() => porId(panLinea.value.recetaId));

function cambiarRecetaPan(evento) {
  panLinea.value = elegirReceta(porId(evento.target.value), panLinea.value);
}

function cambiarHarinaPan(evento) {
  panLinea.value = cambiarHarinaTotal(pan.value, panLinea.value, Number(evento.target.value));
}

function cambiarHidratacionPan(evento) {
  panLinea.value = cambiarHidratacion(panLinea.value, Number(evento.target.value));
}

function cambiarMmPan(tipo, evento) {
  panLinea.value = cambiarMm(panLinea.value, tipo, Number(evento.target.value) || 0);
}

const panResultado = computed(() => calcularPan(pan.value, catalogo, panLinea.value));

const lineas = ref([lineaDeReceta(porId("coreano"), 2)]);
const conInventario = ref(false);
const inventarioRegular = ref(0);
const inventarioDulce = ref(0);

function ponerLinea(indice, linea) {
  lineas.value[indice] = linea;
}

function recetaDeLinea(linea) {
  return porId(linea.recetaId);
}

function elegirPanLinea(indice, evento) {
  const linea = lineas.value[indice];
  ponerLinea(indice, elegirReceta(porId(evento.target.value), linea));
}

function cambiarCantidadLinea(indice, evento) {
  const linea = lineas.value[indice];
  ponerLinea(
    indice,
    cambiarCantidad(recetaDeLinea(linea), linea, Number(evento.target.value) || 0),
  );
}

function cambiarBaseLinea(indice, evento) {
  const linea = lineas.value[indice];
  ponerLinea(indice, cambiarBase(recetaDeLinea(linea), linea, evento.target.value));
}

function cambiarHarinaLinea(indice, evento) {
  const linea = lineas.value[indice];
  ponerLinea(
    indice,
    cambiarHarinaTotal(recetaDeLinea(linea), linea, Number(evento.target.value)),
  );
}

function cambiarHidratacionLinea(indice, evento) {
  ponerLinea(indice, cambiarHidratacion(lineas.value[indice], Number(evento.target.value)));
}

function cambiarMmLinea(indice, tipo, evento) {
  ponerLinea(
    indice,
    cambiarMm(lineas.value[indice], tipo, Number(evento.target.value) || 0),
  );
}

function intercambiarMmLinea(indice) {
  ponerLinea(indice, intercambiarMm(lineas.value[indice]));
}

function agregarLinea() {
  lineas.value.push(lineaDeReceta(porId("shokupan"), 1));
}

function quitarLinea(indice) {
  lineas.value.splice(indice, 1);
}

function harinaTotalLinea(linea) {
  const receta = recetaDeLinea(linea);
  return redondear2(harinaDeLinea(receta, linea.cantidad, linea.base, linea.harinaBase));
}

const tanda = computed(() => calcularTanda(lineas.value, catalogo));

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
          <select :value="panLinea.recetaId" @change="cambiarRecetaPan">
            <option v-for="r in recetas" :key="r.id" :value="r.id">{{ r.nombre }}</option>
          </select>
        </label>

        <label class="campo">
          <span>Cantidad</span>
          <input
            type="number"
            min="0"
            step="1"
            inputmode="numeric"
            :value="panLinea.cantidad"
            @input="panLinea = cambiarCantidad(pan, panLinea, Number($event.target.value) || 0)"
          />
        </label>

        <div class="campo">
          <span>Se pide en</span>
          <div class="medida">
            <button
              :class="{ activo: panLinea.base === 'unidades' }"
              @click="panLinea = cambiarBase(pan, panLinea, 'unidades')"
            >
              {{ pan.unidad.plural }}
            </button>
            <button
              :class="{ activo: panLinea.base === 'piezas' }"
              @click="panLinea = cambiarBase(pan, panLinea, 'piezas')"
            >
              {{ pan.pieza.plural }}
            </button>
          </div>
        </div>

        <label class="campo">
          <span>Harina total (g)</span>
          <input
            type="number"
            min="0"
            step="1"
            inputmode="numeric"
            :value="
              redondear2(
                harinaDeLinea(pan, panLinea.cantidad, panLinea.base, panLinea.harinaBase),
              )
            "
            @input="cambiarHarinaPan"
          />
        </label>

        <label class="campo">
          <span>Hidratación (%)</span>
          <input
            type="number"
            min="0"
            step="0.1"
            inputmode="decimal"
            :value="panLinea.hidratacionPct"
            @input="cambiarHidratacionPan"
          />
        </label>

        <div class="campo">
          <span>Masa madre (g)</span>
          <div class="gramos con-cambio">
            <label class="campo">
              <span>Regular</span>
              <input
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                :value="panLinea.mm.regular"
                @input="cambiarMmPan('regular', $event)"
              />
            </label>
            <button
              type="button"
              class="boton cambio"
              aria-label="Intercambiar masa madre regular y dulce"
              title="Intercambiar regular y dulce"
              @click="panLinea = intercambiarMm(panLinea)"
            >
              ⇄
            </button>
            <label class="campo">
              <span>Dulce</span>
              <input
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                :value="panLinea.mm.dulce"
                @input="cambiarMmPan('dulce', $event)"
              />
            </label>
          </div>
        </div>

        <p class="muted">
          La harina total y la hidratación definen la receta; los gramos de masa madre se descuentan
          de esos totales. Deje un tipo en cero para usar sólo el otro. Cada
          {{ pan.unidad.singular }} pesa unos {{ pan.pesoFinalReferencia }} g al final y lleva
          {{ pan.piezasPorUnidad }}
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
              :value="linea.recetaId"
              aria-label="Pan"
              @change="elegirPanLinea(indice, $event)"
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
              :value="linea.cantidad"
              aria-label="Cantidad"
              @input="cambiarCantidadLinea(indice, $event)"
            />
            <select
              :value="linea.base"
              aria-label="Medida"
              @change="cambiarBaseLinea(indice, $event)"
            >
              <option value="unidades">Unidades</option>
              <option value="piezas">Piezas</option>
            </select>
          </div>

          <div class="fila dos">
            <label class="campo">
              <span>Harina total (g)</span>
              <input
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                :value="harinaTotalLinea(linea)"
                @input="cambiarHarinaLinea(indice, $event)"
              />
            </label>
            <label class="campo">
              <span>Hidratación (%)</span>
              <input
                type="number"
                min="0"
                step="0.1"
                inputmode="decimal"
                :value="linea.hidratacionPct"
                @input="cambiarHidratacionLinea(indice, $event)"
              />
            </label>
          </div>

          <div class="campo">
            <span>Masa madre (g)</span>
            <div class="gramos con-cambio">
              <label class="campo">
                <span>Regular</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputmode="numeric"
                  :value="linea.mm.regular"
                  @input="cambiarMmLinea(indice, 'regular', $event)"
                />
              </label>
              <button
                type="button"
                class="boton cambio"
                aria-label="Intercambiar masa madre regular y dulce"
                title="Intercambiar regular y dulce"
                @click="intercambiarMmLinea(indice)"
              >
                ⇄
              </button>
              <label class="campo">
                <span>Dulce</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputmode="numeric"
                  :value="linea.mm.dulce"
                  @input="cambiarMmLinea(indice, 'dulce', $event)"
                />
              </label>
            </div>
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
