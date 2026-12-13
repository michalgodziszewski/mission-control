import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import i18n from "@intlify/unplugin-vue-i18n/vite";

const src = fileURLToPath(new URL("./src", import.meta.url));
export default defineConfig({
  test: {
    include: ["src/**/*.spec.ts"],
    coverage: {
      provider: "v8",
      thresholds: { statements: 95, branches: 95, functions: 95, lines: 95 },
      include: ["src/**/*.{ts,vue}"],
      exclude: ["src/**/*.spec.ts", "src/**/*.d.ts"],
      reporter: ["text", "json-summary"],
    },
  },
  resolve: { alias: { "@": src } },
  plugins: [vue(), i18n({ include: src + "/locales/**" })],
  server: { proxy: { "/api": "http://127.0.0.1:5186" } },
});
