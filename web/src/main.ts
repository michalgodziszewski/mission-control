import { createApp } from "vue";
import "@fontsource-variable/space-grotesk";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./style.css";
import App from "./App.vue";

import { loadI18n } from "@/core/i18n";

const i18n = await loadI18n();
document.title = i18n.global.t("app.title");
createApp(App).use(i18n).mount("#app");
