<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import {
  ArrowRight,
  CheckCircle2,
  CirclePause,
  Gauge,
  Layers3,
  RotateCcw,
  TriangleAlert,
  Trophy,
  GitCompareArrows,
  Zap,
} from "@lucide/vue";
import { useI18n } from "vue-i18n";
import type { Capacity, RecoveryError } from "@/core/recovery";

const { busy, error, hasSamples, clear, compared, outcome } = defineProps<{
  busy: boolean;
  error: RecoveryError | null;
  hasSamples: boolean;
  clear: boolean;
  compared: boolean;
  outcome: string | null;
}>();
const emit = defineEmits<{
  choose: [capacity: Capacity];
  reset: [];
  retry: [];
}>();
const { t, n } = useI18n();
const actions = useTemplateRef<HTMLElement>("actions");
const choices = computed(
  () =>
    [
      { rate: 100, icon: Gauge, label: t("recovery.match") },
      { rate: 140, icon: Layers3, label: t("recovery.add") },
    ] as const,
);
const explanation = computed(() =>
  clear ? t("recovery.explainClear") : t("recovery.explainSteady"),
);
const showRetry = computed(() => error !== null || (!busy && !hasSamples));
const errorMessages = {
  offline: () => t("recovery.offline"),
  server: () => t("recovery.server"),
  invalid: () => t("recovery.invalid"),
  invalidCapacity: () => t("recovery.invalidCapacity"),
  timeout: () => t("recovery.timeout"),
} satisfies Record<RecoveryError, () => string>;

function focusFirstAction() {
  actions.value?.querySelector("button")?.focus();
}
defineExpose({ focusFirstAction });
</script>

<template>
  <section
    ref="actions"
    class="panel decision"
    :aria-label="t('recovery.controls')"
    :aria-busy="busy"
  >
    <div class="controls">
      <div v-if="showRetry">
        <div v-if="error" role="alert">
          <h2><TriangleAlert /> {{ t("recovery.failed") }}</h2>
          <p>{{ errorMessages[error]() }}</p>
        </div>
        <h2 v-else>{{ t("recovery.emptyHeading") }}</h2>
        <button
          v-if="error === 'invalidCapacity'"
          type="button"
          class="retry"
          @click="emit('reset')"
        >
          <RotateCcw /> {{ t("recovery.again") }}
        </button>
        <button v-else type="button" class="retry" @click="emit('retry')">
          <RotateCcw /> {{ t("recovery.retry") }}
        </button>
      </div>
      <template v-else-if="outcome">
        <div class="eyebrow outcome">
          <CheckCircle2 v-if="clear" /><CirclePause v-else />
          {{ t("recovery.outcome") }}
        </div>
        <h2>{{ outcome }}</h2>
        <p>{{ explanation }}</p>
        <div class="challenge">
          <Trophy v-if="compared" :size="18" /><GitCompareArrows
            v-else
            :size="18"
          />
          {{ compared ? t("dashboard.compare") : t("dashboard.another") }}
        </div>
        <button
          type="button"
          class="retry"
          :disabled="busy"
          @click="emit('reset')"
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
          v-for="{ rate, icon, label } in choices"
          :key="rate"
          type="button"
          class="choice"
          :disabled="busy || !hasSamples"
          @click="emit('choose', rate)"
        >
          <span class="symbol"><component :is="icon" /></span>
          <strong
            >{{ n(rate, "count") }}
            <small>{{ t("recovery.rate") }}</small></strong
          >
          <span class="choice-label">{{ label }}</span>
          <ArrowRight :size="18" />
        </button>
      </template>
    </div>
  </section>
</template>

<style scoped>
.decision {
  display: grid;
  align-content: center;
  background: linear-gradient(145deg, #142130, #101722 55%);
  position: relative;
}

.controls {
  padding: 16px;
}

.controls h2 {
  font-size: clamp(17px, 5vw, 22px);
  margin: 5px 0 10px;
  letter-spacing: -0.6px;
}

.controls p {
  color: var(--muted);
  line-height: 1.5;
  font-size: 13px;
  margin: 0 0 12px;
}

.choice,
.retry {
  width: 100%;
  min-height: 54px;
  border-radius: 10px;
  padding: 0 10px;
  border: 1px solid #344556;
  background: #192534;
}

.choice {
  justify-content: flex-start;
  gap: 7px;
}

.choice + .choice {
  margin-top: 8px;
}

.choice strong {
  font-weight: 600;
  font-size: 18px;
  letter-spacing: -0.75px;
  white-space: nowrap;
}

.choice strong small {
  letter-spacing: 0;
  font-size: 12px;
}

.choice-label {
  margin-left: auto;
  font-size: 12px;
  font-weight: 500;
  color: #bfccdb;
}

.symbol {
  display: none;
  place-items: center;
  color: var(--mint);
  background: #55edcb12;
  border-radius: 7px;
  height: 35px;
  width: 35px;
}

.symbol svg {
  width: 20px;
}

.choice > svg {
  color: var(--mint);
}

.choice:hover,
.choice:focus-visible {
  background: #163239;
  border-color: var(--mint);
}

.retry {
  padding: 0 15px;
  color: #09261e;
  background: var(--mint);
  margin-top: 12px;
}

.retry:hover {
  background: #9cfbe4;
}

.outcome,
.outcome svg {
  color: var(--signal);
}

.outcome svg {
  width: 16px;
  height: 16px;
}

@media (width >= 371px) {
  .symbol {
    display: grid;
  }
}

@media (width >= 661px) {
  .controls {
    padding: 24px;
  }

  .controls h2 {
    font-size: 25px;
    letter-spacing: -1px;
    margin: 9px 0;
  }

  .controls p {
    font-size: 15px;
    margin-bottom: 18px;
  }

  .choice,
  .retry {
    min-height: 62px;
    padding: 0 14px;
  }

  .choice + .choice {
    margin-top: 12px;
  }

  .choice strong {
    font-size: 21px;
  }

  .choice-label {
    font-size: 14px;
  }
}

.challenge {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--mint);
  font-size: 14px;
  min-height: 32px;
  margin-bottom: 12px;
}

.challenge svg {
  flex-shrink: 0;
}
</style>
