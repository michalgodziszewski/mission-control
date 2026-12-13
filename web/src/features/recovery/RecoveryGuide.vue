<script setup lang="ts">
import { useTemplateRef } from "vue";
import { BookOpen, X } from "@lucide/vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const help = useTemplateRef<HTMLDialogElement>("help");
</script>

<template>
  <button type="button" class="guide" @click="help?.showModal()">
    <BookOpen :size="17" /> {{ t("app.guide") }}
  </button>
  <dialog ref="help" aria-labelledby="guide-title">
    <div class="row">
      <h2 id="guide-title"><BookOpen /> {{ t("app.guide") }}</h2>
      <button type="button" :aria-label="t('app.close')" @click="help?.close()">
        <X />
      </button>
    </div>
    <p>{{ t("app.intro") }}</p>
    <p>{{ t("app.goal") }}</p>
    <p>{{ t("app.help") }}</p>
  </dialog>
</template>

<style scoped>
.guide {
  font-size: 12px;
  color: #bbc7d7;
  padding: 0 8px;
  gap: 6px;
  border-radius: 9px;
}

.guide:hover {
  color: var(--mint);
  background: #163239;
  border-color: var(--mint);
}

dialog {
  background: #101722;
  border: 1px solid var(--line);
  border-radius: 18px;
  box-shadow: 0 14px 40px #03070b33;
  width: min(440px, 92vw);
  color: inherit;
  padding: 23px 26px;
  overflow: auto;
}

dialog::backdrop {
  background: #030910b8;
  backdrop-filter: blur(4px);
}

dialog p {
  margin: 16px 0 0;
  color: var(--muted);
  line-height: 1.5;
  font-size: 15px;
}

@media (width >= 661px) {
  .guide {
    font-size: 14px;
    padding: 0 15px;
    gap: 10px;
    border: 1px solid var(--line);
  }
}
</style>
