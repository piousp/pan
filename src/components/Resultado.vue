<script setup>
import { computed } from "vue";
import DetallePan from "./DetallePan.vue";
import ResumenPan from "./ResumenPan.vue";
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

      <ResumenPan :valor="valor" :receta="receta" />

      <DetallePan :valor="valor" :receta="receta" :ingredientes="ingredientes" />
    </template>
  </div>
</template>
