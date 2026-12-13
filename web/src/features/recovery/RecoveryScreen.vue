<script setup lang="ts">
import { computed, nextTick, useTemplateRef } from "vue";
import { Clock3 } from "@lucide/vue";
import { useI18n } from "vue-i18n";
import type { Capacity } from "@/core/recovery";
import RecoveryControls from "./RecoveryControls.vue";
import RecoveryGuide from "./RecoveryGuide.vue";
import RecoveryTelemetry from "./RecoveryTelemetry.vue";
import { useRecovery } from "./useRecovery";

const { t, n } = useI18n();
const { data: samples, error, isLoading: busy, run, reload } = useRecovery();
const controls =
  useTemplateRef<InstanceType<typeof RecoveryControls>>("controls");
const latest = computed(() => samples.value.at(-1));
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
      <RecoveryGuide />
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
      <RecoveryTelemetry :samples="samples" :busy="busy" :failed="!!error" />
      <RecoveryControls
        ref="controls"
        :busy="busy"
        :error="error"
        :has-samples="!!latest"
        :clear="clear"
        :outcome="outcome"
        @choose="choose"
        @retry="choose('retry')"
        @reset="choose()"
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
    height: 80px;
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
    margin: clamp(34px, 6vh, 66px) 0 30px;
  }

  h1 {
    margin-top: 12px;
    font-size: clamp(38px, 4vw, 56px);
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
    border-radius: 18px;
  }

  footer {
    margin-top: 23px;
    font-size: 11px;
  }
}

@media (width >= 881px) {
  .wrap {
    width: min(1160px, 91%);
  }

  .layout {
    grid-template-columns: 1.4fr minmax(352px, 1fr);
  }
}

@media (width >= 1081px) {
  .layout {
    grid-template-columns: 1.66fr 1fr;
    gap: 22px;
  }
}
</style>
