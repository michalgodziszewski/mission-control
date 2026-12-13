<script setup lang="ts">
import { computed, ref, onScopeDispose, nextTick, useTemplateRef } from "vue";
import { Clock3, Activity, Network } from "@lucide/vue";
import { useI18n } from "vue-i18n";
import type { Capacity, Sample } from "@/core/recovery";
import IncidentLog from "./IncidentLog.vue";
import QueueChart from "./QueueChart.vue";
import RecoveryControls from "./RecoveryControls.vue";
import RecoveryGuide from "./RecoveryGuide.vue";
import RecoveryTelemetry from "./RecoveryTelemetry.vue";
import { useRecovery } from "./useRecovery";

const emit = defineEmits<{ tour: []; next: [] }>();
const { t, n } = useI18n();
const {
  data: samples,
  alternative,
  error,
  isLoading: busy,
  run,
  reload,
} = useRecovery();
const controls =
  useTemplateRef<InstanceType<typeof RecoveryControls>>("controls");
const latest = computed(() => samples.value.at(-1));
const selection = ref<Sample>();
const reading = computed(() =>
  selection.value && samples.value.includes(selection.value)
    ? selection.value
    : latest.value,
);
const playing = ref(false);
let timer: ReturnType<typeof setInterval> | undefined;
function inspect(sample?: Sample) {
  clearInterval(timer);
  playing.value = false;
  selection.value = sample;
}
onScopeDispose(() => clearInterval(timer));
function replay() {
  if (playing.value) {
    inspect(reading.value);
    return;
  }
  let index = 0;
  playing.value = true;
  selection.value = samples.value[index];
  timer = setInterval(() => {
    const next = samples.value[++index];
    if (next === latest.value) inspect();
    else selection.value = next;
  }, 1000);
}
const clear = computed(() => latest.value?.waiting === 0);
const outcome = computed(() => {
  if (samples.value.length !== 4) return null;
  return clear.value ? t("recovery.success") : t("recovery.persistent");
});
const announcement = computed(() => {
  if (busy.value) return t("recovery.loading");
  if (!latest.value || error.value) return "";
  return t("recovery.status", {
    second: n(latest.value.second, "count"),
    waiting: n(latest.value.waiting, "count"),
    result: outcome.value ?? t("recovery.choose"),
  });
});
async function choose(choice?: Capacity | "retry") {
  if (busy.value) return;
  inspect();
  const byKeyboard = document.activeElement?.matches(":focus-visible");
  await (choice === "retry" ? reload() : run(choice));
  await nextTick();
  if (byKeyboard) controls.value?.focusFirstAction();
}
</script>

<template>
  <a class="skip" href="#simulation">{{ t("app.skip") }}</a>
  <header>
    <div class="wrap bar">
      <div class="brand">
        <svg width="37" height="37" viewBox="0 0 36 36" aria-hidden="true">
          <path
            fill="currentColor"
            d="M18 1 34 10V26L28 29.5V13.5L18 8 8 13.5V29.5L2 26V10Z"
          />
          <path
            fill="currentColor"
            d="M11 17 18 13 25 17V31L20 34V20L18 19 16 20V34L11 31Z"
          />
        </svg>
        {{ t("app.name") }}
      </div>
      <div class="row">
        <button type="button" class="next" @click="emit('tour')">
          {{ t("office.tour") }}
        </button>
        <button class="next" type="button" @click="emit('next')">
          <Network :size="16" />{{ t("incident.next") }}</button
        ><RecoveryGuide />
      </div>
    </div>
  </header>
  <main id="simulation" tabindex="-1" class="wrap" :class="{ clear }">
    <section class="intro">
      <div>
        <div class="eyebrow">
          <i></i> {{ t("recovery.id") }} <span>/</span>
          {{ t("recovery.service") }}
        </div>
        <h1>{{ t("recovery.title") }}</h1>
      </div>
      <div v-if="latest" class="timer">
        <span class="sr">{{ t("dashboard.now") }}</span><Clock3 :size="18" />
        {{ t("recovery.time", { second: n(latest.second, "clock") }) }}
      </div>
    </section>
    <div class="layout">
      <RecoveryTelemetry
        :reading="reading"
        :playing="playing"
        :can-replay="!!outcome && !busy"
        :reviewing="reading !== latest"
        :busy="busy"
        :failed="!!error"
        @replay="replay"
      />
      <RecoveryControls
        ref="controls"
        :busy="busy"
        :error="error"
        :has-samples="!!latest"
        :clear="clear"
        :outcome="outcome"
        :compared="!!alternative"
        @choose="choose"
        @retry="choose('retry')"
        @reset="choose()"
      />
      <section v-if="reading" class="panel trend">
        <h2><Activity :size="18" />{{ t("recovery.queue") }}</h2>
        <QueueChart
          :alternative="alternative"
          :samples="samples"
          :selected="reading.second"
        />
      </section>
      <IncidentLog
        v-if="reading"
        :samples="samples"
        :selected="reading.second"
        @inspect="inspect"
      />
    </div>
    <div class="sr" role="status">{{ announcement }}</div>
    <footer>
      <span><i></i> {{ t("app.local") }}</span
      ><span>{{ t("app.step") }}</span>
    </footer>
  </main>
