import { createI18n } from "vue-i18n";
import type en from "@/locales/en.json";

type Schema = typeof en;
declare module "vue-i18n" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Vue I18n merges its message interface with the English schema.
  export interface DefineLocaleMessage extends Schema {}
}

export async function loadI18n() {
  const i18n = createI18n({
    legacy: false,
    locale: "en",
    numberFormats: {
      en: { count: { style: "decimal" }, clock: { minimumIntegerDigits: 2 } },
    },
  });
  const messages: Schema = (await import("@/locales/en.json")).default;
  i18n.global.setLocaleMessage("en", messages);
  return i18n;
}
