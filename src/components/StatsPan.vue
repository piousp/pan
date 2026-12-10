<script setup>
import { computed } from "vue";
import { formatearGramos as g, formatearNumero as n } from "../formato.js";

const props = defineProps({
  valor: { type: Object, required: true },
  receta: { type: Object, required: true },
});

const etiquetaPiezas = computed(() =>
  props.valor.piezas.total === 1 ? props.receta.pieza.singular : props.receta.pieza.plural,
);
</script>

<template>
  <div class="stats">
    <div class="stat">
      <span>Masa cruda</span>
      <b>{{ g(valor.masaTotal) }}<i>g</i></b>
    </div>
    <div class="stat chico">
      <span>Masa madre</span>
      <b>{{ n(valor.masaMadrePct, 1) }}<i>%</i></b>
    </div>
    <div class="stat">
      <span>{{ etiquetaPiezas }}</span>
      <b>{{ n(valor.piezas.total) }}</b>
    </div>
    <div class="stat">
      <span>Por {{ receta.pieza.singular }}</span>
      <b>{{ g(valor.piezas.gramosPorPieza) }}<i>g</i></b>
    </div>
  </div>
</template>
