<script setup>
import { computed } from "vue";
import { formatearGramos as g, formatearNumero as n } from "../formato.js";
import DetallePan from "./DetallePan.vue";
import StatsPan from "./StatsPan.vue";

const props = defineProps({
  resultado: { type: Object, required: true },
  receta: { type: Object, required: true },
  ingredientes: { type: Object, required: true },
});

const valor = computed(() => props.resultado.valor);
const error = computed(() => (props.resultado.ok ? "" : props.resultado.errores[0].mensaje));
</script>

<template>
  <div class="card">
    <div v-if="error" class="error">{{ error }}</div>
    <template v-else>
      <StatsPan :valor="valor" :receta="receta" />

      <p class="muted">
        Harina total {{ g(valor.harinaTotal) }} g · líquido {{ g(valor.liquidoTotal) }} g ·
        hidratación {{ n(valor.hidratacionPct) }}% · referencia final {{ receta.pesoFinalReferencia }} g
        por {{ receta.unidad.singular }}
      </p>

      <DetallePan :valor="valor" :receta="receta" :ingredientes="ingredientes" />
    </template>
  </div>
</template>
