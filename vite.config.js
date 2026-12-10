import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
  // El distribuible de un solo archivo no lleva los íconos del build de PWA.
  publicDir: false,
  plugins: [vue(), viteSingleFile()],
});
