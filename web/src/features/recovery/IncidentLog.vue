<script setup lang="ts">
import { computed } from "vue";
import {
  ListTree,
  ArrowDownRight,
  ArrowUpRight,
  MoveRight,
  Check,
} from "@lucide/vue";
import { useI18n } from "vue-i18n";
import type { Sample } from "@/core/recovery";

const { samples, selected } = defineProps<{
  samples: readonly Sample[];
  selected: number;
}>();
const emit = defineEmits<{ inspect: [sample: Sample] }>();
const { t, n } = useI18n();
const entries = computed(() =>
  samples.map((sample) => {
    const delta = sample.arrivals - sample.completed;
    const [event, icon] =
      sample.waiting === 0
        ? ([t("dashboard.empty"), Check] as const)
        : delta > 0
          ? ([t("dashboard.rising"), ArrowUpRight] as const)
          : delta < 0
            ? ([t("dashboard.falling"), ArrowDownRight] as const)
            : ([t("dashboard.steady"), MoveRight] as const);
    return { sample, event, icon, improving: delta < 0 };
  }),
);
</script>
<template>
  <section class="panel log" :aria-label="t('dashboard.log')">
    <h2><ListTree :size="18" />{{ t("dashboard.log") }}</h2>
    <p>{{ t("dashboard.hint") }}</p>
    <button
      v-for="{ sample, event, icon, improving } in entries"
      :key="sample.second"
      type="button"
      :aria-pressed="sample.second === selected"
      :aria-label="
        t('dashboard.inspect', {
          second: n(sample.second, 'count'),
          event,
          count: n(sample.waiting, 'count'),
        })
      "
      @click="emit('inspect', sample)"
    >
      <span>{{
        t("recovery.time", { second: n(sample.second, "clock") })
      }}</span>
      <component :is="icon" :size="16" :class="{ improving }" />
      {{ event }}
      <strong>{{ n(sample.waiting, "count") }}</strong>
    </button>
  </section>
</template>
<style scoped>
.log {
  padding: 16px;
  background: #101823;
}

h2 {
  font-size: 17px;
}

p {
  color: var(--muted);
  font-size: 13px;
  margin: 4px 0 10px;
}

button {
  width: 100%;
  font-size: 13px;
  gap: 6px;
  justify-content: flex-start;
  border-radius: 7px;
  padding: 0 8px;
  border: 1px solid transparent;
}

span,
strong {
  font: 500 11px var(--mono);
  color: var(--muted);
}

strong {
  margin-left: auto;
  color: #fff;
  font-size: 14px;
}

button svg {
  color: var(--amber);
}

button .improving {
  color: var(--mint);
}

button:hover {
  background: #ffffff09;
}

button[aria-pressed="true"] {
  background: #58ebc610;
  border-color: #58ebc64d;
}

button[aria-pressed="true"] span {
  color: var(--mint);
}

@media (width >= 661px) {
  .log {
    padding: 18px 22px;
  }

  button {
    font-size: 14px;
    gap: 12px;
  }

  span {
    font-size: 12px;
  }
}
</style>
