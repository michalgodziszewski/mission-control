<script setup lang="ts">
import { computed } from "vue";
import type { Sample } from "@/core/recovery";
import { useI18n } from "vue-i18n";
const { samples, selected } = defineProps<{
  selected: number;
  samples: readonly Sample[];
}>();

const { t, n: format } = useI18n();

const seconds = [0, 1, 2, 3, 4];
const duration = seconds.length - 1;
const horizontal = (second: number) => (second * 100) / duration;
const ticks = seconds.map((second) => ({
  second,
  left: horizontal(second) + "%",
}));
const levels = [0, 20, 40, 60, 80, 100].map((value) => ({
  value,
  bottom: value + "%",
}));
const points = computed(() =>
  samples.map(({ second, waiting }) => {
    const x = horizontal(second);
    return {
      second,
      waiting,
      position: { left: x + "%", bottom: waiting + "%" },
      segment: "L" + x + " " + (100 - waiting),
    };
  }),
);
const latest = computed(() =>
  points.value.find((point) => point.second === selected),
);
const path = computed(() =>
  ["M0 100", ...points.value.map((point) => point.segment)].join(" "),
);
const area = computed(() => path.value + " V100 Z");
</script>

<template>
  <figure :aria-label="t('recovery.chart')">
    <div class="plot">
      <div
        v-for="level in levels"
        :key="level.value"
        class="grid-row"
        :style="{ bottom: level.bottom }"
      >
        <span>{{ format(level.value, "count") }}</span>
      </div>
      <div
        v-for="tick in ticks"
        :key="tick.second"
        class="tick"
        :style="{ left: tick.left }"
      >
        <span>{{
          t("recovery.seconds", { value: format(tick.second, "count") })
        }}</span>
      </div>
      <svg
        :class="{ reveal: samples.length === duration }"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="shade" x2="0" y2="1">
            <stop stop-color="currentColor" stop-opacity=".28" />
            <stop offset="1" stop-color="currentColor" stop-opacity=".012" />
          </linearGradient>
        </defs>
        <path :d="area" fill="url(#shade)" />
        <path
          :d="path"
          stroke="currentColor"
          stroke-width="3"
          fill="none"
          vector-effect="non-scaling-stroke"
          stroke-linejoin="round"
        />
      </svg>
      <div
        v-if="latest"
        class="cursor"
        :style="{ left: latest.position.left }"
      ></div>
      <div
        v-for="point in points"
        :key="point.second"
        class="point"
        :class="{ active: point.second === selected }"
        :style="point.position"
      >
        <span>{{ format(point.waiting, "count") }}</span>
      </div>
    </div>
    <div class="sr">
      <table>
        <caption>
          {{
            t("recovery.history")
          }}
        </caption>
        <thead>
          <tr>
            <th>{{ t("recovery.second") }}</th>
            <th>{{ t("recovery.incoming") }}</th>
            <th>{{ t("recovery.capacity") }}</th>
            <th>{{ t("recovery.completed") }}</th>
            <th>{{ t("recovery.pending") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in samples" :key="row.second">
            <td>{{ format(row.second, "count") }}</td>
            <td>{{ format(row.arrivals, "count") }}</td>
            <td>{{ format(row.capacity, "count") }}</td>
            <td>{{ format(row.completed, "count") }}</td>
            <td>{{ format(row.waiting, "count") }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </figure>
</template>

<style scoped>
figure {
  margin: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 18px 18px 32px 32px;
}

.plot {
  position: relative;
  flex: 1;
  min-height: 108px;
  font: 10px var(--mono);
  color: var(--signal);
}

.grid-row,
.tick,
svg,
.cursor,
.point {
  position: absolute;
}

.grid-row,
.tick {
  color: #91a1b7;
}

.grid-row {
  width: 100%;
  border-top: 1px dashed #293444;
}

.grid-row span {
  position: absolute;
  right: calc(100% + 13px);
  transform: translateY(-55%);
}

.tick {
  height: 100%;
  border-left: 1px solid #202b39;
}

.tick span {
  position: absolute;
  top: calc(100% + 10px);
  transform: translateX(-50%);
}

svg {
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.cursor {
  height: 100%;
  border-left: 1px dashed currentcolor;
  opacity: 0.72;
}

.point {
  transform: translate(-50%, 50%);
  width: 10px;
  height: 10px;
  border: 2px solid currentcolor;
  background: #101723;
  border-radius: 50%;
}

.point span {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  padding: 1px 5px;
  background: #101723;
}

.point.active {
  background: currentcolor;
  box-shadow:
    0 0 0 6px color-mix(in srgb, currentcolor 15%, transparent),
    0 0 17px currentcolor;
}

.point.active span {
  font-size: 11px;
  background: var(--signal);
  color: #10151d;
  border-radius: 4px;
  padding: 3px 8px;
  bottom: 10px;
}

.reveal {
  animation: draw 0.5s ease-out;
}

@keyframes draw {
  from {
    clip-path: inset(-5px 50% -5px -5px);
  }

  to {
    clip-path: inset(-5px);
  }
}

@media (width >= 601px) {
  figure {
    padding: 26px 20px 38px 34px;
  }

  .plot {
    min-height: 128px;
    font-size: 12px;
  }

  .point.active span {
    font-size: 14px;
    bottom: 16px;
  }
}
</style>
