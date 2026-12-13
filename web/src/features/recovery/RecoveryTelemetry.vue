<script setup lang="ts">
import { computed } from "vue";
import { Network, Play, Square } from "@lucide/vue";
import { useI18n } from "vue-i18n";
import type { Sample } from "@/core/recovery";
import ServerRack from "./ServerRack.vue";
const { reading, reviewing, busy, failed, playing, canReplay } = defineProps<{
  reading: Sample | undefined;
  reviewing: boolean;
  busy: boolean;
  failed: boolean;
  playing: boolean;
  canReplay: boolean;
}>();
const emit = defineEmits<{ replay: [] }>();
const { t, n } = useI18n();
const badge = computed(() =>
  reading?.waiting === 0
    ? t("recovery.cleared")
    : reading && reading.capacity >= reading.arrivals
      ? t("recovery.backlogged")
      : t("recovery.overloaded"),
);
const message = computed(() =>
  busy
    ? t("recovery.loading")
    : failed
      ? t("recovery.noReading")
      : t("recovery.empty"),
);
const time = computed(() =>
  t("recovery.time", { second: n(reading?.second ?? 0, "clock") }),
);
</script>
<template>
  <section class="panel flow" :aria-label="t('recovery.telemetry')">
    <template v-if="reading">
      <div class="row">
        <h2><Network :size="18" />{{ t("dashboard.flow") }}</h2>
        <button
          v-if="canReplay"
          type="button"
          class="play"
          @click="emit('replay')"
        >
          <Square v-if="playing" :size="14" /><Play v-else :size="14" />
          {{ playing ? t("dashboard.stop") : t("dashboard.replay") }}
        </button>
        <span class="timestamp">{{
          reviewing ? t("dashboard.review", { time }) : time
        }}</span>
      </div>
      <div class="summary" :class="{ drained: reading.waiting === 0 }">
        <span class="badge">{{ badge }}</span>
        <strong>{{
          t("dashboard.waiting", { count: n(reading.waiting, "count") })
        }}</strong>
      </div>
      <ServerRack :reading="reading" />
      <dl>
        <div>
          <dt>{{ t("recovery.incoming") }}</dt>
          <dd>
            {{ n(reading.arrivals, "count") }}
            <small>{{ t("recovery.rate") }}</small>
          </dd>
        </div>
        <div>
          <dt>{{ t("recovery.capacity") }}</dt>
          <dd>
            {{ n(reading.capacity, "count") }}
            <small>{{ t("recovery.rate") }}</small>
          </dd>
        </div>
        <div>
          <dt>{{ t("recovery.completed") }}</dt>
          <dd>
            {{ n(reading.completed, "count") }}
            <small>{{ t("recovery.rate") }}</small>
          </dd>
        </div>
      </dl>
    </template>
    <p v-else>{{ message }}</p>
  </section>
</template>
<style scoped>
.flow {
  background: linear-gradient(180deg, #101d2a, #0c1521);
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

.row {
  flex-wrap: wrap;
  gap: 4px;
  padding: 15px 16px 0;
}

h2 {
  font-size: 17px;
}

.timestamp {
  color: var(--muted);
  font: 500 11px var(--mono);
}

.summary {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--amber);
  margin: 14px 0 0;
}

.drained {
  color: var(--mint);
}

.badge {
  font: 500 11px var(--mono);
  text-transform: uppercase;
  letter-spacing: 1px;
  border: 1px solid currentcolor;
  border-radius: 4px;
  padding: 4px 8px;
}

strong {
  font-size: 19px;
  letter-spacing: -0.6px;
}

.rack {
  width: 100%;
  margin: auto;
  mask-image: linear-gradient(transparent, black 16%, black 86%, transparent);
}

dl {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin: 0 0 15px;
  text-align: center;
}

dl div + div {
  border-left: 1px solid var(--line);
}

dt {
  font-size: 12px;
  color: var(--muted);
}

dd {
  margin: 2px 0 0;
  font: 500 16px var(--mono);
}

small {
  font-size: 10px;
}

p {
  margin: 24px;
}

@media (width >= 661px) {
  .row {
    padding: 20px 24px 0;
  }

  .summary {
    margin: 0;
  }

  strong {
    font-size: 25px;
  }

  dl {
    margin-bottom: 20px;
  }

  dt {
    font-size: 14px;
  }

  dd {
    font-size: 22px;
  }

  small,
  .timestamp {
    font-size: 13px;
  }
}

.play {
  font-size: 13px;
  color: var(--mint);
  gap: 4px;
  padding: 0 6px;
}

.play:hover {
  background: #58ebc612;
}

@media (width < 450px) {
  .row:has(.play) .timestamp {
    width: 100%;
    text-align: center;
  }
}
</style>
