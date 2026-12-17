<script setup>
import { computed } from "vue";
import { formatearCantidad, formatearGramos as g, formatearNumero as n } from "../formato.js";

const props = defineProps({
  valor: { type: Object, required: true },
  receta: { type: Object, required: true },
  ingredientes: { type: Object, required: true },
});

const masaMadre = computed(() => props.valor.masaMadre);

function nombre(id) {
  return props.ingredientes[id]?.nombre ?? id;
}

function cantidadComponente(c) {
  const texto = formatearCantidad(c.cantidad, c.unidad);
  return c.unidad === "unidad" ? `${texto} u` : `${texto} g`;
}

function difiereTotal(item) {
  return Math.round(item.total) !== Math.round(item.cantidad);
}

function porcentaje(valor) {
  return `${n(valor, 1)}%`;
}
</script>

<template>
  <table class="lista">
    <caption>Se pesa</caption>
    <tr>
      <th>Ingrediente</th>
      <th class="num">Gramos</th>
      <th class="num">% panadero</th>
    </tr>
    <tr v-for="item in valor.pesaje" :key="item.id">
      <td>{{ nombre(item.id) }}</td>
      <td class="num">
        {{ g(item.cantidad)
        }}<span v-if="difiereTotal(item)" class="peso-total"> ({{ g(item.total) }})</span>
      </td>
      <td class="num">{{ porcentaje(item.pctPanadero) }}</td>
    </tr>
  </table>

  <table class="lista" v-if="masaMadre.length">
    <caption>A preparar aparte</caption>
    <tr>
      <th>Masa madre</th>
      <th class="num">Gramos</th>
    </tr>
    <template v-for="d in masaMadre" :key="d.tipo">
      <tr>
        <td><b>Masa madre {{ d.tipo }}</b></td>
        <td class="num"><b>{{ g(d.masa) }}</b></td>
      </tr>
      <tr class="sub">
        <td>{{ nombre("harinaIntegral") }}</td>
        <td class="num">{{ g(d.harina) }}</td>
      </tr>
      <tr class="sub">
        <td>{{ nombre(d.liquidoId) }}</td>
        <td class="num">{{ g(d.liquido) }}</td>
      </tr>
      <tr class="sub" v-if="d.azucar > 0">
        <td>Azúcar</td>
        <td class="num">{{ g(d.azucar) }}</td>
      </tr>
    </template>
  </table>

  <table class="lista" v-if="valor.componentes.length">
    <caption>Rellenos y acabados</caption>
    <tr>
      <th>Ingrediente</th>
      <th class="num">Cantidad</th>
    </tr>
    <tr v-for="c in valor.componentes" :key="c.id">
      <td>{{ nombre(c.id) }}</td>
      <td class="num">{{ cantidadComponente(c) }}</td>
    </tr>
  </table>

  <details v-if="receta.proceso">
    <summary>Proceso</summary>
    <p>{{ receta.proceso }}</p>
  </details>
</template>
