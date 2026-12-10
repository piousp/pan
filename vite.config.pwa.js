import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { viteSingleFile } from "vite-plugin-singlefile";

// El HTML del build de PWA necesita el manifest y el registro del service worker.
// El build de un solo archivo no los lleva: así no queda ninguna referencia rota en file://.
function inyectarPwa() {
  return {
    name: "inyectar-pwa",
    transformIndexHtml(html) {
      return html
        .replace(
          "</head>",
          [
            '    <link rel="manifest" href="manifest.json" />',
            '    <meta name="theme-color" content="#8a5a2b" />',
            '    <link rel="apple-touch-icon" href="apple-touch-icon.png" />',
            "</head>",
          ].join("\n"),
        )
        .replace(
          "</body>",
          [
            "    <script>",
            '      if ("serviceWorker" in navigator) {',
            '        addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));',
            "      }",
            "    </script>",
            "  </body>",
          ].join("\n"),
        );
    },
  };
}

export default defineConfig({
  base: "./",
  build: {
    outDir: "docs",
    emptyOutDir: true,
  },
  plugins: [vue(), viteSingleFile(), inyectarPwa()],
});
