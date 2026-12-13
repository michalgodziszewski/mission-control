<script setup lang="ts">
import { computed } from "vue";
import { Activity, ArrowDownToLine, CheckCircle2, Gauge } from "@lucide/vue";
import { useI18n } from "vue-i18n";
import type { Sample } from "@/core/recovery";
import QueueChart from "./QueueChart.vue";

const { samples, busy, failed } = defineProps<{
  samples: readonly Sample[];
  busy: boolean;
  failed: boolean;
}>();
const { t, n } = useI18n();
const latest = computed(() => samples.at(-1));
const badge = computed(() => {
  if (latest.value?.waiting === 0) return t("recovery.cleared");
  return samples.length === 4
    ? t("recovery.backlogged")
    : t("recovery.overloaded");
});
const telemetryMessage = computed(() => {
  if (busy) return t("recovery.loading");
  return failed ? t("recovery.noReading") : t("recovery.empty");
});
const metrics = computed(() => {
  const row = latest.value;
  if (!row) return [];
  return [
    {
      icon: ArrowDownToLine,
      name: t("recovery.incoming"),
      value: row.arrivals,
    },
    { icon: Gauge, name: t("recovery.capacity"), value: row.capacity },
    { icon: CheckCircle2, name: t("recovery.completed"), value: row.completed },
  ];
});
</script>

<template>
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
          <div><component :is="metric.icon" :size="16" />{{ metric.name }}</div>
          <strong>{{ n(metric.value, "count") }}</strong>
          <small>{{ t("recovery.rate") }}</small>
        </div>
      </div>
    </div>
    <p v-else class="empty">{{ telemetryMessage }}</p>
  </section>
</template>

<style scoped>
.telemetry {
  background: #101722;
  display: flex;
  flex-direction: column;
  padding: 15px 16px;
}

.readings {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.empty {
  margin: auto;
  color: var(--muted);
}

.badge,
.metrics div div {
  display: flex;
  align-items: center;
}

.badge {
  color: var(--signal);
  background: color-mix(in srgb, currentcolor 8%, transparent);
  border: 1px solid color-mix(in srgb, currentcolor 23%, transparent);
  padding: 4px 8px;
  gap: 8px;
  border-radius: 30px;
  font: 500 10px var(--mono);
}

.badge span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentcolor;
  box-shadow: 0 0 9px currentcolor;
}

.count {
  display: flex;
  align-items: baseline;
  gap: 9px;
  font-size: 13px;
  margin-top: 9px;
  color: var(--muted);
  font-weight: 500;
}

.count strong {
  font-size: 42px;
  color: var(--signal);
  line-height: 1;
  letter-spacing: -2px;
  font-weight: 600;
}

.metrics {
  border-top: 1px solid var(--line);
  padding-top: 11px;
  margin-top: 5px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}

.metrics > div + div {
  border-left: 1px solid var(--line);
  padding-left: 6px;
}

.metrics div div {
  font-size: 11px;
  font-weight: 500;
  color: #b8c5d6;
  margin-bottom: 3px;
  gap: 5px;
}

.metrics strong {
  font-size: 22px;
  font-weight: 600;
  letter-spacing: -1px;
}

.metrics svg {
  display: none;
  color: var(--mint);
}

@media (width >= 371px) {
  .metrics > div + div {
    padding-left: 12px;
  }
}

@media (width >= 661px) {
  .telemetry {
    padding: 20px;
  }

  .badge {
    padding: 6px 11px;
    font-size: 12px;
  }

  .count {
    margin-top: 18px;
    font-size: 16px;
    gap: 14px;
  }

  .count strong {
    font-size: 66px;
    letter-spacing: -4px;
  }

  .metrics {
    padding-top: 23px;
    margin-top: 10px;
  }

  .metrics div div {
    font-size: 13px;
    margin-bottom: 7px;
  }

  .metrics svg {
    display: block;
  }

  .metrics strong {
    font-size: 30px;
  }
}

@media (width >= 1081px) {
  .telemetry {
    padding: 30px 32px;
  }

  .metrics > div + div {
    padding-left: clamp(12px, 2.4vw, 36px);
  }

  .metrics div div {
    font-size: 14px;
    gap: 8px;
  }
}
</style>
