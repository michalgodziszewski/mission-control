<script setup lang="ts">
import { computed, ref, onMounted, useTemplateRef, nextTick } from "vue";
import { useI18n } from "vue-i18n";
import {
  ArrowLeft,
  Radio,
  Plus,
  DatabaseZap,
  ArrowRight,
  RotateCcw,
} from "@lucide/vue";
import type { Action, Tier, Site, Decision } from "@/core/incident";
import { useIncident } from "./useIncident";
import ServiceMap from "./ServiceMap.vue";
import IncidentDebrief from "./IncidentDebrief.vue";
import IncidentTimeline from "./IncidentTimeline.vue";
const emit = defineEmits<{ back: [] }>();
const { t, n } = useI18n();
const {
  site,
  record,
  run,
  decision,
  second,
  current,
  playing,
  fast,
  busy,
  failed,
  stop,
  inspect,
  step,
  play,
  toggleSpeed,
  load,
} = useIncident();
const prediction = ref<Tier>();
const action = ref<Action>();
const title = useTemplateRef<HTMLHeadingElement>("title");
const status = useTemplateRef<HTMLDivElement>("status");
const time = computed(() =>
  t("incident.time", { value: n(second.value, "clock") }),
);
const handover = computed(() => run.value?.frames.at(1));
const balance = computed(() => {
  const before = run.value?.frames.at(1);
  if (second.value !== 4 || !before || !current.value || !run.value) return "";
  const tail = run.value.frames.slice(2);
  return t("debrief.balance", {
    received: n(
      tail.reduce((sum, f) => sum + f.gateway.received, 0),
      "count",
    ),
    completed: n(
      tail.reduce((sum, f) => sum + f.store.completed, 0),
      "count",
    ),
    before: n(before.waiting, "count"),
    after: n(current.value.waiting, "count"),
  });
});
const selectable = computed(() => !decision.value && second.value === 2);
onMounted(() => title.value?.focus());
async function request(target: Site, choice?: Decision) {
  if (!choice) {
    prediction.value = undefined;
    action.value = undefined;
  }
  await load(target, choice);
  await nextTick();
  status.value?.focus();
}
function submit() {
  if (prediction.value && action.value)
    void request(site.value, {
      prediction: prediction.value,
      action: action.value,
    });
}
</script>
<template>
  <div class="incident">
    <header>
      <div class="wrap row">
        <button type="button" @click="emit('back')">
          <ArrowLeft :size="16" />{{ t("incident.back") }}
        </button>
        <div class="sites" role="group" :aria-label="t('incident.site')">
          <button
            v-for="name in ['north', 'south'] as const"
            :key="name"
            type="button"
            :disabled="busy"
            :aria-pressed="site === name"
            @click="request(name)"
          >
            {{ name === "north" ? t("incident.north") : t("incident.south") }}
          </button>
        </div>
      </div>
    </header>
    <main class="wrap">
      <div class="intro">
        <div>
          <div class="eyebrow">
            <Radio :size="16" />{{ t("incident.name") }}
          </div>
          <h1 ref="title" tabindex="-1">{{ t("incident.title") }}</h1>
        </div>
        <div ref="status" role="status" tabindex="-1" class="summary">
          <template v-if="current"
            ><span>{{ time }}</span
            ><strong>{{ n(current.waiting, "count") }}</strong
            >{{ t("incident.total") }}</template
          >
          <span v-else-if="busy">{{ t("incident.read") }}</span>
        </div>
      </div>
      <section v-if="failed" class="failure">
        <p role="alert">{{ t("incident.fail") }}</p>
        <button type="button" class="primary" @click="request(site, decision)">
          {{ t("incident.retry") }}
        </button>
      </section>
      <div v-if="current && run" class="layout">
        <ServiceMap class="panel map" :frame="current" />
        <section class="panel decision">
          <template v-if="!decision">
            <div class="eyebrow">{{ t("incident.stage") }}</div>
            <h2>{{ t("incident.question") }}</h2>
            <p>{{ t("incident.brief") }}</p>
            <fieldset>
              <legend>{{ t("incident.predict") }}</legend>
              <div class="tiers">
                <button
                  type="button"
                  :aria-pressed="prediction === 'application'"
                  @click="prediction = 'application'"
                >
                  {{ t("incident.application") }}
                </button>
                <button
                  type="button"
                  :aria-pressed="prediction === 'datastore'"
                  @click="prediction = 'datastore'"
                >
                  {{ t("incident.database") }}
                </button>
              </div>
            </fieldset>
            <fieldset>
              <legend>{{ t("incident.act") }}</legend>
              <button
                class="action"
                type="button"
                :aria-pressed="action === 'scale'"
                @click="action = 'scale'"
              >
                <Plus :size="20" /><span
                  >{{ t("incident.scale")
                  }}<small>{{ t("incident.scaleDetail") }}</small></span
                >
              </button>
              <button
                class="action"
                type="button"
                :aria-pressed="action === 'restore'"
                @click="action = 'restore'"
              >
                <DatabaseZap :size="20" /><span
                  >{{ t("incident.restore")
                  }}<small>{{ t("incident.restoreDetail") }}</small></span
                >
              </button>
            </fieldset>
            <button
              v-if="selectable"
              type="button"
              class="primary"
              :disabled="!prediction || !action"
              @click="submit"
            >
              {{ t("incident.choose") }}<ArrowRight :size="17" />
            </button>
            <button v-else type="button" class="primary" @click="inspect(2)">
              {{ t("incident.latest") }}
            </button>
          </template>
          <template v-else>
            <div class="eyebrow">{{ t("incident.after") }}</div>
            <h2>
              {{
                decision.action === "scale"
                  ? t("incident.scale")
                  : t("incident.restore")
              }}
            </h2>
            <p v-if="second === 4">
              {{ t("incident.result", { count: n(current.waiting, "count") }) }}
            </p>
            <p v-if="balance" class="balance">{{ balance }}</p>
            <IncidentDebrief
              v-if="
                second === 4 &&
                run.diagnosis &&
                record.firstPrediction &&
                handover
              "
              :handover="handover"
              :attempts="record.attempts"
              :prediction="decision.prediction"
              :first-prediction="record.firstPrediction"
              :diagnosis="run.diagnosis"
              :site="site"
              @transfer="request"
            />
            <button type="button" class="primary" @click="request(site)">
              <RotateCcw :size="16" />{{ t("incident.reset") }}
            </button>
          </template>
        </section>
        <IncidentTimeline
          class="panel"
          :frames="run.frames"
          :second="second"
          :playing="playing"
          :fast="fast"
          @toggle="playing ? stop() : play()"
          @step="step"
          @speed="toggleSpeed"
          @inspect="inspect"
        />
      </div>
    </main>
  </div>
