<script setup>
import { formatearGramos as g, formatearNumero as n } from "../formato.js";

defineProps({
  valor: { type: Object, required: true },
  receta: { type: Object, required: true },
});
</script>

<template>
  <p class="muted">
    Harina total {{ g(valor.harinaTotal) }} g · líquido {{ g(valor.liquidoTotal) }} g · hidratación
    {{ n(valor.hidratacionPct) }}% · masa cruda {{ g(valor.masaTotal) }} g · referencia final
    {{ receta.pesoFinalReferencia }} g por {{ receta.unidad.singular }}
  </p>
</template>
