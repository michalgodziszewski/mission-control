<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CirclePause,
  Clock3,
  Gauge,
  Layers3,
  RotateCcw,
  TriangleAlert,
  X,
  Zap,
} from "@lucide/vue";
import QueueChart from "@/features/recovery/QueueChart.vue";
import ServerRack from "@/features/recovery/ServerRack.vue";
import type { Capacity, RecoveryError } from "@/core/recovery";
import { useRecovery } from "@/features/recovery/useRecovery";
import { useI18n } from "vue-i18n";

const latest = computed(() => samples.value.at(-1));
const finished = computed(() => samples.value.length === 4);
const clear = computed(() => latest.value?.waiting === 0);
const metrics = computed(() => [
  {
    icon: ArrowDownToLine,
    name: t("recovery.incoming"),
    value: latest.value?.arrivals,
  },
  { icon: Gauge, name: t("recovery.capacity"), value: latest.value?.capacity },
  {
    icon: CheckCircle2,
    name: t("recovery.completed"),
    value: latest.value?.completed,
  },
]);
const { t, n } = useI18n();
const {
  data: samples,
  error: failed,
  isLoading: busy,
  run,
  reload,
} = useRecovery();
const help = ref<HTMLDialogElement>();
const actions = ref<HTMLElement>();
const choices = [100, 140] as const;
const outcome = computed(() =>
  clear.value ? t("recovery.success") : t("recovery.persistent"),
);
const badge = computed(() =>
  clear.value
    ? t("recovery.cleared")
    : finished.value
      ? t("recovery.backlogged")
      : t("recovery.overloaded"),
);
const errorMessages = {
  offline: () => t("recovery.offline"),
  server: () => t("recovery.server"),
  invalid: () => t("recovery.invalid"),
  invalidCapacity: () => t("recovery.invalidCapacity"),
  timeout: () => t("recovery.timeout"),
} satisfies Record<RecoveryError, () => string>;
const telemetryMessage = computed(() => {
  if (busy.value) return t("recovery.loading");
  return failed.value ? t("recovery.noReading") : t("recovery.empty");
});
const announcement = computed(() => {
  if (busy.value) return t("recovery.loading");
  if (!latest.value || failed.value) return "";
  return t("recovery.status", {
    second: n(latest.value.second, "count"),
    waiting: n(latest.value.waiting, "count"),
    result: finished.value ? outcome.value : t("recovery.choose"),
  });
});
async function choose(choice?: Capacity | "retry") {
  if (busy.value) return;
  const byKeyboard = document.activeElement?.matches(":focus-visible");
  await (choice === "retry" ? reload() : run(choice));
  await nextTick();
  if (byKeyboard) actions.value?.querySelector("button")?.focus();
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
      <button type="button" class="guide" @click="help?.showModal()">
        <BookOpen :size="17" /> {{ t("app.guide") }}
      </button>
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
        <Clock3 :size="18" />
        {{ t("recovery.time", { second: n(latest.second, "clock") }) }}
      </div>
    </section>
    <div class="layout">
      <section class="panel telemetry" :aria-label="t('recovery.telemetry')">
        <div v-if="latest" class="readings">
          <div class="row">
            <h2><Activity :size="20" /> {{ t("recovery.queue") }}</h2>
            <span class="badge"><span></span>{{ badge }}</span>
          </div>
          <div class="count">
            <strong>{{ n(latest.waiting, "count") }}</strong>
            {{ t("recovery.waiting") }}
          </div>
          <QueueChart :samples="samples" />
          <div class="metrics">
            <div v-for="metric in metrics" :key="metric.name">
              <div>
                <component :is="metric.icon" :size="16" />{{ metric.name }}
              </div>
              <strong>{{ n(metric.value ?? 0, "count") }}</strong>
              <small>{{ t("recovery.rate") }}</small>
            </div>
          </div>
        </div>
        <p v-else class="empty">{{ telemetryMessage }}</p>
      </section>
      <section
        ref="actions"
        class="panel decision"
        :aria-label="t('recovery.controls')"
        :aria-busy="busy"
      >
        <ServerRack :clear="clear" />
        <div class="controls">
          <div v-if="failed || (!busy && !latest)">
            <div v-if="failed" role="alert">
              <h2><TriangleAlert /> {{ t("recovery.failed") }}</h2>
              <p>{{ errorMessages[failed]() }}</p>
            </div>
            <h2 v-else>{{ t("recovery.emptyHeading") }}</h2>
            <button
              v-if="failed === 'invalidCapacity'"
              type="button"
              class="retry"
              @click="choose()"
            >
              <RotateCcw /> {{ t("recovery.again") }}
            </button>
            <button v-else type="button" class="retry" @click="choose('retry')">
              <RotateCcw /> {{ t("recovery.retry") }}
            </button>
          </div>
          <template v-else-if="finished">
            <div class="eyebrow outcome">
              <CheckCircle2 v-if="clear" /><CirclePause v-else />
              {{ t("recovery.outcome") }}
            </div>
            <h2>{{ outcome }}</h2>
            <p>
              {{
                clear ? t("recovery.explainClear") : t("recovery.explainSteady")
              }}
            </p>
            <button
              type="button"
              class="retry"
              :disabled="busy"
              @click="choose()"
            >
              <RotateCcw /> {{ t("recovery.again") }}
            </button>
          </template>
          <template v-else>
            <div class="eyebrow">
              <Zap :size="15" /> {{ t("recovery.decision") }}
            </div>
            <h2>{{ t("recovery.choose") }}</h2>
            <p>{{ t("recovery.prompt") }}</p>
            <button
              type="button"
              v-for="rate in choices"
              :key="rate"
              class="choice"
              :disabled="busy || !latest"
              @click="choose(rate)"
            >
              <span class="symbol"
                ><Gauge v-if="rate === 100" /><Layers3 v-else
              /></span>
              <strong
                >{{ n(rate, "count") }}
                <small>{{ t("recovery.rate") }}</small></strong
              >
              <span>{{
                rate === 100 ? t("recovery.match") : t("recovery.add")
              }}</span>
              <ArrowRight :size="18" />
            </button>
          </template>
        </div>
      </section>
    </div>
    <div class="sr" role="status">{{ announcement }}</div>
    <footer>
      <span><i></i> {{ t("app.local") }}</span
      ><span>{{ t("app.step") }}</span>
    </footer>
  </main>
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
