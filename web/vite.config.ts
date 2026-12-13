import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import i18n from "@intlify/unplugin-vue-i18n/vite";

const src = fileURLToPath(new URL("./src", import.meta.url));
export default defineConfig({
  resolve: { alias: { "@": src } },
  plugins: [vue(), i18n({ include: src + "/locales/**" })],
  server: { proxy: { "/api": "http://127.0.0.1:5186" } },
});