</template>

<style scoped>
.clear {
  --signal: var(--mint);
}

.skip {
  position: absolute;
  top: -100px;
  padding: 14px;
  background: #101722;
  color: var(--mint);
  z-index: 2;
}

.skip:focus {
  top: 0;
}

.wrap {
  width: min(750px, 91%);
  margin: auto;
}

header {
  background: #0b111aeb;
  border-bottom: 1px solid #222e3c;
}

.bar,
.intro,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bar {
  height: 62px;
}

.brand,
.timer,
footer span {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand {
  font-size: 18px;
  gap: 6px;
  font-weight: 700;
  letter-spacing: -0.9px;
}

.brand svg {
  width: 27px;
  color: var(--mint);
}

.intro {
  margin: 22px 0 16px;
  position: relative;
  align-items: flex-end;
}

.eyebrow span {
  color: #526073;
}

footer i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentcolor;
  box-shadow: 0 0 9px currentcolor;
  color: var(--mint);
}

.eyebrow i {
  height: 12px;
  width: 18px;
  background: repeating-linear-gradient(
    110deg,
    currentcolor 0 3px,
    transparent 3px 6px
  );
}

h1 {
  margin-top: 9px;
  font-size: clamp(29px, 8.5vw, 39px);
  letter-spacing: -0.06em;
  line-height: 1.08;
  font-weight: 600;
}

.timer {
  font: 500 12px var(--mono);
  color: #d5dfec;
  position: absolute;
  right: 0;
  top: -2px;
  gap: 4px;
}

.timer svg {
  width: 14px;
  color: var(--muted);
}

.layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

.panel {
  border: 1px solid var(--line);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 14px 40px #03070b33;
}

footer {
  margin-top: 16px;
  padding-bottom: 25px;
  color: #8596aa;
  font: 500 9px var(--mono);
  text-transform: uppercase;
  letter-spacing: 1px;
}

@media (width >= 661px) {
  .bar {
    height: 68px;
  }

  .brand {
    font-size: 22px;
    gap: 10px;
  }

  .brand svg {
    width: 37px;
  }

  .intro {
    position: static;
    margin: 26px 0 22px;
  }

  h1 {
    margin-top: 12px;
    font-size: clamp(38px, 3.5vw, 48px);
  }

  .timer {
    position: static;
    font-size: 17px;
    gap: 10px;
    margin-bottom: 5px;
  }

  .timer svg {
    width: 18px;
  }

  .panel {
    border-radius: 14px;
  }

  footer {
    margin-top: 23px;
    font-size: 11px;
  }
}

@media (width >= 881px) {
  .wrap {
    width: min(1240px, 91%);
  }

  .layout {
    grid-template-columns: 1.4fr minmax(352px, 1fr);
  }
}

@media (width >= 1081px) {
  .layout {
    grid-template-columns: 1.85fr 1fr;
    gap: 18px;
  }
}

.trend {
  display: flex;
  flex-direction: column;
  background: #101823;
  padding: 18px 20px 0;
  min-width: 0;
}

.trend h2 {
  font-size: 17px;
}

@media (width < 881px) {
  .trend {
    order: 1;
  }
}

.next {
  color: var(--mint);
  font-size: 13px;
  border: 1px solid #58ebc65c;
  padding: 0 12px;
  border-radius: 8px;
  margin-right: 12px;
}

.next:hover {
  background: #113237;
}

@media (width < 661px) {
  .brand {
    font-size: 0;
    gap: 0;
  }

  .next {
    padding: 0 8px;
    margin-right: 2px;
    font-size: 12px;
  }
}
</style>
