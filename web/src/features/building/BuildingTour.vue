<script setup lang="ts">
import { nextTick, onMounted, onBeforeUnmount, ref, useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import { createView, views } from "./view";
defineEmits<{ exit: [] }>();
const { t } = useI18n();
const canvas = useTemplateRef<HTMLCanvasElement>("viewport");
const exit = useTemplateRef<HTMLButtonElement>("leave");
const selected = ref(0);
const failed = ref(false);
let scene: ReturnType<typeof createView> | undefined;
function preview(index: number) {
  selected.value = index;
  scene?.draw(views[index]!);
}
onMounted(() => {
  void nextTick(() => exit.value?.focus());
  try {
    scene = createView(canvas.value!, {
      brand: t("office.brand"),
      reception: t("office.reception"),
      operations: t("office.operations"),
      equipment: t("office.equipment"),
      stairs: t("office.stairs"),
      lift: t("office.lift"),
      entry: t("office.entry"),
    });
  } catch {
    failed.value = true;
  }
});
onBeforeUnmount(() => scene?.dispose());
</script>
<template>
  <main class="tour">
    <canvas ref="viewport" :aria-label="t('office.title')" />
    <header>
      <strong>{{ t("office.title") }}</strong><button
        ref="leave"
        type="button"
        @click="$emit('exit')"
      >
        {{ t("office.close") }}
      </button>
    </header>
    <p v-if="failed" role="alert">{{ t("office.fail") }}</p>
    <nav v-else :aria-label="t('office.views')">
      <button
        v-for="(_, i) in views"
        :key="i"
        type="button"
        :aria-pressed="selected === i"
        @click="preview(i)"
      >
        {{ t("office.labels[" + i + "]") }}
      </button>
    </nav>
  </main>
</template>
<style scoped>
.tour {
  position: fixed;
  inset: 0;
  z-index: 5;
  background: linear-gradient(#29396b, #bda7ca 40%, #ffc39b 59%, #506688 80%);
}

canvas {
  width: 100%;
  height: 100%;
  display: block;
}

header,
nav,
p {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px;
  border: 1px solid #ffffff32;
  border-radius: 14px;
  background: #07121df2;
  color: white;
}

header {
  inset: 16px 16px auto;
  justify-content: space-between;
  padding-left: 18px;
}

nav,
p {
  bottom: 22px;
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  max-width: 95%;
  flex-wrap: wrap;
  justify-content: center;
}

button {
  border-radius: 8px;
  min-height: 44px;
  padding: 0 14px;
  font-size: 14px;
  background: #193044;
  color: white;
}

button:hover,
button[aria-pressed="true"] {
  background: var(--mint);
  color: #07121d;
}
</style>
