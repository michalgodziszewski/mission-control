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
  Zap,
} from "@lucide/vue";
import { useI18n } from "vue-i18n";
import type { Capacity, RecoveryError } from "@/core/recovery";
import ServerRack from "./ServerRack.vue";

const { busy, error, hasSamples, clear, outcome } = defineProps<{
  busy: boolean;
  error: RecoveryError | null;
  hasSamples: boolean;
  clear: boolean;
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
    <ServerRack :clear="clear" />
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
  background: linear-gradient(145deg, #142130, #101722 55%);
  position: relative;
}

.rack {
  display: block;
  position: absolute;
  width: 138px;
  right: -24px;
  top: 1px;
  mask-image: linear-gradient(to right, transparent, #000 28%);
  pointer-events: none;
  flex-shrink: 0;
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
  .decision {
    position: static;
    display: flex;
    align-items: center;
  }

  .rack {
    position: static;
    width: 42%;
    mask-image: none;
  }

  .controls {
    padding: 20px;
    flex: 1;
  }

  .controls h2 {
    font-size: 26px;
    margin: 9px 0 7px;
    letter-spacing: -1px;
  }

  .controls p {
    margin-bottom: 20px;
    font-size: 15px;
  }

  .choice,
  .retry {
    min-height: 66px;
  }

  .choice + .choice {
    margin-top: 11px;
  }

  .choice strong {
    font-size: 21px;
  }

  .choice-label {
    font-size: 13px;
  }

  .retry {
    margin-top: 26px;
  }
}

@media (width >= 881px) {
  .decision {
    flex-direction: column;
    align-items: stretch;
  }

  .rack {
    width: 100%;
    background: #0d1622;
    border-bottom: 1px solid var(--line);
  }

  .controls {
    flex: initial;
    min-height: 330px;
  }
}

@media (width >= 1081px) {
  .controls {
    padding: 26px 28px 28px;
  }

  .choice {
    padding: 0 15px;
    gap: 10px;
  }
}
</style>
