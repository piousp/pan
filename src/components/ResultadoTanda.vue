<script setup>
import { computed } from "vue";
import { formatearGramos as g, formatearNumero as n } from "../formato.js";
import DetallePan from "./DetallePan.vue";
import ResumenPan from "./ResumenPan.vue";
import StatsPan from "./StatsPan.vue";

const props = defineProps({
  resultado: { type: Object, required: true },
  catalogo: { type: Object, required: true },
  balance: { type: Array, default: null },
});

const valor = computed(() => props.resultado.valor);
const error = computed(() => (props.resultado.ok ? "" : props.resultado.errores[0].mensaje));
const masaMadrePct = computed(() => {
  const masa = valor.value.masaMadre.reduce((total, d) => total + d.masa, 0);
  return valor.value.harinaTotal > 0 ? (masa / valor.value.harinaTotal) * 100 : 0;
});
const totalMM = computed(() => ({
  regular: valor.value.masaMadre.find((d) => d.tipo === "regular")?.masa ?? 0,
  dulce: valor.value.masaMadre.find((d) => d.tipo === "dulce")?.masa ?? 0,
}));
</script>

<template>
  <div class="card">
    <div v-if="error" class="error">{{ error }}</div>
    <template v-else>
      <table class="lista" v-if="balance">
        <caption>Contra lo que tengo</caption>
        <tr>
          <th>Tipo</th>
          <th class="num">Hace falta</th>
          <th class="num">Tengo</th>
          <th class="num">Falta</th>
          <th class="num">Sobra</th>
        </tr>
        <tr v-for="b in balance" :key="b.tipo">
          <td>{{ b.tipo }}</td>
          <td class="num">{{ g(b.requerida) }}</td>
          <td class="num">{{ g(b.disponible) }}</td>
          <td class="num">{{ b.faltante > 0 ? g(b.faltante) : "" }}</td>
          <td class="num">{{ b.sobrante > 0 ? g(b.sobrante) : "" }}</td>
        </tr>
      </table>

      <div class="stats dos">
        <div class="stat">
          <span>Masa madre regular</span>
          <b>{{ g(totalMM.regular) }}<i>g</i></b>
        </div>
        <div class="stat">
          <span>Masa madre dulce</span>
          <b>{{ g(totalMM.dulce) }}<i>g</i></b>
        </div>
      </div>

      <div class="stats tenue">
        <div class="stat">
          <span>Masa cruda</span>
          <b>{{ g(valor.masaTotal) }}<i>g</i></b>
        </div>
        <div class="stat chico">
          <span>Masa madre</span>
          <b>{{ n(masaMadrePct, 1) }}<i>%</i></b>
        </div>
        <div class="stat">
          <span>Piezas</span>
          <b>{{ n(valor.piezas) }}</b>
        </div>
        <div class="stat">
          <span>Harina total</span>
          <b>{{ g(valor.harinaTotal) }}<i>g</i></b>
        </div>
      </div>


      <section class="pan-bloque" v-for="p in valor.panes" :key="p.receta.id">
        <h3>{{ p.receta.nombre }}</h3>
        <StatsPan :valor="p.valor" :receta="p.receta" />
        <ResumenPan :valor="p.valor" :receta="p.receta" />
        <DetallePan
          :valor="p.valor"
          :receta="p.receta"
          :ingredientes="catalogo.ingredientes"
        />
      </section>
    </template>
  </div>
</template>
