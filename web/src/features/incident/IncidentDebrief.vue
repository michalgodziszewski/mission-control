<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { ArrowRight, Target, CheckCircle2 } from "@lucide/vue";
import type { Tier, Action, Site, Frame } from "@/core/incident";
import type { Attempt } from "./useIncident";

const { handover, attempts, diagnosis, prediction, site, firstPrediction } =
  defineProps<{
    handover: Frame;
    attempts: Partial<Record<Action, Attempt>>;
    diagnosis: Tier;
    prediction: Tier;
    firstPrediction: Tier;
    site: Site;
  }>();
const emit = defineEmits<{ transfer: [site: Site] }>();
const { t, n } = useI18n();
const matched = computed(() => prediction === diagnosis);
const other = computed(() => (site === "north" ? "south" : "north"));
const tierName = (tier: Tier) =>
  tier === "application" ? t("incident.application") : t("incident.database");
const rows = computed(() =>
  [attempts.scale, attempts.restore].filter((row) => !!row),
);
const explanation = computed(() => {
  const node = diagnosis === "datastore" ? handover.store : handover.gateway;
  const counts = {
    received: n(node.received, "count"),
    processed: n(node.completed, "count"),
  };
  return diagnosis === "datastore"
    ? t("debrief.store", counts)
    : t("debrief.app", counts);
});
</script>
<template>
  <div class="debrief" role="group" :aria-label="t('incident.outcome')">
    <h3>
      <CheckCircle2 v-if="matched" :size="17" /><Target v-else :size="17" />{{
        matched ? t("debrief.correct") : t("debrief.rethink")
      }}
    </h3>
    <dl>
      <div>
        <dt>{{ t("debrief.original") }}</dt>
        <dd>{{ tierName(firstPrediction) }}</dd>
      </div>
      <div v-if="prediction !== firstPrediction">
        <dt>{{ t("incident.predict") }}</dt>
        <dd>{{ tierName(prediction) }}</dd>
      </div>
      <div>
        <dt>{{ t("debrief.actual") }}</dt>
        <dd>{{ tierName(diagnosis) }}</dd>
      </div>
    </dl>
    <p>{{ explanation }}</p>
    <table v-if="rows.length === 2">
      <caption>
        {{
          t("debrief.compare")
        }}
      </caption>
      <thead>
        <tr>
          <th>{{ t("incident.act") }}</th>
          <th>{{ t("debrief.done") }}</th>
          <th>{{ t("recovery.pending") }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.action">
          <th scope="row">
            {{
              row.action === "scale"
                ? t("incident.scale")
                : t("incident.restore")
            }}
          </th>
          <td>{{ n(row.completed, "count") }}</td>
          <td>{{ n(row.waiting, "count") }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else class="hint">{{ t("debrief.try") }}</p>
    <button
      v-if="rows.length === 2"
      type="button"
      @click="emit('transfer', other)"
    >
      {{
        t("debrief.transfer", {
          name: other === "north" ? t("incident.north") : t("incident.south"),
        })
      }}<ArrowRight :size="15" />
    </button>
  </div>
</template>
<style scoped>
.debrief {
  border-top: 1px solid var(--line);
  margin-top: 16px;
  padding-top: 16px;
}

h3 {
  margin: 0;
  color: var(--mint);
  font-size: 17px;
  display: flex;
  align-items: center;
  gap: 8px;
}

dl {
  font-size: 14px;
}

dl div {
  display: flex;
  justify-content: space-between;
  margin: 6px 0;
}

dt,
p {
  color: var(--muted);
}

dd {
  margin: 0;
  font-weight: 600;
}

p {
  font-size: 14px;
  line-height: 1.55;
}

.hint {
  color: var(--mint);
  margin-top: 10px;
}

table {
  border-collapse: collapse;
  width: 100%;
  margin-top: 16px;
  font-size: 13px;
  text-align: right;
}

caption {
  text-align: left;
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 8px;
}

th,
td {
  padding: 7px 0;
  border-bottom: 1px solid var(--line);
}

th:first-child {
  text-align: left;
}

thead {
  color: var(--muted);
  font-size: 12px;
}

td {
  font-family: var(--mono);
}

button {
  color: var(--mint);
  border: 1px solid #34706e;
  border-radius: 8px;
  width: 100%;
  margin-top: 14px;
  font-size: 14px;
}

button:hover {
  background: #12363a;
}
</style>
