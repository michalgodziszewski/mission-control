import { withVueTs, vueTsConfigs } from "@vue/eslint-config-typescript";
import vue from "eslint-plugin-vue";
import accessibility from "eslint-plugin-vuejs-accessibility";
import i18n from "@intlify/eslint-plugin-vue-i18n";
import prettier from "eslint-config-prettier/flat";

export default withVueTs(
  vue.configs["flat/recommended"],
  vueTsConfigs.recommendedTypeChecked,
  accessibility.configs["flat/recommended"],
  {
    files: ["**/*.{vue,ts}"],
    plugins: { "@intlify/vue-i18n": i18n },
    settings: {
      "vue-i18n": {
        localeDir: "./src/locales/*.json",
        messageSyntaxVersion: "^11.0.0",
      },
    },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@intlify/vue-i18n/no-missing-keys": "error",
      "@intlify/vue-i18n/no-raw-text": [
        "error",
        {
          attributes: { "/.*/": ["aria-label", "title", "placeholder", "alt"] },
          ignoreText: ["/"],
        },
      ],
    },
  },
  {
    files: ["**/*.vue"],
    rules: {
      "vue/block-lang": ["error", { script: { lang: "ts" } }],
      "vue/component-api-style": ["error", ["script-setup"]],
      "vue/define-macros-order": "error",
      "vue/block-order": ["error", { order: ["script", "template", "style"] }],
      "vue/require-typed-ref": "error",
      "vue/no-undef-components": "error",
      "vue/no-unused-refs": "error",
    },
  },
  prettier,
);
