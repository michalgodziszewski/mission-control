<script setup lang="ts">
import { nextTick, onMounted, onBeforeUnmount, ref, useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import { useWalk } from "./useWalk";
import { createView, views } from "./view";
defineEmits<{ exit: [] }>();
const { t } = useI18n();
const canvas = useTemplateRef<HTMLCanvasElement>("viewport");
const exit = useTemplateRef<HTMLButtonElement>("leave");
const selected = ref(0);
const failed = ref(false);
let scene: ReturnType<typeof createView> | undefined;
const {
  paused,
  prompt,
  pause,
  resume,
  teleport,
  interact,
  start,
  sensitivity,
} = useWalk((pose, angle) => scene?.draw(pose, angle));
function preview(index: number) {
  selected.value = index;
  teleport(index);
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
    <canvas
      ref="viewport"
      :aria-label="t('office.title')"
      @pointerdown="start"
    />
    <header>
      <strong>{{ t("office.title") }}</strong>
      <button v-if="!failed && !paused" type="button" @click="pause">
        {{ t("office.pause") }}
      </button>
      <button ref="leave" type="button" @click="$emit('exit')">
        {{ t("office.close") }}
      </button>
    </header>
    <p v-if="failed" role="alert">{{ t("office.fail") }}</p>
    <section v-else-if="paused">
      <label for="tour-speed"
        >{{ t("office.speed")
        }}<input
          id="tour-speed"
          v-model.number="sensitivity"
          type="range"
          min="1"
          max="9"
      /></label>
      <button type="button" @click="resume">{{ t("office.resume") }}</button>
    </section>
    <template v-else>
      <span class="reticle" aria-hidden="true"></span>
      <div class="hint">
        <button
          v-if="prompt"
          type="button"
          :disabled="prompt === 'locked'"
          @click="interact"
        >
          {{ t("office." + prompt) }}
        </button>
        <small v-else>{{ t("office.hint") }}</small>
      </div>
      <nav :aria-label="t('office.views')">
        <button
          v-for="(_, i) in views"
          :key="i"
          type="button"
          :aria-pressed="selected === i"
          @click="preview(i)"
        >
          {{ t("office.labels[" + i + "]") }}
        </button>
      </nav></template
    >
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
  touch-action: none;
  cursor: grab;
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
  justify-content: flex-end;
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

strong {
  margin-right: auto;
}

section,
.hint,
.reticle {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  background: #07121df2;
  border-radius: 12px;
  padding: 12px;
  max-width: 96%;
  width: max-content;
}

.reticle {
  pointer-events: none;
  border: 1px solid #142333;
  background: white;
  padding: 3px;
}

.hint {
  top: 68%;
  text-align: center;
  white-space: pre-wrap;
}

section,
label {
  display: grid;
  gap: 14px;
  text-align: center;
}

input {
  height: 44px;
  accent-color: var(--mint);
}

@media (width < 550px) {
  .hint {
    top: 61%;
    font-size: 13px;
  }

  header {
    inset: 8px 8px auto;
    padding-left: 9px;
  }

  button {
    padding: 0 9px;
  }
}
</style>
