# Recetas de pan

Calculadora de gramos por pedido para los doce panes del catálogo. Un solo archivo HTML que se abre con doble clic, sin servidor y sin red.

## Uso

```sh
npm install
npm run dev       # desarrollo, con recarga
npm run build     # genera dist/index.html autocontenido
npm run verificar # pruebas de cálculo, build y prueba del artefacto
```

El resultado que se usa en la cocina es `dist/index.html`. Se puede copiar a cualquier lado y abrir directamente en el navegador.

## Pantallas

- **Un pan**: elegir el pan, la cantidad y si se pide en unidades de venta o en piezas, y anotar los gramos de masa madre de cada tipo. Devuelve lo que se pesa, la masa madre a preparar, los rellenos, los gramos por pieza y el porcentaje de masa madre que representan esos gramos.
- **Pedido**: varios panes en una misma tanda, cada uno con sus gramos de masa madre. Consolida el pesaje, suma la masa madre por tipo, muestra el porcentaje de cada línea y, si se activa la comparación, dice cuánto falta o sobra.

## Recetas

Todo vive en `src/recetas.json`. Después de editarlo hay que volver a compilar con `npm run build`.

- `masasMadres`: hidratación, azúcar y líquido de cada prefermento. La dulce está al 30% de azúcar sobre su harina y con leche.
- `recetas[].mmPct`: masa madre como porcentaje de la harina total (25% por defecto).
- `recetas[].anadidos`: ingredientes como porcentaje de la harina total, sin la harina fuerte, que se calcula como el resto hasta 100.
- `recetas[].mezclaMm`: reparto por defecto entre masa madre regular y dulce.
- `recetas[].gramosMasaUnidad` y `piezasPorUnidad`: masa cruda por unidad de venta y cuántas piezas salen de ella. De ahí salen los gramos por pieza.
- `recetas[].componentes`: rellenos y acabados por pieza, escalados con las piezas.
- `recetas[].pesoFinalReferencia`: peso horneado aproximado, sólo informativo.

Las cantidades se calculan a precisión completa y se redondean al mostrarlas.

## Publicación (PWA)

- `npm run build` produce `dist/index.html`, el archivo único para uso local o para mandar por chat.
- `npm run build:pwa` produce `docs/` con el HTML más `manifest.json`, `sw.js` y los íconos. GitHub Pages sirve esa carpeta como PWA, con HTTPS y funcionamiento sin red después de la primera visita.
- La app publicada está en https://piousp.github.io/pan/ y se instala desde el navegador del teléfono.
- Para publicar un cambio: `npm run build:pwa`, y commit y push de `docs/`. El service worker toma la versión nueva en la siguiente visita con red.
