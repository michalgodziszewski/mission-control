<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { Play, Pause, StepForward, History } from "@lucide/vue";
import type { Frame } from "@/core/incident";
const { frames, second, fast, playing } = defineProps<{
  frames: Frame[];
  second: number;
  fast: boolean;
  playing: boolean;
}>();
const emit = defineEmits<{
  toggle: [];
  step: [];
  speed: [];
  inspect: [number];
}>();
const { t, n } = useI18n();
const entries = computed(() =>
  frames.map((f) => ({
    tick: f.second,
    at: t("incident.time", { value: n(f.second, "clock") }),
    count: n(f.waiting, "count"),
    width: (f.waiting / 160) * 100 + "%",
  })),
);
</script>
<template>
  <section class="timeline" :aria-label="t('incident.timeline')">
    <div class="row">
      <h2><History :size="17" />{{ t("incident.log") }}</h2>
      <div class="transport">
        <button
          type="button"
          :aria-label="playing ? t('incident.pause') : t('incident.play')"
          @click="emit('toggle')"
        >
          <Pause v-if="playing" :size="17" /><Play v-else :size="17" />
        </button>
        <button
          type="button"
          :aria-label="t('incident.step')"
          @click="emit('step')"
        >
          <StepForward :size="17" />
        </button>
        <button
          type="button"
          :aria-label="t('incident.speed')"
          :aria-pressed="fast"
          @click="emit('speed')"
        >
          {{ fast ? t("incident.fast") : t("incident.slow") }}
        </button>
      </div>
    </div>
    <div role="group" :aria-label="t('incident.chart')">
      <button
        v-for="entry in entries"
        :key="entry.tick"
        type="button"
        class="entry"
        :aria-pressed="second === entry.tick"
        :aria-label="
          t('incident.logLine', { time: entry.at, value: entry.count })
        "
        @click="emit('inspect', entry.tick)"
      >
        <span>{{ entry.at }}</span><span class="track"
          ><span :style="{ width: entry.width }"></span></span
        >{{ t("incident.queue", { count: entry.count }) }}
      </button>
    </div>
  </section>
</template>
<style scoped>
.timeline {
  padding: 10px 14px 14px;
}

.transport {
  display: flex;
}

h2 {
  font-size: 16px;
}

button {
  color: var(--muted);
  font: 500 13px var(--mono);
  border-radius: 8px;
}

button:hover,
button[aria-pressed="true"] {
  color: var(--mint);
  background: #143334;
}

.entry {
  width: 100%;
  font-size: 11px;
  padding: 0 10px;
}

.track {
  flex: 1;
  background: #233141;
  height: 7px;
  border-radius: 4px;
  overflow: hidden;
}

.track span {
  background: var(--amber);
  height: 100%;
  display: block;
}

@media (width >= 600px) {
  .timeline {
    padding: 12px 22px 18px;
  }

  .entry {
    font-size: 13px;
  }
}
</style>
