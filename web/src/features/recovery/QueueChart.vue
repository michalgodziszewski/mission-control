<script setup lang="ts">
import { computed } from "vue";
import type { Sample } from "@/core/recovery";
import { useI18n } from "vue-i18n";
const { t, n: format } = useI18n();

const props = defineProps<{ samples: Sample[] }>();
const latest = computed(() => props.samples.at(-1));
const path = computed(
  () =>
    "M0 100 " +
    props.samples
      .map((row) => "L" + row.second * 25 + " " + (100 - row.waiting))
      .join(" "),
);
</script>

<template>
  <figure :aria-label="t('recovery.chart')">
    <div class="plot">
      <div
        v-for="n in [0, 20, 40, 60, 80, 100]"
        :key="n"
        class="grid-row"
        :style="{ bottom: n + '%' }"
      >
        <span>{{ format(n, "count") }}</span>
      </div>
      <div
        v-for="n in [0, 1, 2, 3, 4]"
        :key="n"
        class="tick"
        :style="{ left: n * 25 + '%' }"
      >
        <span>{{ t("recovery.seconds", { value: format(n, "count") }) }}</span>
      </div>
      <svg
        :class="{ reveal: samples.length === 4 }"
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
        <path :d="path + ' V100 Z'" fill="url(#shade)" />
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
        :style="{ left: latest.second * 25 + '%' }"
      ></div>
      <div
        v-for="row in samples"
        :key="row.second"
        class="point"
        :style="{ left: row.second * 25 + '%', bottom: row.waiting + '%' }"
      >
        <span>{{ format(row.waiting, "count") }}</span>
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
  padding: 34px 22px 43px 39px;
}
.plot {
  position: relative;
  flex: 1;
  min-height: 158px;
  font: 12px var(--mono);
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
  border-left: 1px dashed currentColor;
  opacity: 0.72;
}
.point {
  transform: translate(-50%, 50%);
  width: 10px;
  height: 10px;
  border: 2px solid currentColor;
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
.point:last-child {
  background: currentColor;
  box-shadow:
    0 0 0 6px color-mix(in srgb, currentColor 15%, transparent),
    0 0 17px currentColor;
}
.point:last-child span {
  font-size: 14px;
  background: var(--signal);
  color: #10151d;
  border-radius: 4px;
  padding: 3px 8px;
  bottom: 16px;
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
@media (max-width: 600px) {
  figure {
    padding: 18px 18px 32px 32px;
  }
  .plot {
    min-height: 108px;
    font-size: 10px;
  }
  .point:last-child span {
    font-size: 11px;
    bottom: 10px;
  }
}
</style>