</template>
<style scoped>
.incident {
  min-height: 100vh;
  padding-bottom: 38px;
}

.wrap {
  width: min(1240px, 92%);
  margin: auto;
}

header {
  background: #0b111aeb;
  border-bottom: 1px solid var(--line);
  padding: 10px 0;
}

header button {
  color: var(--muted);
  font-size: 14px;
  padding: 0 12px;
  border-radius: 8px;
}

.sites,
.tiers {
  display: flex;
  gap: 4px;
}

.sites {
  background: #121d2b;
  border-radius: 10px;
  padding: 2px;
}

fieldset button {
  flex: 1;
  border: 1px solid #394d63;
  border-radius: 9px;
  font-size: 14px;
}

button:hover {
  color: white;
  background: #203349;
}

button[aria-pressed="true"] {
  background: #12363a;
  border-color: var(--mint);
  color: var(--mint);
}

.intro {
  margin: 22px 0 16px;
}

h1 {
  font-size: clamp(29px, 4vw, 47px);
  letter-spacing: -0.06em;
  line-height: 1.1;
  margin-top: 8px;
  outline: none;
}

.summary {
  display: flex;
  align-items: center;
  gap: 10px;
  font: 500 12px var(--mono);
  color: var(--muted);
  margin-top: 12px;
}

.summary strong {
  font-size: 23px;
  color: var(--amber);
}

.summary span {
  padding-right: 10px;
  border-right: 1px solid var(--line);
}

.summary:focus-visible {
  outline: 2px solid var(--mint);
  outline-offset: 4px;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}

.panel,
.failure {
  border-radius: 14px;
  border: 1px solid var(--line);
  background: linear-gradient(145deg, #132233, #0f1723 80%);
  min-width: 0;
}

.decision,
.failure {
  padding: 18px;
}

h2 {
  font-size: 24px;
  letter-spacing: -1px;
  margin: 12px 0;
}

p {
  font-size: 15px;
  line-height: 1.5;
  color: var(--muted);
}

fieldset {
  padding: 0;
  margin: 18px 0;
  border: 0;
  min-width: 0;
}

legend {
  font-size: 13px;
  margin-bottom: 8px;
  color: #cbd6e5;
}

.action {
  width: 100%;
  justify-content: flex-start;
  padding: 12px;
  text-align: left;
  background: #182636;
}

.action svg {
  flex-shrink: 0;
  color: var(--mint);
}

.action + .action {
  margin-top: 8px;
}

small {
  display: block;
  margin-top: 5px;
  font:
    400 12px/1.35 "Space Grotesk Variable",
    sans-serif;
}

.primary {
  border-radius: 9px;
  min-height: 48px;
  color: #072022;
  background: var(--mint);
  width: 100%;
  font-size: 15px;
  margin-top: 14px;
}

.primary:hover {
  background: #a2ffe5;
  color: #072022;
}

.primary:disabled {
  background: #293b4b;
  color: #b1bfcd;
  cursor: not-allowed;
}

@media (width >= 680px) {
  .intro {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin: 26px 0;
  }

  .decision {
    padding: 24px;
  }

  .summary {
    margin-top: 0;
  }
}

@media (width >= 940px) {
  .layout {
    grid-template-columns: minmax(0, 1.8fr) minmax(352px, 1fr);
    gap: 18px;
  }

  .decision {
    grid-column: 2;
    grid-row: 1/3;
  }

  .map {
    grid-column: 1;
  }
}

.balance {
  margin-top: 8px;
  color: #dfeafa;
}
</style>
